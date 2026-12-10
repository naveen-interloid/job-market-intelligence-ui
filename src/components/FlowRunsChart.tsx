import { useMemo, useState } from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "./ui/chart";
import type { PrefectFlowRun } from "../types/prefect";
import {
  getDashboardRunStatus,
  getDashboardRunTimestamp,
} from "../utils/prefectRuns";

const flowChartConfig = {
  successful: {
    label: "Successful",
    color: "#16a34a",
  },
  failed: {
    label: "Failed",
    color: "#dc2626",
  },
} satisfies ChartConfig;

type TimeRange = "24h" | "7d" | "30d";

const rangeMilliseconds: Record<TimeRange, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

function FlowRunsChart({
  flowRuns,
  loadedAt,
}: {
  flowRuns: PrefectFlowRun[];
  loadedAt: number;
}) {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");

  const filteredChartData = useMemo(() => {
    const bucketCount = timeRange === "24h" ? 5 : timeRange === "7d" ? 7 : 4;
    const chartData = Array.from({ length: bucketCount }, (_, index) => ({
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
        chartData[index].day = new Intl.DateTimeFormat(undefined, {
          weekday: "short",
          timeZone: "UTC",
        }).format(day);
      }
    }

    for (const run of flowRuns) {
      const timestamp = getDashboardRunTimestamp(run);
      if (timestamp === null) continue;

      const age = loadedAt - timestamp;
      if (age < 0 || age > rangeMilliseconds[timeRange]) continue;

      const status = getDashboardRunStatus(run);
      if (status !== "Completed" && status !== "Failed") continue;

      let bucketIndex: number;
      if (timeRange === "24h") {
        const hoursAgo = age / (60 * 60 * 1000);
        bucketIndex =
          hoursAgo < 6
            ? 4
            : hoursAgo < 12
              ? 3
              : hoursAgo < 18
                ? 2
                : 1;
      } else if (timeRange === "7d") {
        const runDay = new Date(timestamp);
        runDay.setUTCHours(0, 0, 0, 0);
        const today = new Date(loadedAt);
        today.setUTCHours(0, 0, 0, 0);
        bucketIndex = Math.floor(
          (runDay.getTime() -
            (today.getTime() - 6 * 24 * 60 * 60 * 1000)) /
            (24 * 60 * 60 * 1000),
        );
      } else {
        bucketIndex = Math.min(
          3,
          Math.floor((rangeMilliseconds["30d"] - age) / (7 * 24 * 60 * 60 * 1000)),
        );
      }

      if (bucketIndex < 0 || bucketIndex >= chartData.length) continue;
      if (status === "Completed") chartData[bucketIndex].successful += 1;
      else chartData[bucketIndex].failed += 1;
    }

    return chartData;
  }, [flowRuns, loadedAt, timeRange]);

  const timeRangeDescription = {
    "24h": "Successful and failed runs over the last 24 hours",
    "7d": "Successful and failed runs over the last 7 days",
    "30d": "Successful and failed runs over the last 30 days",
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

      <ChartContainer
        config={flowChartConfig}
        loadingKey={timeRange}
        className="h-[280px] min-h-0 w-full"
      >
        <AreaChart
          accessibilityLayer
          data={filteredChartData}
          margin={{ left: 8, right: 8, top: 8 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            width={40}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            allowDecimals={false}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Area
            dataKey="successful"
            type="monotone"
            stroke="var(--color-successful)"
            fill="var(--color-successful)"
            fillOpacity={0.12}
            strokeWidth={2}
          />
          <Area
            dataKey="failed"
            type="monotone"
            stroke="var(--color-failed)"
            fill="var(--color-failed)"
            fillOpacity={0.08}
            strokeWidth={2}
          />
        </AreaChart>
      </ChartContainer>

      <div className="mt-4 flex shrink-0 flex-wrap justify-center gap-x-8 gap-y-3 px-2">
        {Object.entries(flowChartConfig).map(([key, config]) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: config.color }}
            />
            <span className="text-sm text-muted-foreground">
              {config.label}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

export default FlowRunsChart;
