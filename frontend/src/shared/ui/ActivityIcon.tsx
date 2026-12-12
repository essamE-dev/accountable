import { ArrowRight, Mail, Phone, StickyNote } from "lucide-react";
import type { ActivityType } from "@/shared/api/types";

// Tinted icon colours from mockup 1, as tokens: [tint, ink].
const TONES: Record<ActivityType, [string, string]> = {
  stage_change: ["var(--icon-stage-change)", "var(--green-ink)"],
  call: ["var(--icon-call)", "var(--cerulean-ink)"],
  email: ["var(--icon-email)", "var(--marigold-ink)"],
  note: ["var(--icon-note)", "var(--coral-ink)"],
};

const ICONS = { stage_change: ArrowRight, call: Phone, email: Mail, note: StickyNote };
const LABELS = { stage_change: "Stage change", call: "Call", email: "Email", note: "Note" };

export function ActivityIcon({ type, size = 32 }: { type: ActivityType; size?: number }) {
  const Icon = ICONS[type];
  const [background, color] = TONES[type];
  return (
    <span
      className="ico"
      style={{ background, color, width: size, height: size }}
      title={LABELS[type]}
    >
      <Icon size={Math.round(size / 2)} aria-hidden="true" />
      <span className="visually-hidden">{LABELS[type]}</span>
    </span>
  );
}
