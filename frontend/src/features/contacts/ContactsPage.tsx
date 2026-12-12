import { Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { type Column, DataTable } from "@/shared/DataTable";
import { useContactList } from "@/shared/api/lists";
import type { Contact } from "@/shared/api/types";
import { PageHeader } from "@/shared/layout/PageHeader";
import { STATUSES, type StatusKey, statusOf } from "@/shared/lib/stages";
import { OrphanLabel, StatusBadge } from "@/shared/ui/Badges";
import { Button } from "@/shared/ui/Button";
import { type DeleteRequest, DeleteFlow } from "@/shared/ui/DeleteFlow";
import { ContactFormDrawer } from "./ContactFormDrawer";

const columns: Column<Contact>[] = [
  {
    id: "name",
    header: "Name",
    value: (c) => c.name,
    cell: (c) => <span className="name">{c.name}</span>,
  },
  {
    id: "organization",
    header: "Organization",
    value: (c) => c.organization_name,
    cell: (c) => c.organization_name ?? <OrphanLabel>No organization</OrphanLabel>,
  },
  { id: "job_title", header: "Job title", value: (c) => c.job_title },
  { id: "email", header: "Email", value: (c) => c.email },
  {
    id: "phone",
    header: "Phone",
    value: (c) => c.phone,
    cell: (c) => <span className="mono">{c.phone}</span>,
  },
  {
    id: "status",
    header: "Status",
    value: (c) => statusOf(c.status).name,
    cell: (c) => <StatusBadge status={c.status} />,
  },
];

export function ContactsPage() {
  const navigate = useNavigate();
  const contacts = useContactList();
  const [status, setStatus] = useState<StatusKey | "all">("all");
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const [deleting, setDeleting] = useState<DeleteRequest | null>(null);
  const all = contacts.data ?? [];
  const rows = status === "all" ? all : all.filter((c) => c.status === status);

  const chips = [
    { key: "all" as const, label: "All", count: all.length },
    ...STATUSES.map((s) => ({
      key: s.key,
      label: s.plural,
      count: all.filter((c) => c.status === s.key).length,
    })),
  ];

  return (
    <>
      <PageHeader
        title="Contacts"
        actions={
          <Button icon={<Plus size={16} />} onClick={() => setEditing("new")}>
            Add contact
          </Button>
        }
      />
      <div className="chips page-chips" role="group" aria-label="Filter by status">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="chip"
            aria-pressed={status === chip.key}
            onClick={() => setStatus(chip.key)}
          >
            {chip.label} <span className="mono">{chip.count}</span>
          </button>
        ))}
      </div>
      {contacts.isError ? <p className="form-error">{contacts.error.message}</p> : null}
      {contacts.data ? (
        <DataTable
          rows={rows}
          columns={columns}
          noun={["contact", "contacts"]}
          searchPlaceholder="Search contacts"
          rowLabel={(c) => c.name}
          onOpen={(c) => navigate(`/contacts/${c.id}`)}
          onEdit={(c) => setEditing(c)}
          onDelete={(c) => setDeleting({ kind: "contact", id: c.id, name: c.name })}
        />
      ) : null}
      {editing ? (
        <ContactFormDrawer
          initial={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <DeleteFlow
          request={deleting}
          onDone={() => setDeleting(null)}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
