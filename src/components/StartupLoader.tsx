import { LoaderCircle } from "lucide-react";
import jmi_logo from "../assets/images/jmi_logo.svg";

function StartupLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-6">
      <div className="flex h-[200px] w-[260px] flex-col items-center justify-center gap-6 rounded-3xl bg-[#eff4fb] px-6 py-12 shadow-lg">

        <div className="startup-loader">
          <div className="startup-spinner-wrapper">
            <LoaderCircle
              size={100}
              color="#3B82F6"
              strokeWidth={0.5}
              className="startup-spinner"
            />

            <div className="startup-spinner-logo">
              <img src={jmi_logo} alt="JMI Logo" />
            </div>
          </div>

          <p className="text-center text-sm text-gray-900">Loading your workspace . . .</p>
        </div>

      </div>
    </div>
  );
}

export default StartupLoader;
