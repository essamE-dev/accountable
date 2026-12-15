import { type ReactNode, createContext, use, useEffect, useSyncExternalStore } from "react";
import { ApiError, connectSignIn } from "@/shared/api/client";
import type { Person } from "@/shared/api/types";
import { type SignInConfig, fetchConfig, fetchMe } from "./api";
import { type Auth, ENDED, SignInEnded } from "./auth";
import { createLocalAuth } from "./localAuth";

export type SessionState =
  | { status: "checking" }
  /** Can't tell whether anyone is signed in, such as when the backend is down. */
  | { status: "unavailable"; message: string }
  /** `ended` when the sign-in stopped working, rather than someone choosing to sign out. */
  | { status: "signed-out"; ended: boolean; config: SignInConfig }
  | { status: "signed-in"; person: Person; local: boolean };

export type Session = {
  subscribe: (listener: () => void) => () => void;
  getState: () => SessionState;
  start: () => void;
  retry: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
};

async function createAuth(config: SignInConfig): Promise<Auth> {
  if (config.local) return createLocalAuth();
  // Loaded only when it's needed, so local mode never does.
  const { createSupabaseAuth } = await import("./supabaseAuth");
  return createSupabaseAuth(config.supabase_url, config.publishable_key);
}

/**
 * Who is signed in, for the whole app. `clearLoaded` empties everything the app has loaded,
 * so the next person to sign in never sees it (spec UI-21).
 */
export function createSession(clearLoaded: () => void): Session {
  let state: SessionState = { status: "checking" };
  let connected: { config: SignInConfig; auth: Auth } | null = null;
  let lastToken: string | null = null;
  let latestCheck = 0;
  let started = false;
  const listeners = new Set<() => void>();

  function setState(next: SessionState) {
    state = next;
    for (const listener of listeners) listener();
  }

  function leave(ended: boolean) {
    if (!connected || state.status === "signed-out") return;
    latestCheck += 1; // any check still running is about the person who left
    setState({ status: "signed-out", ended, config: connected.config });
    clearLoaded();
    void connected.auth.signOut();
  }

  async function currentToken(auth: Auth): Promise<string | null> {
    try {
      lastToken = await auth.token();
      return lastToken;
    } catch (error) {
      if (error instanceof SignInEnded) leave(true);
      throw error;
    }
  }

  async function connect() {
    const config = await fetchConfig();
    const auth = await createAuth(config);
    auth.onChange(() => {
      // Already on the sign-in screen: leave it, and its message, unless someone is now signed in.
      if (state.status !== "signed-out") {
        clearLoaded();
        setState({ status: "checking" });
      }
      void check(true);
    });
    connectSignIn({
      token: () => currentToken(auth),
      // A late answer about an earlier token says nothing about the current one.
      refused: (token) => {
        if (token === lastToken) leave(true);
      },
    });
    return { config, auth };
  }

  /** Find out who is signed in. `ended` is how to describe it if it turns out to be nobody. */
  async function check(ended: boolean) {
    latestCheck += 1;
    const thisCheck = latestCheck;
    const isLatest = () => thisCheck === latestCheck;
    try {
      connected ??= await connect();
      const token = await currentToken(connected.auth);
      if (!isLatest()) return;
      if (!token) return leave(ended);
      const person = await fetchMe();
      if (isLatest()) setState({ status: "signed-in", person, local: connected.config.local });
    } catch (error) {
      if (!isLatest()) return;
      if (connected && error instanceof ApiError && error.status === 401) {
        // Only a brand new sign-in gets here: leave() has dealt with any other.
        setState({ status: "signed-out", ended: true, config: connected.config });
        void connected.auth.signOut();
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      setState({ status: "unavailable", message });
    }
  }

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
    start: () => {
      if (started) return;
      started = true;
      void check(false);
    },
    retry: () => {
      setState({ status: "checking" });
      void check(false);
    },
    signIn: async (email, password) => {
      await connected?.auth.signIn(email, password);
      await check(true);
      // The backend refused the new token, and the screen is still open to say so.
      if (state.status === "signed-out") throw new Error(ENDED);
    },
    signOut: () => leave(false),
  };
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  useEffect(() => session.start(), [session]);
  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSessionState(): [SessionState, Session] {
  const session = use(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider around it");
  return [useSyncExternalStore(session.subscribe, session.getState), session];
}

/** The signed-in person. For use inside SignInGate, where there always is one. */
export function useSession(): { person: Person; local: boolean; signOut: () => void } {
  const [state, { signOut }] = useSessionState();
  if (state.status !== "signed-in") throw new Error("useSession needs a SignInGate around it");
  return { person: state.person, local: state.local, signOut };
}
