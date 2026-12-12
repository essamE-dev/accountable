import { Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { type Column, DataTable } from "@/shared/DataTable";
import { useOrganizationList } from "@/shared/api/lists";
import type { Organization } from "@/shared/api/types";
import { PageHeader } from "@/shared/layout/PageHeader";
import { Button } from "@/shared/ui/Button";
import { type DeleteRequest, DeleteFlow } from "@/shared/ui/DeleteFlow";
import { Money } from "@/shared/ui/Money";
import { OrganizationFormDrawer } from "./OrganizationFormDrawer";

const columns: Column<Organization>[] = [
  {
    id: "name",
    header: "Name",
    value: (o) => o.name,
    cell: (o) => <span className="name">{o.name}</span>,
  },
  { id: "industry", header: "Industry", value: (o) => o.industry },
  {
    id: "website",
    header: "Website",
    value: (o) => o.website,
    cell: (o) =>
      o.website ? (
        <a href={o.website} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
          {o.website}
        </a>
      ) : null,
  },
  {
    id: "contacts",
    header: "Contacts",
    value: (o) => o.contact_count,
    align: "right",
    cell: (o) => <span className="mono">{o.contact_count}</span>,
  },
  {
    id: "open_deals",
    header: "Open deals",
    value: (o) => o.open_deal_count,
    align: "right",
    cell: (o) => <span className="mono">{o.open_deal_count}</span>,
  },
  {
    id: "open_value",
    header: "Open value",
    value: (o) => o.open_value,
    align: "right",
    cell: (o) => <Money value={o.open_value} />,
  },
];

export function OrganizationsPage() {
  const navigate = useNavigate();
  const organizations = useOrganizationList();
  const [editing, setEditing] = useState<Organization | "new" | null>(null);
  const [deleting, setDeleting] = useState<DeleteRequest | null>(null);

  return (
    <>
      <PageHeader
        title="Organizations"
        actions={
          <Button icon={<Plus size={16} />} onClick={() => setEditing("new")}>
            Add organization
          </Button>
        }
      />
      {organizations.isError ? <p className="form-error">{organizations.error.message}</p> : null}
      {organizations.data ? (
        <DataTable
          rows={organizations.data}
          columns={columns}
          noun={["organization", "organizations"]}
          searchPlaceholder="Search organizations"
          rowLabel={(o) => o.name}
          onOpen={(o) => navigate(`/organizations/${o.id}`)}
          onEdit={(o) => setEditing(o)}
          onDelete={(o) => setDeleting({ kind: "organization", id: o.id, name: o.name })}
        />
      ) : null}
      {editing ? (
        <OrganizationFormDrawer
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
