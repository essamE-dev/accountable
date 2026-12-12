import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDeleteDialog, deleteMessage } from "./ConfirmDeleteDialog";

describe("deleteMessage", () => {
  it("organization: contacts and deals are kept", () => {
    expect(
      deleteMessage({ kind: "organization", name: "Acme Ltd", impact: { contacts: 4, deals: 3 } }),
    ).toBe("Delete Acme Ltd? Its 4 contacts and 3 deals will be kept, with no organization.");
    expect(
      deleteMessage({ kind: "organization", name: "Acme Ltd", impact: { contacts: 1, deals: 0 } }),
    ).toBe("Delete Acme Ltd? Its 1 contact will be kept, with no organization.");
    expect(
      deleteMessage({ kind: "organization", name: "Acme Ltd", impact: { contacts: 0, deals: 0 } }),
    ).toBe("Delete Acme Ltd? It has no contacts or deals.");
  });

  it("contact: deals kept, contact-only activities deleted, shared ones kept", () => {
    expect(
      deleteMessage({
        kind: "contact",
        name: "Dana Whitfield",
        impact: { deals: 2, activities_deleted: 3, activities_kept: 1 },
      }),
    ).toBe(
      "Delete Dana Whitfield? Their 2 deals will be kept, with no main contact. " +
        "3 activities on this contact will be deleted. 1 activity also on a deal will be kept, without the contact.",
    );
    expect(
      deleteMessage({
        kind: "contact",
        name: "Sam",
        impact: { deals: 0, activities_deleted: 0, activities_kept: 0 },
      }),
    ).toBe("Delete Sam? Nothing else is linked to this contact.");
  });

  it("deal: stage changes and deal-only activities deleted, shared ones kept", () => {
    expect(
      deleteMessage({
        kind: "deal",
        name: "Multi-site licence",
        impact: { stage_changes: 2, activities_deleted: 1, activities_kept: 1 },
      }),
    ).toBe(
      "Delete Multi-site licence? Its 2 stage changes and 1 activity will be deleted. " +
        "1 activity also on a contact will be kept, without the deal.",
    );
  });

  it("activity", () => {
    expect(deleteMessage({ kind: "activity", name: "Intro call" })).toBe(
      "Delete this activity? This can't be undone.",
    );
  });
});

describe("ConfirmDeleteDialog", () => {
  it("asks first, then calls onConfirm", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDeleteDialog
        kind="organization"
        text={deleteMessage({
          kind: "organization",
          name: "Acme Ltd",
          impact: { contacts: 4, deals: 3 },
        })}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    const dialog = screen.getByRole("alertdialog", { name: "Delete organization" });
    expect(dialog).toHaveTextContent(
      "Its 4 contacts and 3 deals will be kept, with no organization.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Delete organization" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
