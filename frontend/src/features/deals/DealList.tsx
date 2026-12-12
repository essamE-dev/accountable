import { Link } from "react-router";
import type { Deal } from "@/shared/api/types";
import { StageBadge } from "@/shared/ui/Badges";
import { Money } from "@/shared/ui/Money";
import { CloseDate } from "./DealParts";

/** A compact list of deals for record pages. */
export function DealList({ deals }: { deals: Deal[] }) {
  if (!deals.length) return <p className="empty-line">No deals yet.</p>;
  return (
    <ul className="linked">
      {deals.map((deal) => (
        <li key={deal.id}>
          <div className="linked-main">
            <Link to={`/deals/${deal.id}`} className="linked-name">
              {deal.name}
            </Link>
            <CloseDate deal={deal} />
          </div>
          <StageBadge stage={deal.stage} />
          <Money value={deal.value} short />
        </li>
      ))}
    </ul>
  );
}
