import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { WORLDS } from "../lib/worlds";
import { useRaf } from "../motion/useRaf";
import { prefersReduced } from "../motion/tokens";

const COLORS: Record<string, string> = {
  home: "#f4f1ea",
  scout: "#c8e6ff",
  quill: "#e8cfa0",
  forge: "#ff5b21",
  kronos: "#b79cff",
  study: "#2b36ff",
  atlas: "#d8b878",
};

/**
 * The Observatory orrery — a real three.js scene: seven nodes on inclined orbits,
 * a dust field, additive glow sprites, drag with inertia, wheel dolly.
 * Paused offscreen, dpr-capped, every GPU resource disposed on unmount.
 */
export function Orrery({ onHover }: { onHover?: (i: number | null) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLAnchorElement | null)[]>([]);
  const state = useRef({
    rotY: 0,
    rotX: 0.34,
    velY: 0,
    velX: 0,
    drag: false,
    lastX: 0,
    lastY: 0,
    camZ: 6.6,
    hover: -1 as number,
  });
  const hoverCb = useRef(onHover);
  hoverCb.current = onHover;
  const stepRef = useRef<((t: number, dt: number) => void) | null>(null);

  useEffect(() => {
    const cvs = canvas.current;
    const box = host.current;
    if (!cvs || !box) return;

    // WebGL can be missing (blocked, out of contexts, software rasteriser).
    // Never let that take the page down — fall back to a flat chart.
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      box.classList.add("is-flat");
      return;
    }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    const reduce = prefersReduced();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 2.1, 6.6);
    camera.lookAt(0, 0, 0);

    const root = new THREE.Group();
    scene.add(root);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(x: T) => {
      disposables.push(x);
      return x;
    };

    // glow sprite texture, drawn once
    const glow = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d")!;
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.3, "rgba(255,255,255,0.55)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return track(new THREE.CanvasTexture(c));
    })();

    // ── dust field
    const dustCount = 520;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 1.2 + Math.random() * 3.6;
      const a = Math.random() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 1.6;
      dustPos[i * 3 + 2] = Math.sin(a) * r * 0.72;
    }
    const dustGeo = track(new THREE.BufferGeometry());
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = track(
      new THREE.PointsMaterial({
        size: 0.035,
        color: 0x9fb4ff,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: glow,
      }),
    );
    const dust = new THREE.Points(dustGeo, dustMat);
    root.add(dust);

    // ── core
    const coreGeo = track(new THREE.IcosahedronGeometry(0.15, 2));
    const coreMat = track(new THREE.MeshBasicMaterial({ color: 0xf4f1ea }));
    const core = new THREE.Mesh(coreGeo, coreMat);
    root.add(core);
    const coreGlow = new THREE.Sprite(
      track(new THREE.SpriteMaterial({ map: glow, color: 0xd8b878, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })),
    );
    coreGlow.scale.setScalar(1.5);
    root.add(coreGlow);

    // ── seven worlds
    type Node = { mesh: THREE.Mesh; sprite: THREE.Sprite; ring: number; a: number; speed: number; base: number };
    const nodes: Node[] = WORLDS.map((w, i) => {
      const color = new THREE.Color(COLORS[w.id] ?? "#f4f1ea");
      const ringR = 1.5 + i * 0.24;
      const tilt = 0.05 * i - 0.12;
      const a = (i / WORLDS.length) * Math.PI * 2;

      const geo = ringR > 0 ? track(new THREE.IcosahedronGeometry(0.082, 1)) : track(new THREE.SphereGeometry(0.08, 8, 8));
      const mat = track(new THREE.MeshBasicMaterial({ color }));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.z = tilt;
      root.add(mesh);

      const sprite = new THREE.Sprite(
        track(new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })),
      );
      sprite.scale.setScalar(0.62);
      root.add(sprite);

      // orbit ring
      const segs = 128;
      const pts: number[] = [];
      for (let s = 0; s <= segs; s++) {
        const th = (s / segs) * Math.PI * 2;
        pts.push(Math.cos(th) * ringR, Math.sin(th) * Math.sin(tilt) * ringR, Math.sin(th) * Math.cos(tilt) * ringR);
      }
      const rg = track(new THREE.BufferGeometry());
      rg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      const rm = track(new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.16 }));
      root.add(new THREE.Line(rg, rm));

      return { mesh, sprite, ring: ringR, a, speed: 0.055 + i * 0.012, base: tilt };
    });

    // ── sizing
    const resize = () => {
      const r = box.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // ── pointer: drag with inertia
    const st = state.current;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const down = (e: PointerEvent) => {
      st.drag = true;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      cvs.setPointerCapture?.(e.pointerId);
      cvs.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (st.drag) {
        const dx = e.clientX - st.lastX;
        const dy = e.clientY - st.lastY;
        st.lastX = e.clientX;
        st.lastY = e.clientY;
        st.velY = dx * 0.0042;
        st.velX = dy * 0.0032;
        st.rotY += st.velY;
        st.rotX = Math.max(-0.7, Math.min(0.9, st.rotX + st.velX));
      }
      const r = box.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const up = () => {
      st.drag = false;
      cvs.style.cursor = "grab";
    };
    const wheel = (e: WheelEvent) => {
      st.camZ = Math.max(4.6, Math.min(9.5, st.camZ + e.deltaY * 0.0022));
    };

    cvs.style.cursor = "grab";
    cvs.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    cvs.addEventListener("wheel", wheel, { passive: true });

    // projection scratch
    const v = new THREE.Vector3();
    const meshCache: THREE.Object3D[] = [];

    // expose a frame step for the shared RAF gate
    const step = (t: number, dt: number) => {
      const time = reduce ? 2.4 : t;

      if (!st.drag) {
        st.rotY += st.velY + (reduce ? 0 : dt * 0.055);
        st.velY *= 0.94;
        st.rotX += st.velX;
        st.velX *= 0.92;
        st.rotX = Math.max(-0.7, Math.min(0.9, st.rotX));
      }

      root.rotation.y = st.rotY;
      root.rotation.x = st.rotX - 0.34;
      camera.position.z += (st.camZ - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);

      core.rotation.x = time * 0.2;
      core.rotation.y = time * 0.26;
      coreGlow.scale.setScalar(1.45 + Math.sin(time * 1.6) * 0.08);

      nodes.forEach((n, i) => {
        const a = n.a + time * n.speed;
        const x = Math.cos(a) * n.ring;
        const z = Math.sin(a) * n.ring * Math.cos(n.base);
        const y = Math.sin(a) * n.ring * Math.sin(n.base);
        n.mesh.position.set(x, y, z);
        n.sprite.position.copy(n.mesh.position);
        const near = i === st.hover;
        const target = near ? 1.5 : 1;
        const cur = n.mesh.scale.x;
        const next = cur + (target - cur) * 0.15;
        n.mesh.scale.setScalar(next);
        n.sprite.scale.setScalar(near ? 1.1 : 0.62);
        n.mesh.rotation.y += dt * 0.6;
      });

      // hover test
      if (!st.drag) {
        raycaster.setFromCamera(pointer, camera);
        meshCache.length = 0;
        nodes.forEach((n) => meshCache.push(n.mesh));
        const hit = raycaster.intersectObjects(meshCache, false)[0];
        const idx = hit ? nodes.findIndex((n) => n.mesh === hit.object) : -1;
        if (idx !== st.hover) {
          st.hover = idx;
          hoverCb.current?.(idx >= 0 ? idx : null);
          cvs.style.cursor = idx >= 0 ? "pointer" : "grab";
        }
      }

      renderer.render(scene, camera);

      // project labels
      const r = box.getBoundingClientRect();
      nodes.forEach((n, i) => {
        const el = labels.current[i];
        if (!el) return;
        v.copy(n.mesh.position).applyMatrix4(root.matrixWorld).project(camera);
        const x = (v.x * 0.5 + 0.5) * r.width;
        const y = (-v.y * 0.5 + 0.5) * r.height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = v.z > 1 ? "0" : "1";
        el.classList.toggle("is-near", i === st.hover);
      });
    };

    stepRef.current = step;

    return () => {
      stepRef.current = null;
      ro.disconnect();
      cvs.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      cvs.removeEventListener("wheel", wheel);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.forceContextLoss?.();
    };
  }, []);

  // the render loop lives in the shared gate, so it stops offscreen / on blur
  useRaf(host, (t, dt) => stepRef.current?.(t, dt), { fps: 60 });

  return (
    <div className="orrery" ref={host}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="orrery__labels">
        {WORLDS.map((w, i) => (
          <Link
            key={w.id}
            to={w.route}
            ref={(el) => {
              labels.current[i] = el;
            }}
            className="orrery__label"
            style={{ ["--node" as string]: COLORS[w.id] ?? "#f4f1ea" }}
            aria-label={`Open ${w.name}`}
          >
            <b>{w.name}</b>
          </Link>
        ))}
      </div>
    </div>
  );
}
