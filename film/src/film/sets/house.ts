// Bima's house, inside (house coordinates): room x -4..4, z -3.5..3.5, 3 m high. North window (z = -3.5) with open
// shutters (warm afternoon light), door on the south wall at x = 2.5. West wall: dozens of chalk tally marks
// (st.tally = count). Table (0.8, 0.2) with three plates + three chairs; shelf on the east wall (blueprint book, radio,
// family photo); a small bed in the north-west corner; a hanging lamp over the table.
import * as THREE from "three";
import { Batch, lam, boxGeo, V } from "../../engine/build";
import { ctex, planksHD, rep } from "../../engine/paint";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { col, phong, glow } from "./kit";
import { fxTally, Pen } from "../toon";
import { softDisc } from "./hall";
import type { Shot } from "../core";
const wallTex = () => ctex("houseWall", 512, 512, (g, r) => {
  g.fillStyle = "#cfe0c8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512, gr = g.createRadialGradient(x, y, 0, x, y, 60); gr.addColorStop(0, r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(90,80,60,0.07)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - 60, y - 60, 120, 120); }
});
const tegel = () => ctex("tegel", 512, 512, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#c9b48a" : "#9a6a4a"; g.fillRect(x * 128, y * 128, 128, 128);
    g.fillStyle = "rgba(255,255,255,0.12)"; g.beginPath(); g.arc(x * 128 + 64, y * 128 + 64, 30, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(40,30,20,0.4)"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
});
SETS.house = (): FilmSet => {
  const group = new THREE.Group(); group.name = "house";
  const b = new Batch();
  const floor = lam("houseFloor", () => ({ map: tegel() }));
  const fg = new THREE.PlaneGeometry(8, 7).rotateX(-Math.PI / 2); const uv = fg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 3.5);
  b.add(fg, floor);
  const wm = lam("houseWallM", () => ({ map: wallTex() })), low = col("#8fb08a");
  const wall = (x0: number, z0: number, x1: number, z1: number, holes: [number, number, number, number][]) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, n = V(-uz, 0, ux);
    const put = (u0: number, u1: number, y0: number, y1: number, m: THREE.Material) => {
      if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
      const g = new THREE.BufferGeometry(), a = [x0 + ux * u0, z0 + uz * u0], c = [x0 + ux * u1, z0 + uz * u1];
      g.setAttribute("position", new THREE.Float32BufferAttribute([a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]], 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([n.x, 0, n.z]).flat(), 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, (u1 - u0) / 3, 0, (u1 - u0) / 3, (y1 - y0) / 3, 0, 0, (u1 - u0) / 3, (y1 - y0) / 3, 0, (y1 - y0) / 3], 2));
      b.add(g, m);
    };
    const cuts = [0, L, ...holes.flatMap((h) => [h[0], h[1]])].sort((p, q) => p - q);
    for (let i = 0; i < cuts.length - 1; i++) {
      const u0 = cuts[i], u1 = cuts[i + 1], mid = (u0 + u1) / 2, h = holes.find((hh) => mid > hh[0] && mid < hh[1]);
      if (!h) { put(u0, u1, 0, 1.0, low); put(u0, u1, 1.0, 3, wm); continue; }
      put(u0, u1, 0, Math.min(1, h[2]), low); if (h[2] > 1) put(u0, u1, 1, h[2], wm); put(u0, u1, h[3], 3, wm);
    }
  };
  wall(-4, -3.5, 4, -3.5, [[3, 5, 1.0, 2.3]]);
  wall(4, -3.5, 4, 3.5, []);
  wall(4, 3.5, -4, 3.5, [[0.9, 2.1, 0, 2.2]]);
  wall(-4, 3.5, -4, -3.5, []);
  b.add(new THREE.PlaneGeometry(8, 7).rotateX(Math.PI / 2).translate(0, 3, 0), col("#e8e2d0"));
  for (const z of [-2.4, 0, 2.4]) b.add(boxGeo(V(-4, 2.85, z - 0.1), V(4, 3, z + 0.1)), col("#7a4f33"));
  // window: frame, open shutters, sky glow behind; a light shaft onto the floor
  const fr = col("#f2efe6");
  b.add(boxGeo(V(-1.05, 0.95, -3.55), V(1.05, 1.05, -3.4)), fr); b.add(boxGeo(V(-1.05, 2.3, -3.55), V(1.05, 2.4, -3.4)), fr);
  for (const s of [-1, 1]) { b.add(boxGeo(V(s * 1.0 - 0.06, 1.0, -3.55), V(s * 1.0 + 0.06, 2.35, -3.4)), fr); b.add(boxGeo(V(s * 1.55 - 0.5, 1.05, -3.48), V(s * 1.55 + 0.5, 2.3, -3.42)), col("#3f7f6a")); }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.55, 1.1), fog: false })); sky.position.set(0, 1.65, -3.7); group.add(sky);
  const shaftM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.24, 0.12), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute([-1, 2.3, -3.45, 1, 2.3, -3.45, 1.6, 0.01, 0.2, -1, 2.3, -3.45, 1.6, 0.01, 0.2, -0.4, 0.01, 0.2], 3));
  const shaft = new THREE.Mesh(sg, shaftM); shaft.layers.set(NOINK); group.add(shaft);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDisc(), color: new THREE.Color(0.55, 0.42, 0.22), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pool.position.set(0.6, 0.02, -0.4); pool.layers.set(NOINK); group.add(pool);
  // tally wall (west wall patch)
  const tv = document.createElement("canvas"); tv.width = 1024; tv.height = 512; const tt = new THREE.CanvasTexture(tv); tt.colorSpace = THREE.SRGBColorSpace;
  const tally = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.6), new THREE.MeshLambertMaterial({ map: tt, transparent: true, depthWrite: false }));
  tally.position.set(-3.97, 1.75, -0.3); tally.rotation.y = Math.PI / 2; tally.layers.set(NOINK); group.add(tally);
  // table + three plates + chairs
  const wood = col("#8a5a3a"), dark = col("#5a3a24");
  b.add(boxGeo(V(-0.1, 0.74, -0.5), V(1.7, 0.8, 0.9)), wood);
  b.add(boxGeo(V(-0.12, 0.8, -0.52), V(1.72, 0.81, 0.92)), lam("cloth", () => ({ map: ctex("checkCloth", 256, 256, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#f4efe2" : "#d36a5a"; g.fillRect(x * 32, y * 32, 32, 32); } }) })));
  for (const [x, z] of [[0, -0.4], [1.6, -0.4], [0, 0.8], [1.6, 0.8]]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.74, z + 0.05)), dark);
  const plates: THREE.Group[] = [];
  for (const [x, z] of [[0.35, 0.55], [1.25, 0.55], [0.8, -0.2]]) {
    const g = new THREE.Group(); g.position.set(x, 0.815, z); group.add(g); plates.push(g);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.025, 24), phong("#f7f4ee", "#ffffff", 60)));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.008, 6, 24).rotateX(Math.PI / 2).translate(0, 0.013, 0), col("#3f6fb5")));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6).rotateZ(Math.PI / 2).translate(0, 0.02, 0.2), phong("#c9ccd2")));
  }
  for (const [x, z, ry] of [[0.35, 1.25, Math.PI], [1.25, 1.25, Math.PI], [0.8, -0.95, 0]]) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    b.add(boxGeo(V(-0.22, 0.45, -0.22), V(0.22, 0.5, 0.22)), wood, m); b.add(boxGeo(V(-0.22, 0.5, 0.18), V(0.22, 1.0, 0.22)), wood, m);
    for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) b.add(boxGeo(V(lx - 0.025, 0, lz - 0.025), V(lx + 0.025, 0.45, lz + 0.025)), dark, m);
  }
  // shelf (east wall): books, the blueprint book, radio, framed photo, toy car shelf
  b.add(boxGeo(V(3.6, 0, -1.6), V(4, 2.2, 0.6)), dark);
  for (let s = 0; s < 4; s++) for (let k = 0; k < 7; k++) { const h = 0.22 + ((s * 7 + k) % 4) * 0.04; b.add(boxGeo(V(3.62, 0.1 + s * 0.52, -1.5 + k * 0.28), V(3.85, 0.1 + s * 0.52 + h, -1.3 + k * 0.28)), col(["#c2453a", "#3f6fb5", "#e0a02a", "#5d7a3a", "#7b5ac9"][(s + k) % 5])); }
  const book = new THREE.Mesh(boxGeo(V(-0.12, 0, -0.18), V(0.12, 0.06, 0.18)), col("#1f4f8f")); book.position.set(3.75, 1.66, -0.6); group.add(book);
  b.add(boxGeo(V(3.55, 2.2, -0.8), V(3.98, 2.5, -0.2)), col("#6e4a30")); b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16).rotateZ(Math.PI / 2).translate(3.54, 2.35, -0.35), col("#d9c9a0"));
  // bed (north-west corner) + calendar + wall clock
  b.add(boxGeo(V(-3.95, 0, -3.45), V(-2.3, 0.45, -1.4)), dark); b.add(boxGeo(V(-3.9, 0.45, -3.4), V(-2.35, 0.6, -1.45)), col("#e8dcc0"));
  b.add(boxGeo(V(-3.9, 0.6, -2.6), V(-2.35, 0.68, -1.45)), col("#5a8fc2")); b.add(boxGeo(V(-3.85, 0.6, -3.35), V(-3.3, 0.72, -2.9)), col("#f4efe2"));
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24).rotateX(Math.PI / 2).translate(2.4, 2.4, 3.47), col("#f2ead8"));
  // hanging lamp over the table
  b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 6).translate(0.8, 2.55, 0.2), col("#2a2d36"));
  b.add(new THREE.ConeGeometry(0.3, 0.22, 16, 1, true).translate(0.8, 2.0, 0.2), phong("#3f7f6a", "#9fd0b0", 30));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), glow("houseBulb", "#ffd890", 2.6)); bulb.position.set(0.8, 1.88, 0.2); group.add(bulb);
  b.build(group);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = true; o.receiveShadow = true; } });
  let lastTally = -1;
  void planksHD; void rep;
  return {
    group,
    update(shot: Shot, t: number, st: Record<string, number>) {
      const n = Math.round(st.tally ?? 88);
      if (n !== lastTally) { lastTally = n; const g = tv.getContext("2d")!; fxTally(new Pen(g), n); tt.needsUpdate = true; }
      book.visible = (st.book ?? 1) > 0;
      plates.forEach((p, i) => (p.visible = (st.plates ?? 3) > i));
      void shot; void t;
    },
  };
};
