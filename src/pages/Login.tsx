import { KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import jmi_logo from "../assets/images/jmi_logo.svg";
import { getApiBaseUrl } from "../config/env";
import { ApiError } from "../services/app";
import { getCurrentUser } from "../services/auth";


function Login() {
  const [loginError, setLoginError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then(() => {
        if (active) navigate("/dashboard", { replace: true });
      })
      .catch((error: unknown) => {
        if (
          !active ||
          (error instanceof ApiError && [401, 403].includes(error.status))
        ) {
          return;
        }

        setLoginError(
          error instanceof Error
            ? error.message
            : "Could not verify your session. Please try again.",
        );
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogin = () => {
    try {
      setLoginError(null);
      window.location.assign(`${getApiBaseUrl()}/auth/login`);
    } catch (error) {
      setLoginError(
        error instanceof Error
          ? error.message
          : "Sign-in is unavailable. Please try again later.",
      );
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-6">
      <div className="flex min-h-[420px] w-full max-w-[380px] flex-col gap-6 rounded-3xl bg-[#eff4fb] px-6 py-12 shadow-lg">
        <div className="flex flex-col items-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-600">
            Welcome back
          </h1>
          <img src={jmi_logo} alt="JMI Logo" className="w-32 h-32" />
        </div>

        <div className="mx-auto w-3/4 space-y-2">
          <p className="text-center text-gray-900">
            Sign in to your JMI workspace
          </p>
          <p className="text-center text-sm text-gray-400">
            Authenticate via your organization's Keycloak identity provider.
          </p>
        </div>

        <div className="flex justify-center">
          <button
            onClick={handleLogin}
            type="button"
            className="flex items-center justify-center gap-2 rounded-lg bg-[#3b82f6] px-4 py-2 font-medium text-white transition-colors hover:bg-[#3671d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer text-xs"
          >
            <KeyRound size={20} />
            Sign in with Keycloak SSO
          </button>
        </div>
        {loginError && (
          <p role="alert" className="text-center text-sm text-red-600">
            {loginError}
          </p>
        )}
      </div>
    </div>
  );
}

export default Login;
