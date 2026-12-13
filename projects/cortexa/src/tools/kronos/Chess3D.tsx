import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { quality } from "../../lib/quality";
import { reducedMotion } from "../../lib/motion";
import { buildPiece, type PieceType } from "./pieces";
import { studioEnv } from "./studio";

export type SceneItem = { id: string; type: PieceType; x: number; y: number; h: number; lift: number; spin?: boolean; ghost?: boolean; glow?: boolean };

/** One transparent WebGL canvas that draws every chess piece at pixel positions given by the parent (shared-renderer pattern). */
export function Chess3D({ scene: items, paused }: { scene: MutableRefObject<SceneItem[]>; paused: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const stop = useRef(paused);
  stop.current = paused;

  useEffect(() => {
    try { return init(); } catch (e) { console.warn("Chess pieces disabled:", e); return undefined; }
    function init() {
      const canvas = cv.current!;
      const tier = quality.tier();
      const reduced = reducedMotion();
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier !== "low", alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000);
      let envRT: THREE.WebGLRenderTarget | null = null;
      try { envRT = studioEnv(renderer); scene.environment = envRT.texture; } catch { /* lights only */ }
      scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3a9a, 0.9));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(-300, 500, 600);
      scene.add(key);

      const ivory = new THREE.MeshPhysicalMaterial({ color: 0xf3ecd8, roughness: 0.32, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.9 });
      const ghostM = ivory.clone(); ghostM.transparent = true; ghostM.opacity = 0.8;
      const glowM = new THREE.MeshPhysicalMaterial({ color: 0xffc94a, roughness: 0.3, metalness: 0.9, envMapIntensity: 1.1 });
      const proto = new Map<PieceType, THREE.Group>();
      const live = new Map<string, { g: THREE.Group; lift: number; rot: number }>();
      const getProto = (t: PieceType) => { let p = proto.get(t); if (!p) { p = buildPiece(t); proto.set(t, p); } return p; };
      const spawn = (it: SceneItem) => {
        const g = getProto(it.type).clone(true);
        const holder = new THREE.Group(); holder.add(g);
        scene.add(holder);
        const rec = { g: holder, lift: 0, rot: Math.random() * 6 };
        live.set(it.id, rec);
        return rec;
      };

      let w = 1, h = 1;
      const size = () => {
        w = canvas.clientWidth; h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.right = w; camera.top = h; camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(size); ro.observe(canvas); size();

      let raf = 0, last = performance.now(), el = 0;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (stop.current || document.hidden || !canvas.clientWidth) { last = now; return; }
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now; el += dt;
        const seen = new Set<string>();
        for (const it of items.current) {
          seen.add(it.id + (it.glow ? "g" : "") + (it.ghost ? "x" : ""));
        }
        // remove pieces that are gone or changed material
        for (const [id, rec] of live) {
          if (!seen.has(id)) { scene.remove(rec.g); live.delete(id); }
        }
        for (const it of items.current) {
          const key2 = it.id + (it.glow ? "g" : "") + (it.ghost ? "x" : "");
          const rec = live.get(key2) ?? (() => {
            const r = spawn({ ...it, id: key2 });
            r.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = it.ghost ? ghostM : it.glow ? glowM : ivory; });
            return r;
          })();
          rec.lift += (it.lift - rec.lift) * (1 - Math.exp(-9 * dt));
          if (it.spin && !reduced) rec.rot += dt * 0.7; else rec.rot += (it.lift > 0 ? dt * 1.6 : 0);
          rec.g.scale.setScalar(it.h);
          rec.g.position.set(it.x, h - it.y + rec.lift * it.h * 0.45, 40);
          rec.g.rotation.set(-0.42 + rec.lift * 0.1, rec.rot, 0);
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(frame);
      return () => {
        cancelAnimationFrame(raf); ro.disconnect();
        ivory.dispose(); ghostM.dispose(); glowM.dispose(); envRT?.dispose();
        proto.forEach((g) => g.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); }));
        renderer.dispose();
      };
    }
  }, [items]);

  return <canvas ref={cv} className="kr-chess3d" aria-hidden="true" />;
}
