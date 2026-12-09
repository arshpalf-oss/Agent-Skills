import { useEffect, useRef, useState } from "react";
import { WORLDS } from "../lib/worlds";
import * as THREE from "three";
import { useRaf } from "../motion/useRaf";
import { prefersReduced } from "../motion/tokens";

/**
 * THE INSTRUMENT — the Observatory's armillary sphere.
 *
 * Three great rings, a graduated limb, a wireframe globe, six engraved nodes
 * (one per room) and a dust shell. Written as geometry, not as a picture:
 *   · pointer parallax + drag inertia, no camera hijacking
 *   · page scroll dollies the camera back and tips the rig
 *   · hover is a raycast against six real spheres
 *   · dpr ≤ 1.5, one gated RAF, every resource disposed on unmount
 * If WebGL is unavailable the parent keeps its static plate, never a crash.
 */
const ROOMS = WORLDS.filter((w) => w.id !== "home");

export function Instrument({
  onHover,
  onEnter,
}: {
  onHover: (i: number | null) => void;
  onEnter?: (i: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hoverCb = useRef(onHover);
  hoverCb.current = onHover;
  const [noGL, setNoGL] = useState(false);
  const stepRef = useRef<((t: number, dt: number) => void) | null>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const cvs = canvas.current;
    const box = host.current;
    if (!cvs || !box) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: cvs,
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setNoGL(true);
      return;
    }

    const reduce = prefersReduced();
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setClearAlpha(0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(0, 0.35, 13.4);

    const rig = new THREE.Group();
    rig.rotation.x = 0.42;
    rig.rotation.z = -0.12;
    scene.add(rig);

    const trash: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(x: T) => {
      trash.push(x);
      return x;
    };

    const BRASS = new THREE.Color("#d8b878");
    const BONE = new THREE.Color("#efe9dd");

    /* ── the three great rings ─────────────────────────────────── */
    const ringMat = keep(new THREE.MeshBasicMaterial({ color: BRASS, transparent: true, opacity: 0.55 }));
    const dimMat = keep(new THREE.MeshBasicMaterial({ color: BRASS, transparent: true, opacity: 0.24 }));

    const ringGeo = keep(new THREE.TorusGeometry(2.06, 0.0055, 6, 260));
    const rings: THREE.Mesh[] = [];
    const addRing = (tiltX: number, tiltY: number, tiltZ: number, mat: THREE.Material, r = 2.06) => {
      const geo = r === 2.06 ? ringGeo : keep(new THREE.TorusGeometry(r, 0.0045, 6, 260));
      const m = new THREE.Mesh(geo, mat);
      m.rotation.set(tiltX, tiltY, tiltZ);
      rig.add(m);
      rings.push(m);
      return m;
    };
    addRing(Math.PI / 2, 0, 0, ringMat); // equator
    addRing(0, Math.PI / 2, 0, dimMat); // meridian
    addRing(Math.PI / 2 - 0.41, 0, 0, ringMat); // ecliptic, 23.4°

    /* ── graduated limb: 144 ticks, four long ones ───────────────── */
    const ticks: number[] = [];
    for (let i = 0; i < 144; i++) {
      const a = (i / 144) * Math.PI * 2;
      const long = i % 36 === 0;
      const r0 = 2.34;
      const r1 = long ? 2.46 : i % 6 === 0 ? 2.4 : 2.38;
      ticks.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0);
    }
    const tickGeo = keep(new THREE.BufferGeometry());
    tickGeo.setAttribute("position", new THREE.Float32BufferAttribute(ticks, 3));
    const tickMat = keep(new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.42 }));
    const limb = new THREE.LineSegments(tickGeo, tickMat);
    limb.rotation.x = Math.PI / 2 - 0.41;
    rig.add(limb);

    /* ── the globe: wireframe icosahedron over a soft core ───────── */
    const globeGeo = keep(new THREE.IcosahedronGeometry(1.02, 2));
    const globe = new THREE.LineSegments(
      keep(new THREE.WireframeGeometry(globeGeo)) as unknown as THREE.BufferGeometry,
      keep(new THREE.LineBasicMaterial({ color: BONE, transparent: true, opacity: 0.16 })),
    );
    rig.add(globe);

    const coreMat = keep(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uBrass: { value: BRASS.clone() } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vP;
          void main() {
            vN = normalize(normalMatrix * normal);
            vP = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uBrass;
          varying vec3 vN; varying vec3 vP;
          void main() {
            float fres = pow(1.0 - abs(dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 2.4);
            float band = 0.5 + 0.5 * sin(vP.y * 9.0 - uTime * 0.6);
            vec3 col = mix(uBrass * 0.55, vec3(1.0), band * 0.35);
            gl_FragColor = vec4(col, fres * 0.34 + 0.05);
          }`,
      }),
    );
    const core = new THREE.Mesh(keep(new THREE.SphereGeometry(1.0, 48, 32)), coreMat);
    rig.add(core);

    /* ── six engraved nodes on the ecliptic ─────────────────────── */
    const R = 1.74;
    const nodeGeo = keep(new THREE.SphereGeometry(0.05, 16, 12));
    const nodeMat = keep(new THREE.MeshBasicMaterial({ color: BONE }));
    const hotMat = keep(new THREE.MeshBasicMaterial({ color: BRASS }));
    const glowTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      if (g) {
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, "rgba(255,236,200,1)");
        grad.addColorStop(0.35, "rgba(216,184,120,0.45)");
        grad.addColorStop(1, "rgba(216,184,120,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
      }
      const t = new THREE.CanvasTexture(c);
      t.needsUpdate = true;
      return t;
    })();
    trash.push(glowTex);
    const glowMat = keep(
      new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );

    const nodes: THREE.Mesh[] = [];
    const glows: THREE.Sprite[] = [];
    const hitGeo = keep(new THREE.SphereGeometry(0.34, 8, 6));
    const hitMat = keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    const hits: THREE.Mesh[] = [];
    const stems: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const x = Math.cos(a) * R;
      const y = Math.sin(a) * R;
      // a hairline stem from the core out to each node
      stems.push(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0, x, y, 0);
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      m.position.set(x, y, 0);
      m.rotation.x = Math.PI / 2 - 0.41;
      m.userData.i = i;
      rig.add(m);
      nodes.push(m);
      const sp = new THREE.Sprite(glowMat);
      sp.position.set(x, y, 0);
      sp.scale.setScalar(0.34);
      rig.add(sp);
      glows.push(sp);
      // an invisible, generous target: the visible dot stays small and precise
      const h = new THREE.Mesh(hitGeo, hitMat);
      h.position.set(x, y, 0);
      h.userData.i = i;
      rig.add(h);
      hits.push(h);
    }
    const stemGeo = keep(new THREE.BufferGeometry());
    stemGeo.setAttribute("position", new THREE.Float32BufferAttribute(stems, 3));
    const stemLines = new THREE.LineSegments(
      stemGeo,
      keep(new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.3 })),
    );
    stemLines.rotation.x = 0;
    rig.add(stemLines);
    for (const n of nodes) n.rotation.x = 0;

    /* ── dust shell ─────────────────────────────────────────────── */
    const DUST = reduce ? 240 : 1100;
    const pos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      const r = 2.7 + Math.random() * 3.4;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) * 0.72;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const dustGeo = keep(new THREE.BufferGeometry());
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dustMat = keep(new THREE.PointsMaterial({ size: 0.022, color: BONE, transparent: true, opacity: 0.42, depthWrite: false }));
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    /* ── pointer, drag, scroll ──────────────────────────────────── */
    const st = { rx: 0, ry: 0, trx: 0, try_: 0, drag: false, lx: 0, ly: 0, vx: 0, vy: 0, scroll: 0, hover: -1 };
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      if (st.drag) {
        st.vy += (px - st.lx) * 2.4;
        st.vx += (py - st.ly) * 1.8;
        st.lx = px;
        st.ly = py;
        return;
      }
      st.try_ = (px - 0.5) * 0.5;
      st.trx = (py - 0.5) * 0.34;

      ndc.set(px * 2 - 1, -(py * 2 - 1));
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(hits, false)[0];
      const idx = hit ? (hit.object.userData.i as number) : -1;
      if (idx !== st.hover) {
        st.hover = idx;
        hoverCb.current(idx < 0 ? null : idx);
      }
    };
    const onDown = (e: PointerEvent) => {
      st.drag = true;
      const r = box.getBoundingClientRect();
      st.lx = (e.clientX - r.left) / r.width;
      st.ly = (e.clientY - r.top) / r.height;
      cvs.style.cursor = "grabbing";
    };
    const onUp = () => {
      st.drag = false;
      cvs.style.cursor = "grab";
    };
    const onLeave = () => {
      st.drag = false;
      st.hover = -1;
      hoverCb.current(null);
    };
    const onScroll = () => {
      st.scroll = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight || 1)));
    };

    box.addEventListener("pointermove", onMove, { passive: true });
    box.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointerleave", onLeave);
    box.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    let vw = 1;
    let vh = 1;
    const ro = new ResizeObserver(() => {
      const r = box.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      vw = w;
      vh = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(box);

    /* ── the frame ──────────────────────────────────────────────── */
    let born = -1;
    let disposed = false;

    const step = (t: number, dt: number) => {
      if (disposed) return;
      if (born < 0) born = t;
      const age = t - born;

      // entrance: the camera settles in over 1.5 s
      const enter = reduce ? 1 : Math.min(1, age / 1.5);
      const eased = 1 - Math.pow(1 - enter, 3);

      if (!st.drag) {
        st.vx *= 0.94;
        st.vy *= 0.94;
        st.ry += st.vy * dt * 0.9;
        st.rx += st.vx * dt * 0.7;
      }
      st.rx = Math.max(-0.85, Math.min(0.85, st.rx));
      rig.rotation.x = 0.42 + st.rx + st.scroll * 0.5;
      rig.rotation.y += (st.try_ * 0.6 - rig.rotation.y) * Math.min(1, dt * 2.2) + st.scroll * 0.12;
      rig.rotation.z = -0.12 - st.scroll * 0.2;

      camera.position.z = 13.4 - 5.2 * eased + st.scroll * 3.6;
      camera.position.y = 0.35 + st.trx * 0.5 + st.scroll * 0.9;
      camera.lookAt(0, 0, 0);

      const spin = reduce ? 0 : t * 0.035;
      rings[2].rotation.z = spin * 0.4;
      limb.rotation.z = -spin * 0.25;
      globe.rotation.y = spin * 0.5;
      globe.rotation.x = spin * 0.18;
      dust.rotation.y = -spin * 0.12;
      coreMat.uniforms.uTime.value = t;

      // nodes breathe; the hovered one lifts
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const hot = i === st.hover;
        const pulse = reduce ? 0 : 1 + Math.sin(t * 1.6 + i) * 0.16;
        const target = (hot ? 2.6 : 1) * pulse;
        n.scale.setScalar(n.scale.x + (target - n.scale.x) * Math.min(1, dt * 9));
        if (n.material !== (hot ? hotMat : nodeMat)) n.material = hot ? hotMat : nodeMat;
        glows[i].scale.setScalar(0.34 * (hot ? 2.2 : 1) * pulse);
        (glows[i].material as THREE.SpriteMaterial).opacity = hot ? 1 : 0.72;
      }

      // the labels are the menu: project each node into screen space
      rig.updateMatrixWorld();
      camera.updateMatrixWorld();
      const p = new THREE.Vector3();
      for (let i = 0; i < nodes.length; i++) {
        const el = labels.current[i];
        if (!el) continue;
        p.copy(nodes[i].position).applyMatrix4(rig.matrixWorld).project(camera);
        const behind = p.z > 1;
        el.style.transform = `translate3d(${(p.x * 0.5 + 0.5) * vw}px, ${(-p.y * 0.5 + 0.5) * vh}px, 0) translate(-50%, -50%)`;
        el.style.opacity = behind ? "0" : "1";
        el.style.pointerEvents = behind ? "none" : "auto";
      }

      ringMat.opacity = 0.55 * eased;
      dimMat.opacity = 0.24 * eased;
      tickMat.opacity = 0.42 * eased;
      dustMat.opacity = 0.42 * eased;

      renderer.render(scene, camera);
    };

    cvs.style.cursor = "grab";
    stepRef.current = step;

    return () => {
      disposed = true;
      stepRef.current = null;
      ro.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      trash.forEach((x) => x.dispose());
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);

  useRaf(host, (t, dt) => stepRef.current?.(t, dt));

  return (
    <div className="instrument" ref={host}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="instrument__labels">
        {ROOMS.map((w, i) => (
          <button
            key={w.id}
            ref={(el) => { labels.current[i] = el; }}
            className="instrument__label"
            onClick={() => onEnter?.(i)}
            onFocus={() => onHover(i)}
            aria-label={`Enter ${w.name}`}
          >
            <span className="instrument__label-n">{String(i + 1).padStart(2, "0")}</span>
            {w.name}
          </button>
        ))}
      </div>
      {noGL && <div className="instrument__flat" />}
    </div>
  );
}
