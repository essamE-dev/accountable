import type { Authored } from "@/shared/api/types";
import { formatDate, formatDateTime } from "@/shared/lib/dates";
import "./AddedBy.css";

const NOT_RECORDED = "Not recorded";

/** The last lines of a record's details: who added it and who last changed it (spec UI-22). */
export function AddedBy({ record }: { record: Authored }) {
  const { created_by, created_at, updated_by, updated_at } = record;
  return (
    <div className="added-by">
      <p>
        {created_by
          ? `Added by ${created_by}, ${formatDate(created_at)}`
          : `Added by: ${NOT_RECORDED}`}
      </p>
      <p>
        {updated_by
          ? `Last changed by ${updated_by}, ${formatDateTime(updated_at)}`
          : `Last changed by: ${NOT_RECORDED}`}
      </p>
    </div>
  );
}

/** Who added a timeline entry, in a few words (spec UI-23). */
export function EntryAuthor({ entry }: { entry: Authored }) {
  return <span>{entry.created_by ? `by ${entry.created_by}` : `Added by: ${NOT_RECORDED}`}</span>;
}

/** Who changed a timeline entry, if it was someone other than whoever added it. */
export function EntryChanger({ entry }: { entry: Authored }) {
  if (!entry.updated_by || entry.updated_by === entry.created_by) return null;
  return <span>{`changed by ${entry.updated_by}`}</span>;
}
