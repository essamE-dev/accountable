import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "./client";

afterEach(() => vi.unstubAllGlobals());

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
