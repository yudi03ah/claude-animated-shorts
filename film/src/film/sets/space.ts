// The ending (space coordinates): the Earth (radius 60) with painted continents, a cloud shell and a sprite halo
// for the atmosphere, inside a giant glass case (half-size 110, brass edges, faint panes); outside the case a giant eye
// and hand are effect cards from the shots. st.box (case opacity 0..1), st.spin (Earth rotation).
import * as THREE from "three";
import { lam } from "../../engine/build";
import { ctex } from "../../engine/paint";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { phong } from "./kit";
import type { Shot } from "../core";
const earthTex = () => ctex("earth", 2048, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#2a5f9a"); gr.addColorStop(0.5, "#2f7fc0"); gr.addColorStop(1, "#2a5f9a"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,140,200" : "30,80,150"},0.2)`; g.beginPath(); g.arc(r() * 2048, r() * 1024, 20 + r() * 60, 0, 7); g.fill(); }
  const land = (cx: number, cy: number, s: number, seed: number) => {
    for (let k = 0; k < 26; k++) { const a = r() * 6.28, d = r() * s; g.fillStyle = k % 3 ? "#5d9a4a" : "#8aa65a"; g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, s * (0.25 + r() * 0.35), s * (0.18 + r() * 0.25), r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 6; k++) { g.fillStyle = "#b59a62"; g.beginPath(); g.ellipse(cx + (r() - 0.5) * s, cy + (r() - 0.5) * s * 0.5, s * 0.15, s * 0.1, r() * 3, 0, 7); g.fill(); }
    void seed;
  };
  land(380, 380, 160, 1); land(520, 660, 120, 2); land(1050, 330, 200, 3); land(1150, 600, 150, 4); land(1560, 430, 190, 5); land(1700, 700, 110, 6); land(1300, 820, 90, 7);
  g.fillStyle = "#eef4f8"; g.fillRect(0, 0, 2048, 60); g.fillRect(0, 980, 2048, 44);
});
const cloudTex = () => ctex("earthClouds", 2048, 1024, (g, r) => {
  g.clearRect(0, 0, 2048, 1024);
  for (let i = 0; i < 260; i++) { const x = r() * 2048, y = 80 + r() * 860, w = 40 + r() * 160; g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * w * 0.3, y + (r() - 0.5) * 20, w * 0.4, w * 0.16, 0, 0, 7); g.fill(); } }
});
const haloTex = () => ctex("atmoHalo", 512, 512, (g) => {
  const gr = g.createRadialGradient(256, 256, 150, 256, 256, 256);
  gr.addColorStop(0, "rgba(120,190,255,0)"); gr.addColorStop(0.5, "rgba(120,190,255,0)"); gr.addColorStop(0.56, "rgba(140,200,255,0.9)"); gr.addColorStop(0.72, "rgba(90,150,255,0.3)"); gr.addColorStop(1, "rgba(60,100,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
});
SETS.space = (): FilmSet => {
  const group = new THREE.Group(); group.name = "space";
  const earth = new THREE.Mesh(new THREE.SphereGeometry(60, 96, 64), lam("earthM", () => ({ map: earthTex() })));
  earth.castShadow = false; earth.receiveShadow = false; group.add(earth);
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(61.2, 96, 64), new THREE.MeshLambertMaterial({ map: cloudTex(), transparent: true, depthWrite: false }));
  clouds.layers.set(NOINK); group.add(clouds);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.3, 1.4, 1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.setScalar(60 * 2 / 0.56 * 1.0); halo.layers.set(NOINK); group.add(halo);
  // the giant glass case round the Earth
  const box = new THREE.Group(); group.add(box);
  const H = 110, brass = phong("#b58a3a", "#ffe2a0", 70), th = 1.6;
  const edge = (a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a), g = new THREE.BoxGeometry(th, d.length(), th); const m = new THREE.Mesh(g, brass); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); box.add(m); };
  const c = [-H, H];
  for (const x of c) for (const y of c) edge(new THREE.Vector3(x, y, -H), new THREE.Vector3(x, y, H));
  for (const x of c) for (const z of c) edge(new THREE.Vector3(x, -H, z), new THREE.Vector3(x, H, z));
  for (const y of c) for (const z of c) edge(new THREE.Vector3(-H, y, z), new THREE.Vector3(H, y, z));
  const paneM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.55, 0.85), transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  for (const [p, r] of [[[0, 0, H], [0, 0, 0]], [[0, 0, -H], [0, Math.PI, 0]], [[H, 0, 0], [0, Math.PI / 2, 0]], [[-H, 0, 0], [0, -Math.PI / 2, 0]], [[0, H, 0], [-Math.PI / 2, 0, 0]], [[0, -H, 0], [Math.PI / 2, 0, 0]]] as [number[], number[]][]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * H, 2 * H), paneM); m.position.set(p[0], p[1], p[2]); m.rotation.set(r[0], r[1], r[2]); m.layers.set(NOINK); box.add(m);
  }
  return {
    group, shadowScale: 0,
    update(shot: Shot, t: number, st: Record<string, number>) {
      earth.rotation.y = (st.spin ?? 0) + t * 0.01; clouds.rotation.y = earth.rotation.y * 1.1 + t * 0.004;
      box.visible = (st.box ?? 1) > 0; paneM.opacity = 0.07 * (st.box ?? 1);
      void shot;
    },
  };
};
