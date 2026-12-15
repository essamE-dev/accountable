/**
 * TanStack Query keys for every feature in one place, so a change in one
 * feature can refresh another without the features importing each other.
 */
export const keys = {
  organizations: ["organizations"] as const,
  organization: (id: number) => ["organizations", id] as const,
  contacts: ["contacts"] as const,
  contact: (id: number) => ["contacts", id] as const,
  deals: ["deals"] as const,
  deal: (id: number) => ["deals", id] as const,
  deleteImpact: (type: string, id: number) => ["delete-impact", type, id] as const,
  dashboard: ["dashboard"] as const,
  search: (text: string) => ["search", text] as const,
};
