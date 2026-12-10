import {
  Bar,
  BarChart,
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

type FlowRunGroup = {
  name: string;
  successful: number;
  failed: number;
  running: number;
  scheduled: number;
  other: number;
};

const chartConfig = {
  successful: {
    label: "Completed",
    color: "#16A34A",
  },
  failed: {
    label: "Failed",
    color: "#DC2626",
  },
  running: {
    label: "Running",
    color: "#3B82F6",
  },
  scheduled: {
    label: "Scheduled",
    color: "#A855F7",
  },
} satisfies ChartConfig;

function SourceWiseIngestion({ data }: { data: FlowRunGroup[] }) {
  const completed = data.reduce((total, flow) => total + flow.successful, 0);
  const failed = data.reduce((total, flow) => total + flow.failed, 0);
  const running = data.reduce((total, flow) => total + flow.running, 0);
  const scheduled = data.reduce((total, flow) => total + flow.scheduled, 0);
  const yAxisWidth = Math.max(
    88,
    ...data.map((flow) => Math.ceil(flow.name.length * 7 + 12)),
  );

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-card-foreground">
            Flow Run Volume by Flow
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Recent execution status by flow
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          {data.length} Flows
        </span>
      </div>

      <div className="mb-3 flex shrink-0 flex-wrap items-center gap-4">
        {Object.entries(chartConfig).map(([key, config]) => (
          <div key={key} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: config.color }}
            />
            <span className="text-[11px] text-muted-foreground">
              {config.label}
            </span>
          </div>
        ))}
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden pr-1">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No flow runs are available in the recent sample.
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="h-full min-h-0 w-full"
          >
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 12, bottom: 4, left: 0 }}
              barCategoryGap="30%"
            >
              <CartesianGrid
                horizontal={false}
                stroke="var(--border)"
                strokeDasharray="3 3"
              />
              <XAxis
                type="number"
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={yAxisWidth}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar
                dataKey="successful"
                stackId="flow"
                fill="var(--color-successful)"
                radius={[4, 0, 0, 4]}
                animationDuration={900}
                maxBarSize={18}
              />
              <Bar
                dataKey="failed"
                stackId="flow"
                fill="var(--color-failed)"
                animationDuration={900}
                maxBarSize={18}
              />
              <Bar
                dataKey="running"
                stackId="flow"
                fill="var(--color-running)"
                animationDuration={900}
                maxBarSize={18}
              />
              <Bar
                dataKey="scheduled"
                stackId="flow"
                fill="var(--color-scheduled)"
                animationDuration={900}
                maxBarSize={18}
              />
              <Bar
                dataKey="other"
                stackId="flow"
                fill="var(--color-other)"
                radius={[0, 4, 4, 0]}
                animationDuration={900}
                maxBarSize={18}
              />
            </BarChart>
          </ChartContainer>
        )}
      </div>

      <div className="mt-3 flex shrink-0 items-center justify-between border-t border-border pt-3">
        <div>
          <p className="text-xs text-muted-foreground">Completed runs</p>
          <p className="mt-0.5 text-sm font-semibold text-card-foreground">
            {completed.toLocaleString()}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          {failed.toLocaleString()} failed · {running.toLocaleString()} running
          · {scheduled.toLocaleString()} scheduled
        </p>
      </div>
    </article>
  );
}

export default SourceWiseIngestion;
