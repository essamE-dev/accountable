import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router";
import type { TimelineEntry } from "@/shared/api/types";
import { formatDate, formatDateTime } from "@/shared/lib/dates";
import { EntryAuthor, EntryChanger } from "@/shared/ui/AddedBy";
import { ActivityIcon } from "@/shared/ui/ActivityIcon";

type Props = {
  entries: TimelineEntry[];
  onEdit: (entry: TimelineEntry) => void;
  onDelete: (entry: TimelineEntry) => void;
  onFollowUp: (entry: TimelineEntry, done: boolean) => void;
};

const newestFirst = (a: TimelineEntry, b: TimelineEntry) =>
  b.occurred_at.localeCompare(a.occurred_at) || b.id - a.id;

/** Activities newest first (spec UI-7). Stage changes are a smaller line with no actions. */
export function Timeline({ entries, onEdit, onDelete, onFollowUp }: Props) {
  if (!entries.length) return <p className="empty-line">No activity yet.</p>;
  return (
    <ul className="timeline">
      {[...entries].sort(newestFirst).map((entry) =>
        entry.type === "stage_change" ? (
          <li key={entry.id} className="stage-line">
            <ActivityIcon type="stage_change" size={24} />
            <span data-testid="description">{entry.description}</span>
            {entry.deal_id ? <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link> : null}
            <EntryAuthor entry={entry} />
            <span className="when mono">{formatDateTime(entry.occurred_at)}</span>
          </li>
        ) : (
          <li key={entry.id} className="entry">
            <ActivityIcon type={entry.type} />
            <div className="entry-body">
              <p data-testid="description" className="entry-text">
                {entry.description}
              </p>
              <p className="entry-meta">
                <span className="mono">{formatDateTime(entry.occurred_at)}</span>
                {entry.contact_id ? (
                  <Link to={`/contacts/${entry.contact_id}`}>{entry.contact_name}</Link>
                ) : null}
                {entry.deal_id ? (
                  <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
                ) : null}
                <EntryAuthor entry={entry} />
                <EntryChanger entry={entry} />
              </p>
              {entry.follow_up_date ? (
                <label className={entry.follow_up_done ? "follow-up done" : "follow-up"}>
                  <input
                    type="checkbox"
                    checked={entry.follow_up_done}
                    aria-label={`Done: follow up ${formatDate(entry.follow_up_date)}`}
                    onChange={(e) => onFollowUp(entry, e.target.checked)}
                  />
                  Follow up <span className="mono">{formatDate(entry.follow_up_date)}</span>
                  {entry.follow_up_done ? " · done" : ""}
                </label>
              ) : null}
            </div>
            <div className="entry-actions">
              <button
                type="button"
                className="icon-btn"
                aria-label="Edit activity"
                onClick={() => onEdit(entry)}
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                className="icon-btn danger"
                aria-label="Delete activity"
                onClick={() => onDelete(entry)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </li>
        ),
      )}
    </ul>
  );
}
