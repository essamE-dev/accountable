import { Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/shared/ui/Button";
import { PageHeader } from "./PageHeader";

type Props = {
  title: string;
  kind: string;
  back: { to: string; label: string };
  details: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  children: ReactNode;
};

/** Record page: details on the left with Edit and Delete, linked records and timeline on the right (spec UI-6). */
export function RecordLayout({ title, kind, back, details, onEdit, onDelete, children }: Props) {
  return (
    <>
      <Link to={back.to} className="back-link">
        {back.label}
      </Link>
      <PageHeader title={title} />
      <div className="record">
        <section className="panel record-details" aria-labelledby="details-title">
          <div className="panel-title">
            <span id="details-title">Details</span>
            <span className="record-actions">
              <Button variant="plain" small icon={<Pencil size={14} />} onClick={onEdit}>
                Edit {kind}
              </Button>
              <button
                type="button"
                className="icon-btn danger"
                aria-label={`Delete ${kind}`}
                onClick={onDelete}
              >
                <Trash2 size={15} />
              </button>
            </span>
          </div>
          {details}
        </section>
        <div className="record-side">{children}</div>
      </div>
    </>
  );
}

export function DetailList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="details">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? <span className="muted">Not given</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LinkedPanel({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  const id = `panel-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section className="panel" aria-labelledby={id}>
      <h2>
        <span id={id}>{title}</span>
        <small className="mono">{count}</small>
      </h2>
      {children}
    </section>
  );
}
