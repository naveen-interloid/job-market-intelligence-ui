import type { AppIcon } from "../components/icons";

export interface DashboardKpis {
  recentRuns: string;
  flowsSeen: string;
  successfulRuns: string;
  failedRuns: string;
  successRate: string;
  averageDuration: string;
}

export interface KpiItem {
  label: string;
  value: string;
  description: string;
  icon: AppIcon;
  color: string;
  descriptionColor: string;
}

export interface RunStatusCount {
  status: string;
  count: number;
  fill: string;
}

export interface FlowRunGroup {
  name: string;
  successful: number;
  failed: number;
  running: number;
  scheduled: number;
  other: number;
}
