import { useContactList, useDealList } from "@/shared/api/lists";
import type { TimelineEntry } from "@/shared/api/types";
import { Drawer } from "@/shared/ui/Drawer";
import { ActivityForm } from "./ActivityForm";
import { useSaveActivity } from "./api";

type Props = { initial?: TimelineEntry; contactId?: number; dealId?: number; onClose: () => void };

export function ActivityFormDrawer({ initial, contactId, dealId, onClose }: Props) {
  const contacts = useContactList();
  const deals = useDealList();
  const save = useSaveActivity();
  return (
    <Drawer title={initial ? "Edit activity" : "Log activity"} onClose={onClose}>
      {contacts.data && deals.data ? (
        <ActivityForm
          initial={initial}
          contactId={contactId}
          dealId={dealId}
          contacts={contacts.data}
          deals={deals.data}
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
