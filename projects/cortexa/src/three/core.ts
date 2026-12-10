import * as THREE from "three";

/**
 * The Axiom core: ~6k points that morph into one shape per tool.
 * -1 = idle sphere, 0 Scout radar, 1 Quill helix, 2 Forge lattice cube, 3 Kronos torus, 4 Study pages.
 * Positions morph on the CPU, noise / pointer repel / pulse run in the vertex shader.
 */
const N = 6000;
const R = Math.random;

const sphere = (): Float32Array => {
  const a = new Float32Array(N * 3);
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = g * i;
    a.set([Math.cos(t) * r * 1.8, y * 1.8, Math.sin(t) * r * 1.8], i * 3);
  }
  return a;
};

const radar = (): Float32Array => {
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    if (i % 12 === 0) {
      // sweep line
      const r = R() * 2.1;
      a.set([r * 0.8, (R() - 0.5) * 0.04, r * 0.6], i * 3);
      continue;
    }
    const ring = 1 + Math.floor(R() * 7);
    const r = ring * 0.3;
    const t = R() * Math.PI * 2;
    a.set([Math.cos(t) * r, (R() - 0.5) * 0.05, Math.sin(t) * r], i * 3);
  }
  return a;
};

const helix = (): Float32Array => {
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = (R() - 0.5) * 4.4;
    const k = i % 8;
    if (k === 0) {
      // rungs
      const t = y * 2.4;
      const s = R() * 2 - 1;
      a.set([Math.cos(t) * 0.8 * s, y, Math.sin(t) * 0.8 * s], i * 3);
    } else {
      const t = y * 2.4 + (k % 2 ? Math.PI : 0);
      a.set([Math.cos(t) * 0.8 + (R() - 0.5) * 0.06, y, Math.sin(t) * 0.8 + (R() - 0.5) * 0.06], i * 3);
    }
  }
  return a;
};

const cube = (): Float32Array => {
  const a = new Float32Array(N * 3);
  const s = 1.5;
  for (let i = 0; i < N; i++) {
    const f = Math.floor(R() * 6);
    // snap two axes to a coarse grid so the faces read as a lattice
    const u = (Math.round((R() * 2 - 1) * 5) / 5) * s;
    const v = (R() * 2 - 1) * s;
    const w = f % 2 ? s : -s;
    const p = i % 2 ? [u, v] : [v, u];
    const axis = Math.floor(f / 2);
    const out = [0, 0, 0];
    out[axis] = w;
    out[(axis + 1) % 3] = p[0];
    out[(axis + 2) % 3] = p[1];
    a.set(out, i * 3);
  }
  return a;
};

const torus = (): Float32Array => {
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = R() * Math.PI * 2;
    const v = R() * Math.PI * 2;
    const rr = 1.55 + Math.cos(v) * 0.42;
    a.set([Math.cos(u) * rr, Math.sin(v) * 0.42, Math.sin(u) * rr], i * 3);
  }
  return a;
};

const pages = (): Float32Array => {
  const a = new Float32Array(N * 3);
  const count = 7;
  for (let i = 0; i < N; i++) {
    const p = i % count;
    const x = (R() - 0.5) * 2.6;
    const z = (R() - 0.5) * 3.4;
    // every page is slightly turned, like a fanned stack
    const ang = (p - (count - 1) / 2) * 0.09;
    a.set([x * Math.cos(ang) - z * Math.sin(ang), (p - (count - 1) / 2) * 0.32, x * Math.sin(ang) + z * Math.cos(ang)], i * 3);
  }
  return a;
};

const VERT = /* glsl */ `
uniform float uTime; uniform float uEnergy; uniform float uPulse; uniform float uPx;
uniform vec3 uMouse;
attribute float aSeed;
varying float vA;
void main(){
  vec3 p = position;
  float n = sin(p.x*2.0+uTime*0.8+aSeed*6.28) + cos(p.y*2.3+uTime*0.6+aSeed*3.0);
  p += normalize(p+0.0001) * n * 0.03 * (0.5 + uEnergy*2.6);
  p *= 1.0 + uPulse * 0.4 * (0.4 + aSeed);
  vec4 w = modelMatrix * vec4(p,1.0);
  vec2 d = w.xy - uMouse.xy;
  float f = smoothstep(1.5, 0.0, length(d));
  w.xy += normalize(d + 1e-4) * f * 0.6;
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 1.5 * uPx * (7.0 / -mv.z) * (0.5 + aSeed);
  vA = smoothstep(10.0, 3.5, -mv.z) * (0.45 + 0.55*aSeed);
}`;
const FRAG = /* glsl */ `
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vec3(1.0), a * vA);
}`;

export type Core = {
  setShape: (i: number) => void;
  setEnergy: (e: number) => void;
  pulse: () => void;
  nudge: (dx: number, dy: number) => void;
  dispose: () => void;
};

export function createCore(canvas: HTMLCanvasElement, reduced: boolean): Core {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
  camera.position.set(0, 0, 7);
  const group = new THREE.Group();
  scene.add(group);

  const targets = [sphere(), radar(), helix(), cube(), torus(), pages()];
  const cur = new Float32Array(targets[0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(cur, 3));
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) seed[i] = R();
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 0.3 },
      uPulse: { value: 0 },
      uPx: { value: dpr * (canvas.clientHeight / 900 || 1) },
      uMouse: { value: new THREE.Vector3(99, 99, 0) },
    },
  });
  group.add(new THREE.Points(geo, mat));

  // quiet frame: one wire icosahedron and three tilted orbit rings
  const lineMat = (o: number) => new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: o });
  const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.45, 1)), lineMat(0.07));
  group.add(ico);
  const rings: THREE.LineLoop[] = [2.9, 3.25, 3.6].map((r, i) => {
    const pts = Array.from({ length: 160 }, (_, k) => {
      const t = (k / 160) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r, 0);
    });
    const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lineMat(0.16 - i * 0.04));
    l.rotation.set(1.1 + i * 0.5, i * 0.7, i);
    group.add(l);
    return l;
  });
  // a small bead travelling on the first ring
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  rings[0].add(bead);

  let shape = 0;
  let energy = 0.3;
  let energyShown = 0.3;
  let pulse = 0;
  let spinX = 0;
  let spinY = 0;
  let pitch = 0;
  const ptr = new THREE.Vector2(0, 0);
  const ptrSmooth = new THREE.Vector2(0, 0);
  const ndc = new THREE.Vector2(9, 9);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = w / h > 1.15;
    group.position.x = wide ? 2.0 : 0;
    group.scale.setScalar(wide ? 1 : Math.min(1, (w / h) * 1.1));
    mat.uniforms.uPx.value = dpr * Math.max(0.6, h / 900);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const onMove = (e: PointerEvent) => {
    ptr.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ndc.copy(ptr);
  };
  const onLeave = () => ndc.set(9, 9);
  window.addEventListener("pointermove", onMove);
  document.addEventListener("pointerleave", onLeave);

  let prev = performance.now();
  let elapsed = 0;
  let raf = 0;
  const v = new THREE.Vector3();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    elapsed += dt;
    const t = elapsed;
    // morph
    const tgt = targets[shape + 1];
    const k = 1 - Math.exp(-dt * 3.2);
    for (let i = 0; i < cur.length; i++) cur[i] += (tgt[i] - cur[i]) * k;
    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    energyShown += (energy - energyShown) * (1 - Math.exp(-dt * 4));
    pulse *= Math.exp(-dt * 2.8);
    ptrSmooth.lerp(ptr, 1 - Math.exp(-dt * 3));
    const speed = reduced ? 0 : 0.08 + energyShown * 0.55;
    group.rotation.y += (speed + spinX) * dt;
    pitch += spinY * dt;
    group.rotation.x = ptrSmooth.y * -0.3 + pitch;
    spinX *= Math.exp(-dt * 2.2);
    spinY *= Math.exp(-dt * 2.2);
    ico.rotation.y -= dt * 0.05;
    rings.forEach((r, i) => (r.rotation.z += dt * (0.05 + i * 0.03) * (reduced ? 0 : 1)));
    const a = t * 0.6;
    bead.position.set(Math.cos(a) * 2.9, Math.sin(a) * 2.9, 0);

    // pointer on the z = 0 plane, in world space (for the repel)
    v.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position);
    const s = -camera.position.z / v.z;
    mat.uniforms.uMouse.value.set(camera.position.x + v.x * s, camera.position.y + v.y * s, 0);
    mat.uniforms.uTime.value = reduced ? 0 : t;
    mat.uniforms.uEnergy.value = energyShown;
    mat.uniforms.uPulse.value = pulse;
    renderer.render(scene, camera);
  };
  frame();

  return {
    setShape: (i) => (shape = i),
    setEnergy: (e) => (energy = e),
    pulse: () => (pulse = 1),
    nudge: (dx, dy) => {
      spinX += dx * 0.004;
      spinY += dy * 0.004;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      geo.dispose();
      mat.dispose();
      ico.geometry.dispose();
      rings.forEach((r) => r.geometry.dispose());
      renderer.dispose();
    },
  };
}
