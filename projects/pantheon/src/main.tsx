import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/archivo";
import "@fontsource-variable/instrument-sans";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/bebas-neue";

import "./styles/base.css";

/* one stylesheet per world — each scoped to its own .xxx-room root */
import "./styles/worlds/home.css";
import "./styles/worlds/scout.css";
import "./styles/worlds/quill.css";
import "./styles/worlds/forge.css";
import "./styles/worlds/kronos.css";
import "./styles/worlds/study.css";
import "./styles/worlds/atlas.css";

import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
