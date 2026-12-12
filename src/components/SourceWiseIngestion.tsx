import { memo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import ChartTooltip, { type ChartTooltipState } from "./ChartTooltip";
import type { FlowRunGroup } from "../types/dashboard";

const series = [
  { key: "successful", label: "Completed", color: "#16a34a" },
  { key: "failed", label: "Failed", color: "#dc2626" },
  { key: "running", label: "Running", color: "#3b82f6" },
  { key: "scheduled", label: "Scheduled", color: "#a855f7" },
  { key: "other", label: "Other", color: "#94a3b8" },
] as const;

function SourceWiseIngestionSkeleton() {
  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="h-4 w-40 rounded-md bg-muted animate-pulse" />
          <div className="h-3 w-28 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-6 w-16 rounded-full bg-muted animate-pulse" />
      </div>
      <div className="mb-3 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-3 w-16 rounded-md bg-muted animate-pulse" />
        ))}
      </div>
      <div className="min-h-0 flex-1 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="grid grid-cols-[minmax(88px,30%)_minmax(0,1fr)] items-center gap-3">
            <div className="h-3 w-20 rounded-md bg-muted animate-pulse" />
            <div className="h-[18px] w-full rounded-sm bg-muted animate-pulse" />
          </div>
        ))}
      </div>
      <div className="mt-3 flex shrink-0 items-center justify-between border-t border-border pt-3">
        <div className="space-y-1.5">
          <div className="h-3 w-24 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-10 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-3 w-40 rounded-md bg-muted animate-pulse" />
      </div>
    </article>
  );
}

function SourceWiseIngestion({
  data,
  isLoading,
}: {
  data: FlowRunGroup[];
  isLoading: boolean;
}) {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);
  const articleRef = useRef<HTMLElement>(null);

  if (isLoading) return <SourceWiseIngestionSkeleton />;

  const completed = data.reduce((total, flow) => total + flow.successful, 0);
  const failed = data.reduce((total, flow) => total + flow.failed, 0);
  const running = data.reduce((total, flow) => total + flow.running, 0);
  const scheduled = data.reduce((total, flow) => total + flow.scheduled, 0);
  const maximum = Math.max(
    1,
    ...data.map((flow) =>
      series.reduce((total, item) => total + flow[item.key], 0),
    ),
  );

  const showTooltip = (
    event: ReactPointerEvent<HTMLSpanElement>,
    flow: FlowRunGroup,
    item: (typeof series)[number],
    total: number,
  ) => {
    const container = articleRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    setTooltip({
      x,
      y,
      below: y < 80,
      content: {
        title: flow.name,
        rows: [
          {
            label: item.label,
            value: `${flow[item.key]} runs`,
            color: item.color,
          },
          { label: "Total", value: `${total} runs` },
        ],
      },
    });
  };

  return (
    <article
      ref={articleRef}
      className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm"
    >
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

      <div className="mb-3 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
        {series.map((item) => (
          <div key={item.key} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-[11px] text-muted-foreground">
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <div className="min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden pr-1">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No flow runs are available in the recent sample.
          </div>
        ) : (
          data.map((flow) => {
            const total = series.reduce(
              (sum, item) => sum + flow[item.key],
              0,
            );
            return (
              <div
                key={flow.name}
                className="grid grid-cols-[minmax(88px,30%)_minmax(0,1fr)] items-center gap-3"
              >
                <span className="truncate text-[11px] text-muted-foreground">
                  {flow.name}
                </span>
                <div
                  className="flex h-[18px] min-w-0 overflow-hidden rounded-sm bg-muted/60"
                  role="img"
                  aria-label={`${flow.name}: ${series
                    .map((item) => `${flow[item.key]} ${item.label.toLowerCase()}`)
                    .join(", ")}`}
                >
                  {series.map((item) => {
                    const count = flow[item.key];
                    if (count === 0) return null;
                    return (
                      <span
                        key={item.key}
                        className="h-full min-w-[2px]"
                        style={{
                          width: `${(count / maximum) * 100}%`,
                          backgroundColor: item.color,
                        }}
                        onPointerEnter={(event) =>
                          showTooltip(event, flow, item, total)
                        }
                        onPointerMove={(event) =>
                          showTooltip(event, flow, item, total)
                        }
                        onPointerLeave={() => setTooltip(null)}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })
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
      <ChartTooltip tooltip={tooltip} />
    </article>
  );
}

export default memo(SourceWiseIngestion);
