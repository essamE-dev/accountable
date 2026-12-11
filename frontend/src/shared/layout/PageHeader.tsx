import type { ReactNode } from "react";

type Props = { title: string; sub?: ReactNode; actions?: ReactNode };

export function PageHeader({ title, sub, actions }: Props) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        {sub ? <div className="sub">{sub}</div> : null}
      </div>
      {actions ? <div className="actions">{actions}</div> : null}
    </div>
  );
}
