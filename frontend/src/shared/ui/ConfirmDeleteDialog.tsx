import { useEffect, useRef } from "react";
import type { ContactImpact, DealImpact, OrganizationImpact } from "@/shared/api/types";

export type DeleteTarget =
  | { kind: "organization"; name: string; impact: OrganizationImpact }
  | { kind: "contact"; name: string; impact: ContactImpact }
  | { kind: "deal"; name: string; impact: DealImpact }
  | { kind: "activity"; name: string };

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function joinParts(parts: string[]): string {
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
}

function organizationMessage(head: string, { contacts, deals }: OrganizationImpact): string {
  const parts = [
    contacts ? count(contacts, "contact", "contacts") : "",
    deals ? count(deals, "deal", "deals") : "",
  ].filter(Boolean);
  if (!parts.length) return `${head} It has no contacts or deals.`;
  return `${head} Its ${joinParts(parts)} will be kept, with no organization.`;
}

function contactMessage(
  head: string,
  { deals, activities_deleted, activities_kept }: ContactImpact,
): string {
  const sentences = [
    deals ? `Their ${count(deals, "deal", "deals")} will be kept, with no main contact.` : "",
    activities_deleted
      ? `${count(activities_deleted, "activity", "activities")} on this contact will be deleted.`
      : "",
    activities_kept
      ? `${count(activities_kept, "activity", "activities")} also on a deal will be kept, without the contact.`
      : "",
  ].filter(Boolean);
  return sentences.length
    ? `${head} ${sentences.join(" ")}`
    : `${head} Nothing else is linked to this contact.`;
}

function dealMessage(
  head: string,
  { stage_changes, activities_deleted, activities_kept }: DealImpact,
): string {
  const gone = [
    stage_changes ? count(stage_changes, "stage change", "stage changes") : "",
    activities_deleted ? count(activities_deleted, "activity", "activities") : "",
  ].filter(Boolean);
  const sentences = [
    gone.length ? `Its ${joinParts(gone)} will be deleted.` : "",
    activities_kept
      ? `${count(activities_kept, "activity", "activities")} also on a contact will be kept, without the deal.`
      : "",
  ].filter(Boolean);
  return sentences.length
    ? `${head} ${sentences.join(" ")}`
    : `${head} Nothing else is linked to this deal.`;
}

/** The dialog's wording, with the counts from the delete-impact endpoint (spec BR-10). */
export function deleteMessage(target: DeleteTarget): string {
  const head = `Delete ${target.name}?`;
  switch (target.kind) {
    case "organization":
      return organizationMessage(head, target.impact);
    case "contact":
      return contactMessage(head, target.impact);
    case "deal":
      return dealMessage(head, target.impact);
    case "activity":
      return "Delete this activity? This can't be undone.";
  }
}

type Props = {
  kind: DeleteTarget["kind"];
  /** What the delete will do, usually deleteMessage(target). */
  text: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  error?: string | null;
};

export function ConfirmDeleteDialog({
  kind,
  text,
  onConfirm,
  onCancel,
  busy = false,
  error = null,
}: Props) {
  const title = `Delete ${kind}`;
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        aria-describedby="delete-text"
      >
        <h2 id="delete-title">{title}</h2>
        <p id="delete-text">{text}</p>
        {error ? <p className="form-error">{error}</p> : null}
        <div className="dialog-actions">
          <button ref={cancelRef} type="button" className="btn plain" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn danger" onClick={onConfirm} disabled={busy}>
            {title}
          </button>
        </div>
      </div>
    </div>
  );
}
