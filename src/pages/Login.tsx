import jmi_logo from "../assets/images/jmi_logo.jpeg";

function Login() {
  return (
    <div className="flex min-h-screen items-center justify-center">

      <div className=" flex flex-col gap-8 w-[420px] rounded-3xl bg-[#eff4fb] py-24 shadow-lg">

        <div className="flex items-center justify-center gap-4">
          <img
            src={jmi_logo}
            alt="JMI Logo"
            className="h-14 w-14 rounded-full"
          />
          <h1 className="text-xl font-semibold">
            Job Market Intelligence
          </h1>
        </div>

        <div>
          <hr className="opacity-10" />
        </div>

        <div className="">
          <h2 className="text-center text-lg font-500">
            Welcome Back
          </h2>
        </div>

        <div className="text-left">
          <p className="text-center text-gray-600">Sign in to your JMI workspace</p>
          <p className="text-center text-gray-600">Authenticate via your organization's Keycloak identity provider.</p>

        </div>

        <div className="block m-auto">
          <button className="w-72 rounded bg-blue-500 px-4 py-2 font-bold text-white hover:bg-blue-700 rounded-lg cursor-pointer">
            Sign in with Keycloak SSO
          </button>
        </div>



      </div>

    </div>
    
  );
}

export default Login;

