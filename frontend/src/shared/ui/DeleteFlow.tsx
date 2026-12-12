import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { keys } from "@/shared/api/keys";
import { ConfirmDeleteDialog, type DeleteTarget, deleteMessage } from "./ConfirmDeleteDialog";

export type DeleteRequest = { kind: DeleteTarget["kind"]; id: number; name: string };

const BASE: Record<DeleteTarget["kind"], string> = {
  organization: "/organizations",
  contact: "/contacts",
  deal: "/deals",
  activity: "/activities",
};

type Props = { request: DeleteRequest; onDone: () => void; onCancel: () => void };

/** Fetches what a delete will do, asks, then deletes (spec BR-10). */
export function DeleteFlow({ request, onDone, onCancel }: Props) {
  const client = useQueryClient();
  const base = BASE[request.kind];
  const needsImpact = request.kind !== "activity";
  const remove = useMutation({
    mutationFn: () => api.del(`${base}/${request.id}`),
    onSuccess: async () => {
      onDone();
      // Refresh everything except queries about the record that's now gone.
      const gone = (key: readonly unknown[]) =>
        key[0] === "delete-impact" || (key[0] === base.slice(1) && key[1] === request.id);
      client.removeQueries({ predicate: (query) => gone(query.queryKey) });
      await client.invalidateQueries({ predicate: (query) => !gone(query.queryKey) });
    },
  });
  // Once the delete starts, never ask again: on a record page, navigating away
  // is a transition, so this dialog re-renders after its cached answer is gone.
  const deleting = remove.isPending || remove.isSuccess;
  const impact = useQuery({
    queryKey: keys.deleteImpact(request.kind, request.id),
    queryFn: () => api.get<Record<string, number>>(`${base}/${request.id}/delete-impact`),
    enabled: needsImpact && !deleting,
    gcTime: 0,
  });

  if (needsImpact && !impact.data && !deleting) {
    if (impact.isError) {
      // Without the counts we can't say what the delete would do, so it can't go ahead.
      return (
        <ConfirmDeleteDialog
          kind={request.kind}
          text={`Delete ${request.name}?`}
          onConfirm={() => {}}
          onCancel={onCancel}
          busy
          error={impact.error.message}
        />
      );
    }
    return null;
  }
  if (needsImpact && !impact.data) return null;
  const target = { kind: request.kind, name: request.name, impact: impact.data } as DeleteTarget;
  return (
    <ConfirmDeleteDialog
      kind={target.kind}
      text={deleteMessage(target)}
      onConfirm={() => remove.mutate()}
      onCancel={onCancel}
      busy={remove.isPending}
      error={remove.error?.message ?? null}
    />
  );
}
