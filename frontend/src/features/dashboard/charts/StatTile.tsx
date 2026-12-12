import { type ReactNode, useId } from "react";

export function StatTile({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail: ReactNode;
}) {
  const id = useId();
  return (
    <section className="panel tile" aria-labelledby={id}>
      <div className="k" id={id}>
        {label}
      </div>
      <div className="v">{value}</div>
      <div className="d">{detail}</div>
    </section>
  );
}
