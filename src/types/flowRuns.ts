export type FlowRunStatus = "Running" | "Scheduled" | "Completed" | "Failed";

export interface FlowRunRecord {
  id: string;
  flowName: string;
  runId: string;
  startTime: string;
  duration: string;
  status: FlowRunStatus;
  triggeredBy: string;
}
