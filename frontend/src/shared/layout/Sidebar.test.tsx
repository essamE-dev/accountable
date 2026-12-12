import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Sidebar } from "./Sidebar";

describe("Sidebar", () => {
  it("lists the five sections and marks the current page", () => {
    render(
      <MemoryRouter initialEntries={["/contacts"]}>
        <Sidebar />
      </MemoryRouter>,
    );
    const names = screen.getAllByRole("link").map((a) => a.textContent);
    expect(names).toEqual(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });

  it("has the mode toggle below the five sections", () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    const sections = screen.getByRole("navigation", { name: "Sections" });
    const toggle = screen.getByRole("switch", { name: "Dark mode" });
    expect(sections).not.toContainElement(toggle);
    expect(
      sections.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
