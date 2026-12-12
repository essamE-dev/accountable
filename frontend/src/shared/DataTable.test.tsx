import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type Column, DataTable } from "./DataTable";

type Row = { id: number; name: string; city: string; value: number };

const rows: Row[] = [
  { id: 1, name: "Bolt Inc", city: "Leeds", value: 300 },
  { id: 2, name: "Acme Ltd", city: "York", value: 1000 },
  { id: 3, name: "Cog Co", city: "Leeds", value: 20 },
];

const columns: Column<Row>[] = [
  { id: "name", header: "Name", value: (r) => r.name },
  { id: "city", header: "City", value: (r) => r.city },
  { id: "value", header: "Value", value: (r) => r.value, align: "right" },
];

function names() {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);
}

function renderTable(extra: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  return render(
    <DataTable
      rows={rows}
      columns={columns}
      noun={["company", "companies"]}
      searchPlaceholder="Search companies"
      {...extra}
    />,
  );
}

describe("DataTable", () => {
  it("shows every row and a count", () => {
    renderTable();
    expect(names()).toEqual(["Bolt Inc", "Acme Ltd", "Cog Co"]);
    expect(screen.getByText("3 companies")).toBeInTheDocument();
  });

  it("search filters rows across text columns and the count updates", async () => {
    renderTable();
    await userEvent.type(screen.getByRole("searchbox", { name: "Search companies" }), "leeds");
    expect(names()).toEqual(["Bolt Inc", "Cog Co"]);
    expect(screen.getByText("2 companies")).toBeInTheDocument();
  });

  it("clicking a heading sorts, clicking again reverses, with an arrow", async () => {
    renderTable();
    const valueHeading = screen.getByRole("button", { name: /Value/ });
    await userEvent.click(valueHeading);
    expect(names()).toEqual(["Cog Co", "Bolt Inc", "Acme Ltd"]);
    expect(screen.getByRole("columnheader", { name: /Value/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await userEvent.click(valueHeading);
    expect(names()).toEqual(["Acme Ltd", "Bolt Inc", "Cog Co"]);
    expect(screen.getByRole("columnheader", { name: /Value/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    await userEvent.click(screen.getByRole("button", { name: /Name/ }));
    expect(names()).toEqual(["Acme Ltd", "Bolt Inc", "Cog Co"]);
  });

  it("an empty search shows the message and a clear button", async () => {
    renderTable();
    await userEvent.type(screen.getByRole("searchbox"), "xyz");
    expect(screen.getByText("No companies match 'xyz'")).toBeInTheDocument();
    expect(screen.getByText("0 companies")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear the search" }));
    expect(names()).toHaveLength(3);
  });

  it("clicking a row opens it, row actions don't", async () => {
    const onOpen = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    renderTable({ onOpen, onEdit, onDelete, rowLabel: (r: Row) => r.name });
    await userEvent.click(screen.getByText("Acme Ltd"));
    expect(onOpen).toHaveBeenCalledWith(rows[1]);
    await userEvent.click(screen.getByRole("button", { name: "Edit Cog Co" }));
    expect(onEdit).toHaveBeenCalledWith(rows[2]);
    await userEvent.click(screen.getByRole("button", { name: "Delete Cog Co" }));
    expect(onDelete).toHaveBeenCalledWith(rows[2]);
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
