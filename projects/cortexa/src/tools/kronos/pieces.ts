import * as THREE from "three";

export type PieceType = "pawn" | "knight" | "rook" | "bishop" | "queen" | "king";
export const PIECES: { id: PieceType; label: string; meaning: string; glyph: string }[] = [
  { id: "pawn", label: "Pawn", meaning: "Note", glyph: "♟" },
  { id: "knight", label: "Knight", meaning: "Reminder", glyph: "♞" },
  { id: "rook", label: "Rook", meaning: "Deadline", glyph: "♜" },
  { id: "bishop", label: "Bishop", meaning: "Link or reading", glyph: "♝" },
  { id: "queen", label: "Queen", meaning: "Priority", glyph: "♛" },
  { id: "king", label: "King", meaning: "Exam", glyph: "♚" },
];

/** A smooth centripetal Catmull-Rom curve through (radius, height) points, sampled for a lathe profile. */
const curve = (pts: [number, number][], per = 8): THREE.Vector2[] => {
  if (pts.length < 3) return pts.map(([r, y]) => new THREE.Vector2(r, y));
  const c = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal");
  return c.getPoints((pts.length - 1) * per).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
};
const turned = (sections: [number, number][][], seg = 96) => {
  const out: THREE.Vector2[] = [];
  sections.forEach((s) => curve(s).forEach((p) => { const l = out[out.length - 1]; if (!l || l.distanceTo(p) > 1e-4) out.push(p); }));
  return new THREE.LatheGeometry(out, seg);
};
/** Foot of every piece: rounded plinth, cove, step, then the stem begins at (0.25, 0.14). */
const FOOT: [number, number][][] = [
  [[0, 0], [0.34, 0], [0.395, 0.018], [0.405, 0.06], [0.37, 0.092]],
  [[0.37, 0.092], [0.31, 0.104], [0.305, 0.126], [0.25, 0.14]],
];
export type Role = "body" | "trim" | "felt";

/** Each piece is built about the origin, 1 unit tall, standing on y = 0. Meshes carry userData.role so the scene can give brass trim and a felt sole their own materials. */
export function buildPiece(type: PieceType): THREE.Group {
  const g = new THREE.Group();
  const put = (geo: THREE.BufferGeometry, role: Role = "body", y = 0) => { const m = new THREE.Mesh(geo); m.position.y = y; m.userData.role = role; g.add(m); return m; };
  const ball = (r: number, y: number, sy = 1, role: Role = "body") => { const m = put(new THREE.SphereGeometry(r, 40, 28), role, y); m.scale.y = sy; return m; };
  const ring = (r: number, y: number, tube = 0.014) => { const t = new THREE.TorusGeometry(r, tube, 14, 72); t.rotateX(Math.PI / 2); return put(t, "trim", y); };
  // felt sole and a brass band on the plinth: the same on every piece
  const sole = new THREE.CircleGeometry(0.33, 48); sole.rotateX(Math.PI / 2); put(sole, "felt", 0.002).rotation.x = Math.PI;
  ring(0.392, 0.095, 0.012);
  const stem = (top: number): [number, number][] => [[0.25, 0.14], [0.165, 0.22], [0.115, 0.32], [0.098, top]];
  switch (type) {
    case "pawn":
      put(turned([...FOOT, stem(0.42), [[0.098, 0.42], [0.19, 0.445], [0.205, 0.47], [0.17, 0.492], [0.105, 0.505], [0.088, 0.54]]]));
      ring(0.2, 0.465, 0.012);
      ball(0.168, 0.665);
      g.scale.setScalar(1 / 0.833);
      break;
    case "rook": {
      put(turned([...FOOT, [[0.25, 0.14], [0.17, 0.22], [0.13, 0.4], [0.122, 0.55]], [[0.122, 0.55], [0.18, 0.6], [0.255, 0.64], [0.275, 0.675]], [[0.275, 0.675], [0.275, 0.78], [0.285, 0.8], [0.285, 0.84]], [[0.285, 0.84], [0.2, 0.84], [0.2, 0.8], [0, 0.8]]]));
      ring(0.28, 0.69, 0.013);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; const b = put(new THREE.BoxGeometry(0.115, 0.1, 0.075), "body", 0.89); b.position.x = Math.cos(a) * 0.245; b.position.z = Math.sin(a) * 0.245; b.rotation.y = -a + Math.PI / 2; }
      g.scale.setScalar(1 / 0.94);
      break;
    }
    case "bishop":
      put(turned([...FOOT, stem(0.4), [[0.098, 0.4], [0.195, 0.43], [0.21, 0.455], [0.165, 0.48], [0.105, 0.495]], [[0.105, 0.495], [0.16, 0.56], [0.19, 0.66], [0.165, 0.79], [0.1, 0.89], [0.04, 0.945], [0, 0.955]]]));
      ring(0.208, 0.452, 0.012);
      ball(0.048, 0.985);
      g.scale.setScalar(1 / 1.03);
      break;
    case "queen": {
      put(turned([...FOOT, stem(0.46), [[0.098, 0.46], [0.19, 0.495], [0.215, 0.525], [0.16, 0.56]], [[0.16, 0.56], [0.118, 0.62], [0.16, 0.73], [0.24, 0.86], [0.255, 0.905]], [[0.255, 0.905], [0.2, 0.925], [0.1, 0.9], [0, 0.89]]]));
      ring(0.215, 0.522, 0.012);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const s2 = ball(0.04, 0.935); s2.position.x = Math.cos(a) * 0.222; s2.position.z = Math.sin(a) * 0.222; }
      ball(0.06, 0.96, 1, "trim");
      g.scale.setScalar(1 / 1.02);
      break;
    }
    case "king":
      put(turned([...FOOT, stem(0.46), [[0.098, 0.46], [0.19, 0.495], [0.215, 0.525], [0.16, 0.56]], [[0.16, 0.56], [0.118, 0.63], [0.16, 0.75], [0.23, 0.87], [0.24, 0.915]], [[0.24, 0.915], [0.18, 0.94], [0.1, 0.92], [0, 0.91]]]));
      ring(0.215, 0.522, 0.012);
      put(new THREE.BoxGeometry(0.075, 0.26, 0.075), "trim", 1.06);
      put(new THREE.BoxGeometry(0.21, 0.07, 0.075), "trim", 1.08);
      g.scale.setScalar(1 / 1.19);
      break;
    case "knight": {
      put(turned([...FOOT, [[0.25, 0.14], [0.24, 0.17], [0.22, 0.19], [0, 0.19]]]));
      const pts: [number, number][] = [[-0.26, 0.17], [0.25, 0.17], [0.28, 0.3], [0.21, 0.45], [0.245, 0.55], [0.38, 0.6], [0.445, 0.66], [0.41, 0.745], [0.31, 0.83], [0.235, 0.92], [0.215, 1.03], [0.12, 0.96], [0.0, 0.93], [-0.12, 0.81], [-0.2, 0.64], [-0.27, 0.42]];
      const cr = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal");
      const sh = new THREE.Shape(cr.getPoints(160).map((p) => new THREE.Vector2(p.x, p.y)));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 6, curveSegments: 1, steps: 1 });
      geo.translate(0, 0, -0.1);
      put(geo);
      for (const z of [0.155, -0.155]) { const e = ball(0.026, 0.8, 1, "felt"); e.position.set(0.28, 0.8, z); }
      ring(0.255, 0.19, 0.012).position.y = 0.19;
      g.scale.setScalar(1 / 1.1);
      break;
    }
  }
  return g;
}
