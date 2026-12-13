import { useEffect, useRef } from "react";
import * as THREE from "three";
import { quality } from "../../lib/quality";
import { reducedMotion } from "../../lib/motion";
import { gearGeometry } from "./Gears";
import { metals, roughnessTexture, studioEnv } from "./studio";

/** A brass balance wheel with a hairspring and an escape wheel. It beats continuously and turns toward the pointer (3d-feature-objects turntable). */
export function Balance3D({ paused, active }: { paused: boolean; active: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const stop = useRef(paused);
  const act = useRef(active);
  stop.current = paused;
  act.current = active;

  useEffect(() => {
    try { return init(); } catch (e) { console.warn("Kronos 3D disabled:", e); return undefined; }
    function init() {
    const canvas = cv.current!;
    const tier = quality.tier();
    const reduced = reducedMotion();
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier !== "low", alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, tier === "high" ? 2 : 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0.2, 9);
    const envRT = studioEnv(renderer);
    scene.environment = envRT.texture;
    const rough = roughnessTexture();
    const { brass, steel, dark } = metals(rough, envRT.texture);

    const turn = new THREE.Group(); // neutral turntable pivot
    const pose = new THREE.Group(); // composed three-quarter pose
    pose.rotation.set(-0.35, 0.35, 0);
    turn.add(pose);
    scene.add(turn);

    const wheel = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.11, 20, 96), brass);
    wheel.add(rim);
    const spokeGeo = new THREE.BoxGeometry(3.0, 0.14, 0.12);
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(spokeGeo, brass); s.rotation.z = (i * Math.PI) / 3; wheel.add(s); }
    const screwGeo = new THREE.SphereGeometry(0.1, 16, 12);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const sc = new THREE.Mesh(screwGeo, i % 2 ? brass : steel); sc.position.set(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.12); wheel.add(sc); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 24), steel);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    // hairspring: an Archimedean spiral tube
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 220; i++) { const th = (i / 220) * Math.PI * 2 * 6; const r = 0.18 + (i / 220) * 0.95; pts.push(new THREE.Vector3(Math.cos(th) * r, Math.sin(th) * r, 0.04)); }
    const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.012, 5, false);
    wheel.add(new THREE.Mesh(springGeo, steel));
    pose.add(wheel);

    const escGeo = gearGeometry(15, 0.8, 0.2, 0.22);
    const esc = new THREE.Mesh(escGeo, dark);
    esc.position.set(2.1, -1.5, -0.1);
    pose.add(esc);
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10);
    const post = new THREE.Mesh(postGeo, steel);
    post.rotation.x = Math.PI / 2;
    post.position.copy(esc.position);
    pose.add(post);

    let w = 0, h = 0;
    const size = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = h > 0 && w / h < 1 ? 9 / (w / h) * 0.9 : 9;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    size();

    const ptr = { x: 0, y: 0, in: false };
    const rect = () => canvas.getBoundingClientRect();
    const mv = (e: PointerEvent) => {
      const r = rect();
      const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      ptr.in = nx >= -0.1 && nx <= 1.1 && ny >= -0.1 && ny <= 1.1;
      ptr.x = Math.max(-1, Math.min(1, nx * 2 - 1));
      ptr.y = Math.max(-1, Math.min(1, ny * 2 - 1));
    };
    window.addEventListener("pointermove", mv, { passive: true });

    let raf = 0, last = performance.now(), el = 0, yaw = 0, pitch = 0, spin = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (stop.current || document.hidden || !w) { last = now; return; }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      el += dt;
      const run = act.current ? 1 : 0.35;
      // beat: the balance swings about ±1.1 rad at 2.5 Hz (faster while a session runs)
      wheel.rotation.z = reduced ? 0 : Math.sin(el * Math.PI * 2 * 1.25 * (0.6 + run * 0.4)) * 1.1;
      esc.rotation.z = reduced ? 0 : -Math.floor(el * 2.5) * ((Math.PI * 2) / 15) * 0.5;
      if (ptr.in && !reduced) spin += dt * 0.58;
      const ty = (ptr.in ? ptr.x * 0.7 + spin * 0 : 0) + (ptr.in ? Math.sin(spin) * 0.2 : 0);
      const tx = ptr.in ? ptr.y * 0.35 : 0;
      const k = 1 - Math.exp(-10 * dt);
      yaw += (ty - yaw) * k;
      pitch += (tx - pitch) * k;
      turn.rotation.y = yaw;
      turn.rotation.x = pitch;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", mv);
      [springGeo, escGeo, postGeo, spokeGeo, screwGeo, rim.geometry, hub.geometry].forEach((g) => g.dispose());
      brass.dispose(); steel.dispose(); dark.dispose(); rough.dispose(); envRT.dispose(); renderer.dispose();
    };
    }
  }, []);

  return <canvas ref={cv} className="kr-b3d" aria-hidden="true" />;
}
