import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "./index.css";
import { installFrameResizeObserver } from "./lib/resizeObserver";

installFrameResizeObserver(window);
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
