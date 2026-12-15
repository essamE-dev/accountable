import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dashboard, fakeApi, lists, renderSignedOut, sent, signInRoutes } from "@/test/app";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const REFUSED = "That email and password don't match an account. Check them and try again.";
const OUT_OF_REACH = "Can't reach the sign-in service. Check your connection and try again.";

async function openSignIn(routes = {}) {
  const fetchMock = fakeApi({ ...lists, "GET /dashboard": dashboard, ...signInRoutes, ...routes });
  renderSignedOut("/");
  await screen.findByRole("heading", { name: "Sign in" });
  return { fetchMock, user: userEvent.setup() };
}
const email = () => screen.getByLabelText("Email");
const password = () => screen.getByLabelText("Password");
const submit = () => screen.getByRole("button", { name: "Sign in" });

describe("the sign-in screen (UI-19)", () => {
  it("shows no sidebar, top bar or data, and asks the backend for none", async () => {
    const { fetchMock } = await openSignIn();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(sent(fetchMock, "GET").map((request) => request.route)).toEqual(["GET /config"]);
    expect(screen.getByText("Accountable")).toBeInTheDocument();
    expect(
      screen.getByText(
        "No account, or forgotten your password? Ask whoever manages Accountable for your team.",
      ),
    ).toBeInTheDocument();
  });

  it("has a sample teammate's details filled in in local mode, so one click signs in", async () => {
    const { fetchMock, user } = await openSignIn();
    expect(email()).toHaveValue("maya.torres@example.com");
    expect(password()).toHaveValue("sample-password");
    await user.click(submit());
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(sent(fetchMock, "POST")).toEqual([
      {
        route: "POST /local-sign-in",
        body: { email: "maya.torres@example.com", password: "sample-password" },
      },
    ]);
  });

  it("has empty fields outside local mode", async () => {
    await openSignIn({
      "GET /config": {
        local: false,
        supabase_url: "https://abc.supabase.co",
        publishable_key: "sb_publishable_test",
      },
    });
    expect(email()).toHaveValue("");
    expect(password()).toHaveValue("");
  });

  it("puts a message next to an empty or invalid field, and sends nothing", async () => {
    const { fetchMock, user } = await openSignIn();
    await user.clear(email());
    await user.clear(password());
    await user.click(submit());
    expect(await screen.findByText("Enter your password")).toBeInTheDocument();
    expect(email()).toHaveAccessibleDescription("Enter an email address, like name@company.com");
    await user.type(email(), "maya");
    expect(email()).toBeInvalid();
    expect(sent(fetchMock, "POST")).toEqual([]);
  });

  it("says when the details are refused, and keeps the email", async () => {
    const { user } = await openSignIn({
      "POST /local-sign-in": () => Response.json({ detail: "no" }, { status: 401 }),
    });
    await user.clear(email());
    await user.type(email(), "sam@example.com");
    await user.click(submit());
    expect(await screen.findByRole("alert")).toHaveTextContent(REFUSED);
    expect(email()).toHaveValue("sam@example.com");
    expect(screen.queryByText(/You've been signed out/)).not.toBeInTheDocument();
  });

  it("says when the sign-in service can't be reached", async () => {
    const { user } = await openSignIn({
      "POST /local-sign-in": () => Response.json({}, { status: 500 }),
    });
    await user.click(submit());
    expect(await screen.findByRole("alert")).toHaveTextContent(OUT_OF_REACH);
    expect(email()).toHaveValue("maya.torres@example.com");
  });

  it("signs in with Enter", async () => {
    const { user } = await openSignIn();
    await user.type(password(), "{Enter}");
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });
});
