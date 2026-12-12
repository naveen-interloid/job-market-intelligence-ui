export const tableHeadClass =
  "sticky top-0 z-10 h-10 bg-muted px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:px-4";

export const tableRowClass =
  "border-b border-blue-200! transition-colors hover:bg-blue-100! dark:border-border! dark:hover:bg-blue-500/15! last:border-b-0";

export const interactiveTableRowClass = `cursor-pointer ${tableRowClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400`;

export const tableNameCellClass =
  "max-w-0 truncate whitespace-nowrap px-2 py-3 font-semibold text-foreground sm:px-4";

export const tableMonoCellClass =
  "max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-muted-foreground sm:px-4";

export const tableTextCellClass =
  "max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-muted-foreground sm:px-4";

export const tableEmptyCellClass =
  "h-40 text-center text-sm text-muted-foreground";

export const tableErrorCellClass =
  "h-40 text-center text-sm text-destructive";

const tablePanelBase =
  "[&>div>div]:overflow-x-clip max-md:[&>div>div]:overflow-x-visible w-full overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_24px_rgba(30,64,110,0.08)]";

export const tablePanelClass = tablePanelBase;

export const fullHeightTablePanelClass = `${tablePanelBase} h-[600px] max-md:h-[calc(100dvh-420px)] max-md:min-h-[220px] shrink-0`;

export const tableScrollClass =
  "h-full overflow-y-auto overflow-x-hidden max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export const fixedHeightTableScrollClass =
  "h-[650px] max-md:h-[calc(100dvh-420px)] max-md:min-h-[220px] overflow-y-auto overflow-x-hidden max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export const tableToolbarClass =
  "mb-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center";
