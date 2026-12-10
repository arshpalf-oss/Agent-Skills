/** Smoke test: render every route to string, using MemoryRouter + SSR.
 *  Catches undefined props, bad hooks and render-time crashes without a browser. */
import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import App from "../src/App";

const routes = ["/", "/scout", "/quill", "/forge", "/kronos", "/study", "/atlas", "/nope"];
let failed = 0;

for (const r of routes) {
  try {
    const html = renderToString(
      <MemoryRouter initialEntries={[r]}>
        <App />
      </MemoryRouter>,
    );
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    console.log(`✓ ${r.padEnd(8)} ${String(html.length).padStart(6)} chars · ${text.slice(0, 90)}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${r}`, e);
  }
}
console.log(failed ? `\n${failed} route(s) failed` : "\nall routes rendered");
process.exit(failed ? 1 : 0);
