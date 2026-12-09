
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

type IngestionSource = {
  name: string;
  fetched: number;
  ingested: number;
  failed: number;
  skipped: number;
};

// Illustrative data. Replace with API data when the backend is connected.
const sourceData: IngestionSource[] = [
  {
    name: "USA Jobs",
    fetched: 500,
    ingested: 450,
    failed: 8,
    skipped: 50,
  },
  {
    name: "RemoteOK",
    fetched: 520,
    ingested: 410,
    failed: 10,
    skipped: 100,
  },
  {
    name: "Himalayas",
    fetched: 430,
    ingested: 220,
    failed: 10,
    skipped: 200,
  },
  {
    name: "Python Jobs",
    fetched: 298,
    ingested: 90,
    failed: 8,
    skipped: 200,
  },
];

const chartConfig = {
  ingested: {
    label: "Ingested",
    color: "#16A34A",
  },
  failed: {
    label: "Failed",
    color: "#DC2626",
  },
  skipped: {
    label: "Skipped",
    color: "#94A3B8",
  },
} satisfies ChartConfig;

function SourceWiseIngestion() {
  const totalFetched = sourceData.reduce(
    (total, source) => total + source.fetched,
    0,
  );

  const totalIngested = sourceData.reduce(
    (total, source) => total + source.ingested,
    0,
  );

  const totalSkipped = sourceData.reduce(
    (total, source) => total + source.skipped,
    0,
  );

  const overallPercentage =
    totalFetched > 0
      ? ((totalIngested / totalFetched) * 100).toFixed(1)
      : "0.0";

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      {/* Header */}
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-card-foreground">
            Source-wise Ingestion
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            Job ingestion performance by data source
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          {sourceData.length} Sources
        </span>
      </div>

      {/* Chart legend */}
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

      {/* Stacked horizontal bar chart */}
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden pr-1">
        <ChartContainer
          config={chartConfig}
          className="h-full min-h-0 w-full"
        >
          <BarChart
            data={sourceData}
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
              tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            />

            <YAxis
              type="category"
              dataKey="name"
              width={88}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />

            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent />}
            />

            <Bar
              dataKey="ingested"
              stackId="source"
              fill="var(--color-ingested)"
              radius={[4, 0, 0, 4]}
            />

            <Bar
              dataKey="failed"
              stackId="source"
              fill="var(--color-failed)"
            />

            <Bar
              dataKey="skipped"
              stackId="source"
              fill="var(--color-skipped)"
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ChartContainer>
      </div>

      {/* Footer */}
      <div className="mt-3 flex shrink-0 items-center justify-between border-t border-border pt-3">
        <div>
          <p className="text-xs text-muted-foreground">
            Overall ingestion rate
          </p>

          <p className="mt-0.5 text-sm font-semibold text-card-foreground">
            {overallPercentage}%
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          {totalSkipped.toLocaleString()} skipped
        </p>
      </div>
    </article>
  );
}

export default SourceWiseIngestion;
