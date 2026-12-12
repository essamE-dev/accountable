import { Link } from "react-router";
import { ApiError } from "@/shared/api/client";

/** Loading and error states for a record page. */
export function PageState({
  error,
  back,
}: {
  error: Error | null;
  back: { to: string; label: string };
}) {
  if (!error) return <p className="muted">Loading</p>;
  const gone = error instanceof ApiError && error.status === 404;
  return (
    <div className="panel empty">
      <p>{gone ? "This record no longer exists." : error.message}</p>
      <Link to={back.to}>{back.label}</Link>
    </div>
  );
}
