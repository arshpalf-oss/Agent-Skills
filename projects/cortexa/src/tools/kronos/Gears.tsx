import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { quality } from "../../lib/quality";
import { reducedMotion } from "../../lib/motion";

/** One gear: toothed outline extruded with a small bevel, a centre hole and spokes cut out. */
function gearGeometry(teeth: number, rOut: number, depth: number, thick: number) {
  const s = new THREE.Shape();
  const rIn = rOut - depth;
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [[rIn, 0], [rOut, 0.2], [rOut, 0.5], [rIn, 0.72]];
    pts.forEach(([r, f], k) => {
      const an = a + step * (k === 0 ? 0 : k === 1 ? 0.18 : k === 2 ? 0.46 : 0.66);
      void f;
      if (i === 0 && k === 0) s.moveTo(Math.cos(an) * r, Math.sin(an) * r); else s.lineTo(Math.cos(an) * r, Math.sin(an) * r);
    });
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, rOut * 0.12, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const spokes = Math.max(4, Math.min(8, Math.round(teeth / 8)));
  for (let k = 0; k < spokes; k++) {
    const a0 = (k / spokes) * Math.PI * 2 + 0.16, a1 = ((k + 1) / spokes) * Math.PI * 2 - 0.16;
    const p = new THREE.Path();
    const r0 = rOut * 0.3, r1 = rIn * 0.82;
    p.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
    p.absarc(0, 0, r0, a0, a1, false);
    p.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
    p.absarc(0, 0, r1, a1, a0, true);
    p.closePath();
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.15, bevelSize: thick * 0.12, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, -thick / 2);
  return g;
}

type Spec = { teeth: number; r: number; x: number; y: number; z: number; dir: 1 | -1 };
const SPECS: Spec[] = [
  { teeth: 48, r: 4.2, x: 5.4, y: -1.6, z: -5.5, dir: 1 },
  { teeth: 30, r: 2.7, x: 1.2, y: -3.9, z: -5.2, dir: -1 },
  { teeth: 36, r: 3.2, x: -3.6, y: 2.6, z: -6.5, dir: -1 },
  { teeth: 20, r: 1.8, x: 8.4, y: 2.8, z: -4.6, dir: -1 },
  { teeth: 24, r: 2.1, x: -7.6, y: -2.2, z: -5.8, dir: 1 },
];

/** Brass gear train behind the Kronos window. It ticks once a second like an escapement and leans toward the pointer. */
export function Gears({ paused }: { paused: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const stop = useRef(paused);
  stop.current = paused;

  useEffect(() => {
    const canvas = cv.current!;
    const tier = quality.tier();
    const reduced = reducedMotion();
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier !== "low", alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, tier === "high" ? 1.75 : tier === "med" ? 1.4 : 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.set(0, 0, 9);
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    const key = new THREE.DirectionalLight(0xcfd9ea, 1.6);
    key.position.set(-4, 6, 6);
    scene.add(key, new THREE.AmbientLight(0x1a1e24, 1.0));

    const brass = new THREE.MeshStandardMaterial({ color: 0xc8a45c, metalness: 1, roughness: 0.4, envMapIntensity: 0.9 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x2f353d, metalness: 0.9, roughness: 0.55, envMapIntensity: 0.45 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x23282f, metalness: 0.9, roughness: 0.6, envMapIntensity: 0.4 });
    const specs = tier === "low" ? SPECS.slice(0, 3) : SPECS;
    const group = new THREE.Group();
    scene.add(group);
    const gears = specs.map((sp, i) => {
      const geo = gearGeometry(sp.teeth, sp.r, sp.r * 0.12, 0.5);
      const m = new THREE.Mesh(geo, i % 2 ? dark : steel);
      m.position.set(sp.x, sp.y, sp.z);
      group.add(m);
      return { m, sp, geo, base: Math.random() * 6 };
    });
    // a few small brass screws for scale
    const screwGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12);
    gears.forEach((g) => { const sc = new THREE.Mesh(screwGeo, brass); sc.rotation.x = Math.PI / 2; sc.position.set(0, 0, 0.3); g.m.add(sc); });

    let w = 0, h = 0;
    const size = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    size();

    const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
    const mv = (e: PointerEvent) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; };
    window.addEventListener("pointermove", mv, { passive: true });

    let raf = 0, last = performance.now(), el = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (stop.current || document.hidden || !w) { last = now; return; }
      if (tier === "low" && now - last < 30) return; // roughly 30 fps on weak machines
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      el += dt;
      // escapement: each second the train steps forward with a quick ease, then rests
      const sec = Math.floor(el), f = el - sec;
      const step = reduced ? 0 : (sec + (1 - Math.pow(1 - Math.min(f / 0.12, 1), 3))) * 0.045;
      gears.forEach((g) => { g.m.rotation.z = g.base + (step * 48 * g.sp.dir) / g.sp.teeth + el * 0.01 * g.sp.dir * (reduced ? 0 : 1); });
      ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 2.5);
      ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 2.5);
      group.rotation.y = ptr.sx * 0.12;
      group.rotation.x = ptr.sy * 0.08;
      camera.position.x = ptr.sx * 0.5;
      camera.position.y = -ptr.sy * 0.35;
      camera.lookAt(0, 0, -3);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", mv);
      gears.forEach((g) => g.geo.dispose());
      screwGeo.dispose(); brass.dispose(); dark.dispose(); env.dispose(); pm.dispose(); renderer.dispose();
    };
  }, []);

  return <canvas ref={cv} className="kr-gears" aria-hidden="true" />;
}
