import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { keys } from "@/shared/api/keys";
import { useDeleteRecord, useSaveRecord } from "@/shared/api/mutations";
import type { Contact, ContactPage } from "@/shared/api/types";
import type { toContactBody } from "./schema";

export function useContactPage(id: number) {
  return useQuery({
    queryKey: keys.contact(id),
    queryFn: () => api.get<ContactPage>(`/contacts/${id}`),
  });
}

export const useSaveContact = () =>
  useSaveRecord<ReturnType<typeof toContactBody>, Contact>("/contacts");
export const useDeleteContact = () => useDeleteRecord("/contacts");
