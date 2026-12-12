import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Clock } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import type { Deal } from "@/shared/api/types";
import { formatDate } from "@/shared/lib/dates";
import { stageOf } from "@/shared/lib/stages";
import { LateBadge, OrphanLabel } from "@/shared/ui/Badges";
import { Money } from "@/shared/ui/Money";

/** What a card shows (spec UI-9). Also used for the lifted card while dragging. */
export function CardBody({ deal }: { deal: Deal }) {
  return (
    <>
      <div className="card-name">{deal.name}</div>
      <div className="card-org">
        {deal.organization_name ?? <OrphanLabel>No organization</OrphanLabel>}
      </div>
      <div className="card-figures">
        <Money value={deal.value} className="card-value" />
        {stageOf(deal.stage).open ? <span className="card-meta">{deal.probability}%</span> : null}
      </div>
      <div className="card-meta card-date">
        <span className={deal.is_late ? "late-date" : undefined}>
          <Clock size={12} aria-hidden="true" /> {formatDate(deal.close_date)}
        </span>
        {deal.is_late ? <LateBadge /> : null}
      </div>
    </>
  );
}

export function DealCard({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
  });
  const style = { transform: CSS.Translate.toString(transform), transition };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter") navigate(`/deals/${deal.id}`);
    listeners?.onKeyDown?.(event);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? "card placeholder" : "card"}
      data-deal-id={deal.id}
      {...attributes}
      {...listeners}
      onKeyDown={onKeyDown}
      // The same role and tab stop dnd-kit gives it, written here so the linter can see them.
      role="button"
      tabIndex={0}
      aria-roledescription="deal card"
      aria-label={`${deal.name}, ${deal.organization_name ?? "no organization"}`}
      onClick={() => navigate(`/deals/${deal.id}`)}
    >
      <CardBody deal={deal} />
    </div>
  );
}
