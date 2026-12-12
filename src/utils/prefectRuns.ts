import type { PrefectFlowRun, PrefectTaskRun } from "../types/prefect";
import { statusStyles } from "../styles/StatusStyle";

export type DashboardRunStatus =
  | "Completed"
  | "Failed"
  | "Running"
  | "Scheduled"
  | "Other";

export function getFlowRunStatusLabel(run: PrefectFlowRun): string {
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
      return run.state_name ?? "Unknown";
  }
}

export function getDashboardRunStatus(run: PrefectFlowRun): DashboardRunStatus {
  const status = getFlowRunStatusLabel(run);
  return status === "Completed" ||
    status === "Failed" ||
    status === "Running" ||
    status === "Scheduled"
    ? status
    : "Other";
}

export function getTaskStatus(task: PrefectTaskRun): string {
  if (task.state_name) return task.state_name;
  const state = task.state_type;
  if (!state) return "Unknown";
  return state.charAt(0).toUpperCase() + state.slice(1).toLowerCase();
}

export function getTaskStatusStyle(status: string): string {
  switch (status.toLowerCase()) {
    case "running":
      return statusStyles.Running;
    case "scheduled":
    case "pending":
      return statusStyles.Scheduled;
    case "completed":
    case "succeeded":
      return statusStyles.Completed;
    case "failed":
    case "crashed":
    case "cancelled":
      return statusStyles.Failed;
    default:
      return "border-slate-200 bg-slate-200/20 text-slate-700";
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
