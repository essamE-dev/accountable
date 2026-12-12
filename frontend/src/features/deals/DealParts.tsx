import type { Deal } from "@/shared/api/types";
import { formatDate } from "@/shared/lib/dates";
import { LateBadge, OrphanLabel } from "@/shared/ui/Badges";

/** Close date, in dark Raspberry with a Late badge when the deal is late (spec BR-3). */
export function CloseDate({ deal }: { deal: Pick<Deal, "close_date" | "is_late"> }) {
  return (
    <span className="close-date">
      <span className={deal.is_late ? "mono late-date" : "mono"}>
        {formatDate(deal.close_date)}
      </span>
      {deal.is_late ? <LateBadge /> : null}
    </span>
  );
}

export function OrganizationName({ deal }: { deal: Pick<Deal, "organization_name"> }) {
  return deal.organization_name ? (
    <>{deal.organization_name}</>
  ) : (
    <OrphanLabel>No organization</OrphanLabel>
  );
}

export function ContactName({ deal }: { deal: Pick<Deal, "contact_name"> }) {
  return deal.contact_name ? <>{deal.contact_name}</> : <OrphanLabel>No main contact</OrphanLabel>;
}
