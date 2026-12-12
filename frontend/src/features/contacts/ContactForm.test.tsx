import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MESSAGES } from "@/shared/lib/messages";
import { contact, org } from "@/test/fixtures";
import { ContactForm } from "./ContactForm";

const organizations = [org(1, "Acme Ltd"), org(2, "Bolt Inc")];

describe("ContactForm", () => {
  it("shows errors next to each missing field", async () => {
    render(<ContactForm organizations={organizations} onSubmit={vi.fn()} onCancel={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(MESSAGES.name);
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(MESSAGES.email);
    expect(screen.getByLabelText("Organization")).toHaveAccessibleDescription(
      MESSAGES.organization_id,
    );
    expect(screen.getByLabelText("Status")).toHaveAccessibleDescription(MESSAGES.status);
  });

  it("asks for an organization when the contact has lost its own", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ContactForm
        initial={contact(5, "Dana Whitfield", null)}
        organizations={organizations}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText("Organization")).toHaveValue("");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByLabelText("Organization")).toHaveAccessibleDescription(
      MESSAGES.organization_id,
    );
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.selectOptions(screen.getByLabelText("Organization"), "Bolt Inc");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ organization_id: 2, status: "lead" }),
    );
  });
});
