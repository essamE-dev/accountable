import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { entry } from "@/test/fixtures";
import { Timeline } from "./Timeline";

const entries = [
  entry(1, { description: "Oldest note", type: "note", occurred_at: "2026-11-01T09:00:00" }),
  entry(2, {
    type: "stage_change",
    description: "Moved from Proposal to Negotiation",
    occurred_at: "2026-12-05T10:00:00",
    contact_id: null,
    contact_name: null,
    deal_id: 7,
    deal_name: "Multi-site licence",
    from_stage: "proposal",
    to_stage: "negotiation",
  }),
  entry(3, {
    description: "Newest call",
    occurred_at: "2026-12-08T14:30:00",
    deal_id: 7,
    deal_name: "Multi-site licence",
    follow_up_date: "2026-12-12",
  }),
];

function renderTimeline(props: Partial<Parameters<typeof Timeline>[0]> = {}) {
  const handlers = { onEdit: vi.fn(), onDelete: vi.fn(), onFollowUp: vi.fn() };
  render(
    <MemoryRouter>
      <Timeline entries={entries} {...handlers} {...props} />
    </MemoryRouter>,
  );
  return handlers;
}

describe("Timeline", () => {
  it("lists entries newest first with when they happened", () => {
    renderTimeline();
    const items = screen.getAllByRole("listitem");
    expect(items.map((i) => within(i).getByTestId("description").textContent)).toEqual([
      "Newest call",
      "Moved from Proposal to Negotiation",
      "Oldest note",
    ]);
    expect(items[0]).toHaveTextContent("8 Dec 2026, 14:30");
  });

  it("shows stage changes as a smaller line with no edit or delete", () => {
    renderTimeline();
    const stage = screen.getAllByRole("listitem")[1];
    expect(stage).toHaveClass("stage-line");
    expect(within(stage).queryByRole("button")).toBeNull();
    expect(
      within(screen.getAllByRole("listitem")[0]).getByRole("button", { name: "Edit activity" }),
    ).toBeInTheDocument();
  });

  it("links each entry to its contact and deal", () => {
    renderTimeline();
    const first = screen.getAllByRole("listitem")[0];
    expect(within(first).getByRole("link", { name: "Dana Whitfield" })).toHaveAttribute(
      "href",
      "/contacts/2",
    );
    expect(within(first).getByRole("link", { name: "Multi-site licence" })).toHaveAttribute(
      "href",
      "/deals/7",
    );
  });

  it("has a Done checkbox for follow-ups", async () => {
    const { onFollowUp } = renderTimeline();
    const box = screen.getByRole("checkbox", { name: "Done: follow up 12 Dec 2026" });
    expect(box).not.toBeChecked();
    await userEvent.click(box);
    expect(onFollowUp).toHaveBeenCalledWith(entries[2], true);
  });

  it("calls edit and delete with the entry", async () => {
    const { onEdit, onDelete } = renderTimeline();
    const first = screen.getAllByRole("listitem")[0];
    await userEvent.click(within(first).getByRole("button", { name: "Edit activity" }));
    await userEvent.click(within(first).getByRole("button", { name: "Delete activity" }));
    expect(onEdit).toHaveBeenCalledWith(entries[2]);
    expect(onDelete).toHaveBeenCalledWith(entries[2]);
  });

  it("says so when there is nothing yet", () => {
    renderTimeline({ entries: [] });
    expect(screen.getByText("No activity yet.")).toBeInTheDocument();
  });
});
