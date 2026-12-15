import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dashboard,
  dealPage,
  fakeApi,
  lists,
  me,
  renderSignedOut,
  sent,
  signInRoutes,
} from "@/test/app";
import { LOCAL_TOKEN_KEY } from "./localAuth";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const SIGNED_OUT = "You've been signed out. Sign in again.";
const refused = () => Response.json({ detail: "Sign in first" }, { status: 401 });
const pages = { ...lists, "GET /dashboard": dashboard, "GET /deals/1": dealPage, ...signInRoutes };
const signIn = () => userEvent.click(screen.getByRole("button", { name: "Sign in" }));
const signInHeading = () => screen.findByRole("heading", { name: "Sign in" });

describe("staying signed in (UI-20)", () => {
  it("shows the page you asked for after signing in, at the same address", async () => {
    fakeApi(pages);
    const { router } = renderSignedOut("/deals/1");
    await signInHeading();
    expect(router.state.location.pathname).toBe("/deals/1");
    await signIn();
    expect(await screen.findByRole("heading", { name: "Acme renewal" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/deals/1");
  });

  it("is still signed in after a reload, and sends the token", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "saved-token");
    const fetchMock = fakeApi(pages);
    renderSignedOut("/deals");
    expect(await screen.findByRole("heading", { name: "Deals" })).toBeInTheDocument();
    await waitFor(() => expect(sent(fetchMock, "GET").length).toBeGreaterThan(2));
    for (const [url, init] of fetchMock.mock.calls) {
      const token = new Headers(init?.headers).get("Authorization");
      expect(token, url).toBe(url === "/api/config" ? null : "Bearer saved-token");
    }
  });

  it("asks you to sign in again when the saved token is refused", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "old-token");
    fakeApi({ ...pages, "GET /me": refused });
    renderSignedOut("/");
    expect(await screen.findByText(SIGNED_OUT)).toBeInTheDocument();
    expect(localStorage.getItem(LOCAL_TOKEN_KEY)).toBeNull();
  });

  it("says so when a brand new sign-in is refused by the backend", async () => {
    fakeApi({ ...pages, "GET /me": refused });
    renderSignedOut("/");
    await signInHeading();
    await signIn();
    expect(await screen.findByText(SIGNED_OUT)).toBeInTheDocument();
    expect(localStorage.getItem(LOCAL_TOKEN_KEY)).toBeNull();
  });

  it("gives one message when several requests are refused at once", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "token");
    fakeApi({ ...pages, "GET /contacts": refused, "GET /organizations": refused });
    const { router } = renderSignedOut("/deals");
    await screen.findByRole("heading", { name: "Deals" });
    await act(() => router.navigate("/contacts"));
    expect(await screen.findAllByText(SIGNED_OUT)).toHaveLength(1);
    expect(router.state.location.pathname).toBe("/contacts");
  });

  it("keeps you signed in, and offers to try again, when nobody can check the token", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "token");
    let down = true;
    fakeApi({ ...pages, "GET /me": () => (down ? Response.json({}, { status: 503 }) : me) });
    renderSignedOut("/deals");
    const again = await screen.findByRole("button", { name: "Try again" });
    expect(screen.queryByRole("heading", { name: "Sign in" })).not.toBeInTheDocument();
    down = false;
    await userEvent.click(again);
    expect(await screen.findByRole("heading", { name: "Deals" })).toBeInTheDocument();
  });

  it("follows another tab that signs out", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "token");
    fakeApi(pages);
    renderSignedOut("/deals");
    await screen.findByRole("heading", { name: "Deals" });
    localStorage.removeItem(LOCAL_TOKEN_KEY);
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: LOCAL_TOKEN_KEY })));
    expect(await signInHeading()).toBeInTheDocument();
  });
});

describe("with Supabase's own library", () => {
  const url = "https://abc.supabase.co";
  const routes = {
    ...pages,
    "GET /config": { local: false, supabase_url: url, publishable_key: "sb_publishable_test" },
  };
  const HOUR = 3600;
  const savedSession = (secondsLeft: number) => ({
    access_token: "token",
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: HOUR,
    expires_at: Math.floor(Date.now() / 1000) + secondsLeft,
    user: { id: "user-1" },
  });

  it("says so when a sign-in runs out and can't be renewed, and keeps saying it", async () => {
    localStorage.setItem("accountable-sign-in", JSON.stringify(savedSession(HOUR)));
    const backend = fakeApi(routes);
    vi.stubGlobal("fetch", (address: string, init?: RequestInit) =>
      address.startsWith(url)
        ? Response.json({ code: "refresh_token_not_found", message: "Gone" }, { status: 400 })
        : backend(address, init),
    );
    const { router } = renderSignedOut("/deals");
    await screen.findByRole("heading", { name: "Deals" });

    localStorage.setItem("accountable-sign-in", JSON.stringify(savedSession(-1)));
    await act(() => router.navigate("/contacts"));
    expect(await screen.findByText(SIGNED_OUT)).toBeInTheDocument();
    // The library reports the same ending a moment later.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.getByText(SIGNED_OUT)).toBeInTheDocument();
  });
});

describe("signing out (UI-21)", () => {
  it("shows the sign-in screen with no message, and forgets the token and what was loaded", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "token");
    fakeApi(pages);
    const { client, session } = renderSignedOut("/deals");
    await screen.findByRole("cell", { name: "Acme renewal" });
    act(() => session.signOut());
    await signInHeading();
    expect(screen.queryByText(SIGNED_OUT)).not.toBeInTheDocument();
    expect(localStorage.getItem(LOCAL_TOKEN_KEY)).toBeNull();
    expect(client.getQueryCache().getAll()).toEqual([]);
    expect(document.body).not.toHaveTextContent("Acme");
  });

  it("ignores a refusal that arrives after someone else has signed in", async () => {
    localStorage.setItem(LOCAL_TOKEN_KEY, "token");
    let refuseLate: (reply: Response) => void = () => {};
    const late = new Promise<Response>((resolve) => (refuseLate = resolve));
    const routes = { ...pages, "GET /contacts": () => late as unknown };
    fakeApi(routes);
    const { router, session } = renderSignedOut("/contacts");
    await screen.findByRole("heading", { name: "Contacts" });
    act(() => session.signOut());
    await signInHeading();
    await act(() => router.navigate("/deals"));
    await signIn();
    await screen.findByRole("heading", { name: "Deals" });
    await act(async () => refuseLate(refused()));
    expect(screen.getByRole("heading", { name: "Deals" })).toBeInTheDocument();
  });
});
