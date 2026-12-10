import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { ThemeProvider } from "next-themes";

import { logout } from "./services/auth";
import { ApiError } from "./services/app";
import type { UserResponse } from "./types/auth";
import AppErrorBoundary from "./components/AppErrorBoundary";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import StartupLoader from "./components/StartupLoader";
import SignOutConfirmation from "./components/SignOutConfirmation";
import AuthCheck from "./components/AuthCheck";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Deployment from "./pages/Deployment";
import FlowRuns from "./pages/FlowRuns";
import ExecutionLogs from "./pages/ExecutionLogs";
import FlowRunInspect from "./pages/FlowRunInspect";
import TaskRuns from "./pages/TaskRuns";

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
  const location = useLocation();
  const navigate = useNavigate();
  const [settledLocation, setSettledLocation] = useState(location);
  const isInitialRedirect =
    settledLocation.pathname === "/" && location.pathname === "/dashboard";
  const isNavigating =
    location.key !== settledLocation.key && !isInitialRedirect;

  useEffect(() => {
    if (location.key === settledLocation.key) return;

    const timeoutId = window.setTimeout(
      () => setSettledLocation(location),
      450,
    );
    return () => window.clearTimeout(timeoutId);
  }, [location, settledLocation.key]);

  const usesContainedScroll =
    location.pathname === "/dashboard" ||
    location.pathname === "/flow-runs" ||
    location.pathname === "/task-monitor";
  const pageTitle = {
    "/deployments": "Deployments",
    "/flow-runs": "Flow Runs",
    "/task-monitor": "Task Runs",
    "/execution-logs": "Execution Logs",
  }[location.pathname] ??
    (location.pathname.startsWith("/flow-runs/")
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
        usesContainedScroll ? "h-screen overflow-hidden" : "min-h-screen"
      }`}
    >
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isAdmin={isAdmin}
        flowRunCount={2}
        onClose={() => setIsSidebarOpen(false)}
        onToggleCollapse={() => setIsSidebarCollapsed((previous) => !previous)}
        onSignOut={openSignOutConfirmation}
        isOpen={isSidebarOpen}
      />

      <div className="min-w-0 lg:px-[220px]">
        <div aria-hidden="true" className="h-[88px]" />
        <div className={`fixed left-3 right-3 top-3 z-[60] isolate pt-2 transition-[filter,opacity] duration-200 lg:left-[232px] lg:right-[232px] ${
          isSidebarOpen ? "blur-sm opacity-60" : ""
        }`}>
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
          className={`${location.pathname === "/dashboard" ? "mt-2" : "mt-6"} transition-opacity duration-200 ${
            isNavigating ? "pointer-events-none opacity-40" : ""
          } ${
            usesContainedScroll
              ? "h-[calc(100vh-140px)] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              : ""
          }`}
        >
          <Outlet />
        </div>
      </div>
      {isNavigating && <StartupLoader overlay />}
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

function App() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
    >
      <BrowserRouter>
        <AppErrorBoundary>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route
              element={
                <AuthCheck>
                  {(user: UserResponse["user"]) => (
                    <AppLayout
                      userName={user.preferred_username}
                      userRole={
                        user.role ??
                        user.roles?.find((role) =>
                          ["admin", "administrator"].includes(
                            role.toLowerCase(),
                          ),
                        ) ??
                        ""
                      }
                    />
                  )}
                </AuthCheck>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/flow-runs/:runId" element={<FlowRunInspect />} />
              <Route path="/flow-runs" element={<FlowRuns />} />
              <Route path="/task-monitor" element={<TaskRuns />} />
              <Route path="/deployments" element={<Deployment />} />
              <Route path="/execution-logs" element={<ExecutionLogs />} />
            </Route>
          </Routes>
        </AppErrorBoundary>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;