export const routeLoaders = {
  dashboard: () => import("./pages/Dashboard"),
  flowRuns: () => import("./pages/FlowRuns"),
  deployments: () => import("./pages/Deployment"),
  taskRuns: () => import("./pages/TaskRuns"),
  executionLogs: () => import("./pages/ExecutionLogs"),
  flowRunInspect: () => import("./pages/FlowRunInspect"),
} as const;

export function preloadRoute(pathname: string): void {
  if (pathname.startsWith("/flow-runs/")) {
    void routeLoaders.flowRunInspect();
    return;
  }

  switch (pathname) {
    case "/flow-runs":
      void routeLoaders.flowRuns();
      break;
    case "/deployments":
      void routeLoaders.deployments();
      break;
    case "/task-monitor":
      void routeLoaders.taskRuns();
      break;
    case "/execution-logs":
      void routeLoaders.executionLogs();
      break;
    case "/dashboard":
    default:
      void routeLoaders.dashboard();
      break;
  }
}
