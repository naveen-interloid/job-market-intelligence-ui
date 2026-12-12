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
import LogLevelBadge from "../components/LogLevelBadge";
import TablePagination from "../components/TablePagination";
import { getPrefectLogs } from "../services/prefect";
import type { PrefectLog } from "../types/prefect";
import { formatFullDateTime } from "../utils/formatters";
import StartupLoader from "../components/StartupLoader";

const PAGE_SIZE = 100;

function ExecutionLogs() {
  const [logs, setLogs] = useState<PrefectLog[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Loading execution logs...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getPrefectLogs(offset, PAGE_SIZE)
      .then(({ logs: pageLogs, hasMore: pageHasMore }) => {
        if (!active) return;
        setLogs(pageLogs);
        setHasMore(pageHasMore);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : "Could not load logs.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [offset]);

  return (
    <div className="w-full">
      {isLoading && (
        <StartupLoader overlay message={loadingMessage} />
      )}

      <div className="px-2 py-2">
        <h2 className="text-2xl font-semibold text-foreground">
          Execution Logs
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review messages and events recorded during flow executions.
        </p>
      </div>

      <section
        aria-busy={isLoading}
        className={tablePanelClass}
      >
        <div className={fixedHeightTableScrollClass}>
          <Table className="w-full table-fixed max-md:min-w-[680px]">
            <TableHeader>
              <TableRow className="h-10 hover:bg-transparent">
                {["Timestamp", "Level", "Logger", "Flow Name", "Message"].map(
                  (heading) => (
                    <TableHead
                      key={heading}
                      className={tableHeadClass}
                    >
                      {heading}
                    </TableHead>
                  ),
                )}
              </TableRow>
            </TableHeader>

            <TableBody>
              {error ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className={tableErrorCellClass}
                    role="alert"
                  >
                    {error}
                  </TableCell>
                </TableRow>
              ) : logs.length > 0 ? (
                logs.map((log) => {
                  const timestamp = formatFullDateTime(log.timestamp);
                  return (
                    <TableRow
                      key={log.id}
                      className={tableRowClass}
                    >
                      <TableCell
                        className={tableTextCellClass}
                        data-tooltip={timestamp}
                      >
                        {timestamp}
                      </TableCell>

                      <TableCell className="px-2 py-2 sm:px-4">
                        <LogLevelBadge level={log.level} />
                      </TableCell>

                      <TableCell
                        className={tableNameCellClass}
                        data-tooltip={log.name}
                      >
                        {log.name}
                      </TableCell>

                      <TableCell
                        className={tableMonoCellClass}
                        data-tooltip={log.flow_name ?? ""}
                      >
                        {log.flow_name ?? "—"}
                      </TableCell>

                      <TableCell
                        className={tableTextCellClass}
                        data-tooltip={log.message}
                      >
                        {log.message}
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className={tableEmptyCellClass}
                  >
                    No execution logs found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <TablePagination
        summary={<>Showing {logs.length} log entries</>}
        offset={offset}
        hasMore={hasMore}
        isLoading={isLoading}
        onNewer={() => {
          setError(null);
          setLoadingMessage("Loading newer logs...");
          setIsLoading(true);
          setOffset((currentOffset) => Math.max(0, currentOffset - PAGE_SIZE));
        }}
        onOlder={() => {
          setError(null);
          setLoadingMessage("Loading older logs...");
          setIsLoading(true);
          setOffset((currentOffset) => currentOffset + PAGE_SIZE);
        }}
        className="mt-3 flex items-center justify-between gap-3"
      />
    </div>
  );
}

export default ExecutionLogs;
