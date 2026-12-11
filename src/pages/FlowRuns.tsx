import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "../routerContext";
import { Eye, RotateCcw } from "../components/icons";
import FilterSelect from "../components/FilterSelect";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { getPrefectFlowRuns } from "../services/prefect";
import type { PrefectFlowRun } from "../types/prefect";
import { formatDuration, formatShortTimestamp } from "../utils/formatters";
import {
  getFlowRunStatusLabel,
  getTaskStatusStyle,
} from "../utils/prefectRuns";
import StartupLoader from "../components/StartupLoader";

type TimeRange = "24h" | "7d" | "30d";
const PAGE_SIZE = 100;
const statuses = ["Running", "Scheduled", "Completed", "Failed"] as const;

const rangeInMilliseconds: Record<TimeRange, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

function FlowRunStatusBadge({ status }: { status: string }) {
  return (
    <span
      data-status={status}
      className={`status-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${getTaskStatusStyle(status)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function FlowRuns() {
  const navigate = useNavigate();
  const { search: locationSearch } = useLocation();
  const initialQuery = new URLSearchParams(locationSearch).get("q") ?? "";

  const [flowRuns, setFlowRuns] = useState<PrefectFlowRun[]>([]);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Loading flow runs...");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState("All");
  const [deploymentFilter, setDeploymentFilter] = useState("All");
  const [timeRange, setTimeRange] = useState<TimeRange>("24h");

  useEffect(() => {
    let active = true;

    getPrefectFlowRuns(offset, PAGE_SIZE)
      .then(({ flowRuns: records, hasMore: moreAvailable }) => {
        if (!active) return;
        setFlowRuns(records);
        setHasMore(moreAvailable);
        setLoadedAt(Date.now());
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load flow runs.",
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

  const flowNames = useMemo(
    () => [
      ...new Set(
        flowRuns
          .map((run) => run.flow_name)
          .filter((name): name is string => name !== null),
      ),
    ],
    [flowRuns],
  );
  const parsedRuns = useMemo(
    () =>
      flowRuns.map((run) => {
        const rawTime = run.start_time ?? run.expected_start_time ?? run.created;
        const timestamp = rawTime ? new Date(rawTime).getTime() : Number.NaN;
        return {
          run,
          flowNameLower: (run.flow_name ?? "").toLowerCase(),
          runIdLower: run.id.toLowerCase(),
          runStatus: getFlowRunStatusLabel(run),
          timestamp,
          formattedStartTime: formatShortTimestamp(rawTime),
          formattedDuration: formatDuration(run.total_run_time, 0),
        };
      }),
    [flowRuns],
  );
  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "All" ||
    deploymentFilter !== "All" ||
    timeRange !== "24h";

  const filteredFlowRuns = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const earliestTimestamp =
      (loadedAt ?? 0) - rangeInMilliseconds[timeRange];

    return parsedRuns.filter((entry) => {
      const matchesSearch =
        !normalizedSearch ||
        entry.flowNameLower.includes(normalizedSearch) ||
        entry.runIdLower.includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "All" || entry.runStatus === statusFilter;
      const matchesDeployment =
        deploymentFilter === "All" ||
        (entry.run.flow_name ?? "") === deploymentFilter;
      const matchesTimeRange =
        Number.isFinite(entry.timestamp) &&
        entry.timestamp >= earliestTimestamp;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDeployment &&
        matchesTimeRange
      );
    });
  }, [deploymentFilter, loadedAt, parsedRuns, search, statusFilter, timeRange]);

  const openFlowRun = (runId: string) => {
    navigate(`/flow-runs/${encodeURIComponent(runId)}`);
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {isLoading && (
        <StartupLoader overlay message={loadingMessage} />
      )}

      <div className="shrink-0 px-2 py-2">
        <h2 className="text-2xl font-semibold text-foreground">Flow Runs</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review recent flow executions, their duration, and current status.
        </p>
      </div>

      <div className="mb-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search flows or run IDs..."
          aria-label="Search flows or run IDs"
          className="h-10 w-full min-w-0 rounded-xl border border-border bg-card/80 px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40 sm:w-64"
        />

        <FilterSelect
          label="Filter by status"
          value={statusFilter}
          onChange={(val) => {
            if (val === "All" || statuses.some((s) => s === val))
              setStatusFilter(val);
          }}
          options={[
            { label: "All statuses", value: "All" },
            ...statuses.map((s) => ({ label: s, value: s })),
          ]}
          width="sm:w-44"
        />

        <FilterSelect
          label="Filter by deployment"
          value={deploymentFilter}
          onChange={setDeploymentFilter}
          options={[
            { label: "All deployments", value: "All" },
            ...flowNames.map((n) => ({ label: n, value: n })),
          ]}
          width="sm:w-56"
        />

        <FilterSelect
          label="Filter by time range"
          value={timeRange}
          onChange={(val) => {
            if (val === "24h" || val === "7d" || val === "30d")
              setTimeRange(val);
          }}
          options={[
            { label: "Last 24 hours", value: "24h" },
            { label: "Last 7 days",   value: "7d"  },
            { label: "Last 30 days",  value: "30d" },
          ]}
          width="sm:w-36"
        />

        <button
          type="button"
          disabled={!hasActiveFilters}
          onClick={() => {
            setSearch("");
            setStatusFilter("All");
            setDeploymentFilter("All");
            setTimeRange("24h");
          }}
          className={`inline-flex h-9 w-full items-center justify-center gap-2 rounded-2xl border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-100 sm:w-auto ${
            hasActiveFilters
              ? "cursor-pointer border-border bg-card/80 text-muted-foreground hover:border-blue-300 hover:bg-accent hover:text-foreground"
              : "cursor-not-allowed border-border/60 bg-muted/60 text-muted-foreground opacity-60"
          }`}
          aria-label="Clear all filters"
          title="Clear all filters"
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>Clear filters</span>
        </button>
      </div>

      <section
        aria-busy={isLoading}
        className="[&>div>div]:overflow-x-clip max-md:[&>div>div]:overflow-x-visible h-[600px] max-md:h-[calc(100dvh-420px)] max-md:min-h-[220px] w-full shrink-0 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_24px_rgba(30,64,110,0.08)]"
      >
        <div className="h-full overflow-y-auto overflow-x-hidden max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Table className="w-full table-fixed max-md:min-w-[760px]">
            <TableHeader>
              <TableRow className="h-10 hover:bg-transparent">
                {[
                  "Flow Name",
                  "Run ID",
                  "Start Time",
                  "Duration",
                  "Status",
                  "Inspect",
                ].map((heading) => (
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
                    colSpan={6}
                    className="h-40 text-center text-sm text-destructive"
                    role="alert"
                  >
                    {error}
                  </TableCell>
                </TableRow>
              ) : filteredFlowRuns.length > 0 ? (
                filteredFlowRuns.map(
                  ({
                    run,
                    runStatus,
                    formattedStartTime: startTime,
                    formattedDuration: duration,
                  }) => {
                    const flowName = run.flow_name ?? "Unknown flow";

                    return (
                    <TableRow
                      key={run.id}
                      onClick={() => openFlowRun(run.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openFlowRun(run.id);
                        }
                      }}
                      tabIndex={0}
                      className="cursor-pointer border-b border-border/50 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 last:border-b-0"
                    >
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-3 font-semibold text-foreground sm:px-4"
                        title={flowName}
                      >
                        {flowName}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-muted-foreground sm:px-4"
                        title={run.id}
                      >
                        {run.id}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-muted-foreground sm:px-4"
                        title={startTime}
                      >
                        {startTime}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-muted-foreground sm:px-4"
                        title={duration}
                      >
                        {duration}
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <FlowRunStatusBadge status={runStatus} />
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            openFlowRun(run.id);
                          }}
                          aria-label={`Inspect ${flowName} run ${run.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/80 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-blue-300 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
                        >
                          <Eye size={14} aria-hidden="true" />
                          Inspect
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-40 text-center text-sm text-muted-foreground"
                  >
                    No flow runs found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Showing {filteredFlowRuns.length} of {flowRuns.length} flow runs
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={offset === 0 || isLoading}
            onClick={() => {
              setError(null);
              setLoadingMessage("Loading newer flow runs...");
              setIsLoading(true);
              setOffset((currentOffset) =>
                Math.max(0, currentOffset - PAGE_SIZE),
              );
            }}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            Newer
          </button>
          <button
            type="button"
            disabled={!hasMore || isLoading}
            onClick={() => {
              setError(null);
              setLoadingMessage("Loading older flow runs...");
              setIsLoading(true);
              setOffset((currentOffset) => currentOffset + PAGE_SIZE);
            }}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            Older
          </button>
        </div>
      </div>
    </div>
  );
}

export default FlowRuns;
