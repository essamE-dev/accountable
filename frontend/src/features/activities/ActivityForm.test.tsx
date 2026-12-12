import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MESSAGES } from "@/shared/lib/messages";
import { contact, deal } from "@/test/fixtures";
import { ActivityForm } from "./ActivityForm";

const contacts = [
  contact(1, "Amara Mensah", 2, "Bolt Inc"),
  contact(2, "Dana Whitfield", 1, "Acme Ltd"),
  contact(3, "Sam Okafor", 1, "Acme Ltd"),
];
const deals = [
  deal(7, "Multi-site licence", { organization_id: 1 }),
  deal(8, "Other", { organization_id: 2 }),
];
const now = new Date(2026, 11, 9, 14, 30);

describe("ActivityForm", () => {
  it("on a deal, lists that deal's organization's contacts first", () => {
    render(
      <ActivityForm
        contacts={contacts}
        deals={deals}
        dealId={7}
        now={now}
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    const select = screen.getByLabelText("Contact");
    const groups = within(select).getAllByRole("group");
    expect(groups.map((g) => g.getAttribute("label"))).toEqual(["At Acme Ltd", "Everyone else"]);
    expect(
      within(groups[0])
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Dana Whitfield", "Sam Okafor"]);
    expect(
      within(groups[1])
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Amara Mensah (Bolt Inc)"]);
    expect(screen.getByLabelText("Deal")).toHaveValue("7");
  });

  it("defaults to now, has three type buttons, and sends the body", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ActivityForm
        contacts={contacts}
        deals={deals}
        contactId={2}
        now={now}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText("When")).toHaveValue("2026-12-09T14:30");
    expect(screen.getByRole("radio", { name: "Note" })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: "Call" }));
    await userEvent.type(screen.getByLabelText("Description"), "Intro call");
    await userEvent.type(screen.getByLabelText("Follow-up date (optional)"), "2026-12-12");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledWith({
      type: "call",
      description: "Intro call",
      occurred_at: "2026-12-09T14:30:00",
      contact_id: 2,
      deal_id: null,
      follow_up_date: "2026-12-12",
    });
  });

  it("asks for a description and a contact or deal", async () => {
    render(
      <ActivityForm
        contacts={contacts}
        deals={deals}
        now={now}
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByLabelText("Description")).toHaveAccessibleDescription(MESSAGES.description);
    expect(screen.getByLabelText("Contact")).toHaveAccessibleDescription(MESSAGES.contact_or_deal);
  });
});
