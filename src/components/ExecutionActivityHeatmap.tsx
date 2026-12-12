import { memo, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import ChartTooltip, { type ChartTooltipState } from "./ChartTooltip";
import type { PrefectFlowRun } from "../types/prefect";
import { formatUtcWeekday } from "../utils/formatters";
import {
  getDashboardRunStatus,
  getDashboardRunTimestamp,
} from "../utils/prefectRuns";

type ActivityCell = {
  count: number;
  failures: number;
};

type ActivityDay = {
  day: string;
  values: ActivityCell[];
};

const timeSlots = [
  "00:00",
  "04:00",
  "08:00",
  "12:00",
  "16:00",
  "20:00",
];

function getCellColor(cell: ActivityCell) {
  if (cell.failures >= 2) return "bg-[#EF686E] text-white";
  if (cell.failures === 1) return "bg-[#F4B84D] text-white";
  if (cell.count >= 22) return "bg-[#3B82F6] text-white";
  if (cell.count >= 16) return "bg-[#80AEEF] text-white";
  if (cell.count >= 9) return "bg-[#B9D0F5] text-slate-700 dark:text-slate-900";
  return "bg-[#DFE5EE] text-slate-600 dark:text-slate-800";
}

function HeatmapSkeleton() {
  return (
    <article className="flex h-[450px] min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="space-y-2">
          <div className="h-4 w-52 rounded-md bg-muted animate-pulse" />
          <div className="h-3 w-64 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="h-7 w-36 rounded-full bg-muted animate-pulse" />
      </div>
      {/* grid */}
      <div className="relative min-h-0 flex-1 px-5 py-4 sm:px-6">
        <div className="space-y-2">
          {Array.from({ length: 7 }).map((_, row) => (
            <div
              key={row}
              className="grid grid-cols-[36px_repeat(6,minmax(0,1fr))] items-center gap-1.5 sm:grid-cols-[48px_repeat(6,minmax(0,1fr))] sm:gap-2"
            >
              <div className="h-3 w-8 rounded-md bg-muted animate-pulse" />
              {Array.from({ length: 6 }).map((_, col) => (
                <div
                  key={col}
                  className="h-8 w-full rounded-lg bg-muted animate-pulse sm:h-[30px]"
                />
              ))}
            </div>
          ))}
        </div>
        {/* time labels row */}
        <div className="mt-3 grid grid-cols-[36px_repeat(6,minmax(0,1fr))] gap-1.5 sm:grid-cols-[48px_repeat(6,minmax(0,1fr))] sm:gap-2">
          <div />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="mx-auto h-3 w-8 rounded-md bg-muted animate-pulse" />
          ))}
        </div>
      </div>
      {/* footer */}
      <div className="flex shrink-0 items-center justify-between border-t border-border px-5 py-4 sm:px-6">
        <div className="flex gap-4">
          <div className="h-3 w-16 rounded-md bg-muted animate-pulse" />
          <div className="h-3 w-20 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-3 w-3 rounded-[3px] bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    </article>
  );
}

function ExecutionActivityHeatmap({
  flowRuns,
  loadedAt,
  isLoading,
}: {
  flowRuns: PrefectFlowRun[];
  loadedAt: number;
  isLoading: boolean;
}) {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const { activityData, peakActivity } = useHeatmapData(flowRuns, loadedAt);

  if (isLoading) return <HeatmapSkeleton />;

  const showTooltip = (
    event: ReactPointerEvent<HTMLButtonElement>,
    day: string,
    slot: string,
    cell: ActivityCell,
  ) => {
    const container = gridRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    setTooltip({
      x,
      y,
      below: y < 90,
      content: {
        title: `${day} · ${slot} UTC`,
        rows: [
          { label: "Executions", value: cell.count },
          {
            label: "Failures",
            value: cell.failures,
            color: cell.failures > 0 ? "#EF686E" : undefined,
          },
        ],
        footer: cell.failures > 0 ? "Failure hotspot" : undefined,
      },
    });
  };

  return (
    <article className="flex h-[450px] min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-card-foreground">
            7-Day Execution Activity Heatmap
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Run density and failure hotspots by 4-hour UTC window
          </p>
        </div>

        <div className="rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground">
          Peak:{" "}
          <span className="font-semibold text-foreground">
            {peakActivity.count > 0
              ? `${peakActivity.day} · ${peakActivity.time} UTC`
              : "—"}
          </span>
        </div>
      </div>

      <div
        ref={gridRef}
        className="relative min-h-0 flex-1 px-5 py-4 sm:px-6"
      >
        <div className="space-y-2">
          {activityData.map((day) => (
            <div
              key={day.day}
              className="grid grid-cols-[36px_repeat(6,minmax(0,1fr))] items-center gap-1.5 sm:grid-cols-[48px_repeat(6,minmax(0,1fr))] sm:gap-2"
            >
              <span className="text-xs font-medium text-muted-foreground">
                {day.day}
              </span>

              {day.values.map((cell, index) => (
                <button
                  key={timeSlots[index]}
                  type="button"
                  aria-label={`${day.day}, ${timeSlots[index]} UTC: ${cell.count} executions, ${cell.failures} failures`}
                  onPointerEnter={(event) =>
                    showTooltip(event, day.day, timeSlots[index], cell)
                  }
                  onPointerMove={(event) =>
                    showTooltip(event, day.day, timeSlots[index], cell)
                  }
                  onPointerLeave={() => setTooltip(null)}
                  className={`flex h-8 w-full items-center justify-center rounded-lg text-xs font-semibold transition-[transform,box-shadow] hover:scale-[1.02] hover:ring-2 hover:ring-blue-400 hover:ring-offset-1 hover:ring-offset-card sm:h-[30px] ${getCellColor(cell)}`}
                >
                  {cell.count}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-[36px_repeat(6,minmax(0,1fr))] gap-1.5 sm:grid-cols-[48px_repeat(6,minmax(0,1fr))] sm:gap-2">
          <div />
          {timeSlots.map((time) => (
            <span
              key={time}
              className="text-center text-[10px] text-muted-foreground sm:text-xs"
            >
              {time}
            </span>
          ))}
        </div>
        <ChartTooltip tooltip={tooltip} />
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F4B84D]" />
            <span className="text-[11px] text-muted-foreground">1 failure</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#EF686E]" />
            <span className="text-[11px] text-muted-foreground">2+ failures</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <span className="mr-1 text-[10px] text-muted-foreground">Less</span>
          {["#DFE5EE", "#B9D0F5", "#80AEEF", "#3B82F6"].map((color) => (
            <span
              key={color}
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: color }}
            />
          ))}
          <span className="ml-1 text-[10px] text-muted-foreground">More</span>
        </div>
      </div>
    </article>
  );
}

function useHeatmapData(flowRuns: PrefectFlowRun[], loadedAt: number) {
  return useMemo(() => {
    const now = new Date(loadedAt);
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const days: ActivityDay[] = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() - 6 + index);
      return {
        day: formatUtcWeekday(date),
        values: timeSlots.map(() => ({ count: 0, failures: 0 })),
      };
    });

    for (const run of flowRuns) {
      const timestamp = getDashboardRunTimestamp(run);
      if (timestamp === null) continue;

      const runDate = new Date(timestamp);
      const dayIndex = Math.floor(
        (Date.UTC(
          runDate.getUTCFullYear(),
          runDate.getUTCMonth(),
          runDate.getUTCDate(),
        ) -
          today.getTime()) /
          (24 * 60 * 60 * 1000),
      );
      if (dayIndex < -6 || dayIndex > 0) continue;

      const slot = Math.min(5, Math.floor(runDate.getUTCHours() / 4));
      const cell = days[dayIndex + 6].values[slot];
      cell.count += 1;
      if (getDashboardRunStatus(run) === "Failed") cell.failures += 1;
    }

    let peak = { count: 0, day: "", time: "" };
    for (const day of days) {
      for (let index = 0; index < day.values.length; index += 1) {
        const cell = day.values[index];
        if (cell.count > peak.count) {
          peak = { count: cell.count, day: day.day, time: timeSlots[index] };
        }
      }
    }

    return { activityData: days, peakActivity: peak };
  }, [flowRuns, loadedAt]);
}

export default memo(ExecutionActivityHeatmap);
