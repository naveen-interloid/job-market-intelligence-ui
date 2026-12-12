import type { ReactNode } from "react";

type TablePaginationProps = {
  summary: ReactNode;
  offset: number;
  hasMore: boolean;
  isLoading: boolean;
  onNewer: () => void;
  onOlder: () => void;
  className?: string;
};

function TablePagination({
  summary,
  offset,
  hasMore,
  isLoading,
  onNewer,
  onOlder,
  className = "mt-3 flex shrink-0 items-center justify-between gap-3",
}: TablePaginationProps) {
  return (
    <div className={className}>
      <p className="text-xs text-muted-foreground">{summary}</p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={offset === 0 || isLoading}
          onClick={onNewer}
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Newer
        </button>
        <button
          type="button"
          disabled={!hasMore || isLoading}
          onClick={onOlder}
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Older
        </button>
      </div>
    </div>
  );
}

export default TablePagination;
