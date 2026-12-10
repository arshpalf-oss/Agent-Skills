import { useEffect, useRef } from "react";

/**
 * The instrument, in WebGL: a spiral disk of three thousand particles around a
 * machined knot, ringed by three thin orbits. It turns on its own, leans toward
 * the pointer, and can be dragged. Everything is built in a try/catch — if the
 * GPU or the context is unavailable the canvas simply never appears and the
 * CSS orbit underneath carries the hero.
 */
export function Instrument({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let THREE: typeof import("three");
    let renderer: import("three").WebGLRenderer | null = null;
    let raf = 0;
    let ro: ResizeObserver | null = null;
    let dead = false;

    const node = host.current;
    const cvs = canvas.current;
    if (!node || !cvs) return;

    const start = async () => {
      try {
        THREE = await import("three");
      } catch {
        return;
      }
      if (dead) return;

      try {
        renderer = new THREE.WebGLRenderer({
          canvas: cvs,
          alpha: true,
          antialias: false,
          powerPreference: "high-performance",
        });
      } catch {
        node.dataset.nogl = "true";
        return;
      }

      const gl = renderer;
      gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      gl.setClearAlpha(0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 80);
      camera.position.set(0, 0, 7.4);

      const rig = new THREE.Group();
      scene.add(rig);

      // ── the disk: a spiral of dust
      const COUNT = 3200;
      const pos = new Float32Array(COUNT * 3);
      const col = new Float32Array(COUNT * 3);
      const cBrass = new THREE.Color("#ffcf8f");
      const cCyan = new THREE.Color("#6fe6ff");
      const cViolet = new THREE.Color("#9a7dff");
      const tmp = new THREE.Color();

      for (let i = 0; i < COUNT; i++) {
        const arm = i % 3;
        const t = Math.pow(Math.random(), 0.62);
        const r = 1.1 + t * 7.6;
        const a = t * 7.4 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.5;
        const y = (Math.random() - 0.5) * (0.5 + t * 0.9) * Math.exp(-t * 0.6);
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = Math.sin(a) * r;

        const mix = Math.random();
        if (mix < 0.5) tmp.copy(cBrass).lerp(cCyan, Math.random() * 0.7);
        else tmp.copy(cCyan).lerp(cViolet, Math.random());
        tmp.multiplyScalar(0.55 + Math.random() * 0.6);
        col[i * 3] = tmp.r;
        col[i * 3 + 1] = tmp.g;
        col[i * 3 + 2] = tmp.b;
      }

      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      dustGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const dustMat = new THREE.PointsMaterial({
        size: 0.045,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const dust = new THREE.Points(dustGeo, dustMat);
      rig.add(dust);

      // ── the core: a machined knot, brass, catching three lights
      const knotGeo = new THREE.TorusKnotGeometry(1.02, 0.3, 240, 40, 2, 3);
      const knotMat = new THREE.MeshStandardMaterial({
        color: 0x2a2118,
        metalness: 1,
        roughness: 0.24,
        emissive: 0x140b04,
        emissiveIntensity: 1,
      });
      const knot = new THREE.Mesh(knotGeo, knotMat);
      rig.add(knot);

      // ── a wire cage around it, so the knot reads as inside something
      const cageGeo = new THREE.IcosahedronGeometry(1.62, 1);
      const cageMat = new THREE.LineBasicMaterial({
        color: 0x6fe6ff,
        transparent: true,
        opacity: 0.16,
      });
      const cage = new THREE.LineSegments(new THREE.EdgesGeometry(cageGeo), cageMat);
      rig.add(cage);

      // ── three thin orbits
      const orbits: import("three").Mesh[] = [];
      const ringGeo = new THREE.TorusGeometry(2.5, 0.006, 6, 260);
      for (let i = 0; i < 3; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i === 1 ? 0x9a7dff : 0xffcf8f,
          transparent: true,
          opacity: i === 1 ? 0.5 : 0.34,
        });
        const ring = new THREE.Mesh(ringGeo, mat);
        ring.rotation.set(1.15 + i * 0.22, i * 0.6, 0.2);
        ring.scale.setScalar(1 + i * 0.16);
        orbits.push(ring);
        rig.add(ring);
      }

      // ── light
      scene.add(new THREE.AmbientLight(0x2a3550, 1.1));
      const l1 = new THREE.PointLight(0xffb46b, 90, 30);
      l1.position.set(4, 3.4, 4.6);
      const l2 = new THREE.PointLight(0x5fe3ff, 70, 30);
      l2.position.set(-5, -2.2, 3.2);
      const l3 = new THREE.PointLight(0x9a7dff, 60, 30);
      l3.position.set(0, 4.6, -5);
      scene.add(l1, l2, l3);

      // ── interaction
      const target = { x: -0.18, y: 0.1 };
      let drag: { x: number; y: number; tx: number; ty: number } | null = null;

      const onMove = (e: PointerEvent) => {
        const r = node.getBoundingClientRect();
        const px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
        const py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        if (drag) {
          target.y = drag.ty + (e.clientX - drag.x) * 0.006;
          target.x = Math.max(-0.9, Math.min(0.9, drag.tx - (e.clientY - drag.y) * 0.005));
        } else {
          target.y = px * 0.5;
          target.x = py * 0.36;
        }
      };
      const onDown = (e: PointerEvent) => {
        drag = { x: e.clientX, y: e.clientY, tx: target.y, ty: target.x };
        node.setPointerCapture?.(e.pointerId);
      };
      const onUp = () => {
        drag = null;
      };

      node.addEventListener("pointermove", onMove);
      node.addEventListener("pointerdown", onDown);
      node.addEventListener("pointerup", onUp);
      node.addEventListener("pointercancel", onUp);
      node.addEventListener("pointerleave", onUp);

      const resize = () => {
        const w = node.clientWidth || 1;
        const h = node.clientHeight || 1;
        gl.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(resize);
        ro.observe(node);
      } else {
        window.addEventListener("resize", resize);
      }

      let last = 0;
      const frame = (t: number) => {
        if (dead) return;
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
        last = t;

        const scroll = window.scrollY || 0;
        rig.rotation.y += dt * 0.12;
        rig.rotation.x += (target.x - rig.rotation.x) * 0.045;
        rig.rotation.z += (target.y * 0.4 - rig.rotation.z) * 0.03;

        knot.rotation.x += dt * 0.22;
        knot.rotation.y -= dt * 0.17;
        cage.rotation.y -= dt * 0.09;
        cage.rotation.x += dt * 0.05;
        dust.rotation.y -= dt * 0.035;

        orbits.forEach((ring, i) => {
          ring.rotation.z += dt * (0.06 + i * 0.035) * (i % 2 ? -1 : 1);
        });

        camera.position.z = 7.4 + Math.min(2.6, scroll * 0.0016);
        camera.position.y = Math.min(0.5, scroll * 0.0004);
        camera.lookAt(0, 0, 0);

        const pulse = 1 + Math.sin(t * 0.0011) * 0.012;
        knot.scale.setScalar(pulse);

        gl.render(scene, camera);
      };
      raf = requestAnimationFrame(frame);

      const cleanup = () => {
        dead = true;
        cancelAnimationFrame(raf);
        ro?.disconnect();
        window.removeEventListener("resize", resize);
        node.removeEventListener("pointermove", onMove);
        node.removeEventListener("pointerdown", onDown);
        node.removeEventListener("pointerup", onUp);
        node.removeEventListener("pointercancel", onUp);
        node.removeEventListener("pointerleave", onUp);
        dustGeo.dispose();
        dustMat.dispose();
        knotGeo.dispose();
        knotMat.dispose();
        cageGeo.dispose();
        cageMat.dispose();
        ringGeo.dispose();
        orbits.forEach((r) => (r.material as import("three").Material).dispose());
        gl.dispose();
      };

      return cleanup;
    };

    const pending = start();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      void pending?.then((fn) => fn?.());
    };
  }, []);

  return (
    <div className={`instrument ${className ?? ""}`} ref={host} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
