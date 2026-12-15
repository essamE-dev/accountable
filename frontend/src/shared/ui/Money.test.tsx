import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Money } from "./Money";

describe("Money", () => {
  it("shows the short figure with the full one on hover", async () => {
    render(<Money value={12500} short />);
    const figure = screen.getByText("£12.5k");
    expect(figure).toHaveAttribute("title", "£12,500");
    await userEvent.hover(figure);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("£12,500");
  });

  it("shows the full figure when not short, with no tooltip", () => {
    render(<Money value={12500} />);
    expect(screen.getByText("£12,500")).not.toHaveAttribute("title");
  });
});
