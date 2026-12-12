import { useOrganizationList } from "@/shared/api/lists";
import type { Organization } from "@/shared/api/types";
import { Drawer } from "@/shared/ui/Drawer";
import { useSaveOrganization } from "./api";
import { OrganizationForm } from "./OrganizationForm";

type Props = { initial?: Organization; onClose: () => void };

export function OrganizationFormDrawer({ initial, onClose }: Props) {
  const organizations = useOrganizationList();
  const save = useSaveOrganization();
  const industries = [
    ...new Set((organizations.data ?? []).map((o) => o.industry).filter((i): i is string => !!i)),
  ].sort();
  return (
    <Drawer title={initial ? "Edit organization" : "Add organization"} onClose={onClose}>
      <OrganizationForm
        initial={initial}
        industries={industries}
        onCancel={onClose}
        onSubmit={async (body) => {
          await save.mutateAsync({ id: initial?.id, body });
          onClose();
        }}
      />
    </Drawer>
  );
}
