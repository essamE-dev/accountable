import {
  type Announcements,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  type UniqueIdentifier,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useEffect, useRef, useState } from "react";
import type { Deal } from "@/shared/api/types";
import { STAGES, type StageKey, stageOf } from "@/shared/lib/stages";
import { Column } from "./Column";
import { CardBody } from "./DealCard";
import {
  type Columns,
  type Neighbours,
  columnTotals,
  groupByStage,
  matchesSearch,
  neighbours,
} from "./pipeline";

type Props = {
  deals: Deal[];
  search: string;
  onMove: (move: { dealId: number; stage: StageKey; near: Neighbours }) => void;
  onAdd: (stage: StageKey) => void;
};

/**
 * With a mouse, go by what is under the pointer, preferring a card to its
 * column. With the keyboard there is no pointer, so use closest corners.
 * Going by the lifted card's corners alone makes it flip between Won and Lost,
 * because the card keeps its wider open-column width.
 */
const collisions: CollisionDetection = (args) => {
  const under = pointerWithin(args);
  if (under.length) {
    const cards = under.filter((c) => !String(c.id).startsWith("column:"));
    return cards.length ? cards : under;
  }
  return closestCorners(args);
};

function containerOf(columns: Columns, id: UniqueIdentifier): StageKey | null {
  if (typeof id === "string" && id.startsWith("column:")) return id.slice(7) as StageKey;
  return (
    (Object.keys(columns) as StageKey[]).find((stage) => columns[stage].includes(Number(id))) ??
    null
  );
}

export function Board({ deals, search, onMove, onAdd }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );
  // While dragging, the board shows the card in its new place before the drop.
  const [dragColumns, setDragColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const columns = dragColumns ?? groupByStage(deals);
  // After a card jumps column, wait for the layout to settle before letting it jump again.
  const justMoved = useRef(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => (justMoved.current = false));
    return () => cancelAnimationFrame(frame);
  }, [dragColumns]);
  const byId = new Map(deals.map((d) => [d.id, d]));
  const active = activeId === null ? undefined : byId.get(activeId);

  const nameOf = (id: UniqueIdentifier) => byId.get(Number(id))?.name ?? "The deal";
  const stageName = (id: UniqueIdentifier | undefined) => {
    const stage = id === undefined ? null : containerOf(dragColumns ?? columns, id);
    return stage ? stageOf(stage).name : "nowhere";
  };
  const announcements: Announcements = {
    onDragStart: ({ active: a }) => `Picked up ${nameOf(a.id)}.`,
    onDragOver: ({ active: a, over }) => `${nameOf(a.id)} is over ${stageName(over?.id)}.`,
    onDragEnd: ({ active: a, over }) => `${nameOf(a.id)} dropped in ${stageName(over?.id)}.`,
    onDragCancel: ({ active: a }) => `Moving ${nameOf(a.id)} was cancelled.`,
  };

  const onDragStart = ({ active: a }: DragStartEvent) => {
    setActiveId(Number(a.id));
    setDragColumns(groupByStage(deals));
  };

  const onDragOver = ({ active: a, over }: DragOverEvent) => {
    if (!over || !dragColumns) return;
    const from = containerOf(dragColumns, a.id);
    const to = containerOf(dragColumns, over.id);
    if (!from || !to || from === to || justMoved.current) return;
    justMoved.current = true;
    setDragColumns((current) => {
      if (!current) return current;
      const id = Number(a.id);
      const target = current[to];
      const overIndex = target.indexOf(Number(over.id));
      const index = overIndex >= 0 ? overIndex : target.length;
      return {
        ...current,
        [from]: current[from].filter((x) => x !== id),
        [to]: [...target.slice(0, index), id, ...target.slice(index)],
      };
    });
  };

  const finish = () => {
    setActiveId(null);
    setDragColumns(null);
  };

  const onDragEnd = ({ active: a, over }: DragEndEvent) => {
    const id = Number(a.id);
    const original = byId.get(id);
    if (!over || !dragColumns || !original) return finish();
    const stage = containerOf(dragColumns, a.id);
    if (!stage) return finish();
    let column = dragColumns[stage];
    const overIndex = column.indexOf(Number(over.id));
    const fromIndex = column.indexOf(id);
    if (overIndex >= 0 && overIndex !== fromIndex) column = arrayMove(column, fromIndex, overIndex);
    const near = neighbours(column, id);
    const before = neighbours(groupByStage(deals)[original.stage], id);
    const unchanged =
      stage === original.stage &&
      near.before_id === before.before_id &&
      near.after_id === before.after_id;
    if (!unchanged) onMove({ dealId: id, stage, near });
    finish();
  };

  const open = STAGES.filter((s) => s.open);
  const closed = STAGES.filter((s) => !s.open);
  const column = (key: StageKey) => {
    const cards = columns[key]
      .map((id) => byId.get(id))
      .filter((d): d is Deal => d !== undefined && (d.id === activeId || matchesSearch(d, search)));
    return (
      <Column
        key={key}
        stage={stageOf(key)}
        cards={cards}
        totals={columnTotals(deals, key)}
        onAdd={() => onAdd(key)}
      />
    );
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Press Space to pick up a card, use the arrow keys to move it, and Space again to drop it. Press Escape to cancel.",
        },
      }}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={finish}
    >
      <div className="board">
        {open.map((s) => column(s.key))}
        <div className="board-gap" aria-hidden="true" />
        {closed.map((s) => column(s.key))}
      </div>
      <DragOverlay>
        {active ? (
          // The tilt sits on an inner element: dnd-kit measures the outer one,
          // and a rotated box would throw off keyboard moves.
          <div>
            <div className="card dragging">
              <CardBody deal={active} />
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
