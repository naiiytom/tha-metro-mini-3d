import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { StartupError, StartupErrorBoundary } from "./components/StartupError";
import { isWebGL2Available } from "./utils/webgl";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StartupErrorBoundary>
      {isWebGL2Available() ? <App /> : <StartupError reason="webgl" />}
    </StartupErrorBoundary>
  </StrictMode>,
);
