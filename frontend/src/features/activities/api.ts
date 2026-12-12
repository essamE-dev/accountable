import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/shared/api/client";
import { useDeleteRecord, useSaveRecord } from "@/shared/api/mutations";
import type { TimelineEntry } from "@/shared/api/types";
import type { toActivityBody } from "./schema";

export const useSaveActivity = () =>
  useSaveRecord<ReturnType<typeof toActivityBody>, TimelineEntry>("/activities");
export const useDeleteActivity = () => useDeleteRecord("/activities");

/**
 * Ticks follow-ups done or not done. The tick shows straight away and goes
 * back if the save fails.
 */
export function useFollowUps() {
  const client = useQueryClient();
  const [pending, setPending] = useState<Record<number, boolean>>({});
  const mutation = useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) =>
      api.patch<TimelineEntry>(`/activities/${id}/follow-up`, { done }),
    onSettled: async (_data, _error, { id }) => {
      await client.invalidateQueries();
      setPending((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    },
  });
  return {
    isDone: (entry: TimelineEntry) => pending[entry.id] ?? entry.follow_up_done,
    setDone: (entry: TimelineEntry, done: boolean) => {
      setPending((current) => ({ ...current, [entry.id]: done }));
      mutation.mutate({ id: entry.id, done });
    },
    error: mutation.error,
  };
}
