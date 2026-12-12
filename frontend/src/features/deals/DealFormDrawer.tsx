import { useContactList, useOrganizationList } from "@/shared/api/lists";
import type { Deal } from "@/shared/api/types";
import type { StageKey } from "@/shared/lib/stages";
import { Drawer } from "@/shared/ui/Drawer";
import { useSaveDeal } from "./api";
import { DealForm } from "./DealForm";

type Props = { initial?: Deal; stage?: StageKey; onClose: () => void };

export function DealFormDrawer({ initial, stage, onClose }: Props) {
  const organizations = useOrganizationList();
  const contacts = useContactList();
  const save = useSaveDeal();
  return (
    <Drawer title={initial ? "Edit deal" : "Add deal"} onClose={onClose}>
      {organizations.data && contacts.data ? (
        <DealForm
          initial={initial}
          stage={stage}
          organizations={organizations.data}
          contacts={contacts.data}
          onCancel={onClose}
          onSubmit={async (body) => {
            await save.mutateAsync({ id: initial?.id, body });
            onClose();
          }}
        />
      ) : (
        <p className="muted">Loading</p>
      )}
    </Drawer>
  );
}
