import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { keys } from "@/shared/api/keys";
import { useDeleteRecord, useSaveRecord } from "@/shared/api/mutations";
import type { Deal, DealPage } from "@/shared/api/types";
import type { toDealBody } from "./schema";

export function useDealPage(id: number) {
  return useQuery({ queryKey: keys.deal(id), queryFn: () => api.get<DealPage>(`/deals/${id}`) });
}

export const useSaveDeal = () => useSaveRecord<ReturnType<typeof toDealBody>, Deal>("/deals");
export const useDeleteDeal = () => useDeleteRecord("/deals");
