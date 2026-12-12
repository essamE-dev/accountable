import { type ReactNode, useId } from "react";

type Props = { title?: ReactNode; aside?: ReactNode; className?: string; children: ReactNode };

/** A white panel. With a title it is a region named by that title. */
export function Panel({ title, aside, className = "", children }: Props) {
  const id = useId();
  return (
    <section className={`panel ${className}`.trim()} aria-labelledby={title ? id : undefined}>
      {title ? (
        <h2>
          <span id={id}>{title}</span>
          {aside ? <small>{aside}</small> : null}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
