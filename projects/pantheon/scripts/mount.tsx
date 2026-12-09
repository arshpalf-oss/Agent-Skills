/**
 * Mount test: renders every route into a linkedom document and lets every
 * effect run. Catches the crashes SSR can't see — canvas guards, three.js
 * without a GL context, observers, event listeners, timers.
 * No real canvas / GL: every component must degrade, never throw.
 */
import { parseHTML } from "linkedom";

const { window, document } = parseHTML(
  "<!doctype html><html><head></head><body><div id='root'></div></body></html>",
);

const g = globalThis as unknown as Record<string, unknown>;
const errors: string[] = [];

class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const define = (k: string, v: unknown) => {
  try {
    Object.defineProperty(g, k, { value: v, configurable: true, writable: true });
  } catch {
    /* already defined and not configurable — skip */
  }
};

define("navigator", window.navigator ?? { userAgent: "linkedom", maxTouchPoints: 0 });
Object.assign(g, {
  window,
  document,
  location: { href: "http://localhost/", pathname: "/", search: "" },
  HTMLElement: window.HTMLElement,
  HTMLCanvasElement: window.HTMLCanvasElement,
  SVGElement: window.SVGElement ?? window.HTMLElement,
  Node: window.Node,
  Element: window.Element,
  Event: window.Event ?? class {},
  CustomEvent: window.CustomEvent ?? class {},
  IntersectionObserver: IO,
  ResizeObserver: RO,
  MutationObserver: window.MutationObserver ?? class { observe() {} disconnect() {} },
  matchMedia: (q: string) => ({
    matches: false,
    media: q,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  }),
  devicePixelRatio: 2,
  requestAnimationFrame: (cb: (t: number) => void) => Number(setTimeout(() => cb(performance.now()), 16)),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
  scrollTo() {},
  getComputedStyle: () => new Proxy({} as Record<string, unknown>, {
    get: (_t, k) => (k === "getPropertyValue" ? () => "" : ""),
  }),
  self: window,
  history: window.history ?? { replaceState() {}, pushState() {}, state: null },
});

// no 2d / webgl in this environment — every canvas consumer has to survive that
(window as unknown as { HTMLCanvasElement: { prototype: Record<string, unknown> } }).HTMLCanvasElement.prototype.getContext =
  () => null;

const note = (tag: string, e: unknown) => {
  const msg = `${tag}: ${String(e)}`;
  errors.push(msg);
  if (process.env.MOUNT_VERBOSE) console.log("  ·", msg.slice(0, 300));
};
process.on("unhandledRejection", (e) => note("unhandledRejection", e));
process.on("uncaughtException", (e) => note("uncaughtException", e));
window.addEventListener("error", (e: Event) => errors.push(`window.error: ${String(e)}`));

const { createRoot } = await import("react-dom/client");
const React = (await import("react")).default;
const { MemoryRouter } = await import("react-router-dom");
const App = (await import("../src/App")).default;

// useRaf asks the document whether it is focused
(document as unknown as { hasFocus: () => boolean }).hasFocus = () => true;
(document as unknown as { visibilityState: string }).visibilityState = "visible";

const route = process.argv[2] ?? "/";
const host = document.createElement("div");
host.id = "root";
document.body.appendChild(host);
const root = createRoot(host as unknown as HTMLElement);

try {
  window.history?.replaceState?.({}, "", route);
} catch {
  /* linkedom has no real URL — irrelevant for mounting */
}

root.render(
  React.createElement(MemoryRouter, { initialEntries: [route] }, React.createElement(App)),
);

await new Promise((res) => setTimeout(res, 400));

const text = (document.body.textContent ?? "").replace(/\s+/g, " ").trim();
const canvasCount = document.querySelectorAll("canvas").length;
const nodeCount = document.querySelectorAll("*").length;

if (errors.length) {
  console.log(`✗ ${route.padEnd(8)} ${errors.slice(0, 3).join(" | ").slice(0, 300)}`);
  process.exit(1);
}
console.log(
  `✓ ${route.padEnd(8)} ${String(nodeCount).padStart(4)} nodes · ${canvasCount} canvas · ${text.length} chars`,
);
process.exit(0);
