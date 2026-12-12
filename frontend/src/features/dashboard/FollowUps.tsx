import { Link } from "react-router";
import { useFollowUps } from "@/features/activities/api";
import type { Dashboard, TimelineEntry } from "@/shared/api/types";
import { formatDayMonth } from "@/shared/lib/dates";
import { Panel } from "@/shared/layout/Panel";

function Subject({ entry }: { entry: TimelineEntry }) {
  if (entry.deal_id) return <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>;
  if (entry.contact_id)
    return <Link to={`/contacts/${entry.contact_id}`}>{entry.contact_name}</Link>;
  return null;
}

/** Overdue follow-ups first, then those due in the next 14 days, each with a Done tick (spec BR-13). */
export function FollowUps({ followUps }: { followUps: Dashboard["follow_ups"] }) {
  const ticks = useFollowUps();
  const items = [
    ...followUps.overdue.map((entry) => ({ entry, overdue: true })),
    ...followUps.upcoming.map((entry) => ({ entry, overdue: false })),
  ];
  const aside = (
    <>
      <span className="overdue-count">{followUps.overdue.length} overdue</span> ·{" "}
      {followUps.upcoming.length} upcoming
    </>
  );
  return (
    <Panel title="Follow-ups" aside={aside}>
      {items.length === 0 ? (
        <p className="empty-line">Nothing to follow up in the next 14 days.</p>
      ) : (
        <ul className="follow-ups">
          {items.map(({ entry, overdue }) => (
            <li key={entry.id}>
              <input
                type="checkbox"
                checked={ticks.isDone(entry)}
                onChange={(event) => ticks.setDone(entry, event.target.checked)}
                aria-label={`Done: ${entry.description}`}
              />
              <div className="follow-up-main">
                <span className="follow-up-text">{entry.description}</span>
                <span className="follow-up-subject">
                  <Subject entry={entry} />
                </span>
              </div>
              <span className={overdue ? "when overdue" : "when"}>
                {overdue ? "Overdue · " : ""}
                {formatDayMonth(entry.follow_up_date!)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {ticks.error ? <p className="form-error">{ticks.error.message}</p> : null}
    </Panel>
  );
}
