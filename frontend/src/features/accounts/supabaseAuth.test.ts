import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OUT_OF_REACH, REFUSED, SignInEnded } from "./auth";
import { createSupabaseAuth } from "./supabaseAuth";

const URL = "https://abc.supabase.co";
const HOUR = 3600;
const json = (status: number, body: unknown) => Response.json(body, { status });
const session = (token: string, user = "user-1", expires_in = HOUR) => ({
  access_token: token,
  refresh_token: `refresh-${token}`,
  token_type: "bearer",
  expires_in,
  expires_at: Math.floor(Date.now() / 1000) + expires_in,
  user: { id: user, email: "maya@example.com" },
});

/** The real library, talking to a fake Supabase. */
function fakeSupabase(reply: (path: string) => Response | Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(async (input) =>
    reply(String(input).replace(`${URL}/auth/v1`, "")),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const newAuth = () => createSupabaseAuth(URL, "sb_publishable_test");

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "warn").mockImplementation(() => {}); // one client per test is deliberate here
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("signing in with Supabase", () => {
  it("sends the publishable key and then gives the token, after a reload too", async () => {
    const fetchMock = fakeSupabase(() => json(200, session("token-1")));
    const auth = newAuth();
    expect(await auth.token()).toBeNull();
    await auth.signIn("maya@example.com", "secret");
    expect(await auth.token()).toBe("token-1");
    expect(await newAuth().token()).toBe("token-1");
    const [address, init] = fetchMock.mock.calls[0];
    expect(String(address)).toContain(`${URL}/auth/v1/token?grant_type=password`);
    expect(new Headers(init?.headers).get("apikey")).toBe("sb_publishable_test");
  });

  it("gives different messages for wrong details and for Supabase out of reach", async () => {
    const answers = [
      () => json(400, { code: "invalid_credentials", message: "Invalid login credentials" }),
      () => json(429, { code: "over_request_rate_limit", message: "Slow down" }),
      () => json(503, {}),
      () => Promise.reject(new TypeError("Failed to fetch")),
    ];
    const messages: string[] = [];
    for (const answer of answers) {
      fakeSupabase(answer);
      messages.push(
        await newAuth()
          .signIn("maya@example.com", "x")
          .then(() => "signed in")
          .catch((error: Error) => error.message),
      );
    }
    expect(messages).toEqual([REFUSED, OUT_OF_REACH, OUT_OF_REACH, OUT_OF_REACH]);
  });
});

describe("signing out of Supabase", () => {
  it("is for this browser only", async () => {
    const fetchMock = fakeSupabase((path) =>
      path.startsWith("/logout") ? new Response(null, { status: 204 }) : json(200, session("t")),
    );
    const auth = newAuth();
    await auth.signIn("maya@example.com", "secret");
    await auth.signOut();
    const logout = fetchMock.mock.calls.map(([url]) => String(url)).filter((u) => /logout/.test(u));
    expect(logout).toEqual([`${URL}/auth/v1/logout?scope=local`]);
    expect(await auth.token()).toBeNull();
  });

  it("works when Supabase can't be reached", async () => {
    fakeSupabase(() => json(200, session("t")));
    const auth = newAuth();
    await auth.signIn("maya@example.com", "secret");
    fakeSupabase(() => json(500, {}));
    await auth.signOut();
    expect(await auth.token()).toBeNull();
  });
});

describe("a saved Supabase session that has run out", () => {
  beforeEach(() => {
    localStorage.setItem("accountable-sign-in", JSON.stringify(session("old", "user-1", -10)));
  });

  it("is renewed", async () => {
    const fetchMock = fakeSupabase(() => json(200, session("new")));
    expect(await newAuth().token()).toBe("new");
    expect(String(fetchMock.mock.calls[0][0])).toContain("grant_type=refresh_token");
  });

  it("has ended if Supabase refuses to renew it, which is said once", async () => {
    fakeSupabase(() => json(400, { code: "refresh_token_not_found", message: "Not found" }));
    const auth = newAuth();
    await expect(auth.token()).rejects.toBeInstanceOf(SignInEnded);
    expect(await auth.token()).toBeNull();
  });
});

describe("changes made elsewhere", () => {
  it("reports a different person, and not the same one again or its own sign-in", async () => {
    fakeSupabase(() => json(200, session("t", "user-1")));
    const auth = newAuth();
    const changed = vi.fn();
    auth.onChange(changed);
    await auth.signIn("maya@example.com", "secret");
    const anotherTab = new BroadcastChannel("accountable-sign-in");
    const says = (event: string, user: string) =>
      anotherTab.postMessage({ event, session: session("t2", user) });
    says("TOKEN_REFRESHED", "user-1");
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(changed).not.toHaveBeenCalled();
    says("SIGNED_IN", "user-2");
    await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
    anotherTab.close();
  });
});
