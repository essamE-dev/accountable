/** What the two ways to sign in have in common: localAuth.ts and supabaseAuth.ts. */
export type Auth = {
  /** The current token, or null if nobody is signed in. Throws SignInEnded if it can't be renewed. */
  token: () => Promise<string | null>;
  /** Throws an error with REFUSED or OUT_OF_REACH as its message. */
  signIn: (email: string, password: string) => Promise<void>;
  /** Forgets who is signed in, in this browser only. */
  signOut: () => Promise<void>;
  /** Calls back when someone signs in or out in another tab, or the sign-in runs out. */
  onChange: (changed: () => void) => void;
};

export const REFUSED = "That email and password don't match an account. Check them and try again.";
export const OUT_OF_REACH = "Can't reach the sign-in service. Check your connection and try again.";
export const ENDED = "You've been signed out. Sign in again.";

/** The sign-in has run out and can't be renewed. */
export class SignInEnded extends Error {}
