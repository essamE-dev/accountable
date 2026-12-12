import { Link } from "react-router";
import { PageHeader } from "@/shared/layout/PageHeader";

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <div className="panel empty">
        <p>There is nothing at this address.</p>
        <Link to="/">Go to the dashboard</Link>
      </div>
    </>
  );
}
