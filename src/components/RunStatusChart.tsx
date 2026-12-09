
import {
  Label,
  Pie,
  PieChart,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "./ui/chart";

// Mock data for flow run statuses
const statusData = [
  { status: "Successful", count: 186, fill: "#16a34a" },
  { status: "Failed", count: 14, fill: "#dc2626" },
  { status: "Running", count: 12, fill: "#2563eb" },
  { status: "Scheduled", count: 12, fill: "#8b5cf6" },
];

const statusChartConfig = {
  count: {
    label: "Flow Runs",
  },
} satisfies ChartConfig;

function RunStatusChart() {
  const totalRuns = statusData.reduce(
    (total, item) => total + item.count,
    0,
  );

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      {/* Chart Header */}
      <div className="mb-4 shrink-0">
        <h2 className="text-sm font-semibold text-card-foreground">
          Flow Run Status
        </h2>

        <p className="mt-1 text-xs text-muted-foreground">
          Distribution of flow run statuses
        </p>
      </div>

      <div className="shrink-0 border-t border-border" />

      {/* Donut Chart */}
      <ChartContainer
        config={statusChartConfig}
        className="mx-auto h-[220px] w-full max-w-[280px] shrink-0"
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
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
        {statusData.map((item) => (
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

export default RunStatusChart;
