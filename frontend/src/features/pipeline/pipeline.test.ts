import { describe, expect, it } from "vitest";
import { deal } from "@/test/fixtures";
import {
  applyMove,
  boardTotals,
  columnTotals,
  groupByStage,
  matchesSearch,
  neighbours,
} from "./pipeline";

const deals = [
  deal(1, "Alpha", {
    stage: "new",
    value: 10000,
    probability: 10,
    expected_value: 1000,
    position: 1,
  }),
  deal(2, "Bravo", {
    stage: "new",
    value: 5000,
    probability: 10,
    expected_value: 500,
    position: 2,
    is_late: true,
  }),
  deal(3, "Charlie", {
    stage: "proposal",
    value: 20000,
    probability: 50,
    expected_value: 10000,
    position: 1,
  }),
  deal(4, "Delta", {
    stage: "won",
    value: 40000,
    probability: 100,
    expected_value: 40000,
    position: 1,
  }),
];

describe("totals", () => {
  it("adds up a column", () => {
    expect(columnTotals(deals, "new")).toEqual({ count: 2, value: 15000, expected: 1500 });
    expect(columnTotals(deals, "qualified")).toEqual({ count: 0, value: 0, expected: 0 });
  });

  it("adds up the open part of the board", () => {
    expect(boardTotals(deals)).toEqual({
      openDeals: 3,
      openValue: 35000,
      expected: 11500,
      late: 1,
    });
  });
});

describe("groupByStage", () => {
  it("lists card ids per column in position order", () => {
    const shuffled = [deals[1], deals[3], deals[0], deals[2]];
    expect(groupByStage(shuffled)).toEqual({
      new: [1, 2],
      qualified: [],
      proposal: [3],
      negotiation: [],
      won: [4],
      lost: [],
    });
  });
});

describe("neighbours", () => {
  it("names the cards just above and below the dropped one", () => {
    expect(neighbours([5, 1, 2], 1)).toEqual({ before_id: 5, after_id: 2 });
    expect(neighbours([1, 2], 1)).toEqual({ before_id: null, after_id: 2 });
    expect(neighbours([2, 1], 1)).toEqual({ before_id: 2, after_id: null });
    expect(neighbours([1], 1)).toEqual({ before_id: null, after_id: null });
  });
});

describe("applyMove (the optimistic update)", () => {
  it("moves a card to another column with the new stage's probability", () => {
    const moved = applyMove(deals, 2, "proposal", { before_id: 3, after_id: null });
    const bravo = moved.find((d) => d.id === 2)!;
    expect(bravo.stage).toBe("proposal");
    expect(bravo.probability).toBe(50);
    expect(bravo.expected_value).toBe(2500);
    expect(bravo.position).toBe(2);
    expect(columnTotals(moved, "new")).toEqual({ count: 1, value: 10000, expected: 1000 });
    expect(columnTotals(moved, "proposal")).toEqual({ count: 2, value: 25000, expected: 12500 });
  });

  it("puts a card between two others", () => {
    const moved = applyMove(deals, 4, "new", { before_id: 1, after_id: 2 });
    expect(moved.find((d) => d.id === 4)!.position).toBe(1.5);
    expect(groupByStage(moved).new).toEqual([1, 4, 2]);
  });

  it("keeps a hand-set probability when the card stays in its column", () => {
    const custom = deals.map((d) =>
      d.id === 1 ? { ...d, probability: 15, expected_value: 1500 } : d,
    );
    const moved = applyMove(custom, 1, "new", { before_id: 2, after_id: null });
    expect(moved.find((d) => d.id === 1)!.probability).toBe(15);
    expect(groupByStage(moved).new).toEqual([2, 1]);
  });

  it("clears the late flag when a card moves to Won or Lost", () => {
    const moved = applyMove(deals, 2, "won", { before_id: null, after_id: 4 });
    expect(moved.find((d) => d.id === 2)!.is_late).toBe(false);
    expect(boardTotals(moved).late).toBe(0);
  });

  it("leaves the original list alone, so a failed save can roll back to it", () => {
    const before = structuredClone(deals);
    applyMove(deals, 2, "won", { before_id: null, after_id: null });
    expect(deals).toEqual(before);
  });
});

describe("matchesSearch", () => {
  it("matches the deal or organization name, ignoring case", () => {
    expect(matchesSearch(deals[0], "alp")).toBe(true);
    expect(matchesSearch(deals[0], "acme")).toBe(true);
    expect(matchesSearch(deals[0], "zzz")).toBe(false);
    expect(matchesSearch(deals[0], "  ")).toBe(true);
  });
});
