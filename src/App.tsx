import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Deployment from "./pages/Deployment";

function App() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/deployments" element={<Deployment />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;