
import {
  BriefcaseBusiness,
  Database,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Clock,
} from "lucide-react";

interface KpiItem {
  label: string;
  value: string;
  description: string;
  icon: React.ElementType;
  color: string;
  descriptionColor: string;
}

const kpiData: KpiItem[] = [
  {
    label: "Total Jobs",
    value: "1,248",
    description: "Jobs collected",
    icon: BriefcaseBusiness,
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    descriptionColor: "text-emerald-700 dark:text-emerald-400",
  },
  {
    label: "Active Sources",
    value: "3",
    description: "Configured sources",
    icon: Database,
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    descriptionColor: "text-emerald-700 dark:text-emerald-400",
  },
  {
    label: "Successful Runs",
    value: "186",
    description: "Completed successfully",
    icon: CheckCircle2,
    color: "bg-green-500/10 text-green-600 dark:text-green-400",
    descriptionColor: "text-emerald-700 dark:text-emerald-400",
  },
  {
    label: "Failed Runs",
    value: "4",
    description: "Requires attention",
    icon: XCircle,
    color: "bg-red-500/10 text-red-600 dark:text-red-400",
    descriptionColor: "text-red-600 dark:text-red-400",
  },
  {
    label: "Success Rate",
    value: "97.9%",
    description: "Successful flow runs",
    icon: TrendingUp,
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    descriptionColor: "text-emerald-700 dark:text-emerald-400",
  },
  {
    label: "Average Duration",
    value: "2m 34s",
    description: "Average flow execution time",
    icon: Clock,
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    descriptionColor: "text-emerald-700 dark:text-emerald-400",
  },
];

function OverviewKpiCards() {
  return (
    <section className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      {kpiData.map((item) => {
        const Icon = item.icon;

        return (
          <article
            key={item.label}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-[18px]"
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

export default OverviewKpiCards;
