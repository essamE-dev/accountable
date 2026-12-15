import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AddedBy } from "./AddedBy";

const record = {
  created_at: "2026-12-09T09:15:00",
  created_by: "Maya Torres",
  updated_at: "2026-12-12T14:30:00",
  updated_by: "Sam Okafor",
};
const lines = (changes: Partial<typeof record> | Record<string, null> = {}) => {
  const { container } = render(<AddedBy record={{ ...record, ...changes }} />);
  return [...container.querySelectorAll("p")].map((line) => line.textContent);
};

describe("AddedBy (UI-22)", () => {
  it("says who added the record and who last changed it, and when", () => {
    expect(lines()).toEqual([
      "Added by Maya Torres, 9 Dec 2026",
      "Last changed by Sam Okafor, 12 Dec 2026, 14:30",
    ]);
  });

  it("says Not recorded on records from before sign-in", () => {
    expect(lines({ created_by: null, updated_by: null })).toEqual([
      "Added by: Not recorded",
      "Last changed by: Not recorded",
    ]);
  });

  it("names whoever changed an old record since", () => {
    expect(lines({ created_by: null })).toEqual([
      "Added by: Not recorded",
      "Last changed by Sam Okafor, 12 Dec 2026, 14:30",
    ]);
  });
});
