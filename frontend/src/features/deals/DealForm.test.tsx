import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MESSAGES } from "@/shared/lib/messages";
import { contact, deal, org } from "@/test/fixtures";
import { DealForm } from "./DealForm";

const organizations = [org(1, "Acme Ltd"), org(2, "Bolt Inc")];
const contacts = [
  contact(1, "Dana Whitfield", 1),
  contact(2, "Sam Okafor", 1),
  contact(3, "Priya Raman", 2),
];

function optionNames(label: string) {
  return within(screen.getByLabelText(label))
    .getAllByRole("option")
    .map((o) => o.textContent)
    .filter((t) => t && !t.startsWith("Pick"));
}

describe("DealForm", () => {
  it("fills in probability when the stage changes and lets it be typed over", async () => {
    render(
      <DealForm
        organizations={organizations}
        contacts={contacts}
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText("Probability")).toHaveValue(10);
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "Proposal");
    expect(screen.getByLabelText("Probability")).toHaveValue(50);
    await userEvent.clear(screen.getByLabelText("Probability"));
    await userEvent.type(screen.getByLabelText("Probability"), "60");
    expect(screen.getByLabelText("Probability")).toHaveValue(60);
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "Negotiation");
    expect(screen.getByLabelText("Probability")).toHaveValue(75);
  });

  it("starts at the stage it was opened with", () => {
    render(
      <DealForm
        organizations={organizations}
        contacts={contacts}
        stage="negotiation"
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText("Stage")).toHaveValue("negotiation");
    expect(screen.getByLabelText("Probability")).toHaveValue(75);
  });

  it("offers only the chosen organization's contacts", async () => {
    render(
      <DealForm
        organizations={organizations}
        contacts={contacts}
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText("Main contact")).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText("Organization"), "Acme Ltd");
    expect(optionNames("Main contact")).toEqual(["Dana Whitfield", "Sam Okafor"]);
    await userEvent.selectOptions(screen.getByLabelText("Main contact"), "Sam Okafor");
    await userEvent.selectOptions(screen.getByLabelText("Organization"), "Bolt Inc");
    expect(optionNames("Main contact")).toEqual(["Priya Raman"]);
    expect(screen.getByLabelText("Main contact")).toHaveValue("");
  });

  it("asks an orphaned deal for an organization and a main contact", async () => {
    const onSubmit = vi.fn();
    const orphan = deal(9, "Lost link", {
      organization_id: null,
      organization_name: null,
      contact_id: null,
      contact_name: null,
    });
    render(
      <DealForm
        initial={orphan}
        organizations={organizations}
        contacts={contacts}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText("Organization")).toHaveValue("");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByLabelText("Organization")).toHaveAccessibleDescription(
      MESSAGES.organization_id,
    );
    expect(screen.getByLabelText("Main contact")).toHaveAccessibleDescription(MESSAGES.contact_id);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows the value error next to the value field", async () => {
    render(
      <DealForm
        organizations={organizations}
        contacts={contacts}
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    await userEvent.type(screen.getByLabelText("Value ($)"), "-5");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByLabelText("Value ($)")).toHaveAccessibleDescription(MESSAGES.value);
  });

  it("sends a full deal", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <DealForm
        organizations={organizations}
        contacts={contacts}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    await userEvent.type(screen.getByLabelText("Name"), "Licence");
    await userEvent.selectOptions(screen.getByLabelText("Organization"), "Bolt Inc");
    await userEvent.selectOptions(screen.getByLabelText("Main contact"), "Priya Raman");
    await userEvent.type(screen.getByLabelText("Value ($)"), "12,500");
    await userEvent.type(screen.getByLabelText("Close date"), "2027-01-31");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Licence",
      organization_id: 2,
      contact_id: 3,
      stage: "new",
      value: 12500,
      probability: 10,
      probability_typed: false,
      close_date: "2027-01-31",
    });
  });

  it("keeps a probability typed after a stage change, even when it equals the old one", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const qualified = deal(5, "Renewal", { stage: "qualified", probability: 25 });
    render(
      <DealForm
        initial={qualified}
        organizations={organizations}
        contacts={contacts}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "Proposal");
    await userEvent.clear(screen.getByLabelText("Probability"));
    await userEvent.type(screen.getByLabelText("Probability"), "25");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ stage: "proposal", probability: 25, probability_typed: true }),
    );
  });

  it("does not mark the probability as typed when only the stage changes", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const qualified = deal(5, "Renewal", { stage: "qualified", probability: 25 });
    render(
      <DealForm
        initial={qualified}
        organizations={organizations}
        contacts={contacts}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "Proposal");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ probability: 50, probability_typed: false }),
    );
  });
});
