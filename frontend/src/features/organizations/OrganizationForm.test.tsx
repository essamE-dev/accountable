import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/client";
import { MESSAGES } from "@/shared/lib/messages";
import { OrganizationForm } from "./OrganizationForm";

describe("OrganizationForm", () => {
  it("shows the error next to the name field and does not submit", async () => {
    const onSubmit = vi.fn();
    render(<OrganizationForm industries={[]} onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(MESSAGES.name);
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("suggests industries already used", () => {
    render(
      <OrganizationForm
        industries={["Retail", "Software"]}
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    const input = screen.getByLabelText("Industry");
    const list = document.getElementById(input.getAttribute("list")!)!;
    expect([...list.querySelectorAll("option")].map((o) => o.value)).toEqual([
      "Retail",
      "Software",
    ]);
  });

  it("sends the body and shows the backend's field messages", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError(422, "x", { website: MESSAGES.website }));
    render(<OrganizationForm industries={[]} onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.type(screen.getByLabelText("Name"), "Acme Ltd");
    await userEvent.type(screen.getByLabelText("Website"), "acme.com");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Acme Ltd",
      website: "acme.com",
      industry: null,
      notes: null,
    });
    expect(await screen.findByText(MESSAGES.website)).toBeInTheDocument();
    expect(screen.getByLabelText("Website")).toHaveAccessibleDescription(MESSAGES.website);
  });
});
