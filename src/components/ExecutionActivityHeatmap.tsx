
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";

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

const activityData: ActivityDay[] = [
  {
    day: "Mon",
    values: [
      { count: 6, failures: 0 },
      { count: 9, failures: 0 },
      { count: 16, failures: 1 },
      { count: 22, failures: 0 },
      { count: 18, failures: 0 },
      { count: 11, failures: 0 },
    ],
  },
  {
    day: "Tue",
    values: [
      { count: 5, failures: 0 },
      { count: 11, failures: 0 },
      { count: 19, failures: 0 },
      { count: 24, failures: 1 },
      { count: 21, failures: 0 },
      { count: 12, failures: 0 },
    ],
  },
  {
    day: "Wed",
    values: [
      { count: 7, failures: 0 },
      { count: 10, failures: 0 },
      { count: 18, failures: 2 },
      { count: 26, failures: 0 },
      { count: 19, failures: 1 },
      { count: 14, failures: 0 },
    ],
  },
  {
    day: "Thu",
    values: [
      { count: 6, failures: 0 },
      { count: 12, failures: 1 },
      { count: 21, failures: 0 },
      { count: 28, failures: 0 },
      { count: 23, failures: 0 },
      { count: 15, failures: 0 },
    ],
  },
  {
    day: "Fri",
    values: [
      { count: 8, failures: 0 },
      { count: 13, failures: 0 },
      { count: 20, failures: 0 },
      { count: 25, failures: 2 },
      { count: 17, failures: 1 },
      { count: 10, failures: 0 },
    ],
  },
  {
    day: "Sat",
    values: [
      { count: 4, failures: 0 },
      { count: 6, failures: 0 },
      { count: 10, failures: 0 },
      { count: 13, failures: 0 },
      { count: 11, failures: 0 },
      { count: 7, failures: 0 },
    ],
  },
  {
    day: "Sun",
    values: [
      { count: 4, failures: 0 },
      { count: 7, failures: 0 },
      { count: 9, failures: 0 },
      { count: 14, failures: 1 },
      { count: 12, failures: 0 },
      { count: 8, failures: 0 },
    ],
  },
];

function getCellColor(cell: ActivityCell) {
  // Failure hotspots take priority over activity intensity.
  if (cell.failures >= 2) {
    return "bg-[#EF686E] text-white";
  }

  if (cell.failures === 1) {
    return "bg-[#F4B84D] text-white";
  }

  // Normal execution intensity.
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

function ExecutionActivityHeatmap() {

  const peakActivity = activityData.reduce(
    (peak, day) =>
      day.values.reduce(
        (currentPeak, cell, index) =>
          cell.count > currentPeak.count
            ? {
                count: cell.count,
                time: timeSlots[index],
              }
            : currentPeak,
        peak,
      ),
    { count: 0, time: "" },
  );

  return (
    <article className="flex h-[450px] min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Header */}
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
            {peakActivity.time} UTC
          </span>
        </div>
      </div>

      {/* Heatmap */}
      <div className="min-h-0 flex-1 px-5 py-4 sm:px-6">
        <TooltipProvider delayDuration={150}>
          <div className="space-y-2">
            {activityData.map((day) => (
              <div
                key={day.day}
                className="grid grid-cols-[36px_repeat(6,minmax(0,1fr))] items-center gap-1.5 sm:grid-cols-[48px_repeat(6,minmax(0,1fr))] sm:gap-2"
              >
                {/* Day label */}
                <span className="text-xs font-medium text-muted-foreground">
                  {day.day}
                </span>

                {/* Activity cells */}
                {day.values.map((cell, index) => (
                  <Tooltip key={`${day.day}-${timeSlots[index]}`}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={`${day.day}, ${timeSlots[index]} UTC: ${cell.count} executions, ${cell.failures} failures`}
                        className={`flex h-8 w-full items-center justify-center rounded-lg text-xs font-semibold transition-all hover:scale-[1.02] hover:ring-2 hover:ring-blue-400 hover:ring-offset-1 hover:ring-offset-card sm:h-[30px] ${getCellColor(cell)}`}
                      >
                        {cell.count}
                      </button>
                    </TooltipTrigger>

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

        {/* Time labels */}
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
      </div>

      {/* Footer / Legend */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
        {/* Failure legend */}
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

        {/* Activity intensity legend */}
        <div className="flex items-center gap-1">
          <span className="mr-1 text-[10px] text-muted-foreground">
            Less
          </span>

          {[
            "#DFE5EE",
            "#B9D0F5",
            "#80AEEF",
            "#3B82F6",
          ].map((color) => (
            <span
              key={color}
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: color }}
            />
          ))}

          <span className="ml-1 text-[10px] text-muted-foreground">
            More
          </span>
        </div>
      </div>
    </article>
  );
}

export default ExecutionActivityHeatmap;
