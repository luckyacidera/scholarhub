import { Link, useRouteError } from "react-router-dom";
import { Button } from "../components/ui/button";

export function RouteErrorPage() {
  const error: unknown = useRouteError();
  const message = error instanceof Error ? error.message : "This page could not be loaded.";
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Page unavailable</h1>
      <p className="mt-2 text-sm text-muted">{message}</p>
      <Button asChild variant="outline" className="mt-5"><Link to="/scholarships">Return to scholarships</Link></Button>
    </main>
  );
}
