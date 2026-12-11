import { lazy, Suspense } from "react";

import AuthenticatedApp from "./AuthenticatedApp";
import AppErrorBoundary from "./components/AppErrorBoundary";
import StartupLoader from "./components/StartupLoader";
import { Navigate, RouterProvider } from "./router";
import { useIsNavigating, useLocation } from "./routerContext";

const Login = lazy(() => import("./pages/Login"));

function AppRoutes() {
  const { pathname } = useLocation();
  const isNavigating = useIsNavigating();
  const pageName = pathname.startsWith("/flow-runs/")
    ? "flow run details"
    : pathname === "/dashboard" || pathname === "/"
      ? "dashboard"
      : pathname
          .slice(1)
          .replaceAll("-", " ")
          .replace(/\b\w/g, (letter) => letter.toUpperCase());

  if (pathname === "/login") {
    return (
      <>
        <Suspense fallback={<StartupLoader message="Loading login..." />}>
          <Login />
        </Suspense>
        {isNavigating && (
          <StartupLoader overlay message={`Opening ${pageName}...`} />
        )}
      </>
    );
  }

  if (pathname === "/") {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <AuthenticatedApp />
      {isNavigating && (
        <StartupLoader overlay message={`Opening ${pageName}...`} />
      )}
    </>
  );
}

function App() {
  return (
    <RouterProvider>
      <AppErrorBoundary>
        <AppRoutes />
      </AppErrorBoundary>
    </RouterProvider>
  );
}

export default App;
