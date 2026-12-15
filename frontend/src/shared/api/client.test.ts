import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api, connectSignIn } from "./client";

afterEach(() => {
  vi.unstubAllGlobals();
  connectSignIn(null);
});

function reply(status: number, body?: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("api client", () => {
  it("returns JSON for a good reply", async () => {
    vi.stubGlobal("fetch", reply(200, { id: 1 }));
    await expect(api.get("/organizations/1")).resolves.toEqual({ id: 1 });
  });

  it("turns a 422 reply into field errors", async () => {
    vi.stubGlobal("fetch", reply(422, { errors: { name: "Enter a name" } }));
    const error = await api.post("/organizations", {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fieldErrors).toEqual({ name: "Enter a name" });
  });

  it("gives a plain message for other failures", async () => {
    vi.stubGlobal("fetch", reply(500));
    const error = (await api.del("/deals/1").catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(500);
    expect(error.message).toBe("Something went wrong. Please try again.");
  });

  it("returns nothing for 204", async () => {
    vi.stubGlobal("fetch", reply(204));
    await expect(api.del("/deals/1")).resolves.toBeUndefined();
  });
});

describe("api client, signed in", () => {
  const connect = (token: string | null) => {
    const refused = vi.fn();
    connectSignIn({ token: async () => token, refused });
    return refused;
  };

  it("sends the token, with a body or without", async () => {
    connect("abc");
    const fetchMock = reply(200, {});
    vi.stubGlobal("fetch", fetchMock);
    await api.get("/deals");
    await api.post("/deals", {});
    for (const [, init] of fetchMock.mock.calls) {
      expect(new Headers(init.headers).get("Authorization")).toBe("Bearer abc");
    }
    expect(new Headers(fetchMock.mock.calls[1][1].headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("sends no token when nobody is signed in", async () => {
    connect(null);
    const fetchMock = reply(200, {});
    vi.stubGlobal("fetch", fetchMock);
    await api.get("/config");
    expect(new Headers(fetchMock.mock.calls[0][1].headers).has("Authorization")).toBe(false);
  });

  it("reports a refused token, and which one it was", async () => {
    const refused = connect("abc");
    vi.stubGlobal("fetch", reply(401, {}));
    await expect(api.get("/deals")).rejects.toMatchObject({ status: 401 });
    expect(refused).toHaveBeenCalledExactlyOnceWith("abc");
  });

  it("doesn't report a 401 to a request that had no token, such as a wrong password", async () => {
    const refused = connect(null);
    vi.stubGlobal("fetch", reply(401, {}));
    await expect(api.post("/local-sign-in", {})).rejects.toMatchObject({ status: 401 });
    expect(refused).not.toHaveBeenCalled();
  });

  it("doesn't count a 503 as being signed out", async () => {
    const refused = connect("abc");
    vi.stubGlobal("fetch", reply(503, {}));
    await expect(api.get("/deals")).rejects.toThrow(
      "Accountable can't check your sign-in right now. Try again in a minute.",
    );
    expect(refused).not.toHaveBeenCalled();
  });
});
