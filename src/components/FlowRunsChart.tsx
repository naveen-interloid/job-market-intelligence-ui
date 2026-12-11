import { memo, useMemo, useState } from "react";

import type { PrefectFlowRun } from "../types/prefect";
import { formatUtcWeekday } from "../utils/formatters";
import {
  getDashboardRunStatus,
  getDashboardRunTimestamp,
} from "../utils/prefectRuns";

type TimeRange = "24h" | "7d" | "30d";
type ChartPoint = {
  day: string;
  successful: number;
  failed: number;
};

const rangeMilliseconds: Record<TimeRange, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

const timeRangeDescription: Record<TimeRange, string> = {
  "24h": "Successful and failed runs over the last 24 hours",
  "7d": "Successful and failed runs over the last 7 days",
  "30d": "Successful and failed runs over the last 30 days",
};

function getPath(points: Array<{ x: number; y: number }>): string {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}

function FlowRunsChartSkeleton() {
  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-5 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-36 rounded-md bg-muted animate-pulse" />
          <div className="h-3 w-56 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-9 w-44 rounded-lg bg-muted animate-pulse" />
      </div>
      <div className="h-[280px] w-full rounded-xl bg-muted animate-pulse" />
      <div className="mt-4 flex shrink-0 justify-center gap-8">
        <div className="h-3 w-20 rounded-md bg-muted animate-pulse" />
        <div className="h-3 w-16 rounded-md bg-muted animate-pulse" />
      </div>
    </article>
  );
}

function FlowRunsChart({
  flowRuns,
  loadedAt,
  isLoading,
}: {
  flowRuns: PrefectFlowRun[];
  loadedAt: number;
  isLoading: boolean;
}) {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");

  const chartData = useMemo(() => {
    const bucketCount = timeRange === "24h" ? 5 : timeRange === "7d" ? 7 : 4;
    const data: ChartPoint[] = Array.from({ length: bucketCount }, (_, index) => ({
      day:
        timeRange === "24h"
          ? ["00:00", "06:00", "12:00", "18:00", "23:59"][index]
          : timeRange === "7d"
            ? ""
            : `Week ${index + 1}`,
      successful: 0,
      failed: 0,
    }));

    if (timeRange === "7d") {
      for (let index = 0; index < bucketCount; index += 1) {
        const day = new Date(loadedAt);
        day.setUTCHours(0, 0, 0, 0);
        day.setUTCDate(day.getUTCDate() - (bucketCount - index - 1));
        data[index].day = formatUtcWeekday(day);
      }
    }

    const today = new Date(loadedAt);
    today.setUTCHours(0, 0, 0, 0);
    const firstDay = today.getTime() - 6 * 24 * 60 * 60 * 1000;

    for (const run of flowRuns) {
      const timestamp = getDashboardRunTimestamp(run);
      if (timestamp === null) continue;

      const age = loadedAt - timestamp;
      if (age < 0 || age > rangeMilliseconds[timeRange]) continue;

      const status = getDashboardRunStatus(run);
      if (status !== "Completed" && status !== "Failed") continue;

      let bucketIndex: number;
      if (timeRange === "24h") {
        bucketIndex = Math.min(
          4,
          Math.floor((24 * 60 * 60 * 1000 - age) / (6 * 60 * 60 * 1000)),
        );
      } else if (timeRange === "7d") {
        const runDay = new Date(timestamp);
        runDay.setUTCHours(0, 0, 0, 0);
        bucketIndex = Math.floor(
          (runDay.getTime() - firstDay) / (24 * 60 * 60 * 1000),
        );
      } else {
        bucketIndex = Math.min(
          3,
          Math.floor(
            (rangeMilliseconds["30d"] - age) / (7 * 24 * 60 * 60 * 1000),
          ),
        );
      }

      if (bucketIndex < 0 || bucketIndex >= data.length) continue;
      if (status === "Completed") data[bucketIndex].successful += 1;
      else data[bucketIndex].failed += 1;
    }

    return data;
  }, [flowRuns, loadedAt, timeRange]);

  if (isLoading) return <FlowRunsChartSkeleton />;

  const width = 640;
  const height = 250;
  const padding = { top: 16, right: 12, bottom: 34, left: 38 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maximum = Math.max(
    1,
    ...chartData.map((point) => Math.max(point.successful, point.failed)),
  );
  const pointsFor = (key: "successful" | "failed") =>
    chartData.map((point, index) => ({
      x:
        padding.left +
        (chartData.length === 1
          ? chartWidth / 2
          : (index / (chartData.length - 1)) * chartWidth),
      y: padding.top + chartHeight - (point[key] / maximum) * chartHeight,
      value: point[key],
      day: point.day,
    }));
  const successfulPoints = pointsFor("successful");
  const failedPoints = pointsFor("failed");
  const baseY = padding.top + chartHeight;
  const yTicks = [0, Math.ceil(maximum / 2), maximum];

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-5 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-card-foreground">
            Flow Runs Over Time
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {timeRangeDescription[timeRange]}
          </p>
        </div>

        <div className="flex items-center rounded-lg bg-muted p-1">
          {(["24h", "7d", "30d"] as TimeRange[]).map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setTimeRange(range)}
              aria-pressed={timeRange === range}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                timeRange === range
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {range === "24h"
                ? "24 Hours"
                : range === "7d"
                  ? "7 Days"
                  : "30 Days"}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[280px] min-h-0 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`Successful and failed flow runs over ${timeRange}.`}
        >
          <defs>
            <linearGradient
              id="successful-area-fill"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#16a34a" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#16a34a" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient
              id="failed-area-fill"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {yTicks.map((tick, index) => {
            const y =
              padding.top + chartHeight - (tick / maximum) * chartHeight;
            return (
              <g key={`${tick}-${index}`}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-muted-foreground"
                  fontSize="11"
                >
                  {tick}
                </text>
              </g>
            );
          })}
          <path
            d={`${getPath(successfulPoints)} L ${successfulPoints[successfulPoints.length - 1].x} ${baseY} L ${successfulPoints[0].x} ${baseY} Z`}
            fill="url(#successful-area-fill)"
          />
          <path
            d={`${getPath(failedPoints)} L ${failedPoints[failedPoints.length - 1].x} ${baseY} L ${failedPoints[0].x} ${baseY} Z`}
            fill="url(#failed-area-fill)"
          />
          <path
            d={getPath(successfulPoints)}
            fill="none"
            stroke="#16a34a"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={getPath(failedPoints)}
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {chartData.map((point, index) => {
            const x = successfulPoints[index].x;
            return (
              <g key={point.day}>
                <circle
                  cx={x}
                  cy={successfulPoints[index].y}
                  r="3.5"
                  fill="#16a34a"
                  stroke="var(--card)"
                  strokeWidth="1.5"
                >
                  <title>{`${point.day}: ${point.successful} successful runs`}</title>
                </circle>
                <circle
                  cx={x}
                  cy={failedPoints[index].y}
                  r="3.5"
                  fill="#dc2626"
                  stroke="var(--card)"
                  strokeWidth="1.5"
                >
                  <title>{`${point.day}: ${point.failed} failed runs`}</title>
                </circle>
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-muted-foreground"
                  fontSize="11"
                >
                  {point.day}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 flex shrink-0 flex-wrap justify-center gap-x-8 gap-y-3 px-2">
        {[
          { label: "Successful", color: "#16a34a" },
          { label: "Failed", color: "#dc2626" },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-sm text-muted-foreground">{item.label}</span>
          </div>
        ))}
      </div>
    </article>
  );
}

export default memo(FlowRunsChart);
