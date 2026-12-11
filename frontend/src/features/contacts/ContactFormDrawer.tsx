import { useOrganizationList } from "@/shared/api/lists";
import type { Contact } from "@/shared/api/types";
import { Drawer } from "@/shared/ui/Drawer";
import { useSaveContact } from "./api";
import { ContactForm } from "./ContactForm";

type Props = { initial?: Contact; onClose: () => void };

export function ContactFormDrawer({ initial, onClose }: Props) {
  const organizations = useOrganizationList();
  const save = useSaveContact();
  return (
    <Drawer title={initial ? "Edit contact" : "Add contact"} onClose={onClose}>
      {organizations.data ? (
        <ContactForm
          initial={initial}
          organizations={organizations.data}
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
