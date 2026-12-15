import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { TimelinePanel } from "@/features/activities/TimelinePanel";
import { DealList } from "@/features/deals/DealList";
import { DetailList, LinkedPanel, RecordLayout } from "@/shared/layout/RecordLayout";
import { PageState } from "@/shared/layout/PageState";
import { StatusBadge } from "@/shared/ui/Badges";
import { AddedBy } from "@/shared/ui/AddedBy";
import { DeleteFlow } from "@/shared/ui/DeleteFlow";
import { Money } from "@/shared/ui/Money";
import { useOrganizationPage } from "./api";
import { OrganizationFormDrawer } from "./OrganizationFormDrawer";

const BACK = { to: "/organizations", label: "All organizations" };

export function OrganizationPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const organization = useOrganizationPage(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!organization.data) return <PageState error={organization.error} back={BACK} />;
  const o = organization.data;

  return (
    <RecordLayout
      title={o.name}
      kind="organization"
      back={BACK}
      onEdit={() => setEditing(true)}
      onDelete={() => setDeleting(true)}
      details={
        <>
          <DetailList
            items={[
              [
                "Website",
                o.website ? (
                  <a href={o.website} target="_blank" rel="noreferrer">
                    {o.website}
                  </a>
                ) : null,
              ],
              ["Industry", o.industry],
              ["Open deals", <span className="mono">{o.open_deal_count}</span>],
              ["Open value", <Money value={o.open_value} />],
              ["Notes", o.notes ? <span className="notes">{o.notes}</span> : null],
            ]}
          />
          <AddedBy record={o} />
        </>
      }
    >
      <div className="record-pair">
        <LinkedPanel title="Contacts" count={o.contacts.length}>
          {o.contacts.length ? (
            <ul className="linked">
              {o.contacts.map((c) => (
                <li key={c.id}>
                  <div className="linked-main">
                    <Link to={`/contacts/${c.id}`} className="linked-name">
                      {c.name}
                    </Link>
                    <span className="muted">{c.job_title}</span>
                  </div>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-line">No contacts yet.</p>
          )}
        </LinkedPanel>
        <LinkedPanel title="Deals" count={o.deals.length}>
          <DealList deals={o.deals} />
        </LinkedPanel>
      </div>
      <TimelinePanel entries={o.timeline} canLog={false} />
      {editing ? <OrganizationFormDrawer initial={o} onClose={() => setEditing(false)} /> : null}
      {deleting ? (
        <DeleteFlow
          request={{ kind: "organization", id: o.id, name: o.name }}
          onDone={() => navigate(BACK.to)}
          onCancel={() => setDeleting(false)}
        />
      ) : null}
    </RecordLayout>
  );
}
