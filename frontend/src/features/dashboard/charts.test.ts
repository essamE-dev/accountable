import { describe, expect, it } from "vitest";
import type { DashboardMonth } from "@/shared/api/types";
import { funnelRows, pipelineRows, revenueSeries, wonLostSeries } from "./charts";

const month = (m: string, label: string, fields: Partial<DashboardMonth> = {}): DashboardMonth => ({
  month: m,
  label,
  year: Number(m.slice(0, 4)),
  won_value: 0,
  won_count: 0,
  lost_count: 0,
  ...fields,
});

const months = [
  month("2026-11", "Nov", { won_value: 12500, won_count: 1, lost_count: 2 }),
  month("2026-12", "Dec", { won_value: 0, won_count: 0, lost_count: 0 }),
];

describe("revenueSeries", () => {
  it("gives one point per month with a full title for the tooltip", () => {
    expect(revenueSeries(months)).toEqual({
      empty: false,
      points: [
        { label: "Nov", title: "Nov 2026", value: 12500 },
        { label: "Dec", title: "Dec 2026", value: 0 },
      ],
    });
  });

  it("is empty when nothing was won in the 12 months", () => {
    expect(revenueSeries([month("2026-12", "Dec")]).empty).toBe(true);
    expect(revenueSeries([]).empty).toBe(true);
  });
});

describe("wonLostSeries", () => {
  it("gives won and lost counts per month", () => {
    expect(wonLostSeries(months).points[0]).toEqual({
      label: "Nov",
      title: "Nov 2026",
      won: 1,
      lost: 2,
    });
    expect(wonLostSeries(months).empty).toBe(false);
  });

  it("is empty when no deal closed", () => {
    expect(wonLostSeries([month("2026-12", "Dec")]).empty).toBe(true);
  });
});

describe("pipelineRows", () => {
  const stages = [
    { stage: "new" as const, count: 2, value: 40000, expected_value: 4000 },
    { stage: "proposal" as const, count: 1, value: 20000, expected_value: 10000 },
  ];

  it("sizes each bar against the biggest stage value", () => {
    const { rows, empty } = pipelineRows(stages);
    expect(empty).toBe(false);
    expect(rows[0]).toMatchObject({
      stage: "new",
      name: "New",
      count: 2,
      value: 40000,
      expected: 4000,
      valueWidth: 100,
      expectedWidth: 10,
    });
    expect(rows[1]).toMatchObject({ name: "Proposal", valueWidth: 50, expectedWidth: 25 });
  });

  it("is empty when there are no open deals", () => {
    expect(pipelineRows([{ stage: "new", count: 0, value: 0, expected_value: 0 }]).empty).toBe(
      true,
    );
  });
});

describe("funnelRows", () => {
  const funnel = [
    { stage: "new" as const, deals: 10, value: 100000 },
    { stage: "qualified" as const, deals: 8, value: 80000 },
    { stage: "won" as const, deals: 2, value: 30000 },
  ];

  it("narrows each bar by its share of the first stage and says how much moved on", () => {
    const { rows } = funnelRows(funnel);
    expect(rows.map((r) => r.width)).toEqual([100, 80, 30]);
    expect(rows.map((r) => r.movedOn)).toEqual([80, 38, null]);
    expect(rows[2]).toMatchObject({ name: "Won", deals: 2, value: 30000 });
  });

  it("keeps a sliver of bar for a stage with nothing in it", () => {
    const { rows } = funnelRows([...funnel.slice(0, 2), { stage: "won", deals: 0, value: 0 }]);
    expect(rows[2].width).toBeGreaterThan(0);
    expect(rows[1].movedOn).toBe(0);
  });

  it("is empty when no deals were created in the window", () => {
    expect(funnelRows([{ stage: "new", deals: 0, value: 0 }]).empty).toBe(true);
    expect(funnelRows([]).empty).toBe(true);
  });
});
