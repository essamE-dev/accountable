import { api } from "@/shared/api/client";
import type { Person } from "@/shared/api/types";

/** What the sign-in screen needs before anyone has signed in (spec API-11). */
export type SignInConfig =
  | { local: true; email: string; password: string }
  | { local: false; supabase_url: string; publishable_key: string };

export const fetchConfig = () => api.get<SignInConfig>("/config");
export const fetchMe = () => api.get<Person>("/me");
export const localSignIn = (email: string, password: string) =>
  api.post<{ token: string }>("/local-sign-in", { email, password });
