
import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { getCurrentUser } from "../services/auth";
import { ApiError } from "../services/app";
import type { UserResponse } from "../types/auth";
import StartupLoader from "./StartupLoader";

type AuthState =
  | { status: "checking" }
  | { status: "authenticated"; user: UserResponse["user"] }
  | { status: "unauthenticated" }
  | { status: "error"; message: string };

function AuthCheck({
  children,
}: {
  children: (user: UserResponse["user"]) => ReactNode;
}) {
  const [retry, setRetry] = useState(0);
  const [authState, setAuthState] = useState<AuthState>({ status: "checking" });

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      try {
        const response = await getCurrentUser();
        if (active) {
          setAuthState({ status: "authenticated", user: response.user });
        }
      } catch (error) {
        if (!active) return;

        if (error instanceof ApiError && [401, 403].includes(error.status)) {
          setAuthState({ status: "unauthenticated" });
        } else {
          setAuthState({
            status: "error",
            message:
              error instanceof Error
                ? error.message
                : "Could not verify your session.",
          });
        }
      }
    }

    checkAuth();
    return () => {
      active = false;
    };
  }, [retry]);

  if (authState.status === "checking") {
    return <StartupLoader message="Checking authentication..." />;
  }

  if (authState.status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (authState.status === "error") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-lg font-semibold text-foreground">
          Could not verify your session
        </h1>
        <p role="alert" className="max-w-lg text-sm text-muted-foreground">
          {authState.message}
        </p>
        <button
          type="button"
          onClick={() => {
            setAuthState({ status: "checking" });
            setRetry((previous) => previous + 1);
          }}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Retry
        </button>
      </main>
    );
  }

  return <>{children(authState.user)}</>;
}

export default AuthCheck;
