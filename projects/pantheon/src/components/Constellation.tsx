import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { WORLDS } from "../lib/worlds";

const COLORS: Record<string, string> = {
  home: "#f4f1ea",
  scout: "#8ff0ff",
  quill: "#e8cfa0",
  forge: "#ff5b21",
  kronos: "#b79cff",
  study: "#a8c49a",
  atlas: "#d8b878",
};

/**
 * The Pantheon constellation — a real WebGL wireframe core with five orbiting
 * tool nodes, projected HTML labels and cursor parallax.
 *
 * Techniques: `technical-wireframe-info-layout` (exploded wireframe object,
 * routed labels, analytical slow rotation), `ambient-section-particles`
 * (bounded, pauses when offscreen), `moss-glass-controls` (real anchors for
 * navigation, keyboard reachable).
 */
export function Constellation() {
  const mount = useRef<HTMLDivElement>(null);
  const labels = useRef<Array<HTMLAnchorElement | null>>([]);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = host.clientWidth || 600;
    let h = host.clientHeight || 380;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const root = new THREE.Group();
    root.rotation.x = -0.16;
    scene.add(root);

    // ── core: two nested wireframe shells, opposite spin
    const shellA = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.32, 1)),
      new THREE.LineBasicMaterial({ color: 0xf4f1ea, transparent: true, opacity: 0.16 }),
    );
    const shellB = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.OctahedronGeometry(0.66, 0)),
      new THREE.LineBasicMaterial({ color: 0xd8b878, transparent: true, opacity: 0.4 }),
    );
    root.add(shellA, shellB);

    // ── equatorial ring
    const ringPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * 2.16, Math.sin(a) * 0.5, Math.sin(a) * 1.32));
    }
    const ring = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: 0xf4f1ea, transparent: true, opacity: 0.1 }),
    );
    root.add(ring);

    // ── glow texture shared by nodes
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 64;
    const gctx = glowCanvas.getContext("2d")!;
    const grad = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(glowCanvas);

    // ── seven world nodes
    const nodes: THREE.Object3D[] = [];
    const nodeWorld = WORLDS.map((tool, i) => {
      const a = (i / WORLDS.length) * Math.PI * 2 - Math.PI / 2;
      const v = new THREE.Vector3(Math.cos(a) * 2.16, Math.sin(a) * 0.5, Math.sin(a) * 1.32);

      const color = new THREE.Color(COLORS[tool.id] ?? "#f4f1ea");
      const mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.075, 0),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }),
      );
      mesh.position.copy(v);

      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      sprite.scale.setScalar(0.62);
      sprite.position.copy(v);

      const connectorGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        v.clone(),
      ]);
      const connector = new THREE.Line(
        connectorGeo,
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.16 }),
      );

      root.add(mesh, sprite, connector);
      nodes.push(mesh);
      return v;
    });

    // ── pointer parallax
    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);

    // ── pause when not visible
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(host);

    const tmp = new THREE.Vector3();
    let raf = 0;
    let t = 0;

    const placeLabels = () => {
      WORLDS.forEach((_, i) => {
        const el = labels.current[i];
        if (!el) return;
        tmp.copy(nodeWorld[i]).applyMatrix4(root.matrixWorld).project(camera);
        const x = (tmp.x * 0.5 + 0.5) * w;
        const y = (-tmp.y * 0.5 + 0.5) * h;
        el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
        el.style.opacity = visible ? "1" : "0";
      });
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      if (!reduce) t += 0.016;

      target.x += (pointer.x * 0.16 - target.x) * 0.045;
      target.y += (pointer.y * 0.12 - target.y) * 0.045;

      if (!reduce) {
        root.rotation.y += 0.0021;
        shellB.rotation.y -= 0.005;
        shellB.rotation.x += 0.0016;
      }
      root.rotation.x = -0.16 + target.y * 0.34;
      camera.position.x = target.x * 0.5;
      camera.position.y = -target.y * 0.35;
      camera.lookAt(0, 0, 0);

      nodes.forEach((n, i) => {
        const s = 1 + Math.sin(t * 1.7 + i) * 0.16;
        n.scale.setScalar(s);
      });

      renderer.render(scene, camera);
      placeLabels();
    };
    loop();

    const resize = () => {
      w = host.clientWidth || w;
      h = host.clientHeight || h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      scene.traverse((obj) => {
        const anyObj = obj as unknown as {
          geometry?: THREE.BufferGeometry;
          material?: THREE.Material | THREE.Material[];
        };
        anyObj.geometry?.dispose();
        const m = anyObj.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose();
      });
      glowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="constellation" ref={mount}>
      {WORLDS.map((tool, i) => (
        <Link
          key={tool.id}
          to={tool.route}
          ref={(el) => {
            labels.current[i] = el;
          }}
          className="orbit-label"
          style={{ ["--node" as string]: COLORS[tool.id] ?? "#f4f1ea" }}
          aria-label={`Open ${tool.name}`}
        >
          <b>{tool.name}</b>
        </Link>
      ))}
    </div>
  );
}
