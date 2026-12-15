import type { ReactNode } from "react";
import { Button } from "@/shared/ui/Button";
import { SignInPage } from "./SignInPage";
import { useSessionState } from "./session";

/**
 * Shows the page only to someone signed in, and the sign-in screen in its place to anyone
 * else. The address stays the same, so signing in shows the page you asked for (spec UI-19).
 */
export function SignInGate({ children }: { children: ReactNode }) {
  const [state, session] = useSessionState();
  switch (state.status) {
    case "signed-in":
      return children;
    case "signed-out": {
      const { config, ended } = state;
      const initial = config.local
        ? { email: config.email, password: config.password }
        : { email: "", password: "" };
      return <SignInPage initial={initial} ended={ended} onSignIn={session.signIn} />;
    }
    case "checking":
      return (
        <main className="sign-in">
          <p>Loading</p>
        </main>
      );
    case "unavailable":
      return (
        <main className="sign-in">
          <div className="panel sign-in-panel sign-in-wait">
            <p role="alert">{state.message}</p>
            <Button onClick={session.retry}>Try again</Button>
          </div>
        </main>
      );
  }
}
