import type {
  PrefectDeployment,
  PrefectFlowRun,
  PrefectFlowRunPage,
  PrefectFlowRunReference,
  PrefectFlowReference,
  PrefectLog,
  PrefectLogPage,
  PrefectSchedule,
  PrefectTaskRun,
  PrefectTaskRunPage,
} from "../types/prefect.ts";
import { getPrefectApiBaseUrl } from "../config/env";

async function prefectRequest<T>(endpoint: string, body: unknown): Promise<T> {
  if (/^[a-z][a-z\d+.-]*:/i.test(endpoint) || endpoint.startsWith("//")) {
    throw new Error("Prefect API endpoint must be a relative path.");
  }

  const baseUrl = new URL(`${getPrefectApiBaseUrl()}/`);
  const url = new URL(endpoint.replace(/^\/+/, ""), baseUrl);
  if (url.origin !== baseUrl.origin || !url.pathname.startsWith(baseUrl.pathname)) {
    throw new Error(
      "Prefect API endpoint must stay within the configured API base URL.",
    );
  }

  const response = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Prefect request failed (${response.status}).`);
  }

  return (await response.json()) as T;
}

export async function getPrefectDeployments(): Promise<PrefectDeployment[]> {
  const deployments: PrefectDeployment[] = [];
  const pageSize = 200;
  let offset = 0;

  while (true) {
    const page = await prefectRequest<PrefectDeployment[]>(
      "deployments/filter",
      { limit: pageSize, offset },
    );
    deployments.push(...page);

    if (page.length < pageSize) break;
    offset += page.length;
  }
  return deployments;
}

export function formatSchedules(schedules: PrefectSchedule[] = []): string {
  if (!schedules.length) return "Manual";

  return schedules
    .map(({ active, schedule }) => {
      let description = "No schedule";

      if (schedule.interval != null) {
        const seconds = schedule.interval;
        description =
          seconds % 3600 === 0
            ? `Every ${seconds / 3600} hour${seconds === 3600 ? "" : "s"}`
            : `Every ${seconds} seconds`;
      } else if (schedule.cron) {
        description = `Cron: ${schedule.cron}`;
      } else if (schedule.rrule) {
        description = `Calendar: ${schedule.rrule}`;
      }

      return active ? description : `${description} (inactive)`;
    })
    .join("; ");
}

export async function getPrefectLogs(
  offset: number,
  pageSize = 100,
): Promise<PrefectLogPage> {
  const logs = await prefectRequest<Omit<PrefectLog, "flow_name">[]>(
    "logs/filter",
    {
      offset,
      limit: pageSize,
      sort: "TIMESTAMP_DESC",
    },
  );

  const flowRunIds = [
    ...new Set(
      logs
        .map((log) => log.flow_run_id)
        .filter((flowRunId): flowRunId is string => flowRunId !== null),
    ),
  ];

  let flowNamesByRunId = new Map<string, string>();
  if (flowRunIds.length > 0) {
    const flowRuns = await prefectRequest<PrefectFlowRunReference[]>(
      "flow_runs/filter",
      {
        flow_runs: { id: { any_: flowRunIds } },
        limit: flowRunIds.length,
      },
    );
    const flowIds = [...new Set(flowRuns.map((flowRun) => flowRun.flow_id))];

    if (flowIds.length > 0) {
      const flows = await prefectRequest<PrefectFlowReference[]>(
        "flows/filter",
        {
          flows: { id: { any_: flowIds } },
          limit: flowIds.length,
        },
      );
      const flowNamesById = new Map(flows.map((flow) => [flow.id, flow.name]));
      flowNamesByRunId = new Map(
        flowRuns.map((flowRun) => [
          flowRun.id,
          flowNamesById.get(flowRun.flow_id) ?? "Unknown flow",
        ]),
      );
    }
  }

  const logsWithFlowNames = logs.map((log) => ({
    ...log,
    flow_name: log.flow_run_id
      ? (flowNamesByRunId.get(log.flow_run_id) ?? null)
      : null,
  }));

  return {
    logs: logsWithFlowNames,
    hasMore: logs.length === pageSize,
  };
}

export async function getPrefectTaskRuns(
  offset: number,
  pageSize = 100,
): Promise<PrefectTaskRunPage> {
  const taskRuns = await prefectRequest<Omit<PrefectTaskRun, "flow_name">[]>(
    "task_runs/filter",
    {
      offset,
      limit: pageSize,
      sort: "ID_DESC",
    },
  );

  const flowRunIds = [
    ...new Set(
      taskRuns
        .map((taskRun) => taskRun.flow_run_id)
        .filter((flowRunId): flowRunId is string => flowRunId !== null),
    ),
  ];

  const flowNamesByRunId = new Map<string, string>();
  if (flowRunIds.length > 0) {
    const flowRuns = await prefectRequest<PrefectFlowRunReference[]>(
      "flow_runs/filter",
      {
        flow_runs: { id: { any_: flowRunIds } },
        limit: flowRunIds.length,
      },
    );
    const flowIds = [...new Set(flowRuns.map((flowRun) => flowRun.flow_id))];

    if (flowIds.length > 0) {
      const flows = await prefectRequest<PrefectFlowReference[]>(
        "flows/filter",
        {
          flows: { id: { any_: flowIds } },
          limit: flowIds.length,
        },
      );
      const flowNamesById = new Map(flows.map((flow) => [flow.id, flow.name]));

      for (const flowRun of flowRuns) {
        const flowName = flowNamesById.get(flowRun.flow_id);
        if (flowName) flowNamesByRunId.set(flowRun.id, flowName);
      }
    }
  }

  const taskRunsWithFlowNames = taskRuns.map((taskRun) => ({
    ...taskRun,
    flow_name: taskRun.flow_run_id
      ? (flowNamesByRunId.get(taskRun.flow_run_id) ?? null)
      : null,
  }));

  return {
    taskRuns: taskRunsWithFlowNames,
    hasMore: taskRuns.length === pageSize,
  };
}

export async function getPrefectFlowRuns(
  offset: number,
  pageSize = 100,
): Promise<PrefectFlowRunPage> {
  const flowRuns = await prefectRequest<Omit<PrefectFlowRun, "flow_name">[]>(
    "flow_runs/filter",
    {
      offset,
      limit: pageSize,
      sort: "START_TIME_DESC",
    },
  );
  const flowIds = [...new Set(flowRuns.map((flowRun) => flowRun.flow_id))];
  const flowNamesById = new Map<string, string>();

  if (flowIds.length > 0) {
    const flows = await prefectRequest<PrefectFlowReference[]>(
      "flows/filter",
      {
        flows: { id: { any_: flowIds } },
        limit: flowIds.length,
      },
    );

    for (const flow of flows) {
      flowNamesById.set(flow.id, flow.name);
    }
  }

  return {
    flowRuns: flowRuns.map((flowRun) => ({
      ...flowRun,
      flow_name: flowNamesById.get(flowRun.flow_id) ?? null,
    })),
    hasMore: flowRuns.length === pageSize,
  };
}

export async function getPrefectFlowRun(
  flowRunId: string,
): Promise<PrefectFlowRun | null> {
  const [flowRun] = await prefectRequest<Omit<PrefectFlowRun, "flow_name">[]>(
    "flow_runs/filter",
    {
      flow_runs: { id: { any_: [flowRunId] } },
      limit: 1,
    },
  );

  if (!flowRun) return null;

  const [flow] = await prefectRequest<PrefectFlowReference[]>(
    "flows/filter",
    {
      flows: { id: { any_: [flowRun.flow_id] } },
      limit: 1,
    },
  );

  return {
    ...flowRun,
    flow_name: flow?.name ?? null,
  };
}

export async function getPrefectTaskRunsForFlow(
  flowRunId: string,
): Promise<PrefectTaskRun[]> {
  const taskRuns = await prefectRequest<Omit<PrefectTaskRun, "flow_name">[]>(
    "task_runs/filter",
    {
      flow_runs: { id: { any_: [flowRunId] } },
      limit: 200,
      sort: "ID_DESC",
    },
  );

  return taskRuns.map((taskRun) => ({
    ...taskRun,
    flow_name: null,
  }));
}

export async function getPrefectLogsForFlowRun(
  flowRunId: string,
): Promise<PrefectLog[]> {
  const logs = await prefectRequest<Omit<PrefectLog, "flow_name">[]>(
    "logs/filter",
    {
      logs: { flow_run_id: { any_: [flowRunId] } },
      limit: 200,
      sort: "TIMESTAMP_DESC",
    },
  );

  return logs.map((log) => ({
    ...log,
    flow_name: null,
  }));
}
