export interface PrefectDeployment {
  id: string;
  name: string;
  flow_id: string;
  work_pool_name: string | null;
  paused: boolean;
  status: string | null;
  updated: string | null;
  schedules: PrefectSchedule[];
}

export interface PrefectSchedule {
  active: boolean;
  schedule: {
    interval?: number;
    cron?: string;
    rrule?: string;
    timezone?: string;
  };
}

export interface PrefectLog {
  id: string;
  timestamp: string;
  level: number;
  name: string;
  message: string;
  flow_run_id: string | null;
  flow_name: string | null;
}

export interface PrefectLogPage {
  logs: PrefectLog[];
  hasMore: boolean;
}

export interface PrefectTaskRun {
  id: string;
  name: string;
  flow_run_id: string | null;
  flow_name: string | null;
  task_key: string;
  start_time: string | null;
  end_time: string | null;
  total_run_time: number;
  state_type: string | null;
  state_name: string | null;
  run_count: number;
}

export interface PrefectTaskRunPage {
  taskRuns: PrefectTaskRun[];
  hasMore: boolean;
}

export interface PrefectFlowRun {
  id: string;
  name: string;
  flow_id: string;
  flow_name: string | null;
  start_time: string | null;
  end_time?: string | null;
  expected_start_time: string | null;
  created: string | null;
  total_run_time: number;
  state_type: string | null;
  state_name: string | null;
  deployment_id?: string | null;
  work_pool_name?: string | null;
  parameters?: Record<string, unknown>;
  tags?: string[];
  created_by?: {
    id?: string;
    display_value?: string;
    type?: string;
  } | null;
}

export interface PrefectFlowRunPage {
  flowRuns: PrefectFlowRun[];
  hasMore: boolean;
}

export interface PrefectFlowRunReference {
  id: string;
  flow_id: string;
}

export interface PrefectFlowReference {
  id: string;
  name: string;
}
