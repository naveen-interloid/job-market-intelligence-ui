import { memo } from "react";
import type { RunStatusCount } from "../types/dashboard";

const radius = 72;
const circumference = 2 * Math.PI * radius;

function RunStatusChartSkeleton() {
  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 shrink-0 space-y-2">
        <div className="h-4 w-32 rounded-md bg-muted animate-pulse" />
        <div className="h-3 w-48 rounded-md bg-muted animate-pulse" />
      </div>
      <div className="shrink-0 border-t border-border" />
      <div className="relative mx-auto flex h-[220px] w-full max-w-[280px] shrink-0 items-center justify-center">
        {/* donut ring */}
        <div className="h-[180px] w-[180px] rounded-full border-[22px] border-muted animate-pulse" />
        {/* centre text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
          <div className="h-7 w-10 rounded-md bg-muted animate-pulse" />
          <div className="h-3 w-16 rounded-md bg-muted animate-pulse" />
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 shrink-0 rounded-sm bg-muted animate-pulse" />
              <div className="h-3 w-16 rounded-md bg-muted animate-pulse" />
            </div>
            <div className="h-3 w-6 rounded-md bg-muted animate-pulse" />
          </div>
        ))}
      </div>
    </article>
  );
}

function RunStatusChart({
  data,
  isLoading,
}: {
  data: RunStatusCount[];
  isLoading: boolean;
}) {
  if (isLoading) return <RunStatusChartSkeleton />;

  const totalRuns = data.reduce((total, item) => total + item.count, 0);
  const segments = data.map((item, index) => ({
    item,
    segmentLength:
      totalRuns > 0 ? (item.count / totalRuns) * circumference : 0,
    segmentOffset:
      totalRuns > 0
        ? (data
            .slice(0, index)
            .reduce((total, previous) => total + previous.count, 0) /
            totalRuns) *
          circumference
        : 0,
  }));

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 shrink-0">
        <h2 className="text-sm font-semibold text-card-foreground">
          Flow Run Status
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Distribution of flow run statuses
        </p>
      </div>

      <div className="shrink-0 border-t border-border" />

      <div
        className="relative mx-auto flex h-[220px] w-full max-w-[280px] shrink-0 items-center justify-center"
        role="img"
        aria-label={`Flow run status distribution. ${data
          .map((item) => `${item.status}: ${item.count}`)
          .join(", ")}`}
      >
        <svg
          viewBox="0 0 180 180"
          className="h-[180px] w-[180px] -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="var(--muted)"
            strokeWidth="22"
          />
          {segments.map(({ item, segmentLength, segmentOffset }) => {
            if (segmentLength <= 0) return null;

            return (
              <circle
                key={item.status}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={item.fill}
                strokeWidth="22"
                strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                strokeDashoffset={-segmentOffset}
              >
                <title>{`${item.status}: ${item.count}`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-foreground">{totalRuns}</span>
          <span className="text-xs text-muted-foreground">Total Runs</span>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
        {data.map((item) => (
          <div
            key={item.status}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: item.fill }}
              />
              <span className="truncate text-muted-foreground">
                {item.status}
              </span>
            </div>
            <span className="font-medium tabular-nums text-card-foreground">
              {item.count}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

export default memo(RunStatusChart);
