import type { ReactNode } from "react";

type Row = { label: string; value: ReactNode; colour?: string };

/** The tooltip box for charts: the month, then exact figures. */
export function ChartTip({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{title}</div>
      {rows.map((row) => (
        <div key={row.label} className="chart-tip-row">
          {row.colour ? <i style={{ background: row.colour }} aria-hidden="true" /> : null}
          <span>{row.label}</span>
          <b className="mono">{row.value}</b>
        </div>
      ))}
    </div>
  );
}

export function ChartEmpty({ children }: { children: ReactNode }) {
  return <p className="chart-empty">{children}</p>;
}
