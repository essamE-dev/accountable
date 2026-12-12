import type { Deal } from "@/shared/api/types";
import { STAGES, type StageKey, stageOf } from "@/shared/lib/stages";

export type Neighbours = { before_id: number | null; after_id: number | null };
export type Columns = Record<StageKey, number[]>;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function columnTotals(deals: Deal[], stage: StageKey) {
  const inStage = deals.filter((d) => d.stage === stage);
  return {
    count: inStage.length,
    value: round2(inStage.reduce((sum, d) => sum + d.value, 0)),
    expected: round2(inStage.reduce((sum, d) => sum + d.expected_value, 0)),
  };
}

export function boardTotals(deals: Deal[]) {
  const open = deals.filter((d) => stageOf(d.stage).open);
  return {
    openDeals: open.length,
    openValue: round2(open.reduce((sum, d) => sum + d.value, 0)),
    expected: round2(open.reduce((sum, d) => sum + d.expected_value, 0)),
    late: open.filter((d) => d.is_late).length,
  };
}

/** Card ids per column, top to bottom. */
export function groupByStage(deals: Deal[]): Columns {
  const columns = Object.fromEntries(STAGES.map((s) => [s.key, [] as number[]])) as Columns;
  const sorted = [...deals].sort((a, b) => a.position - b.position || a.id - b.id);
  for (const deal of sorted) columns[deal.stage].push(deal.id);
  return columns;
}

/** The cards just above and below a dropped card, from its column's order after the drop. */
export function neighbours(column: number[], dealId: number): Neighbours {
  const index = column.indexOf(dealId);
  return {
    before_id: index > 0 ? column[index - 1] : null,
    after_id: index >= 0 && index < column.length - 1 ? column[index + 1] : null,
  };
}

/**
 * The board after a move, worked out before the server replies. Mirrors the
 * backend: a new stage resets probability, a midpoint position between
 * neighbours, and closed deals are never late. Returns a new list.
 */
export function applyMove(
  deals: Deal[],
  dealId: number,
  stage: StageKey,
  near: Neighbours,
): Deal[] {
  const moving = deals.find((d) => d.id === dealId);
  if (!moving) return deals;
  const position = (id: number | null) => deals.find((d) => d.id === id)?.position ?? null;
  const above = position(near.before_id);
  const below = position(near.after_id);
  const columnPositions = deals
    .filter((d) => d.stage === stage && d.id !== dealId)
    .map((d) => d.position);
  let newPosition: number;
  if (above !== null && below !== null) newPosition = (above + below) / 2;
  else if (above !== null) newPosition = above + 1;
  else if (below !== null) newPosition = below - 1;
  else newPosition = columnPositions.length ? Math.max(...columnPositions) + 1 : 1;

  const changed = stage !== moving.stage;
  const probability = changed ? stageOf(stage).probability : moving.probability;
  const moved: Deal = {
    ...moving,
    stage,
    position: newPosition,
    probability,
    expected_value: round2((moving.value * probability) / 100),
    is_late: stageOf(stage).open ? moving.is_late : false,
  };
  return deals.map((d) => (d.id === dealId ? moved : d));
}

export function matchesSearch(deal: Deal, search: string): boolean {
  const text = search.trim().toLowerCase();
  if (!text) return true;
  return (
    deal.name.toLowerCase().includes(text) ||
    (deal.organization_name ?? "").toLowerCase().includes(text)
  );
}
