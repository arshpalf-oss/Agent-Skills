import * as THREE from "three";

/** A dark room with a few very bright, hard-edged cards. Metal only reads as metal when it has these to reflect (3d-metal-material). */
export function studioEnv(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.045, 0.05, 0.06);
  const card = (w: number, h: number, x: number, y: number, z: number, c: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), toneMapped: false, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
    return m;
  };
  // window: 4 x 3 panes with clear mullions
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) card(1.08, 1.2, -5 + (i - 1.5) * 1.3, 4.2 + (j - 1) * 1.47, 4.8, [3.8, 3.55, 3.05]);
  card(3.0, 5.4, 6, 1.6, 2, [0.52, 0.68, 0.9]);
  card(2.0, 4.6, 2.5, 2.2, -5.5, [1.5, 1.22, 0.88]);
  card(7.5, 2.2, 0, 6, 0, [0.52, 0.55, 0.6]);
  card(9, 9, 0, -4, 0, [0.18, 0.12, 0.07]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.006);
  scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) (m.material as THREE.Material).dispose(); });
  pm.dispose();
  return rt;
}

/** Varied roughness: smears, fine scratches and grain, so the finish is not CG-clean. */
export function roughnessTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(0,150,0)";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) { // smears
    const x = Math.random() * 256, y = Math.random() * 256, r = 20 + Math.random() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(0,210,0,.35)"); gr.addColorStop(1, "rgba(0,210,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.lineWidth = 0.6;
  for (let i = 0; i < 160; i++) { // scratches at two angles
    const a = (i % 2 ? 0.35 : -0.9) + Math.random() * 0.15;
    const x = Math.random() * 256, y = Math.random() * 256, l = 10 + Math.random() * 60;
    g.strokeStyle = `rgba(0,${200 + Math.random() * 55 | 0},0,${0.2 + Math.random() * 0.4})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const img = g.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) img.data[i + 1] = Math.max(60, Math.min(255, img.data[i + 1] + (Math.random() - 0.5) * 18));
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.35, 0.35);
  return t;
}

const f0 = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
export function metals(rough: THREE.Texture, env: THREE.Texture) {
  const mk = (c: THREE.Color, base: number, ei: number) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: base, roughnessMap: rough, envMap: env, envMapIntensity: ei });
  return {
    brass: mk(f0(0.89, 0.72, 0.36), 0.5, 1.0),
    steel: mk(f0(0.56, 0.57, 0.58), 0.55, 0.85),
    dark: mk(f0(0.3, 0.31, 0.33), 0.7, 0.7),
  };
}
