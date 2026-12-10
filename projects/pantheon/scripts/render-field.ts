/** Headless render of the Scout proof field, for eyeballing the canvas maths. */
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { geometry, paint } from "../src/lib/proofField";

const W = 1280;
const H = 800;

const main = createCanvas(W, H);
const ctx = main.getContext("2d");

// sky
const sky = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, H * 1.35);
sky.addColorStop(0, "#C8E6FF");
sky.addColorStop(0.275, "#A3CAE6");
sky.addColorStop(0.55, "#7EADCD");
sky.addColorStop(0.775, "#5799CF");
sky.addColorStop(1, "#3085D2");
ctx.fillStyle = sky;
ctx.fillRect(0, 0, W, H);

const geo = geometry(W, H);

const bare = createCanvas(W, H);
const b = bare.getContext("2d");
paint(b as unknown as CanvasRenderingContext2D, geo, "bare");

const moss = createCanvas(W, H);
const m = moss.getContext("2d");
paint(m as unknown as CanvasRenderingContext2D, geo, "moss");

// a trail of brush stamps, like a cursor sweeping left to right
const mask = createCanvas(W / 2, H / 2);
const mc = mask.getContext("2d");
const brush = createCanvas(200, 200);
const bc = brush.getContext("2d");
const g2 = bc.createRadialGradient(100, 100, 0, 100, 100, 100);
g2.addColorStop(0, "rgba(0,0,0,1)");
g2.addColorStop(0.45, "rgba(0,0,0,0.85)");
g2.addColorStop(1, "rgba(0,0,0,0)");
bc.fillStyle = g2;
bc.fillRect(0, 0, 200, 200);

for (let i = 0; i < 26; i++) {
  const x = 140 + i * 38;
  const y = geo.spine(x) + Math.sin(i * 0.7) * 40;
  mc.globalAlpha = 0.42;
  mc.drawImage(brush as unknown as never, x / 2 - 100, y / 2 - 100);
}
mc.globalAlpha = 1;

const layer = createCanvas(W, H);
const lc = layer.getContext("2d");
lc.drawImage(moss as unknown as never, 0, 0);
lc.globalCompositeOperation = "destination-in";
lc.drawImage(mask as unknown as never, 0, 0, W, H);
lc.globalCompositeOperation = "source-over";

ctx.drawImage(bare as unknown as never, 0, 0);
ctx.drawImage(layer as unknown as never, 0, 0);

// node rings
geo.nodes.forEach((n, i) => {
  ctx.beginPath();
  ctx.arc(n.x, n.y, 16, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(n.x, n.y, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.font = "11px sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(`c${i + 1}`, n.x + 21, n.y + 4);
});

writeFileSync("/tmp/scout-field.png", main.toBuffer("image/png"));
console.log("wrote /tmp/scout-field.png", W, H, "nodes", geo.nodes.map((n) => `${Math.round(n.x)},${Math.round(n.y)}`).join(" "));
