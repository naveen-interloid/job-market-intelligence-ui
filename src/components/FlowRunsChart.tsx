
import { useState } from "react";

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

// Mock data for different time ranges
const chartDataByRange = {
  "24h": [
    { day: "00:00", successful: 5, failed: 0 },
    { day: "06:00", successful: 8, failed: 1 },
    { day: "12:00", successful: 12, failed: 0 },
    { day: "18:00", successful: 10, failed: 1 },
    { day: "23:59", successful: 14, failed: 0 },
  ],

  "7d": [
    { day: "Mon", successful: 24, failed: 2 },
    { day: "Tue", successful: 32, failed: 1 },
    { day: "Wed", successful: 28, failed: 3 },
    { day: "Thu", successful: 38, failed: 2 },
    { day: "Fri", successful: 35, failed: 1 },
    { day: "Sat", successful: 42, failed: 2 },
    { day: "Sun", successful: 46, failed: 1 },
  ],

  "30d": [
    { day: "Week 1", successful: 120, failed: 3 },
    { day: "Week 2", successful: 145, failed: 2 },
    { day: "Week 3", successful: 135, failed: 4 },
    { day: "Week 4", successful: 160, failed: 2 },
  ],
};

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

type TimeRange = keyof typeof chartDataByRange;

function FlowRunsChart() {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");

  const filteredChartData = chartDataByRange[timeRange];

  const timeRangeDescription = {
    "24h": "Successful and failed runs over the last 24 hours",
    "7d": "Successful and failed runs over the last 7 days",
    "30d": "Successful and failed runs over the last 30 days",
  };

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      {/* Chart Header */}
      <div className="mb-5 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-card-foreground">
            Flow Runs Over Time
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            {timeRangeDescription[timeRange]}
          </p>
        </div>

        {/* Time Range Filter */}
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

      {/* Area Chart */}
      <ChartContainer
        config={flowChartConfig}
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

      {/* Chart Legend */}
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
