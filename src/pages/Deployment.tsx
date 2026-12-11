import { useEffect, useState } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";

import { formatSchedules, getPrefectDeployments } from "../services/prefect";
import { deploymentStatusStyles } from "../styles/StatusStyle";
import type { PrefectDeployment } from "../types/prefect";
import { formatShortTimestamp } from "../utils/formatters";
import StartupLoader from "../components/StartupLoader";


function DeploymentStatusBadge({ status }: { status: string }) {
  const style =
    deploymentStatusStyles[status.toLowerCase()] ??
    "border-border bg-muted/40 text-foreground";

  return (
    <span
      data-status={status}
      className={`status-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function Deployment() {
  const [deployments, setDeployments] = useState<PrefectDeployment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getPrefectDeployments()
      .then((records) => {
        if (active) setDeployments(records);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load deployments.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const headings = [
    "Deployment Name",
    "Flow ID",
    "Schedule",
    "Work Pool",
    "Status",
    "Last updated",
  ];

  return (
    <div className="w-full">
      {isLoading && (
        <StartupLoader overlay message="Loading deployments…" />
      )}

      <div className="px-2 py-2">
        <h2 className="text-2xl font-semibold text-foreground">Deployment</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          View and monitor your scheduled deployments and their current status.
        </p>
      </div>

      <section
        aria-busy={isLoading}
        className="[&>div>div]:overflow-x-clip max-md:[&>div>div]:overflow-x-visible w-full overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_24px_rgba(30,64,110,0.08)]"
      >
        <div className="h-[650px] max-md:h-[calc(100dvh-420px)] max-md:min-h-[220px] overflow-y-auto overflow-x-hidden max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Table className="w-full table-fixed max-md:min-w-[900px]">
            <TableHeader>
              <TableRow className="h-10 hover:bg-transparent">
                {headings.map((heading) => (
                  <TableHead
                    key={heading}
                    className="sticky top-0 z-10 h-10 bg-muted px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:px-4"
                  >
                    {heading}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>

            <TableBody>
              {error ? (
                <TableRow>
                  <TableCell
                    colSpan={headings.length}
                    className="h-40 text-center text-sm text-destructive"
                    role="alert"
                  >
                    {error}
                  </TableCell>
                </TableRow>
              ) : deployments.length > 0 ? (
                deployments.map((deployment) => {
                  const status = deployment.paused
                    ? "Paused"
                    : (deployment.status ?? "Unknown");
                  const updated = formatShortTimestamp(deployment.updated);
                  const schedule = formatSchedules(deployment.schedules);

                  return (
                    <TableRow
                      key={deployment.id}
                      className="border-b border-border/50 transition-colors hover:bg-accent last:border-b-0"
                    >
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-3 font-semibold text-foreground sm:px-4"
                        title={deployment.name}
                      >
                        {deployment.name}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-muted-foreground sm:px-4"
                        title={deployment.flow_id}
                      >
                        {deployment.flow_id}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-muted-foreground sm:px-4"
                        title={schedule}
                      >
                        {schedule}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-muted-foreground sm:px-4"
                        title={deployment.work_pool_name ?? "—"}
                      >
                        {deployment.work_pool_name ?? "—"}
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <DeploymentStatusBadge status={status} />
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-muted-foreground sm:px-4"
                        title={updated}
                      >
                        {updated}
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={headings.length}
                    className="h-40 text-center text-sm text-muted-foreground"
                  >
                    No deployments found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {!isLoading && !error && (
        <p className="mt-3 text-xs text-muted-foreground">
          Showing {deployments.length} deployments
        </p>
      )}
    </div>
  );
}

export default Deployment;
