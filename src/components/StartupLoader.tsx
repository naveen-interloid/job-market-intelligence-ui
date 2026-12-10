import { LoaderCircle } from "lucide-react";
import jmi_logo from "../assets/images/jmi_logo.svg";

function StartupLoader({
  overlay = false,
  message = "Loading your workspace . . .",
}: {
  overlay?: boolean;
  message?: string;
}) {
  return (
    <div
      className={
        overlay
          ? "fixed inset-0 z-[100] flex items-center justify-center bg-background/55 px-4 py-6 backdrop-blur-[1px]"
          : "flex min-h-screen items-center justify-center px-4 py-6"
      }
      role="status"
      aria-live="polite"
    >
      <div className="flex h-[200px] w-[260px] flex-col items-center justify-center gap-6 rounded-3xl bg-card px-6 py-12 shadow-lg">

        <div className="startup-loader">
          <div className="startup-spinner-wrapper">
            <LoaderCircle
              size={100}
              color="#3B82F6"
              strokeWidth={0.5}
              className="startup-spinner"
            />

            <div className="startup-spinner-logo">
              <img src={jmi_logo} alt="JMI Logo" className="opacity-30" />
            </div>
          </div>

          <p className="text-center text-sm text-foreground">{message}</p>
        </div>

      </div>
    </div>
  );
}

export default StartupLoader;
