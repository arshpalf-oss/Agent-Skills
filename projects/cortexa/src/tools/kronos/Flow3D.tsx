import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { quality } from "../../lib/quality";
import { reducedMotion } from "../../lib/motion";
import { TYPE_META, type FNode, type Graph } from "./flowGraph";

type Props = { graph: Graph; selected: string | null; linkFrom: string | null; paused: boolean; onNode: (id: string) => void };
const S = 100; // pixels per world unit
const CW = 1.9, CH = 0.58;

function label(n: FNode, color: string) {
  const c = document.createElement("canvas"); c.width = 760; c.height = 232;
  const x = c.getContext("2d")!;
  x.fillStyle = "#18181b"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = color; x.fillRect(0, 0, 16, c.height);
  x.fillStyle = "rgba(255,255,255,.05)"; x.fillRect(16, 0, c.width, 6);
  x.fillStyle = color; x.font = "500 26px 'Geist Mono Variable', ui-monospace, monospace";
  x.fillText(`${TYPE_META[n.type].label.replace(/s$/, "").toUpperCase()}${n.sub ? "  ·  " + n.sub.toUpperCase() : ""}`.slice(0, 40), 46, 56);
  x.fillStyle = "#fafafa"; x.font = "400 52px 'Instrument Serif', Georgia, serif";
  const words = n.label.split(" "); let line = "", y = 124, rows = 0;
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (x.measureText(t).width > 660 && line) { x.fillText(line, 46, y); line = w; y += 58; rows++; if (rows >= 2) break; } else line = t;
  }
  if (rows < 2) x.fillText(line, 46, y);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

/** The whole graph as a dark room of floating cards. Drag to orbit, scroll to move closer, click a card to fly to it. */
export function Flow3D({ graph, selected, linkFrom, paused, onNode }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ selected, linkFrom, paused, onNode });
  live.current = { selected, linkFrom, paused, onNode };
  const focus = useRef<(id: string | null) => void>(() => {});
  useEffect(() => { focus.current(selected); }, [selected]);

  useEffect(() => {
    const el = host.current; if (!el) return;
    let cleanup = () => {};
    try {
      const tier = quality.tier(), reduced = reducedMotion();
      const renderer = new THREE.WebGLRenderer({ antialias: tier !== "low", alpha: false, powerPreference: "high-performance" });
      renderer.setPixelRatio(tier === "low" ? 1 : Math.min(devicePixelRatio || 1, 2));
      renderer.setClearColor(0x09090b, 1);
      renderer.domElement.className = "kr-fl3-cv";
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x09090b, 0.05);
      const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
      scene.add(new THREE.AmbientLight(0xffffff, 1.1));
      const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-4, 6, 8); scene.add(key);

      const xs = graph.nodes.map((n) => n.x / S), ys = graph.nodes.map((n) => -n.y / S);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const span = Math.max(Math.max(...xs) - Math.min(...xs), 6);
      const world = new THREE.Group(); world.position.set(-cx, -cy, 0); scene.add(world);

      // dust and floor give the room depth
      const dust = new THREE.BufferGeometry(); const N = tier === "low" ? 160 : tier === "med" ? 320 : 520;
      const dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { dp[i * 3] = (Math.random() - 0.5) * (span + 14); dp[i * 3 + 1] = (Math.random() - 0.5) * 14; dp[i * 3 + 2] = (Math.random() - 0.5) * 16; }
      dust.setAttribute("position", new THREE.BufferAttribute(dp, 3));
      const dustM = new THREE.PointsMaterial({ color: 0xa1a1aa, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false });
      scene.add(new THREE.Points(dust, dustM));
      const grid = new THREE.GridHelper(span + 30, Math.round(span + 30), 0x27272a, 0x18181b); grid.position.y = Math.min(...ys) - cy - 2.2; scene.add(grid);

      // cards
      const cards: { n: FNode; g: THREE.Group; base: THREE.Vector3; mat: THREE.MeshStandardMaterial[]; phase: number }[] = [];
      const pick: THREE.Object3D[] = [];
      const geo = new THREE.BoxGeometry(CW, CH, 0.07);
      const glowGeo = new THREE.PlaneGeometry(CW + 0.18, CH + 0.18);
      const toDispose: { dispose(): void }[] = [geo, glowGeo];
      const build = () => {
        graph.nodes.forEach((n, i) => {
          const color = TYPE_META[n.type].color;
          const tex = label(n, color); toDispose.push(tex);
          const side = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3, emissive: color, emissiveIntensity: 0.15 });
          const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 });
          const back = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
          const mats = [side, side, side, side, front, back]; toDispose.push(side, front, back);
          const mesh = new THREE.Mesh(geo, mats); mesh.userData.id = n.id;
          const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })); glow.position.z = -0.05; toDispose.push(glow.material as THREE.Material);
          const g = new THREE.Group(); g.add(glow, mesh);
          const base = new THREE.Vector3(n.x / S, -n.y / S, n.z / S);
          g.position.copy(base); world.add(g); pick.push(mesh);
          cards.push({ n, g, base, mat: [front, side], phase: i * 1.7 });
        });
      };
      build();
      const idx = new Map(cards.map((c) => [c.n.id, c]));

      // edges: curves with light travelling along them
      const curves: { e: (typeof graph.edges)[number]; pts: THREE.Vector3[]; line: THREE.Line; m: THREE.LineBasicMaterial }[] = [];
      graph.edges.forEach((e) => {
        const a = idx.get(e.a), b = idx.get(e.b); if (!a || !b) return;
        const p0 = a.base, p3 = b.base;
        const dy = p3.y - p0.y, dx = p3.x - p0.x;
        const horiz = Math.abs(dx) > Math.abs(dy);
        const p1 = horiz ? new THREE.Vector3(p0.x + dx / 2, p0.y, p0.z) : new THREE.Vector3(p0.x, p0.y + dy / 2, p0.z);
        const p2 = horiz ? new THREE.Vector3(p3.x - dx / 2, p3.y, p3.z) : new THREE.Vector3(p3.x, p3.y - dy / 2, p3.z);
        const pts = new THREE.CubicBezierCurve3(p0, p1, p2, p3).getPoints(48);
        const m = new THREE.LineBasicMaterial({ color: e.custom ? 0xfbbf24 : e.spine ? 0x52525b : 0xa1a1aa, transparent: true, opacity: e.spine ? 0.5 : 0.55 });
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m);
        world.add(line); curves.push({ e, pts, line, m }); toDispose.push(line.geometry, m);
      });
      const pcount = reduced || tier === "low" ? 0 : curves.length * 2;
      const ppos = new Float32Array(Math.max(1, pcount) * 3);
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(ppos, 3));
      const pm = new THREE.PointsMaterial({ color: 0xfdba74, size: 0.09, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
      const parts = new THREE.Points(pg, pm); parts.frustumCulled = false; if (pcount) world.add(parts); toDispose.push(pg, pm);

      // camera: orbit around a target
      const cam = { theta: 0.35, phi: 1.28, r: Math.max(9, span * 0.62), tx: 0, ty: 0, tz: 0 };
      const home = { ...cam };
      let drift = 0, mx = 0, my = 0, idle = 0;
      const place = () => {
        const th = cam.theta + mx * 0.06 + drift, ph = Math.min(Math.max(cam.phi + my * 0.04, 0.35), 1.75);
        camera.position.set(cam.tx + cam.r * Math.sin(ph) * Math.sin(th), cam.ty + cam.r * Math.cos(ph), cam.tz + cam.r * Math.sin(ph) * Math.cos(th));
        camera.lookAt(cam.tx, cam.ty, cam.tz);
      };
      focus.current = (id) => {
        const c = id ? idx.get(id) : null;
        const to = c ? { tx: c.base.x - cx, ty: c.base.y - cy, tz: c.base.z, r: 5.2 } : { tx: 0, ty: 0, tz: 0, r: home.r };
        gsap.to(cam, { ...to, duration: reduced ? 0 : 1.1, ease: "expo.inOut", overwrite: "auto" });
      };

      const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
      const ro = new ResizeObserver(size); ro.observe(el); size();

      // pointer: drag orbits, click picks
      const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
      let down: { x: number; y: number; th: number; ph: number } | null = null, moved = false, hovered: string | null = null;
      const toNdc = (e: PointerEvent) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
      const hit = () => { ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(pick, false)[0]; return h ? (h.object.userData.id as string) : null; };
      const pd = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, th: cam.theta, ph: cam.phi }; moved = false; idle = 0; gsap.killTweensOf(cam); };
      const pm2 = (e: PointerEvent) => {
        const r = renderer.domElement.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = ((e.clientY - r.top) / r.height) * 2 - 1;
        if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 5) moved = true; if (moved) { cam.theta = down.th - dx * 0.006; cam.phi = Math.min(1.75, Math.max(0.35, down.ph - dy * 0.005)); } }
        else { toNdc(e); hovered = hit(); renderer.domElement.style.cursor = hovered ? "pointer" : "grab"; }
      };
      const pu = (e: PointerEvent) => { if (down && !moved) { toNdc(e); const id = hit(); if (id) live.current.onNode(id); } down = null; };
      const wh = (e: WheelEvent) => { e.preventDefault(); idle = 0; cam.r = Math.min(40, Math.max(3, cam.r * Math.exp(e.deltaY * 0.001))); };
      const cv = renderer.domElement;
      cv.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm2); window.addEventListener("pointerup", pu); cv.addEventListener("wheel", wh, { passive: false });

      let raf = 0, last = performance.now(), t = 0;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (live.current.paused || document.hidden || !el.clientWidth) { last = now; return; }
        const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt; idle += dt;
        if (!reduced && idle > 4 && !live.current.selected) drift += dt * 0.035;
        place();
        const sel = live.current.selected, from = live.current.linkFrom;
        const near = new Set<string>(); if (sel) { near.add(sel); graph.edges.forEach((e) => { if (e.a === sel) near.add(e.b); if (e.b === sel) near.add(e.a); }); }
        for (const c of cards) {
          const bob = reduced ? 0 : Math.sin(t * 0.8 + c.phase) * 0.05;
          const on = c.n.id === sel || c.n.id === from || c.n.id === hovered;
          c.g.position.set(c.base.x, c.base.y + bob, c.base.z + (on ? 0.35 : 0));
          c.g.lookAt(camera.position.x, c.g.position.y + world.position.y, camera.position.z); // face the camera, upright
          const dim = sel && !near.has(c.n.id);
          (c.mat[0] as THREE.MeshStandardMaterial).emissiveIntensity += ((dim ? 0.05 : on ? 0.5 : 0.22) - (c.mat[0] as THREE.MeshStandardMaterial).emissiveIntensity) * 0.15;
          const gl = (c.g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial; gl.opacity += ((on ? 0.28 : 0) - gl.opacity) * 0.15;
        }
        for (const cu of curves) { const hot = sel && near.has(cu.e.a) && near.has(cu.e.b); cu.m.opacity += ((sel ? (hot ? 1 : 0.12) : cu.e.spine ? 0.5 : 0.55) - cu.m.opacity) * 0.15; }
        if (pcount) {
          let k = 0;
          for (const cu of curves) for (let j = 0; j < 2; j++) { const u = (t * 0.22 + j * 0.5 + (cu.e.id.length % 7) * 0.13) % 1; const f = u * (cu.pts.length - 1); const i0 = Math.floor(f), a = cu.pts[i0], b = cu.pts[Math.min(i0 + 1, cu.pts.length - 1)], w = f - i0; ppos[k++] = a.x + (b.x - a.x) * w; ppos[k++] = a.y + (b.y - a.y) * w; ppos[k++] = a.z + (b.z - a.z) * w; }
          pg.attributes.position.needsUpdate = true;
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(frame);
      if (!reduced) gsap.from(cam, { r: cam.r * 1.7, theta: cam.theta - 0.7, duration: 1.8, ease: "expo.out" });

      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); gsap.killTweensOf(cam);
        cv.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm2); window.removeEventListener("pointerup", pu); cv.removeEventListener("wheel", wh);
        toDispose.forEach((d) => d.dispose()); dust.dispose(); dustM.dispose(); grid.geometry.dispose(); renderer.dispose();
        cv.remove();
      };
    } catch (e) { console.warn("3D flow unavailable:", e); el.dataset.failed = "1"; }
    return () => cleanup();
  }, [graph]);

  return <div className="kr-fl3" ref={host}><p className="kr-fl3-fallback">3D needs WebGL, which this browser has switched off. The 2D plane works without it.</p></div>;
}
