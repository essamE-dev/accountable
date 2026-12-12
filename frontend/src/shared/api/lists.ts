import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import type { Contact, Deal, Organization } from "./types";

/** Lists used by more than one feature (tables, form pickers, the board). */

export function useOrganizationList() {
  return useQuery({
    queryKey: keys.organizations,
    queryFn: () => api.get<Organization[]>("/organizations"),
  });
}

export function useContactList() {
  return useQuery({ queryKey: keys.contacts, queryFn: () => api.get<Contact[]>("/contacts") });
}

export function useDealList() {
  return useQuery({ queryKey: keys.deals, queryFn: () => api.get<Deal[]>("/deals") });
}

/** After any change, refresh everything: tables, record pages, the board and the dashboard. */
export function useRefreshAll() {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}
