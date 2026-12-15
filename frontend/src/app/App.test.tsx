import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dashboard, fakeApi, lists, renderApp } from "@/test/app";

afterEach(() => vi.unstubAllGlobals());

describe("App", () => {
  it("shows a not-found page for an unknown address, with a way back", async () => {
    fakeApi({ ...lists, "GET /dashboard": dashboard });
    const router = renderApp("/nowhere");
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Go to the dashboard" }));
    expect(router.state.location.pathname).toBe("/");
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });

  it.each([true, false])("tells the sidebar whether this is local mode (%s)", async (local) => {
    fakeApi(lists);
    renderApp("/deals", { local });
    await screen.findByRole("heading", { name: "Deals" });
    expect(screen.queryAllByText("Local data, saved on this computer")).toHaveLength(local ? 1 : 0);
  });

  it("moves between sections from the sidebar", async () => {
    fakeApi(lists);
    renderApp("/organizations");
    await userEvent.click(screen.getByRole("link", { name: "Deals" }));
    expect(await screen.findByRole("heading", { name: "Deals" })).toBeInTheDocument();
    expect(await screen.findByRole("cell", { name: "Acme renewal" })).toBeInTheDocument();
  });
});
