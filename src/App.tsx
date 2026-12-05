import { useEffect, useRef, useState } from "react";

import Login from "./pages/Login";
import keycloak from "./config/Keycloak";

function App() {
  const [status, setStatus] = useState<
    "loading" | "authenticated" | "unauthenticated" | "error"
  >("loading");

  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;

    initialized.current = true;

    keycloak
      .init({
        onLoad: "check-sso",
        pkceMethod: "S256",
      })
      .then((authenticated) => {
        setStatus(authenticated ? "authenticated" : "unauthenticated");
      })
      .catch((error) => {
        console.error("Keycloak initialization failed:", error);
        setStatus("error");
      });
  }, []);

  if (status === "loading") {
    return <p>Checking authentication...</p>;
  }

  if (status === "error") {
    return <p>Unable to connect to the authentication server.</p>;
  }

  if (status === "unauthenticated") {
    return <Login />;
  }

  return <h1>Welcome! You are authenticated.</h1>;
}

export default App;
