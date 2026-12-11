import * as THREE from "three";

/** One 3D emblem per tool. Each has its own geometry language and its own motion. */
export type NodeObj = {
  group: THREE.Group;
  proxy: THREE.Mesh;
  /** t seconds, h hover 0..1, v visibility 0..1, e energy 0..1 */
  update: (t: number, h: number, v: number, e: number) => void;
  dispose: () => void;
};

type Fade = { m: THREE.Material & { opacity: number }; base: number };

function make() {
  const group = new THREE.Group();
  const fades: Fade[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const line = (base: number) => {
    const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: base, depthWrite: false });
    fades.push({ m, base });
    return m;
  };
  const geo = <T extends THREE.BufferGeometry>(g: T) => (geos.push(g), g);
  const proxy = new THREE.Mesh(geo(new THREE.SphereGeometry(1.15, 12, 12)), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(proxy);
  const fade = (h: number, v: number) => fades.forEach((f) => (f.m.opacity = f.base * v * (0.55 + 0.45 * h + (h > 0.5 ? 0.3 : 0))));
  const dispose = () => {
    geos.forEach((g) => g.dispose());
    fades.forEach((f) => f.m.dispose());
  };
  return { group, line, geo, proxy, fade, dispose, fades };
}

const circle = (r: number, n = 96) =>
  new THREE.BufferGeometry().setFromPoints(Array.from({ length: n }, (_, k) => new THREE.Vector3(Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r, 0)));

/** Scout: a radar. Wire sphere, three flat rings, a sweeping arm and blips that light when the arm passes. */
export function scout(): NodeObj {
  const k = make();
  const ico = new THREE.LineSegments(k.geo(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.62, 1))), k.line(0.55));
  k.group.add(ico);
  const rings = [0.95, 1.2, 1.45].map((r, i) => {
    const l = new THREE.LineLoop(k.geo(circle(r)), k.line(0.35 - i * 0.07));
    l.rotation.x = Math.PI / 2;
    k.group.add(l);
    return l;
  });
  const arm = new THREE.Line(k.geo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1.45, 0, 0)])), k.line(0.9));
  const armG = new THREE.Group();
  armG.add(arm);
  k.group.add(armG);
  const blipPos: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const r = 0.5 + (i % 3) * 0.35;
    blipPos.push(Math.cos(a) * r, 0, Math.sin(a) * r);
  }
  const bg = k.geo(new THREE.BufferGeometry());
  bg.setAttribute("position", new THREE.Float32BufferAttribute(blipPos, 3));
  const bm = new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false });
  k.group.add(new THREE.Points(bg, bm));
  k.group.rotation.x = 0.5;
  return {
    group: k.group,
    proxy: k.proxy,
    update: (t, h, v, e) => {
      k.fade(h, v);
      bm.opacity = v * (0.5 + 0.5 * Math.abs(Math.sin(t * 2.2)));
      armG.rotation.y = -t * (1.2 + e * 2 + h * 2);
      ico.rotation.y = t * 0.3;
      rings.forEach((r, i) => (r.scale.setScalar(1 + 0.04 * Math.sin(t * 2 + i))));
    },
    dispose: () => (k.dispose(), bm.dispose()),
  };
}

/** Quill: a double helix with rungs, like a twisted ribbon of ink. */
export function quill(): NodeObj {
  const k = make();
  const strand = (off: number) =>
    new THREE.Line(
      k.geo(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 140 }, (_, i) => {
        const y = (i / 139 - 0.5) * 2.6;
        const a = y * 3.2 + off;
        return new THREE.Vector3(Math.cos(a) * 0.55, y, Math.sin(a) * 0.55);
      }))),
      k.line(0.8),
    );
  k.group.add(strand(0), strand(Math.PI));
  const rungs: THREE.Vector3[] = [];
  for (let i = 0; i < 140; i += 7) {
    const y = (i / 139 - 0.5) * 2.6;
    const a = y * 3.2;
    rungs.push(new THREE.Vector3(Math.cos(a) * 0.55, y, Math.sin(a) * 0.55), new THREE.Vector3(Math.cos(a + Math.PI) * 0.55, y, Math.sin(a + Math.PI) * 0.55));
  }
  k.group.add(new THREE.LineSegments(k.geo(new THREE.BufferGeometry().setFromPoints(rungs)), k.line(0.35)));
  // a nib travelling up the ribbon
  const nib = new THREE.Mesh(k.geo(new THREE.SphereGeometry(0.045, 10, 10)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  k.group.add(nib);
  k.group.rotation.z = 0.35;
  return {
    group: k.group,
    proxy: k.proxy,
    update: (t, h, v, e) => {
      k.fade(h, v);
      k.group.children.forEach((c) => c !== nib && c !== k.proxy && (c.rotation.y = t * (0.5 + e + h * 1.5)));
      const y = ((t * 0.35) % 1) * 2.6 - 1.3;
      const a = y * 3.2 + t * (0.5 + e + h * 1.5);
      nib.position.set(Math.cos(a) * 0.55, y, Math.sin(a) * 0.55);
      (nib.material as THREE.MeshBasicMaterial).opacity = v;
    },
    dispose: () => (k.dispose(), (nib.material as THREE.Material).dispose()),
  };
}

/** Forge: three nested cubes turning against each other, the way a press closes. */
export function forge(): NodeObj {
  const k = make();
  const cubes = [1.15, 0.78, 0.42].map((s, i) => {
    const l = new THREE.LineSegments(k.geo(new THREE.EdgesGeometry(new THREE.BoxGeometry(s, s, s))), k.line(0.85 - i * 0.18));
    k.group.add(l);
    return l;
  });
  const sparks = k.geo(new THREE.BufferGeometry());
  const sp: number[] = [];
  for (let i = 0; i < 40; i++) sp.push((Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.8);
  sparks.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  const sm = new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0.6, depthWrite: false });
  const pts = new THREE.Points(sparks, sm);
  k.group.add(pts);
  return {
    group: k.group,
    proxy: k.proxy,
    update: (t, h, v, e) => {
      k.fade(h, v);
      const s = 0.4 + e * 0.8 + h * 1.4;
      cubes[0].rotation.set(t * 0.4 * s, t * 0.5 * s, 0);
      cubes[1].rotation.set(-t * 0.6 * s, t * 0.3 * s, t * 0.2);
      cubes[2].rotation.set(t * 0.9 * s, -t * 0.7 * s, 0);
      const squeeze = 1 - 0.12 * h * Math.abs(Math.sin(t * 6));
      cubes.forEach((c, i) => c.scale.setScalar(squeeze + i * 0));
      pts.rotation.y = t * 0.2;
      sm.opacity = v * (0.35 + 0.4 * h);
    },
    dispose: () => (k.dispose(), sm.dispose()),
  };
}

/** Kronos: a dial. Rings, sixty ticks, two hands, one of them real time. */
export function kronos(): NodeObj {
  const k = make();
  [0.6, 0.95, 1.25].forEach((r, i) => k.group.add(new THREE.LineLoop(k.geo(circle(r)), k.line(0.7 - i * 0.18))));
  const ticks: THREE.Vector3[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = 1.25;
    const r2 = i % 5 ? 1.33 : 1.42;
    ticks.push(new THREE.Vector3(Math.cos(a) * r1, Math.sin(a) * r1, 0), new THREE.Vector3(Math.cos(a) * r2, Math.sin(a) * r2, 0));
  }
  k.group.add(new THREE.LineSegments(k.geo(new THREE.BufferGeometry().setFromPoints(ticks)), k.line(0.5)));
  const hand = (len: number, o: number) => {
    const g = new THREE.Group();
    g.add(new THREE.Line(k.geo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, len, 0)])), k.line(o)));
    k.group.add(g);
    return g;
  };
  const minute = hand(1.0, 0.95);
  const hour = hand(0.62, 0.95);
  k.group.rotation.x = -0.35;
  k.group.rotation.y = 0.35;
  return {
    group: k.group,
    proxy: k.proxy,
    update: (t, h, v, e) => {
      k.fade(h, v);
      const d = new Date();
      const real = d.getMinutes() / 60 + d.getSeconds() / 3600;
      const fast = h > 0.1 ? t * (2 + e * 4) : 0; // hover spins time forward
      minute.rotation.z = -(real * Math.PI * 2 + fast);
      hour.rotation.z = -((d.getHours() % 12) / 12 * Math.PI * 2 + real * Math.PI / 6 + fast / 12);
      k.group.rotation.y = 0.35 + Math.sin(t * 0.4) * 0.25;
    },
    dispose: k.dispose,
  };
}

/** Study: a fanned stack of pages with ruled lines, riffling like a book. */
export function study(): NodeObj {
  const k = make();
  const pages: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const w = 1.5;
    const h = 1.05;
    g.add(new THREE.LineLoop(k.geo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-w / 2, -h / 2, 0), new THREE.Vector3(w / 2, -h / 2, 0), new THREE.Vector3(w / 2, h / 2, 0), new THREE.Vector3(-w / 2, h / 2, 0)])), k.line(0.75 - i * 0.08)));
    if (i === 0) {
      const rules: THREE.Vector3[] = [];
      for (let r = 0; r < 5; r++) rules.push(new THREE.Vector3(-0.55, 0.3 - r * 0.15, 0), new THREE.Vector3(0.55 - (r % 2) * 0.3, 0.3 - r * 0.15, 0));
      g.add(new THREE.LineSegments(k.geo(new THREE.BufferGeometry().setFromPoints(rules)), k.line(0.5)));
    }
    k.group.add(g);
    pages.push(g);
  }
  k.group.rotation.x = -0.9;
  return {
    group: k.group,
    proxy: k.proxy,
    update: (t, h, v, e) => {
      k.fade(h, v);
      pages.forEach((p, i) => {
        const fan = (0.12 + h * 0.2 + e * 0.1) * Math.sin(t * 0.8 + 0.0) + i * (0.1 + h * 0.18);
        p.rotation.z = fan - 0.25;
        p.position.z = i * (0.12 + h * 0.08);
      });
      k.group.rotation.z = t * 0.15;
    },
    dispose: k.dispose,
  };
}
