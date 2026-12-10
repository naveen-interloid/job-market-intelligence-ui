import { useEffect, useMemo, useState } from "react";

import OverviewKpiCards from "../components/OverviewKpiCards";
import ExecutionActivityHeatmap from "../components/ExecutionActivityHeatmap";
import SourceWiseIngestion from "../components/SourceWiseIngestion";
import RunStatusChart from "../components/RunStatusChart";
import FlowRunsChart from "../components/FlowRunsChart";
import StartupLoader from "../components/StartupLoader";
import { getPrefectFlowRuns } from "../services/prefect";
import type { PrefectFlowRun } from "../types/prefect";
import { getDashboardRunStatus } from "../utils/prefectRuns";

const RECENT_RUN_LIMIT = 100;
const PREVIEW_LOADED_AT = Date.now();
const dashboardPreviewRuns = createDashboardPreviewRuns(PREVIEW_LOADED_AT);

function createDashboardPreviewRuns(now: number): PrefectFlowRun[] {
  const previewStates = [
    { type: "COMPLETED", name: "Completed", duration: 142 },
    { type: "COMPLETED", name: "Completed", duration: 98 },
    { type: "FAILED", name: "Failed", duration: 73 },
    { type: "RUNNING", name: "Running", duration: 45 },
    { type: "SCHEDULED", name: "Scheduled", duration: 0 },
    { type: "COMPLETED", name: "Completed", duration: 186 },
    { type: "COMPLETED", name: "Completed", duration: 115 },
    { type: "COMPLETED", name: "Completed", duration: 91 },
    { type: "FAILED", name: "Failed", duration: 61 },
    { type: "COMPLETED", name: "Completed", duration: 128 },
    { type: "RUNNING", name: "Running", duration: 38 },
    { type: "SCHEDULED", name: "Scheduled", duration: 0 },
  ];
  const previewFlows = [
    { id: "flow-1", name: "remoteok-ingestion" },
    { id: "flow-2", name: "himalayas-ingestion" },
    { id: "flow-3", name: "source-dispatcher" },
    { id: "flow-4", name: "python-jobs-ingestion" },
  ];

  return previewStates.map((state, index) => {
    const flow = previewFlows[index % previewFlows.length];
    const startTime = new Date(
      now - (index * 7 + (index % 4) * 2) * 60 * 60 * 1000,
    ).toISOString();

    return {
      id: `preview-run-${index + 1}`,
      name: `${flow.name}-preview`,
      flow_id: flow.id,
      flow_name: flow.name,
      start_time: startTime,
      end_time: null,
      expected_start_time: startTime,
      created: startTime,
      total_run_time: state.duration,
      state_type: state.type,
      state_name: state.name,
    };
  });
}

function Dashboard() {
  const [flowRuns, setFlowRuns] = useState<PrefectFlowRun[]>([]);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const displayedRuns =
    isLoading && flowRuns.length === 0 ? dashboardPreviewRuns : flowRuns;
  const displayedLoadedAt = loadedAt ?? PREVIEW_LOADED_AT;

  useEffect(() => {
    let active = true;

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

    for (const run of displayedRuns) {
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
      recentRuns: displayedRuns.length.toLocaleString(),
      flowsSeen: flowGroups.size.toLocaleString(),
      successfulRuns: counts.Completed.toLocaleString(),
      failedRuns: counts.Failed.toLocaleString(),
      successRate:
        terminalRuns > 0
          ? `${((counts.Completed / terminalRuns) * 100).toFixed(1)}%`
          : "—",
      averageDuration:
        durationCount > 0
          ? formatDuration(durationTotal / durationCount)
          : "—",
    };

    const statusData = [
      { status: "Completed", count: counts.Completed, fill: "#16a34a" },
      { status: "Failed", count: counts.Failed, fill: "#dc2626" },
      { status: "Running", count: counts.Running, fill: "#3b82f6" },
      { status: "Scheduled", count: counts.Scheduled, fill: "#a855f7" },
      { status: "Other", count: counts.Other, fill: "#94a3b8" },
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
  }, [displayedRuns]);

  return (
    <>
      {isLoading && <StartupLoader overlay message="Loading dashboard..." />}
      <main
        className={`h-full space-y-2 overflow-x-hidden overflow-y-auto pb-8 transition-opacity duration-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          isLoading ? "opacity-35" : ""
        }`}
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
                setIsLoading(true);
                setError(null);
                setRetryToken((value) => value + 1);
              }}
              className="shrink-0 font-medium underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}
        <OverviewKpiCards data={dashboardData.kpis} />

        <section className="mb-3 grid min-h-[420px] grid-cols-1 gap-3 xl:h-[320px] xl:grid-cols-2">
          <SourceWiseIngestion data={dashboardData.flowData} />
          <RunStatusChart data={dashboardData.statusData} />
        </section>

        <section className="mb-10 grid min-h-[380px] grid-cols-1 gap-3 xl:h-[380px] xl:grid-cols-2">
          <FlowRunsChart
            flowRuns={displayedRuns}
            loadedAt={displayedLoadedAt}
          />
          <ExecutionActivityHeatmap
            flowRuns={displayedRuns}
            loadedAt={displayedLoadedAt}
          />
        </section>
      </main>
    </>
  );
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remainingSeconds}s`;
}

export default Dashboard;
