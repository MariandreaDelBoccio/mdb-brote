import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Linea } from "./Linea";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Linea />
  </StrictMode>,
);
