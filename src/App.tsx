import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import AppErrorBoundary from "./components/AppErrorBoundary";
import StartupLoader from "./components/StartupLoader";

const Login = lazy(() => import("./pages/Login"));
const AuthenticatedApp = lazy(() => import("./AuthenticatedApp"));

function App() {
  return (
    <BrowserRouter>
      <AppErrorBoundary>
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
          <Route
            path="/*"
            element={
              <Suspense
                fallback={
                  <StartupLoader message="Checking authentication..." />
                }
              >
                <AuthenticatedApp />
              </Suspense>
            }
          />
        </Routes>
      </AppErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
