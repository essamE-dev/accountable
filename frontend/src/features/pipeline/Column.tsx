import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { Deal } from "@/shared/api/types";
import type { Stage } from "@/shared/lib/stages";
import { Money } from "@/shared/ui/Money";
import { DealCard } from "./DealCard";

type Props = {
  stage: Stage;
  cards: Deal[];
  totals: { count: number; value: number; expected: number };
  onAdd: () => void;
};

export const columnId = (stage: string) => `column:${stage}`;

export function Column({ stage, cards, totals, onAdd }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(stage.key) });
  return (
    <section
      className={stage.open ? "column" : "column closed"}
      aria-label={`${stage.name} column`}
    >
      <header className="column-head">
        <div className="column-top">
          <span className="pill" style={{ background: stage.fill, color: stage.ink }}>
            {stage.name}
          </span>
          <span className="column-count mono" aria-label={`${totals.count} deals`}>
            {totals.count}
          </span>
        </div>
        <div className="column-totals">
          <Money value={totals.value} className="column-value" />
          <span className="visually-hidden" data-testid="column-value">
            {totals.value}
          </span>
          {stage.open ? (
            <span className="column-exp">
              exp. <Money value={totals.expected} />
            </span>
          ) : null}
        </div>
      </header>
      <button type="button" className="add-card" onClick={onAdd}>
        <Plus size={14} aria-hidden="true" />
        Add deal
      </button>
      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className={isOver && !cards.length ? "column-cards over" : "column-cards"}
        >
          {cards.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      </SortableContext>
    </section>
  );
}
