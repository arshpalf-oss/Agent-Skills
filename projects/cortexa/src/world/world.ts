import * as THREE from "three";
import { forge, kronos, quill, scout, study, type NodeObj } from "./nodes";
import { TIER_CFG, quality, type Tier } from "../lib/quality";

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
/** Chapter ledger: 0 hero, 1 manifesto, 2 constellation, 3 tools, 4 dashboard, 5 playground, 6 flow, 7 terminal */
const CH: Ch[] = [
  { cam: [0, 0, 9], look: [1.4, 0, 0], core: { x: 2.1, y: 0, s: 1, o: 1 }, nodes: 0, dust: 1 },
  { cam: [0, 0.4, 11], look: [0, 0, 0], core: { x: 0, y: 0, s: 1.45, o: 0.28 }, nodes: 0, dust: 1.4 },
  { cam: [0, 0, 10.5], look: [0, 0, 0], core: { x: 0, y: 0, s: 0.42, o: 0.9 }, nodes: 1, dust: 0.8 },
  { cam: [0, -0.3, 15], look: [0, -0.2, 0], core: { x: 0, y: 0, s: 0.3, o: 0.12 }, nodes: 0.18, dust: 2 },
  { cam: [-3, 2.2, 11], look: [0, 0, 0], core: { x: 3.6, y: 0.4, s: 0.8, o: 0.55 }, nodes: 0, dust: 1 },
  { cam: [0, 0, 7.2], look: [0, 0, 0], core: { x: 0, y: 0, s: 1.3, o: 1 }, nodes: 0, dust: 1.2 },
  { cam: [0, 0, 13], look: [0, 0, 0], core: { x: 0, y: 0, s: 0.5, o: 0.18 }, nodes: 0.12, dust: 0.6 },
  { cam: [0, -1.2, 7.5], look: [0, -0.4, 0], core: { x: 0, y: -2.3, s: 1.5, o: 0.7 }, nodes: 0, dust: 0.7 },
];

const R = Math.random;

// A prefix of the buffer is what low tiers and the density slider draw, so point order must be uniform, not sorted by latitude.
const PERM = (() => { const a = Array.from({ length: 6000 }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
function shuffled(src: Float32Array): Float32Array {
  const out = new Float32Array(src.length);
  for (let i = 0; i < src.length / 3; i++) { const j = PERM[i]; out[i * 3] = src[j * 3]; out[i * 3 + 1] = src[j * 3 + 1]; out[i * 3 + 2] = src[j * 3 + 2]; }
  return out;
}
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
uniform float uTime, uEnergy, uPulse, uPx, uAlpha, uMorph; uniform vec3 uMouse;
attribute float aSeed; attribute vec3 aTo; varying float vA;
void main(){
  vec3 p = mix(position, aTo, uMorph);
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
  setDensity: (f: number) => void;
  pulse: () => void;
  explode: () => void;
  nudge: (dx: number, dy: number) => void;
  dispose: () => void;
};

type Opts = {
  reduced: boolean;
  mobile: boolean;
  tier: Tier;
  labels: () => (HTMLElement | null)[];
  onHover: (i: number) => void;
  onPick: (i: number) => void;
};

const NO_WORLD: World = { setProgress() {}, setFocus() {}, setHover() {}, setCoreShape() {}, setEnergy() {}, setDensity() {}, pulse() {}, explode() {}, nudge() {}, dispose() {} };
/** If WebGL is unavailable the page keeps working without the 3D backdrop. */
export function createWorld(canvas: HTMLCanvasElement, o: Opts): World {
  try { return buildWorld(canvas, o); } catch (e) { console.warn("Axiom: 3D backdrop disabled, WebGL is not available.", e); return NO_WORLD; }
}
function buildWorld(canvas: HTMLCanvasElement, o: Opts): World {
  let tier: Tier = o.tier;
  let cfg = TIER_CFG[tier];
  let density = 1;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: cfg.aa, alpha: true, powerPreference: "high-performance" });
  const dprFor = () => Math.min(window.devicePixelRatio || 1, cfg.dpr);
  renderer.setPixelRatio(dprFor());
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
  const root = new THREE.Group();
  scene.add(root);

  // core: morphing happens on the GPU (position -> aTo by uMorph); the CPU only touches the buffers when the shape changes
  const N = 6000;
  const base = shuffled(sphere(N));
  const fromArr = new Float32Array(base);
  const toArr = new Float32Array(base);
  const shapes: (Float32Array | null)[] = [null, null, null, null, null];
  const geo = new THREE.BufferGeometry();
  const posA = new THREE.BufferAttribute(fromArr, 3);
  const toA = new THREE.BufferAttribute(toArr, 3);
  geo.setAttribute("position", posA);
  geo.setAttribute("aTo", toA);
  geo.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(N).map(() => R()), 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uEnergy: { value: 0.3 }, uPulse: { value: 0 }, uPx: { value: 1 }, uAlpha: { value: 1 }, uMorph: { value: 1 }, uMouse: { value: new THREE.Vector3(99, 99, 0) } },
  });
  const core = new THREE.Group();
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  core.add(points);
  const lm = (op: number) => new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false });
  const extras = new THREE.Group(); // frame lines, only on medium and high
  const icoMat = lm(0.07);
  const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.45, 1)), icoMat);
  extras.add(ico);
  const ringMats: THREE.LineBasicMaterial[] = [];
  const rings = [2.9, 3.25, 3.6].map((r, i) => {
    const m = lm(0.16 - i * 0.04);
    ringMats.push(m);
    const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 120 }, (_, k) => new THREE.Vector3(Math.cos((k / 120) * 6.283) * r, Math.sin((k / 120) * 6.283) * r, 0))), m);
    l.rotation.set(1.1 + i * 0.5, i * 0.7, i);
    extras.add(l);
    return l;
  });
  core.add(extras);
  root.add(core);

  // dust
  const DN = 1400;
  const dp = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) dp.set([(R() - 0.5) * 40, (R() - 0.5) * 24, (R() - 0.5) * 40 - 5], i * 3);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dm = new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.35, depthWrite: false });
  const dust = new THREE.Points(dg, dm);
  dust.frustumCulled = false;
  scene.add(dust);

  // satellites: four small wire solids drifting at different depths (medium and high)
  const satMat = lm(0.14);
  const satGeos = [new THREE.TetrahedronGeometry(0.7), new THREE.OctahedronGeometry(0.6), new THREE.DodecahedronGeometry(0.55), new THREE.IcosahedronGeometry(0.5)].map((g) => new THREE.EdgesGeometry(g));
  const sats = new THREE.Group();
  [[-7.5, 3.4, -4], [8, -2.4, -6], [-5.5, -4.2, -3], [6.5, 4.2, -9]].forEach((p, i) => {
    const m = new THREE.LineSegments(satGeos[i], satMat);
    m.position.set(p[0], p[1], p[2]);
    sats.add(m);
  });
  scene.add(sats);

  // nodes on a pentagon, each inside a holder so the user can spin it by dragging
  const builders = [scout, quill, forge, kronos, study];
  const nodes: NodeObj[] = builders.map((b) => b());
  const holders = nodes.map(() => new THREE.Group());
  const hspin = nodes.map(() => [0, 0]);
  const pos = nodes.map((_, i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return new THREE.Vector3(Math.cos(a) * 3.6, Math.sin(a) * 3.1 * -1, Math.sin(i * 1.7) * 0.8);
  });
  const nodeRoot = new THREE.Group();
  scene.add(nodeRoot);
  nodes.forEach((n, i) => {
    holders[i].position.copy(pos[i]);
    holders[i].add(n.group);
    nodeRoot.add(holders[i]);
  });
  const FLOWS: [number, number][] = [[0, 1], [1, 2], [0, 2], [4, 3], [4, 2], [3, 1]];
  const edgeMat = lm(0.2);
  const pulseMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false });
  const edgeGeos: THREE.BufferGeometry[] = [];
  const curves = FLOWS.map(([a, b]) => new THREE.QuadraticBezierCurve3(pos[a], pos[a].clone().add(pos[b]).multiplyScalar(0.275), pos[b]));
  curves.forEach((c) => {
    const g = new THREE.BufferGeometry().setFromPoints(c.getPoints(36));
    edgeGeos.push(g);
    nodeRoot.add(new THREE.Line(g, edgeMat));
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(FLOWS.length * 3), 3));
  const pulses = new THREE.Points(pg, pulseMat);
  pulses.frustumCulled = false;
  nodeRoot.add(pulses);

  // state
  let prog = 0, sp = 0, shape = -1, energy = 0.3, es = 0.3, pulse = 0, spinX = 0, spinY = 0, pitch = 0, morph = 1;
  let focus = -1, hover = -1, extHover = -1, nv = 0, frameNo = 0, labelsShown = true, dirty = true;
  const fp = new THREE.Vector3();
  const hv = new Float32Array(5);
  let fmix = 0;
  const ptr = new THREE.Vector2(), ptrS = new THREE.Vector2(), ndc = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  const proxies = nodes.map((n) => n.proxy);
  const v3 = new THREE.Vector3();
  const camV = new THREE.Vector3(), lookV = new THREE.Vector3(), off = new THREE.Vector3(0.6, 0.2, 4.6);

  const applyTier = () => {
    cfg = TIER_CFG[tier];
    renderer.setPixelRatio(dprFor());
    resize();
    geo.setDrawRange(0, Math.round(cfg.points * density));
    dg.setDrawRange(0, cfg.dust);
    extras.visible = cfg.extras;
    sats.visible = cfg.extras;
  };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mat.uniforms.uPx.value = dprFor() * Math.max(0.7, Math.min(1.3, h / 900)) * Math.min(1.35, Math.sqrt(6000 / (cfg.points * density)));
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  applyTier();

  const onMove = (e: PointerEvent) => {
    ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ndc.copy(ptr);
    dirty = true;
  };
  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest("[data-ui]")) return;
    if (hover >= 0 && nv > 0.6) o.onPick(hover);
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("click", onClick);

  const setShape = (i: number) => {
    if (i === shape) return;
    // freeze the current blend as the new "from", then aim at the new target
    const m = morph * morph * (3 - 2 * morph);
    for (let k = 0; k < fromArr.length; k++) fromArr[k] += (toArr[k] - fromArr[k]) * m;
    const tgt = i < 0 ? base : (shapes[i] ??= shuffled(shapeFor(i, N)));
    toArr.set(tgt);
    posA.needsUpdate = true;
    toA.needsUpdate = true;
    shape = i;
    morph = 0;
  };

  // governor: if frames stay long, drop a tier (auto mode only)
  let ema = 16, warm = 4, slow = 0;
  const unsub = quality.subscribe((t) => { tier = t; ema = 16; warm = 2; slow = 0; applyTier(); });

  let prev = performance.now(), el = 0, raf = 0, lastDraw = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    if (now - lastDraw < 1000 / cfg.fps - 3) return; // frame cap
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    lastDraw = now;
    el += dt;

    if (warm > 0) warm -= dt;
    else {
      ema += ((now - (frame as unknown as { t?: number }).t! || 16) - ema) * 0.05;
    }
    (frame as unknown as { t?: number }).t = now;
    if (warm <= 0 && cfg.fps === 60 && ema > 26) { slow += dt; if (slow > 2.5) { slow = 0; quality.downgrade(); } } else slow = 0;

    sp = o.reduced ? prog : damp(sp, prog, 5.2, dt);
    es = damp(es, energy, 4, dt);
    pulse *= Math.exp(-dt * 2.8);
    ptrS.lerp(ptr, 1 - Math.exp(-dt * 3));
    if (morph < 1) morph = Math.min(1, morph + dt / 0.9);

    const a = clamp(Math.floor(sp), 0, CH.length - 1), b = Math.min(CH.length - 1, a + 1), t = smooth(clamp(sp - a));
    const A = CH[a], B = CH[b];
    const L = (x: number, y: number) => lerp(x, y, t);
    camV.set(L(A.cam[0], B.cam[0]), L(A.cam[1], B.cam[1]), L(A.cam[2], B.cam[2]));
    lookV.set(L(A.look[0], B.look[0]), L(A.look[1], B.look[1]), L(A.look[2], B.look[2]));
    nv = L(A.nodes, B.nodes);

    const fw = smooth(clamp(1 - Math.abs(sp - 2) * 1.3));
    fmix = damp(fmix, focus >= 0 ? 1 : 0, 3, dt);
    if (focus >= 0) fp.lerp(pos[focus], 1 - Math.exp(-dt * 4));
    const k = fw * fmix;
    camV.lerp(v3.copy(fp).add(off), k);
    lookV.lerp(fp, k);
    camera.position.set(camV.x + ptrS.x * 0.35, camV.y + ptrS.y * 0.25, camV.z);
    camera.lookAt(lookV);

    // core (skipped entirely when it has faded out)
    const coreO = L(A.core.o, B.core.o);
    const showCore = coreO > 0.02;
    core.visible = showCore;
    if (showCore) {
      core.position.set(L(A.core.x, B.core.x), L(A.core.y, B.core.y), 0);
      core.scale.setScalar(L(A.core.s, B.core.s) * (o.mobile ? 0.8 : 1));
      if (o.mobile && sp < 1.5) core.position.x = 0;
      mat.uniforms.uAlpha.value = coreO;
      mat.uniforms.uMorph.value = morph * morph * (3 - 2 * morph);
      icoMat.opacity = 0.07 * coreO;
      ringMats.forEach((m, i) => (m.opacity = (0.16 - i * 0.04) * coreO));
      const speed = o.reduced ? 0 : 0.08 + es * 0.55;
      core.rotation.y += (speed + spinX) * dt;
      pitch += spinY * dt;
      core.rotation.x = ptrS.y * -0.3 + pitch;
      if (extras.visible) {
        ico.rotation.y -= dt * 0.05;
        rings.forEach((r, i) => (r.rotation.z += dt * (0.05 + i * 0.03) * (o.reduced ? 0 : 1)));
      }
      v3.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position);
      const s = -camera.position.z / v3.z;
      mat.uniforms.uMouse.value.set(camera.position.x + v3.x * s, camera.position.y + v3.y * s, 0);
      mat.uniforms.uTime.value = o.reduced ? 0 : el;
      mat.uniforms.uEnergy.value = es;
      mat.uniforms.uPulse.value = pulse;
    }
    spinX *= Math.exp(-dt * 2.2);
    spinY *= Math.exp(-dt * 2.2);

    dust.position.y = sp * 1.4;
    dust.rotation.y = el * 0.01 * (A.dust + B.dust);
    if (cfg.extras) sats.children.forEach((m, i) => { m.rotation.x += dt * 0.15 * (i + 1); m.rotation.y += dt * 0.2; });

    // nodes
    const showNodes = nv > 0.02;
    nodeRoot.visible = showNodes;
    if (showNodes) {
      let h = extHover;
      if (h < 0 && nv > 0.6 && (dirty || frameNo % 8 === 0)) {
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(proxies, false)[0];
        h = hit ? proxies.indexOf(hit.object as THREE.Mesh) : -1;
        dirty = false;
      } else if (h < 0) h = nv > 0.6 ? hover : -1;
      if (h !== hover) { hover = h; o.onHover(h); }
      const labels = o.labels();
      nodes.forEach((n, i) => {
        hv[i] = damp(hv[i], hover === i || (focus === i && fw > 0.5) ? 1 : 0, 8, dt);
        n.update(o.reduced ? 0 : el, hv[i], nv, es);
        n.group.scale.setScalar(0.9 + hv[i] * 0.3);
        holders[i].rotation.y += hspin[i][0] * dt;
        holders[i].rotation.x += hspin[i][1] * dt;
        hspin[i][0] *= Math.exp(-dt * 2.2);
        hspin[i][1] *= Math.exp(-dt * 2.2);
        v3.copy(pos[i]).project(camera);
        const lab = labels[i];
        if (lab) {
          lab.style.transform = `translate3d(${Math.round(((v3.x + 1) / 2) * innerWidth)}px, ${Math.round(((1 - v3.y) / 2) * innerHeight)}px, 0) translate(-50%, 0)`;
          lab.style.opacity = String(clamp((nv - 0.45) * 2.4));
          lab.style.pointerEvents = nv > 0.6 ? "auto" : "none";
        }
      });
      labelsShown = true;
      edgeMat.opacity = 0.2 * nv + 0.15 * clamp(hover + 1, 0, 1) * nv;
      pulseMat.opacity = 0.9 * nv;
      const pa = pg.attributes.position as THREE.BufferAttribute;
      curves.forEach((c, i) => {
        c.getPoint((el * 0.18 + i * 0.37) % 1, v3);
        pa.setXYZ(i, v3.x, v3.y, v3.z);
      });
      pa.needsUpdate = true;
    } else if (labelsShown) {
      o.labels().forEach((l) => l && (l.style.opacity = "0", l.style.pointerEvents = "none"));
      if (hover !== -1) { hover = -1; o.onHover(-1); }
      labelsShown = false;
    }
    frameNo++;
    renderer.render(scene, camera);
  };
  frame();

  return {
    setProgress: (p) => (prog = p),
    setFocus: (i) => (focus = i),
    setHover: (i) => (extHover = i),
    setCoreShape: setShape,
    setEnergy: (e) => (energy = e),
    setDensity: (f) => { density = clamp(f, 0.05, 1); geo.setDrawRange(0, Math.round(cfg.points * density)); resize(); },
    pulse: () => (pulse = 1),
    explode: () => (pulse = 2.6),
    nudge: (dx, dy) => {
      if (nv > 0.6 && focus >= 0) { hspin[focus][0] += dx * 0.006; hspin[focus][1] += dy * 0.006; }
      else { spinX += dx * 0.004; spinY += dy * 0.004; }
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      unsub();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      nodes.forEach((n) => n.dispose());
      geo.dispose(); mat.dispose(); dg.dispose(); dm.dispose(); pg.dispose(); pulseMat.dispose(); edgeMat.dispose(); satMat.dispose();
      satGeos.forEach((g) => g.dispose());
      edgeGeos.forEach((g) => g.dispose());
      ico.geometry.dispose(); icoMat.dispose(); ringMats.forEach((m) => m.dispose()); rings.forEach((r) => r.geometry.dispose());
      renderer.dispose();
    },
  };
}
