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

const lathe = (pts: [number, number][], seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const BASE: [number, number][] = [[0, 0], [0.34, 0], [0.37, 0.04], [0.37, 0.07], [0.3, 0.1], [0.21, 0.15]];

/** Each piece is built about the origin, 1 unit tall, standing on y = 0. */
export function buildPiece(type: PieceType): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, y = 0, x = 0) => { const m = new THREE.Mesh(geo); m.position.set(x, y, 0); g.add(m); return m; };
  const ball = (r: number, y: number, sy = 1) => { const m = add(new THREE.SphereGeometry(r, 24, 18), y); m.scale.y = sy; return m; };
  switch (type) {
    case "pawn":
      add(lathe([...BASE, [0.12, 0.2], [0.1, 0.4], [0.2, 0.44], [0.21, 0.48], [0.1, 0.5], [0, 0.5]]));
      ball(0.17, 0.62);
      g.scale.setScalar(1 / 0.8);
      break;
    case "rook": {
      add(lathe([...BASE, [0.15, 0.2], [0.14, 0.52], [0.24, 0.58], [0.25, 0.64], [0.28, 0.66], [0.28, 0.8], [0.19, 0.8], [0.19, 0.76], [0, 0.76]]));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const b = add(new THREE.BoxGeometry(0.12, 0.1, 0.1), 0.84); b.position.x = Math.cos(a) * 0.22; b.position.z = Math.sin(a) * 0.22; b.rotation.y = -a; }
      g.scale.setScalar(1 / 0.9);
      break;
    }
    case "bishop":
      add(lathe([...BASE, [0.13, 0.2], [0.09, 0.42], [0.21, 0.47], [0.2, 0.52], [0.09, 0.55], [0, 0.55]]));
      ball(0.17, 0.72, 1.45);
      ball(0.05, 0.99);
      g.scale.setScalar(1 / 1.04);
      break;
    case "queen": {
      add(lathe([...BASE, [0.14, 0.2], [0.09, 0.5], [0.2, 0.58], [0.2, 0.64], [0.12, 0.68], [0.17, 0.78], [0.25, 0.9], [0.2, 0.92], [0.1, 0.9], [0, 0.9]]));
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const s = ball(0.045, 0.95); s.position.x = Math.cos(a) * 0.2; s.position.z = Math.sin(a) * 0.2; }
      ball(0.06, 1.0);
      g.scale.setScalar(1 / 1.05);
      break;
    }
    case "king":
      add(lathe([...BASE, [0.14, 0.2], [0.09, 0.5], [0.2, 0.58], [0.21, 0.65], [0.13, 0.7], [0.19, 0.85], [0.2, 0.92], [0.1, 0.94], [0, 0.94]]));
      add(new THREE.BoxGeometry(0.07, 0.24, 0.07), 1.06);
      add(new THREE.BoxGeometry(0.2, 0.07, 0.07), 1.08);
      g.scale.setScalar(1 / 1.2);
      break;
    case "knight": {
      add(lathe([...BASE, [0.22, 0.17], [0.2, 0.2], [0, 0.2]]));
      const s = new THREE.Shape();
      s.moveTo(-0.2, 0.2); s.lineTo(0.22, 0.2); s.bezierCurveTo(0.26, 0.45, 0.2, 0.62, 0.12, 0.74);
      s.lineTo(0.3, 0.64); s.lineTo(0.36, 0.7); s.lineTo(0.28, 0.82); s.lineTo(0.12, 0.96);
      s.lineTo(0.08, 1.04); s.lineTo(-0.02, 0.98); s.bezierCurveTo(-0.2, 0.92, -0.3, 0.62, -0.2, 0.2);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 12 });
      geo.translate(0, 0, -0.12);
      add(geo);
      g.scale.setScalar(1 / 1.08);
      break;
    }
  }
  return g;
}
