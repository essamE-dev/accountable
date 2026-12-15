import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { TimelinePanel } from "@/features/activities/TimelinePanel";
import { DealList } from "@/features/deals/DealList";
import { DetailList, LinkedPanel, RecordLayout } from "@/shared/layout/RecordLayout";
import { PageState } from "@/shared/layout/PageState";
import { OrphanLabel, StatusBadge } from "@/shared/ui/Badges";
import { AddedBy } from "@/shared/ui/AddedBy";
import { DeleteFlow } from "@/shared/ui/DeleteFlow";
import { useContactPage } from "./api";
import { ContactFormDrawer } from "./ContactFormDrawer";

const BACK = { to: "/contacts", label: "All contacts" };

export function ContactPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const contact = useContactPage(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!contact.data) return <PageState error={contact.error} back={BACK} />;
  const c = contact.data;

  return (
    <RecordLayout
      title={c.name}
      kind="contact"
      back={BACK}
      onEdit={() => setEditing(true)}
      onDelete={() => setDeleting(true)}
      details={
        <>
          <DetailList
            items={[
              [
                "Organization",
                c.organization_id ? (
                  <Link to={`/organizations/${c.organization_id}`}>{c.organization_name}</Link>
                ) : (
                  <OrphanLabel>No organization</OrphanLabel>
                ),
              ],
              ["Job title", c.job_title],
              ["Email", <a href={`mailto:${c.email}`}>{c.email}</a>],
              ["Phone", c.phone ? <span className="mono">{c.phone}</span> : null],
              ["Status", <StatusBadge status={c.status} />],
            ]}
          />
          <AddedBy record={c} />
        </>
      }
    >
      <LinkedPanel title="Deals" count={c.deals.length}>
        <DealList deals={c.deals} />
      </LinkedPanel>
      <TimelinePanel entries={c.timeline} contactId={c.id} />
      {editing ? <ContactFormDrawer initial={c} onClose={() => setEditing(false)} /> : null}
      {deleting ? (
        <DeleteFlow
          request={{ kind: "contact", id: c.id, name: c.name }}
          onDone={() => navigate(BACK.to)}
          onCancel={() => setDeleting(false)}
        />
      ) : null}
    </RecordLayout>
  );
}
