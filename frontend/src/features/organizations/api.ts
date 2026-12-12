import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { keys } from "@/shared/api/keys";
import { useDeleteRecord, useSaveRecord } from "@/shared/api/mutations";
import type { Organization, OrganizationPage } from "@/shared/api/types";
import type { toOrganizationBody } from "./schema";

export function useOrganizationPage(id: number) {
  return useQuery({
    queryKey: keys.organization(id),
    queryFn: () => api.get<OrganizationPage>(`/organizations/${id}`),
  });
}

export const useSaveOrganization = () =>
  useSaveRecord<ReturnType<typeof toOrganizationBody>, Organization>("/organizations");
export const useDeleteOrganization = () => useDeleteRecord("/organizations");
