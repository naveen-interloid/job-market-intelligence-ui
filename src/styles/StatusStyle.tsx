export const statusStyles = {
  Running: "border-blue-200 bg-blue-200/20 text-blue-700",
  Scheduled: "border-violet-200 bg-violet-200/20 text-violet-700",
  Completed: "border-emerald-200 bg-emerald-200/20 text-emerald-700",
  Failed: "border-red-200 bg-red-200/20 text-red-700",
}

export const deploymentStatusStyles: Record<string, string> = {
  ready: "border-emerald-200 bg-emerald-200/20 text-emerald-700",
  paused: "border-violet-200 bg-violet-200/20 text-violet-700",
  "not ready": "border-red-200 bg-red-200/20 text-red-700",
  disabled: "border-slate-200 bg-slate-200/20 text-slate-700",
  unknown: "border-slate-200 bg-slate-200/20 text-slate-700",
};

export const levelStyles = {
  INFO: "border-blue-200 bg-blue-200/20 text-blue-700",
  WARN: "border-amber-200 bg-amber-200/20 text-amber-700",
  ERROR: "border-red-200 bg-red-200/20 text-red-700",
  DEBUG: "border-slate-200 bg-slate-200/20 text-slate-700",
};
