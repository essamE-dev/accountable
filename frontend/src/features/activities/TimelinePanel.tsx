import { NotebookPen } from "lucide-react";
import { useState } from "react";
import type { TimelineEntry } from "@/shared/api/types";
import { Button } from "@/shared/ui/Button";
import { type DeleteRequest, DeleteFlow } from "@/shared/ui/DeleteFlow";
import { ActivityFormDrawer } from "./ActivityFormDrawer";
import { useFollowUps } from "./api";
import { Timeline } from "./Timeline";

type Props = { entries: TimelineEntry[]; contactId?: number; dealId?: number; canLog?: boolean };

/** The timeline panel on a record page, with logging, editing, deleting and follow-ups. */
export function TimelinePanel({ entries, contactId, dealId, canLog = true }: Props) {
  const [editing, setEditing] = useState<TimelineEntry | "new" | null>(null);
  const [deleting, setDeleting] = useState<DeleteRequest | null>(null);
  const followUps = useFollowUps();
  const shown = entries.map((e) => ({ ...e, follow_up_done: followUps.isDone(e) }));

  return (
    <section className="panel" aria-labelledby="timeline-title">
      <div className="panel-title">
        <span id="timeline-title">Timeline</span>
        {canLog ? (
          <Button
            variant="plain"
            small
            icon={<NotebookPen size={15} />}
            onClick={() => setEditing("new")}
          >
            Log activity
          </Button>
        ) : null}
      </div>
      <Timeline
        entries={shown}
        onEdit={(entry) => setEditing(entry)}
        onDelete={(entry) =>
          setDeleting({ kind: "activity", id: entry.id, name: entry.description })
        }
        onFollowUp={(entry, done) => followUps.setDone(entry, done)}
      />
      {followUps.error ? <p className="form-error">{followUps.error.message}</p> : null}
      {editing ? (
        <ActivityFormDrawer
          initial={editing === "new" ? undefined : editing}
          contactId={contactId}
          dealId={dealId}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <DeleteFlow
          request={deleting}
          onDone={() => setDeleting(null)}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </section>
  );
}
