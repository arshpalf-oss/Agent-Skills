import { useEffect, useRef } from "react";
import gsap from "gsap";
import { FORMATS, THEMES, type Format, type ThemeId } from "./forgeData";

type Api = { setLook: (f: Format, t: ThemeId) => void; fire: () => void };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A small 3D workbench: two meshing gears, a yellow press head and a sheet whose face shows the chosen format. Drawn with Three.js; skipped silently if WebGL is missing. */
export function Bench3D({ fmt, theme, fire }: { fmt: Format; theme: ThemeId; fire: number }) {
  const host = useRef<HTMLDivElement>(null); const api = useRef<Api | null>(null); const look = useRef({ fmt, theme });
  useEffect(() => {
    let dead = false; let stop = () => undefined as void;
    void import("three").then((T) => {
      const el = host.current; if (dead || !el) return;
      let renderer: InstanceType<typeof T.WebGLRenderer>;
      try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); el.appendChild(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
      const scene = new T.Scene(); const cam = new T.PerspectiveCamera(30, 2, 0.1, 100);
      scene.add(new T.AmbientLight(0xffffff, 0.75));
      const sun = new T.DirectionalLight(0xfff1d0, 2.2); sun.position.set(4, 7, 6); scene.add(sun);
      const rim = new T.PointLight(0xffc400, 40, 30); rim.position.set(-5, 3, 4); scene.add(rim);
      const grid = new T.GridHelper(40, 40, 0xffc400, 0xffc400); (grid.material as InstanceType<typeof T.Material>).transparent = true; (grid.material as InstanceType<typeof T.Material>).opacity = 0.12; grid.position.y = -1.45; scene.add(grid);

      const gearShape = (R: number, n: number, tooth: number) => {
        const s = new T.Shape(), p = (Math.PI * 2) / n;
        for (let j = 0; j < n; j++) for (const [o, r] of [[0, R], [0.14, R + tooth], [0.44, R + tooth], [0.58, R]] as const) { const a = (j + o) * p; j === 0 && o === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        const h = new T.Path(); h.absarc(0, 0, R * 0.32, 0, Math.PI * 2, true); s.holes.push(h);
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2, q = new T.Path(); q.absarc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, R * 0.12, 0, Math.PI * 2, true); s.holes.push(q); }
        return s;
      };
      const gear = (R: number, n: number, color: number, x: number, y: number) => {
        const m = new T.Mesh(new T.ExtrudeGeometry(gearShape(R, n, R * 0.18), { depth: 0.45, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 6 }), new T.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.38 }));
        m.position.set(x, y, 0); scene.add(m); return m;
      };
      const g1 = gear(1.6, 14, 0x6a6a70, -5.2, 0.1), g2 = gear(0.95, 8, 0xffc400, -2.3, 0.1);
      g2.rotation.z = Math.PI / 8;

      // press
      const metal = new T.MeshStandardMaterial({ color: 0x3a3a3e, metalness: 0.7, roughness: 0.4 });
      const yellow = new T.MeshStandardMaterial({ color: 0xffc400, metalness: 0.3, roughness: 0.45 });
      const press = new T.Group(); press.position.x = 3.2; scene.add(press);
      const base = new T.Mesh(new T.BoxGeometry(4.6, 0.25, 3), metal); base.position.y = -1.32; press.add(base);
      const frame = new T.Group(); press.add(frame);
      for (const sx of [-2.1, 2.1]) { const c = new T.Mesh(new T.BoxGeometry(0.3, 4.4, 0.5), metal); c.position.set(sx, 0.8, -1.0); frame.add(c); }
      const beam = new T.Mesh(new T.BoxGeometry(4.5, 0.4, 0.6), yellow); beam.position.set(0, 3.0, -1.0); frame.add(beam);
      const head = new T.Group(); press.add(head);
      const hb = new T.Mesh(new T.BoxGeometry(3.3, 0.5, 1.9), yellow); head.add(hb);
      for (const sx of [-1.1, 1.1]) { const r = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 2.6, 12), new T.MeshStandardMaterial({ color: 0xbfbfc4, metalness: 0.9, roughness: 0.2 })); r.position.set(sx, 1.5, 0); head.add(r); }
      const REST = 2.2, DOWN = -0.78; head.position.y = REST;

      const cvs = document.createElement("canvas"); cvs.width = 640; cvs.height = 430; const tex = new T.CanvasTexture(cvs); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const paint = (f: Format, t: ThemeId) => {
        const c = cvs.getContext("2d")!, th = THEMES[t], W = cvs.width, H = cvs.height, fm = FORMATS.find((x) => x.id === f)!;
        c.fillStyle = "#" + th.bg; c.fillRect(0, 0, W, H);
        c.strokeStyle = "#" + th.acc; c.globalAlpha = 0.12; c.lineWidth = 1; for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.globalAlpha = 1;
        c.fillStyle = "#" + th.acc; c.fillRect(0, 0, W, 26); c.fillRect(0, H - 26, W, 26);
        c.fillStyle = "#" + th.bg; for (let x = -20; x < W; x += 52) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 26, 0); c.lineTo(x + 6, 26); c.lineTo(x - 20, 26); c.fill(); c.beginPath(); c.moveTo(x, H - 26); c.lineTo(x + 26, H - 26); c.lineTo(x + 6, H); c.lineTo(x - 20, H); c.fill(); }
        c.fillStyle = "#" + th.acc; c.font = "800 150px ui-monospace,Menlo,Consolas,monospace"; c.textAlign = "center"; c.fillText("." + fm.ext, W / 2, H / 2 + 36);
        c.fillStyle = "#" + th.fg; c.font = "600 34px system-ui,sans-serif"; c.fillText(fm.name.toUpperCase() + "  ·  " + fm.hint, W / 2, H / 2 + 100);
        tex.needsUpdate = true;
      };
      paint(look.current.fmt, look.current.theme);
      const sheetMat = [metal, metal, new T.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.1 }), metal, metal, metal];
      const sheet = new T.Mesh(new T.BoxGeometry(3, 0.14, 2), sheetMat); sheet.position.y = -1.12; press.add(sheet);

      // sparks
      const N = 70, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
      const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3));
      const sparks = new T.Points(sg, new T.PointsMaterial({ color: 0xffd34d, size: 0.12, transparent: true, opacity: 0, depthWrite: false })); press.add(sparks);
      let spark = 0;

      const state = { speed: 1, shake: 0 }; const mouse = { x: 0, y: 0 };
      const resize = () => {
        const w = el.clientWidth || 600, h = el.clientHeight || 260; renderer.setSize(w, h, false); cam.aspect = w / h;
        const t = Math.tan((cam.fov * Math.PI) / 360), dist = Math.max(17 / (2 * t * cam.aspect), 6.4 / (2 * t)); cam.position.set(0, 3.2 + dist * 0.1, dist); cam.lookAt(-0.6, 0.3, 0); cam.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(() => { resize(); render(); }); ro.observe(el);
      const render = () => { cam.position.x = mouse.x * 1.2 + (Math.random() - 0.5) * state.shake; cam.position.y += 0; cam.lookAt(-0.6, 0.3, 0); renderer.render(scene, cam); };
      const onMove = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mouse.x = ((e.clientX - r.left) / r.width - 0.5) * 2; mouse.y = ((e.clientY - r.top) / r.height - 0.5) * 2; if (red) render(); };
      const red = reduced(); window.addEventListener("pointermove", onMove);
      let raf = 0, last = performance.now();
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (document.hidden) return;
        g1.rotation.z += dt * 0.5 * state.speed; g2.rotation.z -= dt * 0.5 * (14 / 8) * state.speed;
        if (spark > 0) { spark = Math.max(0, spark - dt); (sparks.material as InstanceType<typeof T.PointsMaterial>).opacity = Math.min(1, spark * 2.2); for (let i = 0; i < N; i++) { vel[i * 3 + 1] -= 9 * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; } sg.attributes.position.needsUpdate = true; }
        sheet.position.y += (Math.sin(now / 900) * 0.0) ; // keeps the sheet still on the base
        render();
      };
      resize(); if (red) render(); else raf = requestAnimationFrame(tick);

      api.current = {
        setLook: (f, t) => {
          paint(f, t); if (red) { render(); return; }
          gsap.fromTo(sheet.rotation, { y: 0 }, { y: Math.PI * 2, duration: 0.7, ease: "power3.out", overwrite: true });
          gsap.fromTo(sheet.position, { y: -1.12 }, { y: -0.7, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out", overwrite: true });
        },
        fire: () => {
          if (red) { render(); return; }
          gsap.timeline()
            .to(state, { speed: 5, duration: 0.3 }, 0)
            .to(head.position, { y: DOWN, duration: 0.42, ease: "power4.in" }, 0.15)
            .call(() => { for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 3; pos[i * 3 + 1] = -1.0; pos[i * 3 + 2] = (Math.random() - 0.5) * 1.8; const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4; vel[i * 3] = Math.cos(a) * s; vel[i * 3 + 1] = 2 + Math.random() * 5; vel[i * 3 + 2] = Math.sin(a) * s * 0.6; } spark = 0.7; state.shake = 0.25; }, undefined, 0.57)
            .to(sheet.scale, { y: 0.5, duration: 0.08, yoyo: true, repeat: 1 }, 0.57)
            .to(state, { shake: 0, duration: 0.35 }, 0.6)
            .to(head.position, { y: REST, duration: 0.6, ease: "power2.out" }, 1.0)
            .to(state, { speed: 1, duration: 1.2 }, 1.0);
        },
      };
      stop = () => {
        cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", onMove); gsap.killTweensOf([state, head.position, sheet.rotation, sheet.position, sheet.scale]);
        scene.traverse((o) => { const m = o as InstanceType<typeof T.Mesh>; m.geometry?.dispose?.(); const mt = m.material as InstanceType<typeof T.Material> | InstanceType<typeof T.Material>[] | undefined; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => x.dispose()); });
        tex.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); api.current = null;
      };
    }).catch(() => undefined);
    return () => { dead = true; stop(); };
  }, []);
  useEffect(() => { look.current = { fmt, theme }; api.current?.setLook(fmt, theme); }, [fmt, theme]);
  useEffect(() => { if (fire) api.current?.fire(); }, [fire]);
  return <div className="fg-bench" ref={host} />;
}
