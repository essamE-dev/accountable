import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { keys } from "@/shared/api/keys";

/** The detail is empty for an organization with no industry. */
export type SearchResult = { id: number; name: string; detail: string | null };
export type SearchGroup = { total: number; results: SearchResult[] };
export type SearchResults = {
  organizations: SearchGroup;
  contacts: SearchGroup;
  deals: SearchGroup;
};

/** Each text has its own results, so a late answer can't show under different text (UI-28). */
export function useSearch(text: string) {
  return useQuery({
    queryKey: keys.search(text),
    queryFn: () => api.get<SearchResults>(`/search?q=${encodeURIComponent(text)}`),
    enabled: text !== "",
  });
}
