// Wiratma's research room (lab coordinates): x -7..7, z -6..6, 5 m high. North wall (z = -6): the space-folding
// machine (panel wall with dials / lamps / CRT countdown, a ring coil with a glowing core, cable trays). East wall:
// archive shelves + cabinets. Desk at (3.5, 2) with the photos and the key drawer. Door on the west wall (x = -7,
// z = 3). st.covered: dust sheets (deactivated years); st.panel: lamps on; st.countdown: CRT seconds; st.alarm.
import * as THREE from "three";
import { Batch, lam, boxGeo, V } from "../../engine/build";
import { ctex } from "../../engine/paint";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { col, phong, glow } from "./kit";
import { drawCountdown, blueprintTex, paintingTex } from "./hallpaint";
import { asTex, concreteTex } from "./citypaint";
import type { Shot } from "../core";
import { hash } from "../core";
import { softDisc } from "./hall";

const panelTex = (lit: boolean) => ctex("labPanel" + (lit ? 1 : 0), 2048, 768, (g, r) => {
  if (lit) { g.fillStyle = "#000"; g.fillRect(0, 0, 2048, 768); }
  else { g.fillStyle = "#4f6a6a"; g.fillRect(0, 0, 2048, 768); for (let x = 0; x < 2048; x += 256) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, 0, 4, 768); } g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(0, 0, 2048, 10); }
  for (let i = 0; i < 8; i++) { // gauges
    const x = 130 + i * 250 - (i > 3 ? -60 : 0), y = 150; if (Math.abs(x - 1024) < 220) continue;
    if (!lit) { g.fillStyle = "#e8e2cc"; g.beginPath(); g.arc(x, y, 70, 0, 7); g.fill(); g.strokeStyle = "#2a2d36"; g.lineWidth = 10; g.stroke();
      g.lineWidth = 3; for (let k = 0; k < 9; k++) { const a = Math.PI * (1.15 + 0.7 * k / 8); g.beginPath(); g.moveTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g.lineTo(x + Math.cos(a) * 62, y + Math.sin(a) * 62); g.stroke(); }
      g.strokeStyle = "#c2453a"; g.lineWidth = 5; const a = Math.PI * (1.2 + 0.6 * r()); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 55, y + Math.sin(a) * 55); g.stroke(); }
    else { g.fillStyle = "rgba(255,240,200,0.25)"; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); }
  }
  for (let row = 0; row < 3; row++) for (let i = 0; i < 26; i++) { // lamp rows
    const x = 120 + i * 70, y = 330 + row * 70; if (Math.abs(x - 1024) < 230) continue;
    const c = ["#ff4a3a", "#ffcc33", "#3ae07a", "#6ad0ff"][(i + row * 3) % 4];
    if (lit) { if (r() < 0.6) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); } }
    else { g.fillStyle = "#2a2d36"; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = c; g.globalAlpha = 0.45; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
  if (!lit) for (let i = 0; i < 30; i++) { const x = 100 + i * 64; if (Math.abs(x - 1024) < 230) continue; g.fillStyle = "#2a2d36"; g.fillRect(x - 10, 560, 20, 60); g.fillStyle = "#d9dde2"; g.fillRect(x - 6, 560 + (r() < 0.5 ? 4 : 30), 12, 26); }
});
SETS.lab = (): FilmSet => {
  const group = new THREE.Group(); group.name = "lab";
  const b = new Batch();
  const floor = lam("labFloor", () => ({ map: ctex("labTile", 512, 512, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#7d8f86" : "#a9b5a2"; g.fillRect(x * 64, y * 64, 64, 64); } g.strokeStyle = "rgba(40,50,45,0.4)"; g.lineWidth = 2; for (let k = 0; k <= 512; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); } }) }));
  const fg = new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2); const uv = fg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.5, uv.getY(i) * 3);
  b.add(fg, floor);
  const lower = col("#5d7a72"), upper = col("#d9d2bc"), ceil = col("#c9c4b4");
  for (const [x0, z0, x1, z1] of [[-7, -6, 7, -6], [7, -6, 7, 6], [7, 6, -7, 6], [-7, 6, -7, -6]] as const) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = V(-(z1 - z0) / L, 0, (x1 - x0) / L);
    for (const [y0, y1, m] of [[0, 1.4, lower], [1.4, 5, upper]] as const) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0], 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([n.x, 0, n.z]).flat(), 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); b.add(g, m);
    }
  }
  b.add(new THREE.PlaneGeometry(14, 12).rotateX(Math.PI / 2).translate(0, 5, 0), ceil);
  b.add(boxGeo(V(-7, 1.38, -6), V(7, 1.46, -5.94)), col("#3f5a54"));
  // fluorescent tubes (emissive when on) + cable trays + pipes
  const tube = glow("labTube", "#e8fff4", 2.2);
  for (const x of [-3.5, 0, 3.5]) for (const z of [-2.5, 2.5]) { b.add(boxGeo(V(x - 0.7, 4.85, z - 0.12), V(x + 0.7, 5, z + 0.12)), col("#d9dde2")); const tm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.08), tube); tm.position.set(x, 4.82, z); group.add(tm); }
  for (const z of [-5.4, -4.9]) b.add(new THREE.CylinderGeometry(0.08, 0.08, 14, 10).rotateZ(Math.PI / 2).translate(0, 4.4 + (z + 5.4) * 0.5, z), phong("#8d949c"));
  b.add(boxGeo(V(-6.8, 4.1, -5.95), V(6.8, 4.2, -5.3)), col("#5a5f6a"));
  // the machine wall
  const pm = lam("labPanelM", () => ({ map: panelTex(false), emissiveMap: panelTex(true), emissive: new THREE.Color(2.2, 2.0, 1.7), emissiveIntensity: 0 }));
  b.add(boxGeo(V(-5.5, 0.2, -6), V(5.5, 4.0, -5.55)), col("#3e5555"));
  const pq = new THREE.PlaneGeometry(10.6, 3.6); pq.translate(0, 2.1, -5.54); b.add(pq, pm);
  for (let i = 0; i < 12; i++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12).rotateX(Math.PI / 2).translate(-5 + i * 0.9 + (i > 5 ? 0.9 : 0), 1.0, -5.45), col("#c9ccd2"));
  b.add(boxGeo(V(-5.6, 0, -5.6), V(5.6, 0.95, -4.4)), col("#2f3d3d")); b.add(boxGeo(V(-5.7, 0.95, -5.7), V(5.7, 1.05, -4.3)), col("#6a7a78"));
  // ring coil + core (centre, in front of the panel)
  const coil = new THREE.Group(); coil.position.set(0, 0, -3.2); group.add(coil);
  const copper = phong("#b8693a", "#ffc890", 70);
  coil.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.5, 32).translate(0, 0.25, 0), col("#3a3d47")));
  for (let k = 0; k < 6; k++) coil.add(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 10, 36).rotateX(Math.PI / 2).translate(0, 0.8 + k * 0.38, 0), copper));
  for (const a of [0, 2.1, 4.2]) coil.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8).translate(Math.cos(a) * 0.95, 1.55, Math.sin(a) * 0.95), col("#3a3d47")));
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.7, 1.0), fog: false });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 20).translate(0, 1.7, 0), coreM); coil.add(core);
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(0.5, 1.2, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  coreGlow.scale.set(4, 5, 1); coreGlow.position.set(0, 1.8, 0); coreGlow.layers.set(NOINK); coil.add(coreGlow);
  // cables from the coil up into the tray
  for (const [x, z] of [[-0.6, -0.4], [0.6, -0.5], [0, 0.7]]) {
    const pts = [V(x, 2.9, -3.2 + z), V(x * 1.4, 4.0, -3.8), V(x * 2, 4.15, -5.4)];
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.07, 6, false), col("#1d1c22"));
  }
  // CRT countdown screen in the panel centre
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const crt = new THREE.CanvasTexture(cv); crt.colorSpace = THREE.SRGBColorSpace;
  b.add(boxGeo(V(-1.3, 2.2, -5.6), V(1.3, 3.7, -5.3)), col("#2a2d36"));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.2), new THREE.MeshBasicMaterial({ map: crt, color: new THREE.Color(1.5, 1.5, 1.5), fog: false })); screen.position.set(0, 2.95, -5.28); group.add(screen);
  // big lever on the panel (the machine's main switch)
  const lever = new THREE.Group(); lever.position.set(3.6, 1.6, -5.4); group.add(lever);
  lever.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12).translate(0, 0.45, 0.1), col("#3c4150")));
  lever.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10).translate(0, 0.92, 0.1), col("#c2453a")));
  // archive: shelves + boxes + rolled plans (east wall), cabinets
  const shelfM = col("#6e4a30");
  for (let k = 0; k < 3; k++) {
    const z0 = -4.6 + k * 2.6;
    b.add(boxGeo(V(6.3, 0, z0), V(6.95, 3.2, z0 + 2.2)), shelfM);
    for (let s = 0; s < 4; s++) for (let q = 0; q < 6; q++) {
      const hgt = 0.35 + hash(k * 31 + s * 7 + q, 1) * 0.25, c = ["#c9a56a", "#b5653f", "#e8e2cc", "#5f7a9a"][Math.floor(hash(q + s, k) * 4)];
      b.add(boxGeo(V(6.35, 0.08 + s * 0.78, z0 + 0.08 + q * 0.35), V(6.85, 0.08 + s * 0.78 + hgt, z0 + 0.38 + q * 0.35)), col(c));
    }
  }
  for (const z of [3.8, 4.6]) b.add(boxGeo(V(5.9, 0, z), V(6.9, 1.4, z + 0.75)), col("#7d8f86"));
  // desk + chair + lamp + photos + drawer box
  b.add(boxGeo(V(2.2, 0.78, 1.2), V(4.8, 0.86, 2.6)), col("#7a4f33"));
  for (const [x, z] of [[2.3, 1.3], [4.7, 1.3], [2.3, 2.5], [4.7, 2.5]]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.78, z + 0.05)), col("#5a3a24"));
  b.add(boxGeo(V(4.0, 0.86, 1.4), V(4.5, 1.06, 1.8)), col("#3a3d47"));
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.95), lam("labPlan", () => ({ map: blueprintTex(false) }))); plan.rotation.x = -Math.PI / 2; plan.position.set(3.1, 0.865, 1.95); plan.rotation.z = 0.15; group.add(plan);
  for (const [x, ry] of [[4.6, -0.5], [2.4, 0.4]] as const) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.03), col("#5a3a24")); f.position.set(x, 1.05, 1.35); f.rotation.set(-0.2, ry, 0); group.add(f);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.31), lam("labPhoto", () => ({ map: paintingTex(2) }))); ph.position.set(x, 1.05, 1.37); ph.rotation.set(-0.2, ry, 0); ph.translateZ(0.02); group.add(ph); }
  const dl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), glow("labDeskLamp", "#ffd68a", 2.6)); dl.position.set(2.5, 1.4, 1.5); group.add(dl);
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6).translate(2.5, 1.12, 1.5), phong("#3c4150"));
  b.add(boxGeo(V(3.0, 0, 3.0), V(3.6, 0.5, 3.6)), col("#5a3a24")); b.add(boxGeo(V(3.0, 0.5, 3.5), V(3.6, 1.1, 3.6)), col("#5a3a24"));
  // west wall: the door (open / closed) + pin board with diagrams
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.9, 1.9), phong("#5d6470", "#b8c0cc", 40)); door.geometry.translate(0, 1.45, 0.95); door.position.set(-6.96, 0, 2.05); group.add(door);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), lam("labBoard", () => ({ map: blueprintTex(true) }))); board.position.set(-6.97, 2.4, -2.4); board.rotation.y = Math.PI / 2; group.add(board);
  // dust sheets for the deactivated years
  const sheetM = col("#d9d4c6");
  const sheets = new THREE.Group(); group.add(sheets);
  sheets.add(new THREE.Mesh(boxGeo(V(-1.45, 0, -4.7), V(1.45, 3.6, -1.7)), sheetM));
  sheets.add(new THREE.Mesh(boxGeo(V(-5.7, 0, -5.6), V(5.7, 4.1, -4.2)), sheetM));
  b.build(group);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = true; o.receiveShadow = true; } });
  let last = -2;
  void asTex; void concreteTex;
  return {
    group,
    update(shot: Shot, t: number, st: Record<string, number>) {
      const on = st.panel ?? 0, alarm = st.alarm ?? 0;
      (pm as THREE.MeshLambertMaterial).emissiveIntensity = on * (alarm ? (Math.floor(t * 6) % 2 ? 1.2 : 0.4) : 0.9 + 0.1 * Math.sin(t * 9));
      sheets.visible = (st.covered ?? 0) > 0; coil.visible = !sheets.visible || true;
      const glowK = st.core ?? on;
      coreM.color.setRGB(0.4 + 1.6 * glowK, 0.7 + 1.5 * glowK, 1.0 + 1.6 * glowK); (coreGlow.material as THREE.SpriteMaterial).opacity = 0.15 + 0.7 * glowK;
      coil.rotation.y = t * 0.2 * glowK;
      tube.color.setScalar(st.tubes ?? 1.6);
      lever.rotation.x = -(st.lever ?? 0) * 1.0;
      door.rotation.y = -(st.door ?? 0) * 1.6;
      const cd = st.countdown ?? -1; screen.visible = true;
      if (Math.floor(cd) !== last) { last = Math.floor(cd); const g = cv.getContext("2d")!; if (cd >= 0) drawCountdown(g, cd, alarm ? "#ff3a2a" : "#ff7a3a"); else { g.fillStyle = "#0d1014"; g.fillRect(0, 0, 512, 256); } crt.needsUpdate = true; }
      void shot;
    },
  };
};
