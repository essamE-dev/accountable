import { Link } from "react-router";
import type { TimelineEntry } from "@/shared/api/types";
import { formatDayMonthTime } from "@/shared/lib/dates";
import { Panel } from "@/shared/layout/Panel";
import { EntryAuthor } from "@/shared/ui/AddedBy";
import { ActivityIcon } from "@/shared/ui/ActivityIcon";

export function RecentActivity({ entries }: { entries: TimelineEntry[] }) {
  return (
    <Panel title="Recent activity" aside={`Latest ${entries.length}`}>
      {entries.length === 0 ? (
        <p className="empty-line">No activity yet.</p>
      ) : (
        <ul className="recent">
          {entries.map((entry) => (
            <li key={entry.id}>
              <ActivityIcon type={entry.type} />
              <div className="recent-main">
                <span className="recent-text">{entry.description}</span>
                <span className="recent-links">
                  {entry.deal_id ? (
                    <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
                  ) : null}
                  {entry.contact_id ? (
                    <Link to={`/contacts/${entry.contact_id}`}>{entry.contact_name}</Link>
                  ) : null}
                  <EntryAuthor entry={entry} />
                </span>
              </div>
              <span className="when">{formatDayMonthTime(entry.occurred_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
