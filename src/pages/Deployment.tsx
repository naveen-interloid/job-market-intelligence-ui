import { useMemo, useState } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";

type FlowRunStatus = "Running" | "Scheduled" | "Completed" | "Failed";
type DeploymentStatus = "Ready" | "Paused";

interface DeploymentRecord {
  id: string;
  name: string;
  flowName: string;
  schedule: string;
  nextRun: string;
  lastRun: string;
  lastStatus: FlowRunStatus;
  status: DeploymentStatus;
}

const deploymentData: DeploymentRecord[] = [
  {
    id: "1",
    name: "remoteok-ingestion",
    flowName: "remoteok-ingestion",
    schedule: "Every 6 hours",
    nextRun: "2026-12-09 16:00:00",
    lastRun: "2026-12-09 10:00:04",
    lastStatus: "Running",
    status: "Ready",
  },
  {
    id: "2",
    name: "himalayas-ingestion",
    flowName: "himalayas-ingestion",
    schedule: "Every 6 hours",
    nextRun: "2026-12-09 16:00:00",
    lastRun: "2026-12-09 10:00:04",
    lastStatus: "Failed",
    status: "Ready",
  },
  {
    id: "3",
    name: "source-dispatcher",
    flowName: "source-dispatcher",
    schedule: "Every 6 hours",
    nextRun: "2026-12-09 18:00:00",
    lastRun: "2026-12-09 12:00:00",
    lastStatus: "Completed",
    status: "Ready",
  },
  {
    id: "4",
    name: "python-jobs-ingestion",
    flowName: "python-jobs-ingestion",
    schedule: "Daily at 02:00 UTC",
    nextRun: "2026-12-10 02:00:00",
    lastRun: "2026-12-09 02:00:00",
    lastStatus: "Scheduled",
    status: "Ready",
  },
  {
    id: "5",
    name: "job-enrichment",
    flowName: "job-enrichment",
    schedule: "Every 4 hours",
    nextRun: "2026-12-09 20:00:00",
    lastRun: "2026-12-09 12:00:00",
    lastStatus: "Completed",
    status: "Paused",
  },
];

const statusStyles: Record<FlowRunStatus, string> = {
  Running: "border-blue-200 bg-blue-100 text-blue-700",
  Scheduled: "border-violet-200 bg-violet-100 text-violet-700",
  Completed: "border-emerald-200 bg-emerald-100 text-emerald-700",
  Failed: "border-red-200 bg-red-100 text-red-700",
};

function FlowStatusBadge({ status }: { status: FlowRunStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function ActiveBadge({ status }: { status: DeploymentStatus }) {
  const isActive = status === "Ready";

  return (
    <span
      className={`inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium shadow-sm ${
        isActive
          ? "bg-white/80 text-slate-700"
          : "bg-slate-200/80 text-slate-600"
      }`}
    >
      {isActive ? "Active" : "Paused"}
    </span>
  );
}

function Deployment() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredDeployments = useMemo(() => {
    return deploymentData.filter((deployment) => {
      const matchesSearch =
        deployment.name.toLowerCase().includes(search.toLowerCase()) ||
        deployment.flowName.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || deployment.lastStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter]);


  return (

        <main className="min-w-0 lg:px-[220px]">

          {/* Deployment table */}
          <section className="w-full max-w-6xl overflow-hidden rounded-2xl border border-white/80 bg-white/50 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl">
            {" "}
            <div className="h-[560px] min-h-[560px] overflow-auto">
              <Table className="min-w-[1200px]">
                {/* Compact header */}
                <TableHeader className="sticky top-0 z-10 bg-slate-100/95 backdrop-blur-md">
                  <TableRow className="h-10 border-b border-slate-300 hover:bg-transparent">
                    {[
                      "Deployment Name",
                      "Associated Flow",
                      "Schedule",
                      "Next Scheduled Run",
                      "Last Execution",
                      "Last Status",
                      "Active",
                    ].map((heading) => (
                      <TableHead
                        key={heading}
                        className="h-10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {heading}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredDeployments.length > 0 ? (
                    filteredDeployments.map((deployment) => (
                      <TableRow
                        key={deployment.id}
                        className="border-b border-slate-300/80 transition-colors hover:bg-white/60 last:border-b-0"
                      >
                        <TableCell className="px-4 py-4 font-semibold text-slate-800">
                          {deployment.name}
                        </TableCell>

                        <TableCell className="px-4 py-4 font-mono text-sm text-slate-700">
                          {deployment.flowName}
                        </TableCell>

                        <TableCell className="px-4 py-4 font-mono text-sm text-slate-700">
                          {deployment.schedule}
                        </TableCell>

                        <TableCell className="px-4 py-4 text-sm text-slate-700">
                          {deployment.nextRun}
                        </TableCell>

                        <TableCell className="px-4 py-4 text-sm text-slate-700">
                          {deployment.lastRun}
                        </TableCell>

                        <TableCell className="px-4 py-4">
                          <FlowStatusBadge status={deployment.lastStatus} />
                        </TableCell>

                        <TableCell className="px-4 py-4">
                          <ActiveBadge status={deployment.status} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="h-40 text-center text-sm text-slate-500"
                      >
                        No deployments found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          <p className="mt-3 text-xs text-slate-500">
            Showing {filteredDeployments.length} of {deploymentData.length}{" "}
            deployments
          </p>
        </main>
  );
}

export default Deployment;
