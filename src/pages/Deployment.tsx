import { useEffect, useState } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  tableEmptyCellClass,
  tableErrorCellClass,
  tableHeadClass,
  tableMonoCellClass,
  tableNameCellClass,
  tableRowClass,
  tableTextCellClass,
  tablePanelClass,
  fixedHeightTableScrollClass,
} from "../styles/tableStyles";

import { formatSchedules, getPrefectDeployments } from "../services/prefect";
import { deploymentStatusStyles } from "../styles/StatusStyle";
import StatusBadge from "../components/StatusBadge";
import type { PrefectDeployment } from "../types/prefect";
import { formatShortTimestamp } from "../utils/formatters";
import StartupLoader from "../components/StartupLoader";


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
        className={tablePanelClass}
      >
        <div className={fixedHeightTableScrollClass}>
          <Table className="w-full table-fixed max-md:min-w-[900px]">
            <TableHeader>
              <TableRow className="h-10 hover:bg-transparent">
                {headings.map((heading) => (
                  <TableHead
                    key={heading}
                    className={tableHeadClass}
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
                    className={tableErrorCellClass}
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
                  const statusStyle =
                    deploymentStatusStyles[
                      status.toLowerCase().replace(/\s+/g, "_")
                    ] ?? "border-border bg-muted/40 text-foreground";

                  return (
                    <TableRow
                      key={deployment.id}
                      className={tableRowClass}
                    >
                      <TableCell
                        className={tableNameCellClass}
                        data-tooltip={deployment.name}
                      >
                        {deployment.name}
                      </TableCell>
                      <TableCell
                        className={tableMonoCellClass}
                        data-tooltip={deployment.flow_id}
                      >
                        {deployment.flow_id}
                      </TableCell>
                      <TableCell
                        className={tableMonoCellClass}
                        data-tooltip={schedule}
                      >
                        {schedule}
                      </TableCell>
                      <TableCell
                        className={tableTextCellClass}
                        data-tooltip={deployment.work_pool_name ?? "—"}
                      >
                        {deployment.work_pool_name ?? "—"}
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <StatusBadge status={status} style={statusStyle} />
                      </TableCell>
                      <TableCell
                        className={tableTextCellClass}
                        data-tooltip={updated}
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
                    className={tableEmptyCellClass}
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
