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

export const flowRunData: FlowRunRecord[] = [
  {
    id: "1",
    flowName: "remoteok-ingestion",
    runId: "run-20261209-100004",
    startTime: "2026-12-09 10:00:04",
    duration: "Running",
    status: "Running",
    triggeredBy: "Schedule",
  },
  {
    id: "2",
    flowName: "himalayas-ingestion",
    runId: "run-20261209-100002",
    startTime: "2026-12-09 10:00:02",
    duration: "2m 18s",
    status: "Failed",
    triggeredBy: "Schedule",
  },
  {
    id: "3",
    flowName: "source-dispatcher",
    runId: "run-20261209-080000",
    startTime: "2026-12-09 08:00:00",
    duration: "1m 42s",
    status: "Completed",
    triggeredBy: "Schedule",
  },
  {
    id: "4",
    flowName: "python-jobs-ingestion",
    runId: "run-20261209-020000",
    startTime: "2026-12-09 02:00:00",
    duration: "4m 06s",
    status: "Completed",
    triggeredBy: "Schedule",
  },
  {
    id: "5",
    flowName: "job-enrichment",
    runId: "run-20261209-000000",
    startTime: "2026-12-09 00:00:00",
    duration: "3m 31s",
    status: "Completed",
    triggeredBy: "Schedule",
  },
  {
    id: "6",
    flowName: "remoteok-ingestion",
    runId: "run-20261208-220000",
    startTime: "2026-12-08 22:00:00",
    duration: "2m 54s",
    status: "Completed",
    triggeredBy: "Schedule",
  },
  {
    id: "7",
    flowName: "himalayas-ingestion",
    runId: "run-20261208-220003",
    startTime: "2026-12-08 22:00:03",
    duration: "2m 47s",
    status: "Completed",
    triggeredBy: "Schedule",
  },
  {
    id: "8",
    flowName: "source-dispatcher",
    runId: "run-20261208-200000",
    startTime: "2026-12-08 20:00:00",
    duration: "1m 38s",
    status: "Completed",
    triggeredBy: "Manual",
  },
  {
    id: "9",
    flowName: "python-jobs-ingestion",
    runId: "run-20261208-020000",
    startTime: "2026-12-08 02:00:00",
    duration: "Scheduled",
    status: "Scheduled",
    triggeredBy: "Schedule",
  },
  {
    id: "10",
    flowName: "job-enrichment",
    runId: "run-20261208-000000",
    startTime: "2026-12-08 00:00:00",
    duration: "3m 12s",
    status: "Completed",
    triggeredBy: "Schedule",
  },
];
