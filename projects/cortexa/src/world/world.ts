import * as THREE from "three";
import { forge, kronos, quill, scout, study, type NodeObj } from "./nodes";

/**
 * One persistent world behind the whole page (build-threejs-scroll-worlds):
 * a point-cloud core, drifting dust, and five tool emblems on a pentagon.
 * The camera, core and node visibility are interpolated from a chapter ledger by one scroll value.
 */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const damp = (c: number, t: number, l: number, dt: number) => c + (t - c) * (1 - Math.exp(-l * dt));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

type Ch = { cam: [number, number, number]; look: [number, number, number]; core: { x: number; y: number; s: number; o: number }; nodes: number; dust: number };
/** Chapter ledger: 0 hero, 1 manifesto, 2 constellation, 3 tools, 4 dashboard, 5 flow, 6 terminal */
const CH: Ch[] = [
  { cam: [0, 0, 9], look: [1.4, 0, 0], core: { x: 2.1, y: 0, s: 1, o: 1 }, nodes: 0, dust: 1 },
  { cam: [0, 0.4, 11], look: [0, 0, 0], core: { x: 0, y: 0, s: 1.45, o: 0.28 }, nodes: 0, dust: 1.4 },
  { cam: [0, 0, 10.5], look: [0, 0, 0], core: { x: 0, y: 0, s: 0.42, o: 0.9 }, nodes: 1, dust: 0.8 },
  { cam: [0, -0.3, 15], look: [0, -0.2, 0], core: { x: 0, y: 0, s: 0.3, o: 0.12 }, nodes: 0.18, dust: 2 },
  { cam: [-3, 2.2, 11], look: [0, 0, 0], core: { x: 3.6, y: 0.4, s: 0.8, o: 0.55 }, nodes: 0, dust: 1 },
  { cam: [0, 0, 13], look: [0, 0, 0], core: { x: 0, y: 0, s: 0.5, o: 0.18 }, nodes: 0.12, dust: 0.6 },
  { cam: [0, -1.2, 7.5], look: [0, -0.4, 0], core: { x: 0, y: -2.3, s: 1.5, o: 0.7 }, nodes: 0, dust: 0.7 },
];

const N_POINTS = (mobile: boolean) => (mobile ? 3200 : 6000);
const R = Math.random;

function sphere(n: number): Float32Array {
  const a = new Float32Array(n * 3);
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    a.set([Math.cos(g * i) * r * 1.8, y * 1.8, Math.sin(g * i) * r * 1.8], i * 3);
  }
  return a;
}
/** shapes the core morphs into when a tool is hovered */
function shapeFor(i: number, n: number): Float32Array {
  const a = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    let p: number[];
    if (i === 0) {
      const ring = 1 + Math.floor(R() * 7), r = ring * 0.3, t = R() * 6.283;
      p = [Math.cos(t) * r, (R() - 0.5) * 0.05, Math.sin(t) * r];
    } else if (i === 1) {
      const y = (R() - 0.5) * 4.4, t = y * 2.4 + (k % 2 ? Math.PI : 0);
      p = [Math.cos(t) * 0.8, y, Math.sin(t) * 0.8];
    } else if (i === 2) {
      const f = Math.floor(R() * 6), u = Math.round((R() * 2 - 1) * 5) / 5 * 1.5, v = (R() * 2 - 1) * 1.5, ax = Math.floor(f / 2);
      const o = [0, 0, 0];
      o[ax] = f % 2 ? 1.5 : -1.5; o[(ax + 1) % 3] = u; o[(ax + 2) % 3] = v;
      p = o;
    } else if (i === 3) {
      const u = R() * 6.283, v = R() * 6.283, rr = 1.55 + Math.cos(v) * 0.42;
      p = [Math.cos(u) * rr, Math.sin(v) * 0.42, Math.sin(u) * rr];
    } else {
      const pg = k % 7, ang = (pg - 3) * 0.09, x = (R() - 0.5) * 2.6, z = (R() - 0.5) * 3.4;
      p = [x * Math.cos(ang) - z * Math.sin(ang), (pg - 3) * 0.32, x * Math.sin(ang) + z * Math.cos(ang)];
    }
    a.set(p, k * 3);
  }
  return a;
}

const VERT = /* glsl */ `
uniform float uTime, uEnergy, uPulse, uPx, uAlpha; uniform vec3 uMouse;
attribute float aSeed; varying float vA;
void main(){
  vec3 p = position;
  float n = sin(p.x*2.0+uTime*0.8+aSeed*6.28) + cos(p.y*2.3+uTime*0.6+aSeed*3.0);
  p += normalize(p+0.0001) * n * 0.03 * (0.5 + uEnergy*2.6);
  p *= 1.0 + uPulse * 0.4 * (0.4 + aSeed);
  vec4 w = modelMatrix * vec4(p,1.0);
  vec2 d = w.xy - uMouse.xy;
  w.xy += normalize(d + 1e-4) * smoothstep(1.4, 0.0, length(d)) * 0.5;
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(3.0 * uPx, 1.5 * uPx * (7.0 / max(-mv.z, 1.0)) * (0.5 + aSeed));
  vA = uAlpha * smoothstep(22.0, 4.0, -mv.z) * (0.45 + 0.55*aSeed);
}`;
const FRAG = /* glsl */ `
varying float vA;
void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0), smoothstep(0.5, 0.1, d) * vA); }`;

export type World = {
  setProgress: (p: number) => void;
  setFocus: (i: number) => void;
  setHover: (i: number) => void;
  setCoreShape: (i: number) => void;
  setEnergy: (e: number) => void;
  pulse: () => void;
  nudge: (dx: number, dy: number) => void;
  dispose: () => void;
};

type Opts = {
  reduced: boolean;
  mobile: boolean;
  labels: () => (HTMLElement | null)[];
  onHover: (i: number) => void;
  onPick: (i: number) => void;
};

export function createWorld(canvas: HTMLCanvasElement, o: Opts): World {
  const dpr = Math.min(window.devicePixelRatio || 1, o.mobile ? 1.5 : 2);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
  const root = new THREE.Group();
  scene.add(root);

  // core
  const N = N_POINTS(o.mobile);
  const base = sphere(N);
  const cur = new Float32Array(base);
  const shapes: (Float32Array | null)[] = [null, null, null, null, null];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(cur, 3));
  const seed = new Float32Array(N).map(() => R());
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uEnergy: { value: 0.3 }, uPulse: { value: 0 }, uPx: { value: dpr }, uAlpha: { value: 1 }, uMouse: { value: new THREE.Vector3(99, 99, 0) } },
  });
  const core = new THREE.Group();
  core.add(new THREE.Points(geo, mat));
  const lm = (op: number) => new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false });
  const icoMat = lm(0.07);
  const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.45, 1)), icoMat);
  core.add(ico);
  const ringMats: THREE.LineBasicMaterial[] = [];
  const rings = [2.9, 3.25, 3.6].map((r, i) => {
    const m = lm(0.16 - i * 0.04);
    ringMats.push(m);
    const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 160 }, (_, k) => new THREE.Vector3(Math.cos((k / 160) * 6.283) * r, Math.sin((k / 160) * 6.283) * r, 0))), m);
    l.rotation.set(1.1 + i * 0.5, i * 0.7, i);
    core.add(l);
    return l;
  });
  root.add(core);

  // dust: slow field that gives depth and scroll parallax
  const DN = o.mobile ? 700 : 1500;
  const dp = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) dp.set([(R() - 0.5) * 40, (R() - 0.5) * 24, (R() - 0.5) * 40 - 5], i * 3);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dm = new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.35, depthWrite: false });
  const dust = new THREE.Points(dg, dm);
  scene.add(dust);

  // nodes on a pentagon, with flow edges between them
  const builders = [scout, quill, forge, kronos, study];
  const nodes: NodeObj[] = builders.map((b) => b());
  const pos = nodes.map((_, i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return new THREE.Vector3(Math.cos(a) * 3.6, Math.sin(a) * 3.1 * -1, Math.sin(i * 1.7) * 0.8);
  });
  nodes.forEach((n, i) => {
    n.group.position.copy(pos[i]);
    scene.add(n.group);
  });
  // data flows from the spec: Scout>Quill>Forge, Scout>Forge, Study>Kronos, Study>Forge, Kronos>Quill
  const FLOWS: [number, number][] = [[0, 1], [1, 2], [0, 2], [4, 3], [4, 2], [3, 1]];
  const edgeMat = lm(0.2);
  const pulseMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false });
  const edgeGeos: THREE.BufferGeometry[] = [];
  FLOWS.forEach(([a, b]) => {
    const mid = pos[a].clone().add(pos[b]).multiplyScalar(0.5).multiplyScalar(0.55);
    const curve = new THREE.QuadraticBezierCurve3(pos[a], mid, pos[b]);
    const g = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
    edgeGeos.push(g);
    scene.add(new THREE.Line(g, edgeMat));
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(FLOWS.length * 3), 3));
  const pulses = new THREE.Points(pg, pulseMat);
  scene.add(pulses);
  const curves = FLOWS.map(([a, b]) => new THREE.QuadraticBezierCurve3(pos[a], pos[a].clone().add(pos[b]).multiplyScalar(0.275), pos[b]));

  // state
  let prog = 0, sp = 0, shape = -1, energy = 0.3, es = 0.3, pulse = 0, spinX = 0, spinY = 0, pitch = 0;
  let focus = -1, hover = -1, extHover = -1;
  const fp = new THREE.Vector3();
  const hv = new Float32Array(5);
  let fmix = 0;
  const ptr = new THREE.Vector2(), ptrS = new THREE.Vector2(), ndc = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  const v3 = new THREE.Vector3();

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mat.uniforms.uPx.value = dpr * Math.max(0.7, Math.min(1.3, h / 900));
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const onMove = (e: PointerEvent) => {
    ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ndc.copy(ptr);
  };
  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest("[data-ui]")) return;
    if (hover >= 0 && nv > 0.6) o.onPick(hover);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("click", onClick);

  let nv = 0;
  let prev = performance.now(), el = 0, raf = 0, lastIdx = -1;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    el += dt;
    sp = o.reduced ? prog : damp(sp, prog, 5.2, dt);
    es = damp(es, energy, 4, dt);
    pulse *= Math.exp(-dt * 2.8);
    ptrS.lerp(ptr, 1 - Math.exp(-dt * 3));

    // ledger interpolation
    const a = clamp(Math.floor(sp), 0, CH.length - 1), b = Math.min(CH.length - 1, a + 1), t = smooth(clamp(sp - a));
    const A = CH[a], B = CH[b];
    const L = (x: number, y: number) => lerp(x, y, t);
    const cam = new THREE.Vector3(L(A.cam[0], B.cam[0]), L(A.cam[1], B.cam[1]), L(A.cam[2], B.cam[2]));
    const look = new THREE.Vector3(L(A.look[0], B.look[0]), L(A.look[1], B.look[1]), L(A.look[2], B.look[2]));
    nv = L(A.nodes, B.nodes);

    // constellation: the camera visits the focused tool
    const fw = smooth(clamp(1 - Math.abs(sp - 2) * 1.3));
    fmix = damp(fmix, focus >= 0 ? 1 : 0, 3, dt);
    if (focus >= 0) fp.lerp(pos[focus], 1 - Math.exp(-dt * 4));
    const k = fw * fmix;
    cam.lerp(v3.copy(fp).add(new THREE.Vector3(0.6, 0.2, 4.6)), k);
    look.lerp(fp, k);
    camera.position.set(cam.x + ptrS.x * 0.35, cam.y + ptrS.y * 0.25, cam.z);
    camera.lookAt(look);

    // core
    core.position.set(L(A.core.x, B.core.x), L(A.core.y, B.core.y), 0);
    core.scale.setScalar(L(A.core.s, B.core.s) * (o.mobile ? 0.8 : 1));
    if (o.mobile && sp < 1.5) core.position.x = 0;
    const coreO = L(A.core.o, B.core.o);
    mat.uniforms.uAlpha.value = coreO;
    icoMat.opacity = 0.07 * coreO;
    ringMats.forEach((m, i) => (m.opacity = (0.16 - i * 0.04) * coreO));
    const tgt = shape < 0 ? base : (shapes[shape] ??= shapeFor(shape, N));
    const kk = 1 - Math.exp(-dt * 3.2);
    for (let i = 0; i < cur.length; i++) cur[i] += (tgt[i] - cur[i]) * kk;
    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    const speed = o.reduced ? 0 : 0.08 + es * 0.55;
    core.rotation.y += (speed + spinX) * dt;
    pitch += spinY * dt;
    core.rotation.x = ptrS.y * -0.3 + pitch;
    spinX *= Math.exp(-dt * 2.2);
    spinY *= Math.exp(-dt * 2.2);
    ico.rotation.y -= dt * 0.05;
    rings.forEach((r, i) => (r.rotation.z += dt * (0.05 + i * 0.03) * (o.reduced ? 0 : 1)));
    v3.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position);
    const s = -camera.position.z / v3.z;
    mat.uniforms.uMouse.value.set(camera.position.x + v3.x * s, camera.position.y + v3.y * s, 0);
    mat.uniforms.uTime.value = o.reduced ? 0 : el;
    mat.uniforms.uEnergy.value = es;
    mat.uniforms.uPulse.value = pulse;

    // dust: drifts, and slides with scroll for parallax
    dust.position.y = sp * 1.4;
    dust.rotation.y = el * 0.01 * (A.dust + B.dust);
    dm.opacity = 0.35;

    // nodes: hover by ray, or from the DOM
    let h = extHover;
    if (h < 0 && nv > 0.6) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(nodes.map((n) => n.proxy), false)[0];
      h = hit ? nodes.findIndex((n) => n.proxy === hit.object) : -1;
    }
    if (h !== hover) {
      hover = h;
      o.onHover(h);
    }
    const labels = o.labels();
    nodes.forEach((n, i) => {
      hv[i] = damp(hv[i], hover === i || focus === i && fw > 0.5 ? 1 : 0, 8, dt);
      n.update(o.reduced ? 0 : el, hv[i], nv, es);
      n.group.scale.setScalar(0.9 + hv[i] * 0.3);
      v3.copy(pos[i]).project(camera);
      const lab = labels[i];
      if (lab) {
        lab.style.transform = `translate3d(${((v3.x + 1) / 2) * innerWidth}px, ${((1 - v3.y) / 2) * innerHeight}px, 0) translate(-50%, 0)`;
        lab.style.opacity = String(clamp((nv - 0.2) * 1.6));
        lab.style.pointerEvents = nv > 0.6 ? "auto" : "none";
      }
    });
    edgeMat.opacity = 0.2 * nv + 0.15 * clamp(hover + 1, 0, 1) * nv;
    pulseMat.opacity = 0.9 * nv;
    const pa = pg.attributes.position as THREE.BufferAttribute;
    curves.forEach((c, i) => {
      c.getPoint(((el * 0.18 + i * 0.37) % 1), v3);
      pa.setXYZ(i, v3.x, v3.y, v3.z);
    });
    pa.needsUpdate = true;
    if (Math.floor(sp + 0.5) !== lastIdx) lastIdx = Math.floor(sp + 0.5);
    renderer.render(scene, camera);
  };
  frame();

  return {
    setProgress: (p) => (prog = p),
    setFocus: (i) => (focus = i),
    setHover: (i) => (extHover = i),
    setCoreShape: (i) => (shape = i),
    setEnergy: (e) => (energy = e),
    pulse: () => (pulse = 1),
    nudge: (dx, dy) => { spinX += dx * 0.004; spinY += dy * 0.004; },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      nodes.forEach((n) => n.dispose());
      geo.dispose(); mat.dispose(); dg.dispose(); dm.dispose(); pg.dispose(); pulseMat.dispose(); edgeMat.dispose();
      edgeGeos.forEach((g) => g.dispose());
      icoMat.dispose(); ringMats.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
