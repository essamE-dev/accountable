import { type Query, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/shared/api/client";
import { keys } from "@/shared/api/keys";
import type { Deal } from "@/shared/api/types";
import type { StageKey } from "@/shared/lib/stages";
import { type Neighbours, applyMove } from "./pipeline";

type LoadedDeals = Query<Deal[]> | undefined;
type Move = { dealId: number; stage: StageKey; near: Neighbours };

/**
 * Moves a card. The board and its totals change at once (an optimistic update)
 * and go back, with a message, if the save fails (spec BR-8).
 */
export function useMoveDeal() {
  const client = useQueryClient();
  const loadedDeals = (): LoadedDeals => client.getQueryCache().find({ queryKey: keys.deals });
  const [failed, setFailed] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: ({
      dealId,
      stage,
      near,
    }: Move & { previous: Deal[] | undefined; loaded: LoadedDeals }) =>
      api.patch<Deal>(`/deals/${dealId}/move`, { stage, ...near }),
    onError: (_error, { previous, loaded, dealId }) => {
      // Signing out clears what was loaded, and these deals mustn't come back after it (UI-21).
      if (previous && loaded === loadedDeals()) client.setQueryData(keys.deals, previous);
      const name = previous?.find((d) => d.id === dealId)?.name ?? "The deal";
      setFailed(`${name} couldn't be moved, so it's back where it was. Please try again.`);
    },
    onSettled: () => client.invalidateQueries(),
  });

  const move = ({ dealId, stage, near }: Move) => {
    void client.cancelQueries({ queryKey: keys.deals });
    const previous = client.getQueryData<Deal[]>(keys.deals);
    if (previous) client.setQueryData(keys.deals, applyMove(previous, dealId, stage, near));
    setFailed(null);
    mutation.mutate({ dealId, stage, near, previous, loaded: loadedDeals() });
  };

  return { move, failed, dismiss: () => setFailed(null) };
}
