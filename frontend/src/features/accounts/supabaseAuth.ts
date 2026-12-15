import { AuthClient, isAuthApiError, isAuthRetryableFetchError } from "@supabase/auth-js";
import { ApiError } from "@/shared/api/client";
import { type Auth, OUT_OF_REACH, REFUSED, SignInEnded } from "./auth";

const STORAGE_KEY = "accountable-sign-in";
const TOO_MANY_REQUESTS = 429;
const SERVER_ERROR = 500;

/** Supabase answered, and the answer was no. */
const wasRefused = (error: unknown) =>
  isAuthApiError(error) && error.status !== TOO_MANY_REQUESTS && error.status < SERVER_ERROR;

/** Sign-in through Supabase Auth. Its library keeps the session and renews the token. */
export function createSupabaseAuth(supabaseUrl: string, publishableKey: string): Auth {
  const client = new AuthClient({
    url: `${supabaseUrl}/auth/v1`,
    headers: { apikey: publishableKey },
    storageKey: STORAGE_KEY,
    detectSessionInUrl: false,
  });

  let changed = () => {};
  let userId: string | null = null;
  let ownChange = false;
  // The library clears a session it can't renew before anyone asks, so remember there was one.
  let hasSession = localStorage.getItem(STORAGE_KEY) !== null;
  client.onAuthStateChange((event, session) => {
    const before = userId;
    userId = session?.user.id ?? null;
    if (event === "INITIAL_SESSION" || ownChange || userId === before) return;
    // The library waits for this function, so anything that calls it back has to come after.
    setTimeout(() => changed(), 0);
  });

  /** The library reports this tab's own changes too, and the session already knows about those. */
  async function quietly<T>(change: () => Promise<T>): Promise<T> {
    ownChange = true;
    try {
      return await change();
    } finally {
      ownChange = false;
    }
  }

  return {
    token: async () => {
      const { data, error } = await client.getSession();
      if (data.session) return data.session.access_token;
      if (isAuthRetryableFetchError(error)) throw new ApiError(0, OUT_OF_REACH);
      if (!hasSession) return null;
      hasSession = false;
      throw new SignInEnded();
    },
    signIn: async (email, password) => {
      const { error } = await quietly(() => client.signInWithPassword({ email, password }));
      if (error) throw new Error(wasRefused(error) ? REFUSED : OUT_OF_REACH, { cause: error });
      hasSession = true;
    },
    signOut: async () => {
      hasSession = false;
      // The default would sign the person out of every browser (spec UI-21).
      await quietly(() => client.signOut({ scope: "local" }));
    },
    onChange: (listener) => {
      changed = listener;
    },
  };
}
