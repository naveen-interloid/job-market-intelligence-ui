import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { RotateCcw } from "../components/icons";
import FilterSelect from "../components/FilterSelect";
import StatusBadge from "../components/StatusBadge";
import TablePagination from "../components/TablePagination";
import TableSearchInput from "../components/TableSearchInput";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  interactiveTableRowClass,
  tableEmptyCellClass,
  tableErrorCellClass,
  tableHeadClass,
  tableMonoCellClass,
  tableNameCellClass,
  tableTextCellClass,
  tableToolbarClass,
  fullHeightTablePanelClass,
  tableScrollClass,
} from "../styles/tableStyles";
import { getPrefectTaskRuns } from "../services/prefect";
import type { PrefectTaskRun } from "../types/prefect";
import { formatDuration, formatShortTimestamp } from "../utils/formatters";
import {
  getTaskStatus,
  getTaskStatusStyle,
} from "../utils/prefectRuns";
import StartupLoader from "../components/StartupLoader";

const PAGE_SIZE = 100;

function TaskRuns() {
  const navigate = useNavigate();
  const { search: locationSearch } = useLocation();
  const initialQuery = new URLSearchParams(locationSearch).get("q") ?? "";

  const [taskRuns, setTaskRuns] = useState<PrefectTaskRun[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Loading task runs...");
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(initialQuery);
  const [flowFilter, setFlowFilter] = useState("All");

  useEffect(() => {
    let active = true;

    getPrefectTaskRuns(offset, PAGE_SIZE)
      .then(({ taskRuns: records, hasMore: moreAvailable }) => {
        if (!active) return;
        setTaskRuns(records);
        setHasMore(moreAvailable);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load task runs.",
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
        taskRuns
          .map((task) => task.flow_name)
          .filter((name): name is string => name !== null),
      ),
    ],
    [taskRuns],
  );
  const parsedTasks = useMemo(
    () =>
      taskRuns.map((task) => ({
        task,
        status: getTaskStatus(task),
        nameLower: task.name.toLowerCase(),
        flowNameLower: (task.flow_name ?? "").toLowerCase(),
        idLower: task.id.toLowerCase(),
        flowRunIdLower: (task.flow_run_id ?? "").toLowerCase(),
        formattedStartTime: formatShortTimestamp(task.start_time),
        formattedDuration: formatDuration(task.total_run_time),
      })),
    [taskRuns],
  );
  const hasActiveFilters = search.trim().length > 0 || flowFilter !== "All";

  const filteredTaskRuns = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return parsedTasks.filter((entry) => {
      const matchesSearch =
        !normalizedSearch ||
        entry.nameLower.includes(normalizedSearch) ||
        entry.flowNameLower.includes(normalizedSearch) ||
        entry.idLower.includes(normalizedSearch) ||
        entry.flowRunIdLower.includes(normalizedSearch) ||
        entry.status.toLowerCase().includes(normalizedSearch);
      const matchesFlow =
        flowFilter === "All" || entry.task.flow_name === flowFilter;

      return matchesSearch && matchesFlow;
    });
  }, [flowFilter, parsedTasks, search]);

  const openFlowRun = (flowRunId: string | null) => {
    if (flowRunId) {
      navigate(`/flow-runs/${encodeURIComponent(flowRunId)}`);
    }
  };

  const headings = [
    "Task Name",
    "Flow",
    "Task ID",
    "Start Time",
    "Duration",
    "Status",
    "Retries",
  ];

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {isLoading && (
        <StartupLoader overlay message={loadingMessage} />
      )}

      <div className="shrink-0 px-2 py-2">
        <h2 className="text-2xl font-semibold text-foreground">Task Runs</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review task executions, their parent flows, and their current status.
        </p>
      </div>

      <div className={tableToolbarClass}>
        <TableSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search tasks, or task IDs..."
          ariaLabel="Search tasks, or task IDs"
        />

        <FilterSelect
          label="Filter by flow"
          value={flowFilter}
          onChange={setFlowFilter}
          options={[
            { label: "All flows", value: "All" },
            ...flowNames.map((n) => ({ label: n, value: n })),
          ]}
          width="sm:w-56"
        />

        <button
          type="button"
          disabled={!hasActiveFilters}
          onClick={() => {
            setSearch("");
            setFlowFilter("All");
          }}
          className={`inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-100 sm:w-auto ${
            hasActiveFilters
              ? "cursor-pointer border-border bg-card/80 text-muted-foreground hover:border-blue-300 hover:bg-accent hover:text-foreground"
              : "cursor-not-allowed border-border/60 bg-muted/60 text-muted-foreground opacity-60"
          }`}
          aria-label="Clear all filters"
          data-tooltip="Clear all filters"
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>Clear filters</span>
        </button>
      </div>

      <section
        aria-busy={isLoading}
        className={fullHeightTablePanelClass}
      >
        <div className={tableScrollClass}>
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
              ) : filteredTaskRuns.length > 0 ? (
                filteredTaskRuns.map(
                  ({
                    task,
                    status,
                    formattedStartTime: startTime,
                    formattedDuration: duration,
                  }) => {
                    return (
                    <TableRow
                      key={task.id}
                      onClick={() => openFlowRun(task.flow_run_id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openFlowRun(task.flow_run_id);
                        }
                      }}
                      tabIndex={0}
                      className={interactiveTableRowClass}
                    >
                      <TableCell
                        className={tableNameCellClass}
                        data-tooltip={task.name}
                      >
                        {task.name}
                      </TableCell>
                      <TableCell
                        className={tableMonoCellClass}
                        data-tooltip={task.flow_name ?? ""}
                      >
                        {task.flow_name ?? "—"}
                      </TableCell>
                      <TableCell
                        className={tableMonoCellClass}
                        data-tooltip={task.id}
                      >
                        {task.id}
                      </TableCell>
                      <TableCell
                        className={tableTextCellClass}
                        data-tooltip={startTime}
                      >
                        {startTime}
                      </TableCell>
                      <TableCell
                        className={tableTextCellClass}
                        data-tooltip={duration}
                      >
                        {duration}
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <StatusBadge status={status} style={getTaskStatusStyle(status)} />
                      </TableCell>
                      <TableCell className="px-2 py-2 text-xs text-muted-foreground sm:px-4">
                        {Math.max(task.run_count - 1, 0)}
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
                    No task runs found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <TablePagination
        summary={<>Showing {filteredTaskRuns.length} task runs</>}
        offset={offset}
        hasMore={hasMore}
        isLoading={isLoading}
        onNewer={() => {
          setError(null);
          setLoadingMessage("Loading newer task runs...");
          setIsLoading(true);
          setOffset((currentOffset) => Math.max(0, currentOffset - PAGE_SIZE));
        }}
        onOlder={() => {
          setError(null);
          setLoadingMessage("Loading older task runs...");
          setIsLoading(true);
          setOffset((currentOffset) => currentOffset + PAGE_SIZE);
        }}
      />
    </div>
  );
}

export default TaskRuns;
