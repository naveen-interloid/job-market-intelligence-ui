import { useState } from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Label,
  Pie,
  PieChart,
  XAxis,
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

// Mock data for flow run statuses
const statusData = [
  { status: "Successful", count: 186, fill: "#16a34a" },
  { status: "Failed", count: 4, fill: "#dc2626" },
  { status: "Running", count: 2, fill: "#2563eb" },
  { status: "Scheduled", count: 12, fill: "#8b5cf6" },
];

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

const statusChartConfig = {
  count: {
    label: "Flow Runs",
  },
} satisfies ChartConfig;

type TimeRange = keyof typeof chartDataByRange;

function OverviewCharts() {
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");

  const filteredChartData = chartDataByRange[timeRange];

  const totalRuns = statusData.reduce((total, item) => total + item.count, 0);

  const timeRangeDescription = {
    "24h": "Successful and failed runs over the last 24 hours",
    "7d": "Successful and failed runs over the last 7 days",
    "30d": "Successful and failed runs over the last 30 days",
  };

  return (
    <section className="grid grid-cols-1 gap-4 min-[1281px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {/* Flow Runs Over Time */}
      <article className="rounded-xl bg-white p-5 shadow-sm">
        {/* Chart Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Flow Runs Over Time
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {timeRangeDescription[timeRange]}
            </p>
          </div>

          {/* Time Range Filter */}
          <div className="flex items-center rounded-lg bg-gray-100 p-1">
            {(["24h", "7d", "30d"] as TimeRange[]).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  timeRange === range
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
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
          loadingKey={timeRange}
          className="h-[280px] w-full"
        >
          <AreaChart
            accessibilityLayer
            data={filteredChartData}
            margin={{ left: 8, right: 8, top: 8 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />

            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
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

        {/* Area Chart Legend */}
        <div className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-3 px-2">
          {Object.entries(flowChartConfig).map(([key, config]) => (
            <div key={key} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: config.color }}
              />

              <span className="text-sm text-slate-500">{config.label}</span>
            </div>
          ))}
        </div>
      </article>

      {/* Flow Run Status */}
      <article className="rounded-xl bg-white p-5 shadow-sm">
        {/* Chart Header */}
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Flow Run Status
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Distribution of flow run statuses
          </p>
        </div>

        <hr />

        {/* Donut Chart */}
        <ChartContainer
          config={statusChartConfig}
          className="mx-auto h-[220px] w-full"
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent />} />

            <Pie
              data={statusData}
              dataKey="count"
              nameKey="status"
              innerRadius={60}
              outerRadius={90}
              strokeWidth={5}
            >
              <Label
                content={({ viewBox }) => {
                  if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                    return (
                      <text
                        x={viewBox.cx}
                        y={viewBox.cy}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        <tspan
                          x={viewBox.cx}
                          y={viewBox.cy}
                          className="fill-foreground text-2xl font-bold"
                        >
                          {totalRuns}
                        </tspan>

                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 20}
                          className="fill-muted-foreground text-xs"
                        >
                          Total Runs
                        </tspan>
                      </text>
                    );
                  }

                  return null;
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>

        {/* Status Legend */}
        <div className="space-y-3">
          {statusData.map((item) => (
            <div
              key={item.status}
              className="flex items-center justify-between text-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: item.fill }}
                />

                <span className="text-slate-600">{item.status}</span>
              </div>

              <span className="font-medium text-slate-900">{item.count}</span>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}

export default OverviewCharts;
