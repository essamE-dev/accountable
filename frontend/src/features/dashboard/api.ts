import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { keys } from "@/shared/api/keys";
import type { Dashboard } from "@/shared/api/types";

/** Every figure on the dashboard. Saves anywhere invalidate it, so it is fresh on return. */
export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: () => api.get<Dashboard>("/dashboard") });
