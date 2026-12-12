type StatusBadgeProps = {
  status: string;
  style: string;
};

function StatusBadge({ status, style }: StatusBadgeProps) {
  return (
    <span
      data-status={status}
      className={`status-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export default StatusBadge;
