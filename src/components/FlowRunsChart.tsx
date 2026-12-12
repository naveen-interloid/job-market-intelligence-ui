import { memo, useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import ChartTooltip, { type ChartTooltipState } from "./ChartTooltip";
import type { PrefectFlowRun } from "../types/prefect";
import { formatUtcWeekday } from "../utils/formatters";
import { rangeInMilliseconds, type TimeRange } from "../utils/timeRange";
import {
  getDashboardRunStatus,
  getDashboardRunTimestamp,
} from "../utils/prefectRuns";

type ChartPoint = {
  day: string;
  successful: number;
  failed: number;
};

const timeRangeDescription: Record<TimeRange, string> = {
  "24h": "Successful and failed runs over the last 24 hours",
  "7d": "Successful and failed runs over the last 7 days",
  "30d": "Successful and failed runs over the last 30 days",
};

function getPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const secants = points.slice(1).map((point, index) => {
    const previous = points[index];
    const dx = point.x - previous.x;
    return dx === 0 ? 0 : (point.y - previous.y) / dx;
  });

  const tangents = points.map((_, index) => {
    if (index === 0) return secants[0];
    if (index === points.length - 1) return secants[secants.length - 1];
    return (secants[index - 1] + secants[index]) / 2;
  });

  // Fritsch–Carlson monotonicity filter keeps the curve smooth without
  // overshooting the data points (so run counts never dip below zero).
  for (let index = 0; index < secants.length; index += 1) {
    const secant = secants[index];

    if (secant === 0) {
      tangents[index] = 0;
      tangents[index + 1] = 0;
      continue;
    }

    const alpha = tangents[index] / secant;
    const beta = tangents[index + 1] / secant;
    const magnitude = alpha * alpha + beta * beta;

    if (magnitude > 9) {
      const scale = 3 / Math.sqrt(magnitude);
      tangents[index] = scale * alpha * secant;
      tangents[index + 1] = scale * beta * secant;
    }
  }

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index];
    const next = points[index + 1];
    const controlX = (next.x - previous.x) / 3;

    path += ` C ${previous.x + controlX} ${
      previous.y + tangents[index] * controlX
    }, ${next.x - controlX} ${
      next.y - tangents[index + 1] * controlX
    }, ${next.x} ${next.y}`;
  }

  return path;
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
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);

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
      if (age < 0 || age > rangeInMilliseconds[timeRange]) continue;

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
            (rangeInMilliseconds["30d"] - age) / (7 * 24 * 60 * 60 * 1000),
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

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = Math.min(rect.width / width, rect.height / height);
    if (scale <= 0) return;

    const offsetX = (rect.width - width * scale) / 2;
    const offsetY = (rect.height - height * scale) / 2;
    const pointerX = (event.clientX - rect.left - offsetX) / scale;

    let closest = 0;
    let smallestDistance = Number.POSITIVE_INFINITY;
    successfulPoints.forEach((point, index) => {
      const distance = Math.abs(point.x - pointerX);
      if (distance < smallestDistance) {
        smallestDistance = distance;
        closest = index;
      }
    });

    const point = chartData[closest];
    const tooltipY =
      offsetY + Math.min(successfulPoints[closest].y, failedPoints[closest].y) * scale;

    setHoveredIndex(closest);
    setTooltip({
      x: offsetX + successfulPoints[closest].x * scale,
      y: tooltipY,
      below: tooltipY < 80,
      content: {
        title: point.day || "Run bucket",
        rows: [
          { label: "Successful", value: point.successful, color: "#16a34a" },
          { label: "Failed", value: point.failed, color: "#dc2626" },
        ],
        footer: `${point.successful + point.failed} total runs`,
      },
    });
  };

  const handlePointerLeave = () => {
    setHoveredIndex(null);
    setTooltip(null);
  };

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
              onClick={() => {
                setTimeRange(range);
                setHoveredIndex(null);
                setTooltip(null);
              }}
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

      <div className="relative h-[280px] min-h-0 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`Successful and failed flow runs over ${timeRange}.`}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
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
          {hoveredIndex !== null ? (
            <line
              x1={successfulPoints[hoveredIndex].x}
              x2={successfulPoints[hoveredIndex].x}
              y1={padding.top}
              y2={baseY}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
          ) : null}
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
        <ChartTooltip tooltip={tooltip} />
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
