import { lazy, Suspense, useCallback, useState, type ReactNode } from "react";

import { logout } from "./services/auth";
import { ApiError } from "./services/app";
import type { UserResponse } from "./types/auth";
import { routeLoaders } from "./routePreload";
import { Navigate, ParamsProvider } from "./router";
import { useLocation, useNavigate } from "./routerContext";
import Header from "./components/Header";
import HoverTooltipLayer from "./components/HoverTooltipLayer";
import Sidebar from "./components/Sidebar";
import StartupLoader from "./components/StartupLoader";
import AuthCheck from "./components/AuthCheck";

const SignOutConfirmation = lazy(
  () => import("./components/SignOutConfirmation"),
);

const Dashboard = lazy(routeLoaders.dashboard);
const Deployment = lazy(routeLoaders.deployments);
const FlowRuns = lazy(routeLoaders.flowRuns);
const ExecutionLogs = lazy(routeLoaders.executionLogs);
const FlowRunInspect = lazy(routeLoaders.flowRunInspect);
const TaskRuns = lazy(routeLoaders.taskRuns);

function AppLayout({
  userName = "User",
  userRole = "",
  lastSyncedAt = null,
  children,
}: {
  userName?: string;
  userRole?: string;
  lastSyncedAt?: string | null;
  children: ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isSignOutConfirmationOpen, setIsSignOutConfirmationOpen] =
    useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const usesContainedScroll =
    pathname === "/dashboard" ||
    pathname === "/flow-runs" ||
    pathname === "/task-monitor";
  const isFlowRunInspect = pathname.startsWith("/flow-runs/");
  const pageTitle = {
    "/deployments": "Deployments",
    "/flow-runs": "Flow Runs",
    "/task-monitor": "Task Runs",
    "/execution-logs": "Execution Logs",
  }[pathname] ??
    (pathname.startsWith("/flow-runs/")
      ? "Flow Run Details"
      : "Overview");
  const isAdmin = ["admin", "administrator"].includes(
    userRole.trim().toLowerCase(),
  );

  const openSignOutConfirmation = useCallback(() => {
    setSignOutError(null);
    setIsSignOutConfirmationOpen(true);
  }, []);

  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);
  const toggleSidebarCollapse = useCallback(
    () => setIsSidebarCollapsed((previous) => !previous),
    [],
  );
  const toggleSidebarOpen = useCallback(
    () => setIsSidebarOpen((previous) => !previous),
    [],
  );
  const handleAdminClick = useCallback(() => navigate("/admin"), [navigate]);

  const confirmSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError(null);

    try {
      await logout();
      navigate("/login", { replace: true });
      setIsSignOutConfirmationOpen(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        navigate("/login", { replace: true });
        setIsSignOutConfirmationOpen(false);
        return;
      }

      setSignOutError(
        error instanceof Error
          ? error.message
          : "Sign out failed. Please try again.",
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div
      className={`p-3 sm:p-4 ${
        usesContainedScroll || isFlowRunInspect
          ? "h-screen overflow-hidden"
          : "min-h-screen"
      }`}
    >
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isAdmin={isAdmin}
        onClose={closeSidebar}
        onToggleCollapse={toggleSidebarCollapse}
        onSignOut={openSignOutConfirmation}
        isOpen={isSidebarOpen}
      />

      <div className="min-w-0 lg:px-[220px]">
        <div aria-hidden="true" className="h-[88px]" />
        <div
          className={`fixed left-3 right-3 top-3 z-[60] isolate pt-2 transition-[filter,opacity] duration-200 lg:left-[232px] lg:right-[232px] ${
            isSidebarOpen ? "blur-sm opacity-60" : ""
          }`}
        >
          <div className="relative z-10">
            <Header
              pageTitle={pageTitle}
              userName={userName}
              userRole={userRole}
              lastSyncedAt={lastSyncedAt}
              onAdminClick={handleAdminClick}
              onSignOut={openSignOutConfirmation}
              isMenuOpen={isSidebarOpen}
              onMenuClick={toggleSidebarOpen}
            />
          </div>
        </div>

        <div
          className={`${pathname === "/dashboard" ? "mt-2" : "mt-6"} ${
            usesContainedScroll
              ? "h-[calc(100vh-140px)] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              : isFlowRunInspect
                ? "h-[calc(100vh-140px)] overflow-hidden"
                : ""
          }`}
        >
          {children}
        </div>
      </div>
      {isSignOutConfirmationOpen && (
        <Suspense fallback={null}>
          <SignOutConfirmation
            isOpen={isSignOutConfirmationOpen}
            isBusy={isSigningOut}
            error={signOutError}
            onCancel={() => {
              setSignOutError(null);
              setIsSignOutConfirmationOpen(false);
            }}
            onConfirm={() => void confirmSignOut()}
          />
        </Suspense>
      )}
      <HoverTooltipLayer key={pathname} />
    </div>
  );
}

function AuthenticatedRoutes() {
  const { pathname } = useLocation();
  const flowRunMatch = pathname.match(/^\/flow-runs\/([^/]+)\/?$/);

  if (pathname === "/dashboard") {
    return (
      <SuspendedPage title="dashboard">
        <Dashboard />
      </SuspendedPage>
    );
  }

  if (flowRunMatch) {
    let decodedRunId: string;
    try {
      decodedRunId = decodeURIComponent(flowRunMatch[1]);
    } catch {
      decodedRunId = flowRunMatch[1];
    }

    return (
      <ParamsProvider params={{ runId: decodedRunId }}>
        <SuspendedPage title="flow run details">
          <FlowRunInspect />
        </SuspendedPage>
      </ParamsProvider>
    );
  }

  if (pathname === "/flow-runs") {
    return (
      <SuspendedPage title="flow runs">
        <FlowRuns />
      </SuspendedPage>
    );
  }

  if (pathname === "/task-monitor") {
    return (
      <SuspendedPage title="task runs">
        <TaskRuns />
      </SuspendedPage>
    );
  }

  if (pathname === "/deployments") {
    return (
      <SuspendedPage title="deployments">
        <Deployment />
      </SuspendedPage>
    );
  }

  if (pathname === "/execution-logs") {
    return (
      <SuspendedPage title="execution logs">
        <ExecutionLogs />
      </SuspendedPage>
    );
  }

  return <Navigate to="/dashboard" replace />;
}

function AuthenticatedApp() {
  return (
    <AuthCheck>
      {(user: UserResponse["user"]) => (
        <AppLayout
          userName={user.preferred_username}
          userRole={
            user.role ??
            user.roles?.find((role) =>
              ["admin", "administrator"].includes(role.toLowerCase()),
            ) ??
            ""
          }
        >
          <AuthenticatedRoutes />
        </AppLayout>
      )}
    </AuthCheck>
  );
}

function SuspendedPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={<StartupLoader overlay message={`Loading ${title}...`} />}
    >
      {children}
    </Suspense>
  );
}

export default AuthenticatedApp;
