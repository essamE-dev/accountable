import { stageOf, statusOf } from "@/shared/lib/stages";

export function StageBadge({ stage }: { stage: string }) {
  const s = stageOf(stage);
  return (
    <span className="badge" style={{ background: s.fill, color: s.ink }}>
      {s.name}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = statusOf(status);
  return (
    <span className="badge" style={{ background: s.fill, color: s.ink }}>
      {s.name}
    </span>
  );
}

export function LateBadge() {
  return <span className="badge late">Late</span>;
}

/** "No organization" or "No main contact" in Raspberry (spec BR-11). */
export function OrphanLabel({ children }: { children: string }) {
  return <span className="orphan">{children}</span>;
}
