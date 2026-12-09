import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import OverviewKpiCards from "../components/OverviewKpiCards";
import ExecutionActivityHeatmap from "../components/ExecutionActivityHeatmap";
import SourceWiseIngestion from "../components/SourceWiseIngestion";
import RunStatusChart from "../components/RunStatusChart";
import FlowRunsChart from "../components/FlowRunsChart";

function Dashboard({
  userName = "Naveen",
  userRole = "admin",
  lastSyncedAt = null,
  onSignOut,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const navigate = useNavigate();

  const isAdmin = ["admin", "administrator"].includes(
    userRole.trim().toLowerCase(),
  );

  return (
    <div className="min-h-screen p-3 sm:p-4">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isAdmin={isAdmin}
        flowRunCount={2}
        onClose={() => setIsSidebarOpen(false)}
        onToggleCollapse={() => setIsSidebarCollapsed((previous) => !previous)}
        onSignOut={onSignOut}
        isOpen={isSidebarOpen}
      />

      <main className="min-w-0 lg:px-[220px]">
        <div className="sticky top-5 z-50">
          <Header
            pageTitle="Overview"
            userName={userName}
            userRole={userRole}
            lastSyncedAt={lastSyncedAt}
            onAdminClick={() => navigate("/admin")}
            onSignOut={onSignOut}
            isMenuOpen={isSidebarOpen}
            onMenuClick={() => setIsSidebarOpen((prev) => !prev)}
          />
        </div>

        <div className="mt-6 space-y-2">
          <OverviewKpiCards />

          {/* Upper section */}
          {/* Upper section */}
          <section className="grid min-h-[420px] grid-cols-1 gap-3 mb-3 xl:h-[320px] xl:grid-cols-2">
            <SourceWiseIngestion />
            <RunStatusChart />
          </section>

          {/* Lower section */}
          <section className="grid min-h-[380px] grid-cols-1 gap-3 xl:h-[380px] xl:grid-cols-2">
            <FlowRunsChart />
            <ExecutionActivityHeatmap />
          </section>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
