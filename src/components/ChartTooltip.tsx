import type { ReactNode } from "react";

export type ChartTooltipRow = {
  label: string;
  value: string | number;
  color?: string;
};

export type ChartTooltipContent = {
  title: string;
  rows?: ChartTooltipRow[];
  footer?: ReactNode;
};

export type ChartTooltipState = {
  /** X position in pixels, relative to the chart container. */
  x: number;
  /** Y position in pixels, relative to the chart container. */
  y: number;
  /** Render the tooltip below the cursor instead of above it. */
  below?: boolean;
  content: ChartTooltipContent;
};

function ChartTooltip({ tooltip }: { tooltip: ChartTooltipState | null }) {
  if (!tooltip) return null;

  const { x, y, below = false, content } = tooltip;

  return (
    <div
      role="tooltip"
      className={`pointer-events-none absolute z-40 min-w-[9.5rem] -translate-x-1/2 rounded-xl border border-border bg-card/95 px-3 py-2 text-xs text-card-foreground shadow-lg ring-1 ring-black/5 backdrop-blur-sm ${
        below ? "" : "-translate-y-full"
      }`}
      style={{
        left: `clamp(88px, ${x}px, calc(100% - 88px))`,
        top: below ? y + 14 : y - 10,
      }}
    >
      <p className="font-semibold text-foreground">{content.title}</p>
      {content.rows && content.rows.length > 0 ? (
        <div className="mt-1.5 space-y-1">
          {content.rows.map((row) => (
            <div key={row.label} className="flex items-center gap-2">
              {row.color ? (
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
              ) : null}
              <span className="text-muted-foreground">{row.label}</span>
              <span className="ml-auto pl-3 font-semibold tabular-nums text-foreground">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {content.footer ? (
        <p className="mt-1.5 border-t border-border pt-1.5 text-[10px] text-muted-foreground">
          {content.footer}
        </p>
      ) : null}
    </div>
  );
}

export default ChartTooltip;
