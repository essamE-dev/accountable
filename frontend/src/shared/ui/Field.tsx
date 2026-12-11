import { type ReactElement, cloneElement, useId } from "react";
import { FieldError } from "./FieldError";

type Props = {
  label: string;
  error?: string;
  hint?: string;
  children: ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
};

/** A labelled form control with its error message underneath. */
export function Field({ label, error, hint, children }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : undefined,
      })}
      {hint && !error ? <p className="field-hint">{hint}</p> : null}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
