import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AuthenticatedApp from "./AuthenticatedApp";
import AppErrorBoundary from "./components/AppErrorBoundary";
import StartupLoader from "./components/StartupLoader";

const Login = lazy(() => import("./pages/Login"));

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Suspense fallback={<StartupLoader message="Loading login..." />}>
            <Login />
          </Suspense>
        }
      />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/*" element={<AuthenticatedApp />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppErrorBoundary>
        <AppRoutes />
      </AppErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
