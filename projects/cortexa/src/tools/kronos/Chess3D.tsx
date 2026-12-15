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
      scene.add(new THREE.HemisphereLight(0xffffff, 0x4a4540, 0.9));
      const rim = new THREE.DirectionalLight(0xffd9a0, 1.1); rim.position.set(500, 200, -300); scene.add(rim);
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(-300, 500, 600);
      scene.add(key);

      // veined marble: soft grey veins on warm white, drawn once on a canvas
      const mc = document.createElement("canvas"); mc.width = mc.height = 512;
      const mx = mc.getContext("2d")!;
      const bg = mx.createLinearGradient(0, 0, 512, 512); bg.addColorStop(0, "#f7f3ea"); bg.addColorStop(0.5, "#ece6d8"); bg.addColorStop(1, "#f4efe3");
      mx.fillStyle = bg; mx.fillRect(0, 0, 512, 512);
      let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let i = 0; i < 26; i++) {
        mx.beginPath(); let x = rnd() * 512, y = rnd() * 512; mx.moveTo(x, y);
        const n = 5 + Math.floor(rnd() * 5);
        for (let k = 0; k < n; k++) { const nx = x + (rnd() - 0.5) * 170, ny = y + (rnd() - 0.2) * 150; mx.quadraticCurveTo(x + (rnd() - 0.5) * 90, y + (rnd() - 0.5) * 90, nx, ny); x = nx; y = ny; }
        mx.strokeStyle = `rgba(${96 + rnd() * 40 | 0},${92 + rnd() * 36 | 0},${88 + rnd() * 34 | 0},${0.1 + rnd() * 0.22})`; mx.lineWidth = 0.6 + rnd() * 2.4; mx.stroke();
      }
      const marbleTex = new THREE.CanvasTexture(mc); marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping; marbleTex.colorSpace = THREE.SRGBColorSpace; marbleTex.anisotropy = 4;
      const ivory = new THREE.MeshPhysicalMaterial({ map: marbleTex, color: 0xffffff, roughness: 0.26, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.6, sheenColor: new THREE.Color(0xffe6b8), sheenRoughness: 0.5, envMapIntensity: 1.15 });
      const brass = new THREE.MeshPhysicalMaterial({ color: 0xd4a84a, roughness: 0.22, metalness: 1, envMapIntensity: 1.4 });
      const felt = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95, metalness: 0 });
      const ghostM = ivory.clone(); ghostM.transparent = true; ghostM.opacity = 0.8;
      const glowM = new THREE.MeshPhysicalMaterial({ color: 0xfb923c, roughness: 0.28, metalness: 0.85, clearcoat: 0.6, envMapIntensity: 1.2 });
      const mats = { body: ivory, trim: brass, felt } as const;
      // soft contact shadow so each piece reads as standing on its square
      const sc = document.createElement("canvas"); sc.width = sc.height = 128;
      const sx = sc.getContext("2d")!; const grd = sx.createRadialGradient(64, 64, 4, 64, 64, 62);
      grd.addColorStop(0, "rgba(0,0,0,.75)"); grd.addColorStop(0.55, "rgba(0,0,0,.3)"); grd.addColorStop(1, "rgba(0,0,0,0)");
      sx.fillStyle = grd; sx.fillRect(0, 0, 128, 128);
      const shadowTex = new THREE.CanvasTexture(sc);
      const shadowGeo = new THREE.PlaneGeometry(1.35, 1.35); shadowGeo.rotateX(-Math.PI / 2);
      const proto = new Map<PieceType, THREE.Group>();
      const live = new Map<string, { g: THREE.Group; inner: THREE.Group; shadow: THREE.Mesh; lift: number; rot: number }>();
      const getProto = (t: PieceType) => { let p = proto.get(t); if (!p) { p = buildPiece(t); proto.set(t, p); } return p; };
      const spawn = (it: SceneItem) => {
        const g = getProto(it.type).clone(true);
        const holder = new THREE.Group(); const inner = new THREE.Group(); inner.add(g); holder.add(inner);
        const shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.8 }));
        shadow.position.y = 0.004; shadow.renderOrder = -1; holder.add(shadow);
        scene.add(holder);
        const rec = { g: holder, inner, shadow, lift: 0, rot: Math.random() * 6 };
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
            r.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m === r.shadow) return; const role = (m.userData.role ?? "body") as keyof typeof mats; m.material = it.ghost ? ghostM : it.glow && role === "body" ? glowM : mats[role]; });
            return r;
          })();
          rec.lift += (it.lift - rec.lift) * (1 - Math.exp(-9 * dt));
          if (it.spin && !reduced) rec.rot += dt * 0.7; else rec.rot += (it.lift > 0 ? dt * 1.6 : 0);
          rec.g.scale.setScalar(it.h);
          rec.g.position.set(it.x, h - it.y + rec.lift * it.h * 0.45, 40);
          rec.g.rotation.set(-0.42 + rec.lift * 0.1, 0, 0);
          rec.inner.rotation.y = rec.rot;
          rec.shadow.scale.setScalar(1 + rec.lift * 0.5);
          (rec.shadow.material as THREE.MeshBasicMaterial).opacity = (it.ghost ? 0.3 : 0.8) * (1 - rec.lift * 0.55);
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(frame);
      return () => {
        cancelAnimationFrame(raf); ro.disconnect();
        ivory.dispose(); marbleTex.dispose(); brass.dispose(); felt.dispose(); ghostM.dispose(); glowM.dispose(); shadowTex.dispose(); shadowGeo.dispose(); envRT?.dispose();
        proto.forEach((g) => g.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); }));
        renderer.dispose();
      };
    }
  }, [items]);

  return <canvas ref={cv} className="kr-chess3d" aria-hidden="true" />;
}
