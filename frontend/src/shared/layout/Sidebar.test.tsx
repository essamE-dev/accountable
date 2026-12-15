import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Sidebar } from "./Sidebar";

const renderSidebar = (local: boolean) =>
  render(
    <MemoryRouter initialEntries={["/contacts"]}>
      <Sidebar local={local} />
    </MemoryRouter>,
  );

describe("Sidebar", () => {
  it("lists the five sections and marks the current page", () => {
    renderSidebar(true);
    const names = screen.getAllByRole("link").map((a) => a.textContent);
    expect(names).toEqual(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });

  it("says where the data is in local mode only, and has no Dark mode switch (UI-29)", () => {
    const { unmount } = renderSidebar(true);
    expect(screen.getByText("Local data, saved on this computer")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    unmount();
    renderSidebar(false);
    expect(screen.queryByText(/Local data/)).not.toBeInTheDocument();
  });
});
