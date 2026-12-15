import type { DNode, Diagram } from "./notesStore";

export const SIZE: Record<DNode["shape"], [number, number]> = { box: [130, 52], pill: [130, 48], diamond: [150, 76], image: [150, 110] };
export const ctr = (n: DNode): [number, number] => [n.x + SIZE[n.shape][0] / 2, n.y + SIZE[n.shape][1] / 2];

/** Straight arrow from the edge of node a to the edge of node b. */
export function edgePath(a: DNode, b: DNode) {
  const [x1, y1] = ctr(a), [x2, y2] = ctr(b);
  const dx = x2 - x1, dy = y2 - y1;
  const k = (n: DNode) => { const [w, h] = SIZE[n.shape]; return Math.min(dx ? w / 2 / Math.abs(dx) : 1e9, dy ? h / 2 / Math.abs(dy) : 1e9); };
  const t1 = k(a), t2 = k(b);
  return `M${x1 + dx * t1} ${y1 + dy * t1}L${x2 - dx * t2} ${y2 - dy * t2}`;
}

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);

/** Standalone SVG text of a diagram, or null if it is empty. */
export function diagramSvg(d: Diagram): string | null {
  if (!d.nodes.length) return null;
  const by = (id: string) => d.nodes.find((n) => n.id === id);
  const xs = d.nodes.flatMap((n) => [n.x, n.x + SIZE[n.shape][0]]), ys = d.nodes.flatMap((n) => [n.y, n.y + SIZE[n.shape][1]]);
  const x0 = Math.min(...xs) - 20, y0 = Math.min(...ys) - 20, W = Math.max(...xs) - x0 + 20, H = Math.max(...ys) - y0 + 20;
  const edges = d.edges.map((e) => { const a = by(e.a), b = by(e.b); return a && b ? `<path d="${edgePath(a, b)}" stroke="#71717a" stroke-width="2" fill="none" marker-end="url(#m)"/>` : ""; }).join("");
  const nodes = d.nodes.map((n) => {
    const [w, h] = SIZE[n.shape];
    if (n.shape === "image") return `<g transform="translate(${n.x} ${n.y})"><rect width="${w}" height="${h}" rx="8" fill="#18181b" stroke="#52525b" stroke-width="1.5"/><image href="${n.src ?? ""}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/></g>`;
    const sh = n.shape === "diamond" ? `<polygon points="${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}"` : `<rect width="${w}" height="${h}" rx="${n.shape === "pill" ? h / 2 : 8}"`;
    return `<g transform="translate(${n.x} ${n.y})">${sh} fill="#18181b" stroke="#52525b" stroke-width="1.5"/><text x="${w / 2}" y="${h / 2}" fill="#fafafa" font-family="sans-serif" font-size="13" text-anchor="middle" dominant-baseline="central">${esc(n.label)}</text></g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${W} ${H}" width="${W}" height="${H}"><rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#09090b"/><defs><marker id="m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#71717a"/></marker></defs>${edges}${nodes}</svg>`;
}
export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
