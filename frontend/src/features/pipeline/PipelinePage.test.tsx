import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { keys } from "@/shared/api/keys";
import type { Deal } from "@/shared/api/types";
import { fakeApi, lists, renderApp, sample, sent } from "@/test/app";
import { useMoveDeal } from "./api";

afterEach(() => vi.unstubAllGlobals());

const column = (name: string) => screen.getByRole("region", { name: `${name} column` });

describe("PipelinePage", () => {
  it("shows each stage's cards and totals, and the board summary", async () => {
    fakeApi(lists);
    renderApp("/pipeline");
    const summary = await screen.findByRole("region", { name: "Pipeline summary" });
    expect(summary).toHaveTextContent("Open deals2");
    expect(within(column("New")).getByRole("button", { name: /Bolt pilot/ })).toBeInTheDocument();
    expect(within(column("Proposal")).getByLabelText("1 deals")).toBeInTheDocument();
    expect(within(column("Won")).getByTestId("column-value")).toHaveTextContent("9000");
  });

  it("filters the cards by the search", async () => {
    fakeApi(lists);
    renderApp("/pipeline");
    await userEvent.type(await screen.findByPlaceholderText("Search deals"), "bolt");
    expect(within(column("New")).getByRole("button", { name: /Bolt pilot/ })).toBeInTheDocument();
    expect(within(column("Proposal")).queryByRole("button", { name: /Acme/ })).toBeNull();
  });

  it("opens a deal from its card, by click or Enter", async () => {
    fakeApi(lists);
    const router = renderApp("/pipeline");
    const card = await screen.findByRole("button", { name: /Bolt pilot/ });
    await userEvent.click(card);
    expect(router.state.location.pathname).toBe("/deals/2");
    await act(() => router.navigate("/pipeline"));
    (await screen.findByRole("button", { name: /Bolt pilot/ })).focus();
    await userEvent.keyboard("{Enter}");
    expect(router.state.location.pathname).toBe("/deals/2");
  });

  it("adds a deal in a column's stage", async () => {
    fakeApi(lists);
    renderApp("/pipeline");
    await screen.findByRole("region", { name: "Pipeline summary" });
    await userEvent.click(within(column("Negotiation")).getByRole("button", { name: "Add deal" }));
    const drawer = screen.getByRole("dialog", { name: "Add deal" });
    expect(await within(drawer).findByLabelText("Stage")).toHaveValue("negotiation");
    await userEvent.click(within(drawer).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("picks a card up with the keyboard and puts it back", async () => {
    const api = fakeApi(lists);
    renderApp("/pipeline");
    (await screen.findByRole("button", { name: /Bolt pilot/ })).focus();
    await userEvent.keyboard("[Space]");
    expect(await screen.findByText("Bolt pilot is over New.")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(await screen.findByText("Moving Bolt pilot was cancelled.")).toBeInTheDocument();
    (await screen.findByRole("button", { name: /Bolt pilot/ })).focus();
    await userEvent.keyboard("[Space][Space]");
    expect(await screen.findByText("Bolt pilot dropped in New.")).toBeInTheDocument();
    // Dropped where it was, so nothing is saved.
    expect(sent(api, "PATCH")).toEqual([]);
  });

  it("says when the deals can't load", async () => {
    fakeApi({ "GET /deals": new Response(null, { status: 500 }) });
    renderApp("/pipeline");
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });
});

describe("useMoveDeal", () => {
  function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData<Deal[]>(keys.deals, sample.deals);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const hook = renderHook(() => useMoveDeal(), { wrapper });
    return { client, hook };
  }
  const move = { dealId: 2, stage: "won" as const, near: { before_id: null, after_id: 3 } };

  it("moves the card at once and saves the move", async () => {
    const api = fakeApi({ "PATCH /deals/2/move": sample.deals[1] });
    const { client, hook } = setup();
    act(() => hook.result.current.move(move));
    const moved = client.getQueryData<Deal[]>(keys.deals)!.find((d) => d.id === 2);
    expect(moved?.stage).toBe("won");
    await waitFor(() => expect(sent(api, "PATCH")).toHaveLength(1));
    expect(sent(api, "PATCH")[0].body).toEqual({ stage: "won", before_id: null, after_id: 3 });
    expect(hook.result.current.failed).toBeNull();
  });

  it("doesn't bring the deals back if signing out cleared them before the save failed", async () => {
    let refuse: (reply: Response) => void = () => {};
    const api = fakeApi({
      "PATCH /deals/2/move": () => new Promise((resolve) => (refuse = resolve)),
    });
    const { client, hook } = setup();
    act(() => hook.result.current.move(move));
    await waitFor(() => expect(sent(api, "PATCH")).toHaveLength(1));
    client.clear();
    // Whoever signs in next may have loaded their own by then.
    client.setQueryData<Deal[]>(keys.deals, []);
    await act(async () => refuse(new Response(null, { status: 401 })));
    await waitFor(() => expect(hook.result.current.failed).not.toBeNull());
    expect(client.getQueryData(keys.deals)).toEqual([]);
  });

  it("puts the card back with a message when the save fails, until dismissed", async () => {
    fakeApi({ "PATCH /deals/2/move": new Response(null, { status: 500 }) });
    const { client, hook } = setup();
    act(() => hook.result.current.move(move));
    await waitFor(() =>
      expect(hook.result.current.failed).toBe(
        "Bolt pilot couldn't be moved, so it's back where it was. Please try again.",
      ),
    );
    const card = client.getQueryData<Deal[]>(keys.deals)?.find((d) => d.id === 2);
    expect(card?.stage).toBe("new");
    act(() => hook.result.current.dismiss());
    expect(hook.result.current.failed).toBeNull();
  });
});
