import { Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { type Column, DataTable } from "@/shared/DataTable";
import { useDealList } from "@/shared/api/lists";
import type { Deal } from "@/shared/api/types";
import { PageHeader } from "@/shared/layout/PageHeader";
import { STAGES } from "@/shared/lib/stages";
import { Button } from "@/shared/ui/Button";
import { type DeleteRequest, DeleteFlow } from "@/shared/ui/DeleteFlow";
import { DealFormDrawer } from "./DealFormDrawer";
import { CloseDate, ContactName, OrganizationName } from "./DealParts";
import { StageBadge } from "@/shared/ui/Badges";
import { Money } from "@/shared/ui/Money";

const stageOrder = (deal: Deal) => STAGES.findIndex((s) => s.key === deal.stage);

const columns: Column<Deal>[] = [
  {
    id: "name",
    header: "Name",
    value: (d) => d.name,
    cell: (d) => <span className="name">{d.name}</span>,
  },
  {
    id: "organization",
    header: "Organization",
    value: (d) => d.organization_name,
    cell: (d) => <OrganizationName deal={d} />,
  },
  {
    id: "contact",
    header: "Main contact",
    value: (d) => d.contact_name,
    cell: (d) => <ContactName deal={d} />,
  },
  {
    id: "stage",
    header: "Stage",
    value: stageOrder,
    searchable: false,
    cell: (d) => <StageBadge stage={d.stage} />,
  },
  {
    id: "value",
    header: "Value",
    value: (d) => d.value,
    align: "right",
    cell: (d) => <Money value={d.value} />,
  },
  {
    id: "probability",
    header: "Probability",
    value: (d) => d.probability,
    align: "right",
    cell: (d) => <span className="mono">{d.probability}%</span>,
  },
  {
    id: "close_date",
    header: "Close date",
    value: (d) => d.close_date,
    searchable: false,
    cell: (d) => <CloseDate deal={d} />,
  },
];

export function DealsPage() {
  const navigate = useNavigate();
  const deals = useDealList();
  const [editing, setEditing] = useState<Deal | "new" | null>(null);
  const [deleting, setDeleting] = useState<DeleteRequest | null>(null);

  return (
    <>
      <PageHeader
        title="Deals"
        actions={
          <Button icon={<Plus size={16} />} onClick={() => setEditing("new")}>
            Add deal
          </Button>
        }
      />
      {deals.isError ? <p className="form-error">{deals.error.message}</p> : null}
      {deals.data ? (
        <DataTable
          rows={deals.data}
          columns={columns}
          noun={["deal", "deals"]}
          searchPlaceholder="Search deals"
          rowLabel={(d) => d.name}
          onOpen={(d) => navigate(`/deals/${d.id}`)}
          onEdit={(d) => setEditing(d)}
          onDelete={(d) => setDeleting({ kind: "deal", id: d.id, name: d.name })}
        />
      ) : null}
      {editing ? (
        <DealFormDrawer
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
