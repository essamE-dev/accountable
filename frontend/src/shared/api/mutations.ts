import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";

/** Create (POST) or update (PUT) a record, then refresh every query. */
export function useSaveRecord<Body, Result>(base: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: Body }) =>
      id === undefined ? api.post<Result>(base, body) : api.put<Result>(`${base}/${id}`, body),
    onSuccess: () => client.invalidateQueries(),
  });
}

/** Delete a record, then refresh every query. */
export function useDeleteRecord(base: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.del(`${base}/${id}`),
    onSuccess: () => client.invalidateQueries(),
  });
}

export function fetchDeleteImpact<T>(base: string, id: number) {
  return api.get<T>(`${base}/${id}/delete-impact`);
}
