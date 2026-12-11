import { lazy, Suspense, useState, type ReactNode } from "react";
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import { logout } from "./services/auth";
import { ApiError } from "./services/app";
import type { UserResponse } from "./types/auth";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import StartupLoader from "./components/StartupLoader";
import SignOutConfirmation from "./components/SignOutConfirmation";
import AuthCheck from "./components/AuthCheck";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Deployment = lazy(() => import("./pages/Deployment"));
const FlowRuns = lazy(() => import("./pages/FlowRuns"));
const ExecutionLogs = lazy(() => import("./pages/ExecutionLogs"));
const FlowRunInspect = lazy(() => import("./pages/FlowRunInspect"));
const TaskRuns = lazy(() => import("./pages/TaskRuns"));

function AppLayout({
  userName = "User",
  userRole = "",
  lastSyncedAt = null,
}: {
  userName?: string;
  userRole?: string;
  lastSyncedAt?: string | null;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isSignOutConfirmationOpen, setIsSignOutConfirmationOpen] =
    useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const navigate = useNavigate();
  const pathname = window.location.pathname;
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

  const openSignOutConfirmation = () => {
    setSignOutError(null);
    setIsSignOutConfirmationOpen(true);
  };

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
        onClose={() => setIsSidebarOpen(false)}
        onToggleCollapse={() => setIsSidebarCollapsed((previous) => !previous)}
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
              onAdminClick={() => navigate("/admin")}
              onSignOut={openSignOutConfirmation}
              isMenuOpen={isSidebarOpen}
              onMenuClick={() => setIsSidebarOpen((previous) => !previous)}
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
          <Outlet />
        </div>
      </div>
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
    </div>
  );
}

function AuthenticatedApp() {
  return (
    <AuthCheck>
      {(user: UserResponse["user"]) => (
        <Routes>
          <Route
            element={
              <AppLayout
                userName={user.preferred_username}
                userRole={
                  user.role ??
                  user.roles?.find((role) =>
                    ["admin", "administrator"].includes(role.toLowerCase()),
                  ) ??
                  ""
                }
              />
            }
          >
            <Route
              path="/dashboard"
              element={
                <SuspendedPage title="dashboard">
                  <Dashboard />
                </SuspendedPage>
              }
            />
            <Route
              path="/flow-runs/:runId"
              element={
                <SuspendedPage title="flow run details">
                  <FlowRunInspect />
                </SuspendedPage>
              }
            />
            <Route
              path="/flow-runs"
              element={
                <SuspendedPage title="flow runs">
                  <FlowRuns />
                </SuspendedPage>
              }
            />
            <Route
              path="/task-monitor"
              element={
                <SuspendedPage title="task runs">
                  <TaskRuns />
                </SuspendedPage>
              }
            />
            <Route
              path="/deployments"
              element={
                <SuspendedPage title="deployments">
                  <Deployment />
                </SuspendedPage>
              }
            />
            <Route
              path="/execution-logs"
              element={
                <SuspendedPage title="execution logs">
                  <ExecutionLogs />
                </SuspendedPage>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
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
