import { ApiError } from "@/shared/api/client";
import { localSignIn } from "./api";
import { type Auth, OUT_OF_REACH, REFUSED } from "./auth";

export const LOCAL_TOKEN_KEY = "accountable-local-token";

/** Local mode's sign-in, for the sample teammates. The backend checks the password. */
export function createLocalAuth(): Auth {
  return {
    token: async () => localStorage.getItem(LOCAL_TOKEN_KEY),
    signIn: async (email, password) => {
      try {
        const { token } = await localSignIn(email, password);
        localStorage.setItem(LOCAL_TOKEN_KEY, token);
      } catch (error) {
        const refused = error instanceof ApiError && error.status === 401;
        throw new Error(refused ? REFUSED : OUT_OF_REACH, { cause: error });
      }
    },
    signOut: async () => localStorage.removeItem(LOCAL_TOKEN_KEY),
    onChange: (changed) =>
      // The browser sends this to the other tabs only. The key is null when everything is cleared.
      window.addEventListener("storage", ({ key }) => {
        if (key === LOCAL_TOKEN_KEY || key === null) changed();
      }),
  };
}
