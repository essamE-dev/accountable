import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Dashboard } from "@/shared/api/types";
import { dashboard, fakeApi, lists, renderApp, sent } from "@/test/app";

afterEach(() => vi.unstubAllGlobals());

const tile = (label: string) => screen.getByRole("region", { name: label });

describe("DashboardPage", () => {
  it("shows the figures, charts, follow-ups and recent activity", async () => {
    fakeApi({ ...lists, "GET /dashboard": dashboard });
    renderApp("/");
    expect(await screen.findByRole("region", { name: "Open pipeline" })).toHaveTextContent(
      "£16,500",
    );
    expect(tile("Open pipeline")).toHaveTextContent("2 open deals, 1 late");
    expect(tile("Deals won")).toHaveTextContent("Win rate 100% of closed deals");
    expect(tile("Revenue won")).toHaveTextContent("+£9,000 this month");
    expect(screen.getByRole("region", { name: "Sales funnel" })).toHaveTextContent("Won · 1");
    expect(screen.getByRole("region", { name: "Open pipeline by stage" })).toHaveTextContent(
      "Proposal",
    );
    const followUps = screen.getByRole("region", { name: "Follow-ups" });
    expect(followUps).toHaveTextContent("1 overdue · 1 upcoming");
    expect(within(followUps).getByRole("link", { name: "Acme renewal" })).toBeInTheDocument();
    expect(within(followUps).getByRole("link", { name: "Dana Whitfield" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Recent activity" })).toHaveTextContent(
      "Sent the quote",
    );
  });

  it("says who added each recent activity", async () => {
    fakeApi({ ...lists, "GET /dashboard": dashboard });
    renderApp("/");
    const recent = await screen.findByRole("region", { name: "Recent activity" });
    expect(recent).toHaveTextContent("by Maya Torres");
  });

  it("ticks a follow-up done", async () => {
    const api = fakeApi({
      ...lists,
      "GET /dashboard": dashboard,
      "PATCH /activities/20/follow-up": {},
    });
    renderApp("/");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Done: Send the contract" }));
    await waitFor(() => expect(sent(api, "PATCH")).toHaveLength(1));
  });

  it("says when there is nothing to show yet", async () => {
    const empty: Dashboard = {
      ...dashboard,
      tiles: { ...dashboard.tiles, win_rate: null },
      months: dashboard.months.map((m) => ({ ...m, won_value: 0, won_count: 0 })),
      pipeline_by_stage: [],
      funnel: [],
      follow_ups: { overdue: [], upcoming: [] },
      recent_activity: [],
    };
    fakeApi({ "GET /dashboard": empty });
    renderApp("/");
    expect(await screen.findByText("No closed deals yet")).toBeInTheDocument();
    expect(screen.getByText("No deals won in the last 12 months yet.")).toBeInTheDocument();
    expect(screen.getByText("No deals created in the last 12 months yet.")).toBeInTheDocument();
    expect(screen.getByText("Nothing to follow up in the next 14 days.")).toBeInTheDocument();
    expect(screen.getByText("No activity yet.")).toBeInTheDocument();
  });

  it("opens the log activity and add deal drawers", async () => {
    fakeApi({ ...lists, "GET /dashboard": dashboard });
    renderApp("/");
    await userEvent.click(await screen.findByRole("button", { name: "Log activity" }));
    expect(screen.getByRole("dialog", { name: "Log activity" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Add deal" }));
    expect(screen.getByRole("dialog", { name: "Add deal" })).toBeInTheDocument();
  });

  it("says when the figures can't load", async () => {
    fakeApi({ "GET /dashboard": new Response(null, { status: 500 }) });
    renderApp("/");
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });
});
