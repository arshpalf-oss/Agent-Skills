import { useEffect, useRef } from "react";
import gsap from "gsap";
import { FORMATS, THEMES, type Format, type ThemeId } from "./forgeData";

type Api = { setLook: (f: Format, t: ThemeId) => void; fire: () => void };
type TT = typeof import("three");
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const FCOL: Record<Format, number> = { pptx: 0xd35230, docx: 0x2b579a, xlsx: 0x21a366, pdf: 0xe03c31, png: 0x9b59b6 };

/** A 3D factory floor drawn with Three.js: gear train, conveyor with file blocks, press, robot arm, flywheel, gyroscope, drifting bolts, steam and dust. Skipped silently when WebGL is missing. */
export function Bench3D({ fmt, theme, fire }: { fmt: Format; theme: ThemeId; fire: number }) {
  const host = useRef<HTMLDivElement>(null); const api = useRef<Api | null>(null); const look = useRef({ fmt, theme });
  useEffect(() => {
    let dead = false; let stop = () => undefined as void;
    void import("three").then((T: TT) => {
      const el = host.current; if (dead || !el) return;
      let renderer: InstanceType<typeof T.WebGLRenderer>;
      try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); el.appendChild(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
      const scene = new T.Scene(); scene.fog = new T.Fog(0x161617, 22, 48); const cam = new T.PerspectiveCamera(30, 2, 0.1, 100);
      const red = reduced();

      // ---- lights
      scene.add(new T.AmbientLight(0xffffff, 0.7));
      const sun = new T.DirectionalLight(0xfff1d0, 2.1); sun.position.set(4, 8, 7); scene.add(sun);
      const rim = new T.PointLight(0xffc400, 40, 34); rim.position.set(-6, 3, 5); scene.add(rim);
      const lamps: InstanceType<typeof T.PointLight>[] = [];

      // ---- materials
      const steel = new T.MeshStandardMaterial({ color: 0x5b5c63, metalness: 0.8, roughness: 0.35 });
      const dark = new T.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.6, roughness: 0.5 });
      const rubber = new T.MeshStandardMaterial({ color: 0x141416, roughness: 0.9 });
      const yellow = new T.MeshStandardMaterial({ color: 0xffc400, metalness: 0.3, roughness: 0.45 });
      const chrome = new T.MeshStandardMaterial({ color: 0xc4c4ca, metalness: 0.95, roughness: 0.18 });
      const add = (o: InstanceType<typeof T.Object3D>, parent: InstanceType<typeof T.Object3D> = scene, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); parent.add(o); return o; };
      const box = (w: number, h: number, d: number, m: InstanceType<typeof T.Material>) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
      const cyl = (rt: number, rb: number, h: number, m: InstanceType<typeof T.Material>, seg = 20) => new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m);

      // ---- backdrop: wall, beams, pipes, lamps, floor
      add(new T.Mesh(new T.PlaneGeometry(70, 16), new T.MeshStandardMaterial({ color: 0x18181a, roughness: 1 })), scene, 0, 2.5, -5);
      for (let x = -24; x <= 24; x += 6) add(box(0.4, 9, 0.4, dark), scene, x, 2.8, -4.7);
      add(box(60, 0.3, 0.4, yellow), scene, 0, 7, -4.7);
      for (const y of [3.4, 4.1]) { const p = cyl(0.14, 0.14, 60, steel, 14); p.rotation.z = Math.PI / 2; add(p, scene, 0, y, -4.2); for (let x = -26; x <= 26; x += 5) add(cyl(0.22, 0.22, 0.14, steel, 14), scene, x, y, -4.2).rotation.z = Math.PI / 2; }
      for (const x of [-10, 4, 12]) add(cyl(0.12, 0.12, 4, steel, 12), scene, x, 1.6, -4.2);
      for (const x of [-7, 0.5, 8]) {
        const lamp = new T.Group(); const shade = new T.Mesh(new T.CylinderGeometry(0.15, 0.75, 0.55, 18, 1, true), dark); shade.material = new T.MeshStandardMaterial({ color: 0x2a2a2e, side: T.DoubleSide, metalness: 0.6, roughness: 0.5 }); lamp.add(shade);
        const bulb = new T.Mesh(new T.SphereGeometry(0.2, 12, 10), new T.MeshBasicMaterial({ color: 0xfff0b3 })); bulb.position.y = -0.2; lamp.add(bulb);
        const wire = cyl(0.015, 0.015, 1.6, dark, 6); wire.position.y = 0.95; lamp.add(wire); add(lamp, scene, x, 5.2, -2.4);
        const pl = new T.PointLight(0xffe2a0, 18, 14); pl.position.set(x, 4.8, -1.8); scene.add(pl); lamps.push(pl);
      }
      const grid = new T.GridHelper(70, 70, 0xffc400, 0xffc400); (grid.material as InstanceType<typeof T.Material>).transparent = true; (grid.material as InstanceType<typeof T.Material>).opacity = 0.1; grid.position.y = -1.44; scene.add(grid);
      const floor = new T.Mesh(new T.PlaneGeometry(70, 24), new T.MeshStandardMaterial({ color: 0x0f0f10, roughness: 0.8, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; add(floor, scene, 0, -1.46, -2);
      for (let x = -24; x <= 24; x += 3) { const s = box(1.2, 0.01, 0.22, yellow); add(s, scene, x, -1.44, 2.6); }

      // ---- gear train
      const gearShape = (R: number, n: number, tooth: number) => {
        const s = new T.Shape(), p = (Math.PI * 2) / n;
        for (let j = 0; j < n; j++) for (const [o, r] of [[0, R], [0.14, R + tooth], [0.44, R + tooth], [0.58, R]] as const) { const a = (j + o) * p; j === 0 && o === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        const h = new T.Path(); h.absarc(0, 0, R * 0.3, 0, Math.PI * 2, true); s.holes.push(h);
        const k = Math.max(4, Math.round(R * 3.2)); for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2, q = new T.Path(); q.absarc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, R * 0.11, 0, Math.PI * 2, true); s.holes.push(q); }
        return s;
      };
      const gear = (R: number, n: number, m: InstanceType<typeof T.Material>, x: number, y: number, z = 0) => add(new T.Mesh(new T.ExtrudeGeometry(gearShape(R, n, R * 0.18), { depth: 0.45, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 6 }), m), scene, x, y, z);
      const gears = [
        { m: gear(1.6, 14, steel, -8.4, 0.3), n: 14, from: -1, k: 0 }, { m: gear(0.95, 8, yellow, -5.55, 0.3), n: 8, from: 0, k: 1 },
        { m: gear(1.3, 11, dark, -3.35, 1.55), n: 11, from: 1, k: 2 }, { m: gear(0.7, 6, yellow, -7.0, 2.35), n: 6, from: 0, k: 3 },
      ];
      gears[1].m.rotation.z = Math.PI / 8;

      // ---- conveyor with file blocks
      const belt = new T.Group(); add(belt, scene, -1.8, 0, 0);
      add(box(5.6, 0.18, 1.8, rubber), belt, 0, -1.2, 0);
      for (const sx of [-2.6, 0, 2.6]) { add(box(0.18, 0.5, 1.5, dark), belt, sx, -1.35, 0); }
      for (const sx of [-2.8, 2.8]) { const r = cyl(0.2, 0.2, 1.9, chrome, 16); r.rotation.x = Math.PI / 2; add(r, belt, sx, -1.2, 0); }
      add(box(5.8, 0.1, 0.1, yellow), belt, 0, -1.08, 0.92); add(box(5.8, 0.1, 0.1, yellow), belt, 0, -1.08, -0.92);
      const ridges: InstanceType<typeof T.Mesh>[] = []; for (let i = 0; i < 19; i++) ridges.push(add(box(0.05, 0.02, 1.6, dark), belt, -2.7 + i * 0.3, -1.1, 0) as InstanceType<typeof T.Mesh>);
      const fids = FORMATS.map((f) => f.id); const files = fids.map((id, i) => { const mt = new T.MeshStandardMaterial({ color: FCOL[id], roughness: 0.5, metalness: 0.2, emissive: FCOL[id], emissiveIntensity: 0 }); const m = box(0.85, 0.16, 0.62, mt); add(m, belt, -2.5 + i * 1.1, -1.0, 0); const tab = box(0.3, 0.17, 0.1, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })); add(tab, m, -0.22, 0, 0.2); return { m, mt, id, s: 1, to: 1 }; });

      // ---- press
      const press = new T.Group(); add(press, scene, 3.2, 0, 0);
      add(box(4.6, 0.25, 3, dark), press, 0, -1.32, 0);
      for (const sx of [-2.1, 2.1]) add(box(0.3, 4.4, 0.5, dark), press, sx, 0.8, -1.0);
      add(box(4.5, 0.4, 0.6, yellow), press, 0, 3.0, -1.0);
      const head = new T.Group(); add(head, press); add(box(3.3, 0.5, 1.9, yellow), head);
      for (const sx of [-1.1, 1.1]) add(cyl(0.1, 0.1, 2.6, chrome, 12), head, sx, 1.5, 0);
      const REST = 2.2, DOWN = -0.78; head.position.y = REST;
      const cvs = document.createElement("canvas"); cvs.width = 640; cvs.height = 430; const tex = new T.CanvasTexture(cvs); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const paint = (f: Format, t: ThemeId) => {
        const c = cvs.getContext("2d")!, th = THEMES[t], W = cvs.width, H = cvs.height, fm = FORMATS.find((x) => x.id === f)!;
        c.fillStyle = "#" + th.bg; c.fillRect(0, 0, W, H); c.strokeStyle = "#" + th.acc; c.globalAlpha = 0.12; c.lineWidth = 1;
        for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.globalAlpha = 1;
        c.fillStyle = "#" + th.acc; c.fillRect(0, 0, W, 26); c.fillRect(0, H - 26, W, 26); c.fillStyle = "#" + th.bg;
        for (let x = -20; x < W; x += 52) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 26, 0); c.lineTo(x + 6, 26); c.lineTo(x - 20, 26); c.fill(); c.beginPath(); c.moveTo(x, H - 26); c.lineTo(x + 26, H - 26); c.lineTo(x + 6, H); c.lineTo(x - 20, H); c.fill(); }
        c.fillStyle = "#" + th.acc; c.font = "800 150px ui-monospace,Menlo,Consolas,monospace"; c.textAlign = "center"; c.fillText("." + fm.ext, W / 2, H / 2 + 36);
        c.fillStyle = "#" + th.fg; c.font = "600 34px system-ui,sans-serif"; c.fillText(fm.name.toUpperCase() + "  ·  " + fm.hint, W / 2, H / 2 + 100); tex.needsUpdate = true;
      };
      paint(look.current.fmt, look.current.theme);
      const sheet = new T.Mesh(new T.BoxGeometry(3, 0.14, 2), [dark, dark, new T.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.1 }), dark, dark, dark]); add(sheet, press, 0, -1.12, 0);

      // ---- robot arm
      const ap = { a1: 0.3, a2: 0.9, claw: 0.3, act: 0 };
      const arm = new T.Group(); add(arm, scene, 6.9, -1.2, 0.2); add(cyl(0.55, 0.65, 0.3, dark), arm, 0, 0.15, 0);
      const sh = new T.Group(); add(sh, arm, 0, 0.3, 0); add(cyl(0.25, 0.25, 0.5, chrome, 14), sh).rotation.x = Math.PI / 2; add(box(0.3, 2.2, 0.3, yellow), sh, 0, 1.1, 0);
      const elb = new T.Group(); add(elb, sh, 0, 2.2, 0); add(cyl(0.22, 0.22, 0.45, chrome, 14), elb).rotation.x = Math.PI / 2; add(box(0.26, 1.8, 0.26, yellow), elb, 0, 0.9, 0);
      const wr = new T.Group(); add(wr, elb, 0, 1.8, 0); add(box(0.5, 0.12, 0.3, dark), wr, 0, 0.06, 0);
      const clawL = add(box(0.09, 0.5, 0.26, chrome), wr, -0.2, 0.35, 0), clawR = add(box(0.09, 0.5, 0.26, chrome), wr, 0.2, 0.35, 0);

      // ---- flywheel and gyroscope
      const fly = new T.Group(); add(fly, scene, 10.2, 0.4, 0); add(new T.Mesh(new T.TorusGeometry(1.15, 0.16, 12, 44), steel), fly);
      for (let i = 0; i < 6; i++) { const sp = box(0.14, 1.1, 0.12, dark); sp.position.y = 0.55; const g = new T.Group(); g.rotation.z = (i / 6) * Math.PI * 2; g.add(sp); const w = new T.Mesh(new T.SphereGeometry(0.17, 10, 8), yellow); w.position.y = 1.15; g.add(w); fly.add(g); }
      add(cyl(0.32, 0.32, 0.5, chrome, 16), fly).rotation.x = Math.PI / 2; add(box(0.5, 1.9, 0.5, dark), scene, 10.2, -0.55, -0.4);
      const gyro = new T.Group(); add(gyro, scene, -1.4, 2.7, 0.4);
      const wireM = new T.MeshBasicMaterial({ color: 0xffc400, wireframe: true });
      const knot = new T.Mesh(new T.TorusKnotGeometry(0.42, 0.13, 90, 10), wireM); gyro.add(knot);
      const rings = [0.78, 0.98, 1.18].map((r, i) => { const m = new T.Mesh(new T.TorusGeometry(r, 0.03, 8, 60), new T.MeshBasicMaterial({ color: i === 1 ? 0xffffff : 0xffc400 })); gyro.add(m); return m; });
      const ico = new T.Mesh(new T.IcosahedronGeometry(0.22, 0), new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true })); gyro.add(ico);

      // ---- drifting bolts, steam, dust, sparks
      const NB = 70, bolts = new T.InstancedMesh(new T.CylinderGeometry(0.13, 0.13, 0.09, 6), new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.4 }), NB); scene.add(bolts);
      const bd = Array.from({ length: NB }, () => ({ x: -12 + Math.random() * 24, y: -1 + Math.random() * 6, z: -3 + Math.random() * 5.5, v: 0.08 + Math.random() * 0.22, rx: Math.random() * 6, ry: Math.random() * 6, s: 0.6 + Math.random() * 0.9 }));
      const col = new T.Color(); bd.forEach((_, i) => bolts.setColorAt(i, col.set(i % 4 === 0 ? 0xffc400 : i % 3 === 0 ? 0xd9d9de : 0x7a7b82)));
      const dummy = new T.Object3D();
      const dotTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
      const NS = 40, sp = new Float32Array(NS * 3), sph = Array.from({ length: NS }, (_, i) => i / NS);
      const steamG = new T.BufferGeometry(); steamG.setAttribute("position", new T.BufferAttribute(sp, 3));
      const steam = new T.Points(steamG, new T.PointsMaterial({ map: dotTex, size: 0.9, transparent: true, opacity: 0.16, depthWrite: false, color: 0xffffff })); scene.add(steam);
      const ND = 140, dp = new Float32Array(ND * 3); for (let i = 0; i < ND; i++) { dp[i * 3] = -12 + Math.random() * 24; dp[i * 3 + 1] = -1.2 + Math.random() * 6; dp[i * 3 + 2] = -3 + Math.random() * 6; }
      const dustG = new T.BufferGeometry(); dustG.setAttribute("position", new T.BufferAttribute(dp, 3)); const dust = new T.Points(dustG, new T.PointsMaterial({ map: dotTex, size: 0.09, transparent: true, opacity: 0.5, depthWrite: false, color: 0xffe9a8 })); scene.add(dust);
      const N = 70, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3));
      const sparks = new T.Points(sg, new T.PointsMaterial({ map: dotTex, color: 0xffd34d, size: 0.28, transparent: true, opacity: 0, depthWrite: false })); press.add(sparks); let spark = 0;

      const state = { speed: 1, shake: 0, belt: 1 }; const mouse = { x: 0, y: 0 }; let vis = true; let wide = true;
      const resize = () => {
        const w = el.clientWidth || 600, h = el.clientHeight || 260; renderer.setSize(w, h, false); cam.aspect = w / h; wide = cam.aspect >= 1.8; cam.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(() => { resize(); render(0); }); ro.observe(el);
      const io = new IntersectionObserver((e) => { vis = e[0]?.isIntersecting ?? true; }); io.observe(el);
      const render = (time: number) => {
        const t = Math.tan((cam.fov * Math.PI) / 360), visW = wide ? 23 : 12, dist = Math.max(visW / (2 * t * cam.aspect), 7.4 / (2 * t));
        const vw = 2 * t * dist * cam.aspect, range = Math.max(0, (21 - vw) / 2), cx = 0.4 + Math.sin(time * 0.13) * range * 0.9 + mouse.x * 1.1 + (Math.random() - 0.5) * state.shake;
        cam.position.set(cx, 3.0 + dist * 0.12 - mouse.y * 0.5, dist); cam.lookAt(cx * 0.9, 0.7, 0); renderer.render(scene, cam);
      };
      const onMove = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mouse.x = ((e.clientX - r.left) / r.width - 0.5) * 2; mouse.y = ((e.clientY - r.top) / r.height - 0.5) * 2; if (red) render(0); };
      window.addEventListener("pointermove", onMove);
      let raf = 0, last = performance.now(), time = 0;
      const frame = (dt: number) => {
        time += dt; const s = state.speed * 0.5;
        gears.forEach((g) => { if (g.k === 0) g.m.rotation.z += dt * s; else g.m.rotation.z -= dt * s * (gears[0].n / g.n) * (g.k === 2 ? -1 : 1); });
        fly.rotation.z -= dt * 1.6 * state.speed; knot.rotation.x += dt * 0.8; knot.rotation.y += dt * 1.1; ico.rotation.y -= dt * 2;
        rings[0].rotation.x += dt * 1.4; rings[1].rotation.y += dt * 1.0; rings[2].rotation.x -= dt * 0.7; rings[2].rotation.y += dt * 0.5; gyro.position.y = 2.7 + Math.sin(time * 1.2) * 0.12;
        const bs = dt * 0.7 * state.belt; ridges.forEach((r) => { r.position.x += bs; if (r.position.x > 2.85) r.position.x -= 5.7; });
        files.forEach((f) => { f.m.position.x += bs * 1.0; if (f.m.position.x > 2.6) f.m.position.x -= 5.5; f.s += (f.to - f.s) * Math.min(1, dt * 8); f.m.scale.set(f.s, f.s, f.s); f.mt.emissiveIntensity = (f.s - 1) * 1.2; });
        const sway = 1 - ap.act; arm.rotation.y = Math.sin(time * 0.5) * 0.15 * sway; sh.rotation.z = ap.a1 + Math.sin(time * 0.9) * 0.06 * sway; elb.rotation.z = ap.a2 + Math.cos(time * 0.7) * 0.08 * sway;
        clawL.position.x = -0.1 - ap.claw * 0.3; clawR.position.x = 0.1 + ap.claw * 0.3;
        for (let i = 0; i < NB; i++) { const b = bd[i]; b.y += b.v * dt; if (b.y > 5.2) { b.y = -1.2; b.x = -12 + Math.random() * 24; } b.rx += dt * 0.8; b.ry += dt * 0.5; dummy.position.set(b.x + Math.sin(time * 0.3 + i) * 0.2, b.y, b.z); dummy.rotation.set(b.rx, b.ry, 0); dummy.scale.setScalar(b.s); dummy.updateMatrix(); bolts.setMatrixAt(i, dummy.matrix); }
        bolts.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < NS; i++) { sph[i] += dt * 0.16; if (sph[i] > 1) sph[i] -= 1; const k = sph[i]; sp[i * 3] = -9.6 + Math.sin(i * 12.9 + time * 0.6) * 0.5 * k * 3; sp[i * 3 + 1] = 3.3 + k * 2.6; sp[i * 3 + 2] = -3.9 + Math.cos(i * 7.7) * 0.3; } steamG.attributes.position.needsUpdate = true;
        for (let i = 0; i < ND; i++) { dp[i * 3] += Math.sin(time * 0.2 + i) * dt * 0.1; dp[i * 3 + 1] += dt * 0.05; if (dp[i * 3 + 1] > 5) dp[i * 3 + 1] = -1.2; } dustG.attributes.position.needsUpdate = true;
        if (spark > 0) { spark = Math.max(0, spark - dt); (sparks.material as InstanceType<typeof T.PointsMaterial>).opacity = Math.min(1, spark * 2.2); for (let i = 0; i < N; i++) { vel[i * 3 + 1] -= 9 * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; } sg.attributes.position.needsUpdate = true; }
      };
      const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (document.hidden || !vis) return; frame(dt); render(time); };
      resize(); setFiles(look.current.fmt);
      if (red) { frame(0.5); render(0); } else raf = requestAnimationFrame(tick);
      function setFiles(f: Format) { files.forEach((x) => { x.to = x.id === f ? 1.45 : 1; }); }

      api.current = {
        setLook: (f, t) => {
          paint(f, t); setFiles(f); if (red) { render(0); return; }
          gsap.fromTo(sheet.rotation, { y: 0 }, { y: Math.PI * 2, duration: 0.7, ease: "power3.out", overwrite: true });
          gsap.fromTo(sheet.position, { y: -1.12 }, { y: -0.7, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out", overwrite: true });
        },
        fire: () => {
          if (red) { render(0); return; }
          gsap.timeline()
            .to(state, { speed: 5, belt: 3.5, duration: 0.3 }, 0).to(ap, { act: 1, a1: 1.05, a2: 1.35, claw: 0.05, duration: 0.5, ease: "power2.inOut" }, 0)
            .to(head.position, { y: DOWN, duration: 0.42, ease: "power4.in" }, 0.15).to(rim, { intensity: 170, duration: 0.1 }, 0.57).to(rim, { intensity: 40, duration: 0.6 }, 0.67)
            .call(() => { for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 3; pos[i * 3 + 1] = -1.0; pos[i * 3 + 2] = (Math.random() - 0.5) * 1.8; const a = Math.random() * Math.PI * 2, s2 = 2 + Math.random() * 4; vel[i * 3] = Math.cos(a) * s2; vel[i * 3 + 1] = 2 + Math.random() * 5; vel[i * 3 + 2] = Math.sin(a) * s2 * 0.6; } spark = 0.8; state.shake = 0.3; }, undefined, 0.57)
            .to(sheet.scale, { y: 0.5, duration: 0.08, yoyo: true, repeat: 1 }, 0.57).to(state, { shake: 0, duration: 0.35 }, 0.6)
            .to(head.position, { y: REST, duration: 0.6, ease: "power2.out" }, 1.0).to(ap, { act: 0, a1: 0.3, a2: 0.9, claw: 0.3, duration: 0.9, ease: "power2.inOut" }, 1.0).to(state, { speed: 1, belt: 1, duration: 1.4 }, 1.0);
        },
      };
      stop = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", onMove); gsap.killTweensOf([state, head.position, sheet.rotation, sheet.position, sheet.scale, ap, rim]);
        scene.traverse((o) => { const m = o as InstanceType<typeof T.Mesh>; m.geometry?.dispose?.(); const mt = m.material as InstanceType<typeof T.Material> | InstanceType<typeof T.Material>[] | undefined; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => x.dispose()); });
        tex.dispose(); dotTex.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); api.current = null;
      };
    }).catch(() => undefined);
    return () => { dead = true; stop(); };
  }, []);
  useEffect(() => { look.current = { fmt, theme }; api.current?.setLook(fmt, theme); }, [fmt, theme]);
  useEffect(() => { if (fire) api.current?.fire(); }, [fire]);
  return <div className="fg-bench" ref={host} />;
}
