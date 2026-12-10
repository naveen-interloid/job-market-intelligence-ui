import type { PrefectFlowRun } from "../types/prefect";

export type DashboardRunStatus =
  | "Completed"
  | "Failed"
  | "Running"
  | "Scheduled"
  | "Other";

export function getDashboardRunStatus(run: PrefectFlowRun): DashboardRunStatus {
  switch (run.state_type?.toUpperCase()) {
    case "COMPLETED":
      return "Completed";
    case "FAILED":
    case "CRASHED":
    case "CANCELLED":
      return "Failed";
    case "RUNNING":
      return "Running";
    case "SCHEDULED":
      return "Scheduled";
    default:
      return "Other";
  }
}

export function getDashboardRunTimestamp(
  run: PrefectFlowRun,
): number | null {
  const timestamp = run.start_time ?? run.expected_start_time ?? run.created;
  if (!timestamp) return null;

  const parsed = new Date(timestamp).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}
