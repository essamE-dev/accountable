import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { TimelinePanel } from "@/features/activities/TimelinePanel";
import { DetailList, RecordLayout } from "@/shared/layout/RecordLayout";
import { PageState } from "@/shared/layout/PageState";
import { StageBadge } from "@/shared/ui/Badges";
import { AddedBy } from "@/shared/ui/AddedBy";
import { DeleteFlow } from "@/shared/ui/DeleteFlow";
import { Money } from "@/shared/ui/Money";
import { OrphanLabel } from "@/shared/ui/Badges";
import { useDealPage } from "./api";
import { DealFormDrawer } from "./DealFormDrawer";
import { CloseDate } from "./DealParts";

const BACK = { to: "/deals", label: "All deals" };

export function DealPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const deal = useDealPage(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!deal.data) return <PageState error={deal.error} back={BACK} />;
  const d = deal.data;

  return (
    <RecordLayout
      title={d.name}
      kind="deal"
      back={BACK}
      onEdit={() => setEditing(true)}
      onDelete={() => setDeleting(true)}
      details={
        <>
          <DetailList
            items={[
              ["Stage", <StageBadge stage={d.stage} />],
              ["Value", <Money value={d.value} />],
              ["Probability", <span className="mono">{d.probability}%</span>],
              ["Expected revenue", <Money value={d.expected_value} />],
              ["Close date", <CloseDate deal={d} />],
              [
                "Organization",
                d.organization_id ? (
                  <Link to={`/organizations/${d.organization_id}`}>{d.organization_name}</Link>
                ) : (
                  <OrphanLabel>No organization</OrphanLabel>
                ),
              ],
              [
                "Main contact",
                d.contact_id ? (
                  <Link to={`/contacts/${d.contact_id}`}>{d.contact_name}</Link>
                ) : (
                  <OrphanLabel>No main contact</OrphanLabel>
                ),
              ],
            ]}
          />
          <AddedBy record={d} />
        </>
      }
    >
      <TimelinePanel entries={d.timeline} dealId={d.id} />
      {editing ? <DealFormDrawer initial={d} onClose={() => setEditing(false)} /> : null}
      {deleting ? (
        <DeleteFlow
          request={{ kind: "deal", id: d.id, name: d.name }}
          onDone={() => navigate(BACK.to)}
          onCancel={() => setDeleting(false)}
        />
      ) : null}
    </RecordLayout>
  );
}
