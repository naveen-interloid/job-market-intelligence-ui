
import { memo } from "react";
import {
  CheckCircle2,
  XCircle,
  TrendingUp,
  Clock,
  Activity,
  Workflow,
} from "./icons";
import type { DashboardKpis, KpiItem } from "../types/dashboard";

function KpiSkeleton() {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-[18px]">
      <div className="flex items-center justify-between gap-2">
        <div className="h-3 w-28 rounded-md bg-muted animate-pulse" />
        <div className="h-7 w-7 rounded-lg bg-muted animate-pulse" />
      </div>
      <div className="h-7 w-16 rounded-md bg-muted animate-pulse" />
      <div className="h-3 w-36 rounded-md bg-muted animate-pulse" />
    </article>
  );
}

function OverviewKpiCards({
  data,
  isLoading,
}: {
  data: DashboardKpis | null;
  isLoading: boolean;
}) {
  if (isLoading || !data) {
    return (
      <section className="pt-1 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <KpiSkeleton key={index} />
        ))}
      </section>
    );
  }

  const kpiData: KpiItem[] = [
    {
      label: "Recent Flow Runs",
      value: data.recentRuns,
      description: "Runs in the dashboard sample",
      icon: Activity,
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      descriptionColor: "text-muted-foreground",
    },
    {
      label: "Flows Seen",
      value: data.flowsSeen,
      description: "Distinct flows in the sample",
      icon: Workflow,
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      descriptionColor: "text-muted-foreground",
    },
    {
      label: "Successful Runs",
      value: data.successfulRuns,
      description: "Completed in the sample",
      icon: CheckCircle2,
      color: "bg-green-500/10 text-green-600 dark:text-green-400",
      descriptionColor: "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Failed Runs",
      value: data.failedRuns,
      description: "Requires attention",
      icon: XCircle,
      color: "bg-red-500/10 text-red-600 dark:text-red-400",
      descriptionColor: "text-red-600 dark:text-red-400",
    },
    {
      label: "Success Rate",
      value: data.successRate,
      description: "Completed vs. failed runs",
      icon: TrendingUp,
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      descriptionColor: "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Average Duration",
      value: data.averageDuration,
      description: "Runs with recorded duration",
      icon: Clock,
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
      descriptionColor: "text-muted-foreground",
    },
  ];

  return (
    <section className="pt-1 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      {kpiData.map((item) => {
        const Icon = item.icon;

        return (
          <article
            key={item.label}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-[18px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {item.label}
              </span>

              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.color}`}
              >
                <Icon size={16} strokeWidth={1.8} />
              </span>
            </div>

            <div className="text-2xl font-bold tracking-tight text-card-foreground">
              {item.value}
            </div>

            <p className={`text-xs ${item.descriptionColor}`}>
              {item.description}
            </p>
          </article>
        );
      })}
    </section>
  );
}

export default memo(OverviewKpiCards);
