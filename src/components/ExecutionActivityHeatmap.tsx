import { useMemo } from "react";

import { ChartLoadingOverlay } from "./ui/chart";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";
import type { PrefectFlowRun } from "../types/prefect";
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
  if (cell.failures >= 2) {
    return "bg-[#EF686E] text-white";
  }

  if (cell.failures === 1) {
    return "bg-[#F4B84D] text-white";
  }

  if (cell.count >= 22) {
    return "bg-[#3B82F6] text-white";
  }

  if (cell.count >= 16) {
    return "bg-[#80AEEF] text-white";
  }

  if (cell.count >= 9) {
    return "bg-[#B9D0F5] text-slate-700 dark:text-slate-900";
  }

  return "bg-[#DFE5EE] text-slate-600 dark:text-slate-800";
}

function ExecutionActivityHeatmap({
  flowRuns,
  loadedAt,
}: {
  flowRuns: PrefectFlowRun[];
  loadedAt: number;
}) {
  const activityData = useMemo(() => {
    const now = new Date(loadedAt);
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const days: ActivityDay[] = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() - 6 + index);
      return {
        day: new Intl.DateTimeFormat(undefined, {
          weekday: "short",
          timeZone: "UTC",
        }).format(date),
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

    return days;
  }, [flowRuns, loadedAt]);

  const peakActivity = activityData.reduce(
    (peak, day) =>
      day.values.reduce(
        (currentPeak, cell, index) =>
          cell.count > currentPeak.count
            ? {
                count: cell.count,
                day: day.day,
                time: timeSlots[index],
              }
            : currentPeak,
        peak,
      ),
    { count: 0, day: "", time: "" },
  );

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

      <div className="relative min-h-0 flex-1 px-5 py-4 sm:px-6">
        <TooltipProvider delay={150}>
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
                  <Tooltip key={`${day.day}-${timeSlots[index]}`}>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          aria-label={`${day.day}, ${timeSlots[index]} UTC: ${cell.count} executions, ${cell.failures} failures`}
                          className={`flex h-8 w-full items-center justify-center rounded-lg text-xs font-semibold transition-all hover:scale-[1.02] hover:ring-2 hover:ring-blue-400 hover:ring-offset-1 hover:ring-offset-card sm:h-[30px] ${getCellColor(cell)}`}
                        >
                          {cell.count}
                        </button>
                      }
                    />

                    <TooltipContent>
                      <div className="space-y-1">
                        <p className="font-semibold">
                          {day.day} · {timeSlots[index]} UTC
                        </p>
                        <p>{cell.count} executions</p>
                        <p>{cell.failures} failures</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            ))}
          </div>
        </TooltipProvider>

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
        <ChartLoadingOverlay />
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F4B84D]" />
            <span className="text-[11px] text-muted-foreground">
              1 failure
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#EF686E]" />
            <span className="text-[11px] text-muted-foreground">
              2+ failures
            </span>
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

export default ExecutionActivityHeatmap;
