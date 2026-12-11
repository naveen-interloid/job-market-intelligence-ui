import { useEffect, useState } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import StartupLoader from "../components/StartupLoader";
import { levelStyles } from "../styles/StatusStyle";
import { getPrefectLogs } from "../services/prefect";
import type { PrefectLog } from "../types/prefect";


type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";
const PAGE_SIZE = 100;

function LogLevelBadge({ level }: { level: LogLevel }) {
  return (
    <span
      data-status={level}
      className={`status-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${levelStyles[level]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {level}
    </span>
  );
}

function toLogLevel(level: number): LogLevel {
  if (level >= 40) return "ERROR";
  if (level >= 30) return "WARN";
  if (level >= 20) return "INFO";
  return "DEBUG";
}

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
      {isLoading && <StartupLoader overlay message={loadingMessage} />}
      <div className="px-2 py-2">
        <h2 className="text-2xl font-semibold text-slate-900">
          Execution Logs
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Review messages and events recorded during flow executions.
        </p>
      </div>

      <section className="[&>div>div]:overflow-x-clip max-md:[&>div>div]:overflow-x-visible w-full overflow-hidden rounded-2xl border border-white/80 bg-white/50 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl">
        <div className="h-[650px] max-md:h-[calc(100dvh-420px)] max-md:min-h-[220px] overflow-y-auto overflow-x-hidden max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Table className="w-full table-fixed max-md:min-w-[680px]">
            <TableHeader>
              <TableRow className="h-10 hover:bg-transparent">
                {["Timestamp", "Level", "Logger", "Flow Name", "Message"].map(
                  (heading) => (
                    <TableHead
                      key={heading}
                      className="sticky top-0 z-10 h-10 bg-slate-200 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 backdrop-blur-md sm:px-4"
                    >
                      {heading}
                    </TableHead>
                  ),
                )}
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-40"
                    aria-hidden="true"
                  />
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-40 text-center text-sm text-red-600"
                    role="alert"
                  >
                    {error}
                  </TableCell>
                </TableRow>
              ) : logs.length > 0 ? (
                logs.map((log) => (
                  <TableRow
                    key={log.id}
                    className="border-b border-slate-300/30 transition-colors hover:bg-[#e8f0fd] last:border-b-0"
                  >
                    <TableCell
                      className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-slate-600 sm:px-4"
                      title={new Date(log.timestamp).toLocaleString()}
                    >
                      {new Date(log.timestamp).toLocaleString()}
                    </TableCell>

                    <TableCell className="px-2 py-2 sm:px-4">
                      <LogLevelBadge level={toLogLevel(log.level)} />
                    </TableCell>

                    <TableCell
                      className="max-w-0 truncate whitespace-nowrap px-2 py-3 font-semibold text-slate-700 sm:px-4"
                      title={log.name}
                    >
                      {log.name}
                    </TableCell>

                    <TableCell
                      className="max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-slate-600 sm:px-4"
                      title={log.flow_name ?? ""}
                    >
                      {log.flow_name ?? "—"}
                    </TableCell>

                    <TableCell
                      className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-slate-600 sm:px-4"
                      title={log.message}
                    >
                      {log.message}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-40 text-center text-sm text-slate-500"
                  >
                    No execution logs found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Showing {logs.length} log entries
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={offset === 0 || isLoading}
            onClick={() => {
              setError(null);
              setLoadingMessage("Loading newer logs...");
              setIsLoading(true);
              setOffset((currentOffset) =>
                Math.max(0, currentOffset - PAGE_SIZE),
              );
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Newer
          </button>
          <button
            type="button"
            disabled={!hasMore || isLoading}
            onClick={() => {
              setError(null);
              setLoadingMessage("Loading older logs...");
              setIsLoading(true);
              setOffset((currentOffset) => currentOffset + PAGE_SIZE);
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Older
          </button>
        </div>
      </div>
    </div>
  );
}

export default ExecutionLogs;
