import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import illustration from "@/shared/assets/accountable.jpg";
import { Button } from "@/shared/ui/Button";
import { Field } from "@/shared/ui/Field";
import { ENDED } from "./auth";
import { type SignInValues, signInSchema } from "./schema";
import "./SignInPage.css";

type Props = {
  initial: SignInValues;
  /** The last sign-in stopped working, so say why this screen is showing. */
  ended: boolean;
  onSignIn: (email: string, password: string) => Promise<void>;
};

export function SignInPage({ initial, ended, onSignIn }: Props) {
  const [problem, setProblem] = useState<string | null>(ended ? ENDED : null);
  const { register, handleSubmit, formState } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: initial,
  });
  const { errors, isSubmitting } = formState;

  const signIn = handleSubmit(async ({ email, password }) => {
    setProblem(null);
    try {
      await onSignIn(email.trim(), password);
    } catch (error) {
      setProblem((error as Error).message);
    }
  });

  return (
    <main className="sign-in">
      <div className="panel sign-in-panel">
        <div className="sign-in-brand">
          <img src={illustration} alt="" />
          <span>Accountable</span>
        </div>
        <h1>Sign in</h1>
        <form className="form" onSubmit={signIn} noValidate>
          {problem ? (
            <p className="form-error" role="alert">
              {problem}
            </p>
          ) : null}
          <Field label="Email" error={errors.email?.message}>
            <input type="email" autoComplete="username" {...register("email")} />
          </Field>
          <Field label="Password" error={errors.password?.message}>
            <input type="password" autoComplete="current-password" {...register("password")} />
          </Field>
          <Button type="submit" className="sign-in-button" disabled={isSubmitting}>
            Sign in
          </Button>
        </form>
        <p className="sign-in-help">
          No account, or forgotten your password? Ask whoever manages Accountable for your team.
        </p>
      </div>
    </main>
  );
}
