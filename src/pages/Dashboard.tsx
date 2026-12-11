import { useEffect, useMemo, useState } from "react";

import OverviewKpiCards from "../components/OverviewKpiCards";
import ExecutionActivityHeatmap from "../components/ExecutionActivityHeatmap";
import SourceWiseIngestion from "../components/SourceWiseIngestion";
import RunStatusChart from "../components/RunStatusChart";
import FlowRunsChart from "../components/FlowRunsChart";
import { getPrefectFlowRuns } from "../services/prefect";
import type { PrefectFlowRun } from "../types/prefect";
import { getDashboardRunStatus } from "../utils/prefectRuns";
import { formatDuration } from "../utils/formatters";

const RECENT_RUN_LIMIT = 100;

function Dashboard() {
  const [flowRuns, setFlowRuns] = useState<PrefectFlowRun[]>([]);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let active = true;

    setIsLoading(true);

    getPrefectFlowRuns(0, RECENT_RUN_LIMIT)
      .then(({ flowRuns: recentRuns }) => {
        if (!active) return;
        setFlowRuns(recentRuns);
        setLoadedAt(Date.now());
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load dashboard flow runs.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryToken]);

  const dashboardData = useMemo(() => {
    if (isLoading || flowRuns.length === 0) return null;

    const counts = {
      Completed: 0,
      Failed: 0,
      Running: 0,
      Scheduled: 0,
      Other: 0,
    };
    const flowGroups = new Map<
      string,
      {
        name: string;
        successful: number;
        failed: number;
        running: number;
        scheduled: number;
        other: number;
      }
    >();
    let durationTotal = 0;
    let durationCount = 0;

    for (const run of flowRuns) {
      const status = getDashboardRunStatus(run);
      counts[status] += 1;

      const flowName = run.flow_name ?? "Unknown flow";
      const group = flowGroups.get(flowName) ?? {
        name: flowName,
        successful: 0,
        failed: 0,
        running: 0,
        scheduled: 0,
        other: 0,
      };
      if (status === "Completed") group.successful += 1;
      if (status === "Failed") group.failed += 1;
      if (status === "Running") group.running += 1;
      if (status === "Scheduled") group.scheduled += 1;
      if (status === "Other") group.other += 1;
      flowGroups.set(flowName, group);

      if (run.total_run_time > 0 && Number.isFinite(run.total_run_time)) {
        durationTotal += run.total_run_time;
        durationCount += 1;
      }
    }

    const terminalRuns = counts.Completed + counts.Failed;
    const kpis = {
      recentRuns: flowRuns.length.toLocaleString(),
      flowsSeen: flowGroups.size.toLocaleString(),
      successfulRuns: counts.Completed.toLocaleString(),
      failedRuns: counts.Failed.toLocaleString(),
      successRate:
        terminalRuns > 0
          ? `${((counts.Completed / terminalRuns) * 100).toFixed(1)}%`
          : "—",
      averageDuration:
        durationCount > 0
          ? formatDuration(durationTotal / durationCount, 0)
          : "—",
    };

    const statusData = [
      { status: "Completed", count: counts.Completed, fill: "#16a34a" },
      { status: "Failed", count: counts.Failed, fill: "#dc2626" },
      { status: "Running", count: counts.Running, fill: "#3b82f6" },
      { status: "Scheduled", count: counts.Scheduled, fill: "#a855f7" },
    ];

    const flowData = [...flowGroups.values()]
      .sort(
        (left, right) =>
          right.successful +
          right.failed +
          right.running +
          right.scheduled +
          right.other -
          (left.successful +
            left.failed +
            left.running +
            left.scheduled +
            left.other),
      )
      .slice(0, 8);

    return { kpis, statusData, flowData };
  }, [flowRuns, isLoading]);

  return (
    <main
      aria-busy={isLoading}
      className="h-full space-y-2 overflow-x-hidden overflow-y-auto pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {error && (
        <div
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700"
          role="alert"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setRetryToken((value) => value + 1);
            }}
            className="shrink-0 font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      <OverviewKpiCards data={dashboardData?.kpis ?? null} isLoading={isLoading} />

      <section className="mb-3 grid min-h-[390px] grid-cols-1 gap-3 xl:h-[390px] xl:grid-cols-2">
        <SourceWiseIngestion data={dashboardData?.flowData ?? []} isLoading={isLoading} />
        <RunStatusChart data={dashboardData?.statusData ?? []} isLoading={isLoading} />
      </section>

      <section className="mb-10 grid min-h-[380px] grid-cols-1 gap-3 xl:h-[380px] xl:grid-cols-2">
        <FlowRunsChart
          flowRuns={flowRuns}
          loadedAt={loadedAt ?? Date.now()}
          isLoading={isLoading}
        />
        <ExecutionActivityHeatmap
          flowRuns={flowRuns}
          loadedAt={loadedAt ?? Date.now()}
          isLoading={isLoading}
        />
      </section>
    </main>
  );
}

export default Dashboard;
