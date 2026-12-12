import type { Dashboard, DashboardMonth } from "@/shared/api/types";
import { stageOf } from "@/shared/lib/stages";

/** Shapes the dashboard response into what each chart draws. No date or money rules live here. */

const title = (m: DashboardMonth) => `${m.label} ${m.year}`;
const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export function revenueSeries(months: DashboardMonth[]) {
  return {
    empty: !months.some((m) => m.won_value > 0),
    points: months.map((m) => ({ label: m.label, title: title(m), value: m.won_value })),
  };
}

export function wonLostSeries(months: DashboardMonth[]) {
  return {
    empty: !months.some((m) => m.won_count + m.lost_count > 0),
    points: months.map((m) => ({
      label: m.label,
      title: title(m),
      won: m.won_count,
      lost: m.lost_count,
    })),
  };
}

export function pipelineRows(stages: Dashboard["pipeline_by_stage"]) {
  const biggest = Math.max(0, ...stages.map((s) => s.value));
  return {
    empty: !stages.some((s) => s.count > 0),
    rows: stages.map((s) => ({
      stage: s.stage,
      name: stageOf(s.stage).name,
      count: s.count,
      value: s.value,
      expected: s.expected_value,
      valueWidth: percent(s.value, biggest),
      expectedWidth: percent(s.expected_value, biggest),
    })),
  };
}

const MIN_FUNNEL_WIDTH = 12;

export function funnelRows(funnel: Dashboard["funnel"]) {
  const first = funnel[0]?.value ?? 0;
  return {
    empty: !funnel.some((f) => f.deals > 0),
    rows: funnel.map((f, i) => {
      const next = funnel[i + 1];
      return {
        stage: f.stage,
        name: stageOf(f.stage).name,
        deals: f.deals,
        value: f.value,
        width: Math.max(MIN_FUNNEL_WIDTH, percent(f.value, first)),
        movedOn: next ? percent(next.value, f.value) : null,
      };
    }),
  };
}
