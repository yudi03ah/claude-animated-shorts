// Inside the control tower (tower coordinates): brick shaft x/z -5..5, 26 m high, steel bracing, zig-zag stairs on the
// west wall to platforms at y 12 and 20. Ground floor: console + big gate lever on the north wall (pivot (0, 1.25,
// -4.4)), round key panel on the east wall (4.9, 1.45, 1.5), two east windows with the gate's glow beyond. Top: the old
// lift-bridge gear train (gear A, gear B + chain drum) and the counterweight hanging on a chain, held by a lock pin.
// st.lever 0 (up) .. 1 (pulled down), st.gear (rad), st.weight 0 (hanging) .. 1 (dropped), st.pin 0..1, st.linked
// (second chain from the weight over a pulley to the lever), st.key (panel glow), st.collapse, st.alarm, st.flicker.
import * as THREE from "three";
import { Batch, lam, boxGeo, V, Strand } from "../../engine/build";
import { brick, rep, ctex } from "../../engine/paint";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { col, phong, glow } from "./kit";
import { softDisc } from "./hall";
import type { Shot } from "../core";
import { hash, clamp01 } from "../core";
const gearGeo = (R: number, teeth: number, th: number) => {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = i % 4, r = k === 1 || k === 2 ? R + 0.22 : R - 0.05; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let h = 0; h < 5; h++) { const a = (h / 5) * Math.PI * 2, hole = new THREE.Path(), cx = Math.cos(a) * R * 0.55, cy = Math.sin(a) * R * 0.55; hole.absarc(cx, cy, R * 0.2, 0, Math.PI * 2, true); s.holes.push(hole); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 4 });
  g.translate(0, 0, -th / 2); return g;
};
export const LEVER_PIVOT: [number, number, number] = [0, 1.25, -4.4];
SETS.tower = (): FilmSet => {
  const group = new THREE.Group(); group.name = "tower";
  const b = new Batch();
  const brickM = lam("towerInBrick", () => ({ map: rep(brick(), 2, 5) }));
  const floorM = lam("towerFloor", () => ({ map: ctex("towerFloorT", 512, 512, (g, r) => { g.fillStyle = "#6f6a62"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)"; g.fillRect(r() * 512, r() * 512, 3, 3); } g.strokeStyle = "rgba(30,25,20,0.4)"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); } }) }));
  const fg = new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2); const uv = fg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.5, uv.getY(i) * 2.5);
  b.add(fg, floorM);
  // walls with two east windows (y 3..6)
  const quadW = (a: THREE.Vector3, c: THREE.Vector3, h0: number, h1: number, n: THREE.Vector3) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([a.x, h0, a.z, c.x, h0, c.z, c.x, h1, c.z, a.x, h0, a.z, c.x, h1, c.z, a.x, h1, a.z], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([n.x, 0, n.z]).flat(), 3));
    const L = a.distanceTo(c); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, h0 / 4, L / 4, h0 / 4, L / 4, h1 / 4, 0, h0 / 4, L / 4, h1 / 4, 0, h1 / 4], 2));
    b.add(g, brickM);
  };
  quadW(V(-5, 0, -5), V(5, 0, -5), 0, 26, V(0, 0, 1)); quadW(V(5, 0, 5), V(-5, 0, 5), 0, 26, V(0, 0, -1)); quadW(V(-5, 0, 5), V(-5, 0, -5), 0, 26, V(1, 0, 0));
  quadW(V(5, 0, -5), V(5, 0, -3.2), 0, 26, V(-1, 0, 0)); quadW(V(5, 0, -1.2), V(5, 0, 0.6), 0, 26, V(-1, 0, 0)); quadW(V(5, 0, 2.6), V(5, 0, 5), 0, 26, V(-1, 0, 0));
  for (const [z0, z1] of [[-3.2, -1.2], [0.6, 2.6]]) { quadW(V(5, 0, z0), V(5, 0, z1), 0, 3, V(-1, 0, 0)); quadW(V(5, 0, z0), V(5, 0, z1), 6, 26, V(-1, 0, 0)); }
  const beyond = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.0, 1.3), fog: false });
  for (const [z0, z1] of [[-3.2, -1.2], [0.6, 2.6]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), beyond); p.position.set(5.3, 4.5, (z0 + z1) / 2); p.rotation.y = -Math.PI / 2; group.add(p);
    b.add(boxGeo(V(4.9, 2.9, z0), V(5.1, 3.0, z1)), col("#5a4a3a")); b.add(boxGeo(V(4.9, 6.0, z0), V(5.1, 6.1, z1)), col("#5a4a3a")); b.add(boxGeo(V(4.95, 3, (z0 + z1) / 2 - 0.04), V(5.05, 6, (z0 + z1) / 2 + 0.04)), col("#3a3d47")); }
  const ceilM = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(Math.PI / 2).translate(0, 26, 0), col("#3a3236")); group.add(ceilM); // no shadow: the key light reads as the shaft's lamps
  // steel bracing + platforms + stairs
  const steel = phong("#4f5866", "#a8b4c4", 40);
  const beamB = (a: THREE.Vector3, c: THREE.Vector3, w = 0.22) => { const d = c.clone().sub(a), g = new THREE.BoxGeometry(w, d.length(), w); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); b.add(g, steel); };
  for (const y of [8, 16, 24]) { beamB(V(-4.85, y, -4.85), V(4.85, y, -4.85)); beamB(V(-4.85, y, 4.85), V(4.85, y, 4.85)); beamB(V(-4.85, y, -4.85), V(-4.85, y, 4.85)); }
  for (const y0 of [0, 8, 16]) { beamB(V(-4.85, y0, -4.85), V(-4.85, y0 + 8, 4.85)); beamB(V(4.85, y0, 4.85), V(-4.85, y0 + 8, 4.85)); }
  b.add(boxGeo(V(-5, 11.85, -5), V(5, 12.05, -1.5)), steel); b.add(boxGeo(V(-5, 19.85, -5), V(5, 20.05, -1.8)), steel);
  for (let y = 12.05, k = 0; k < 2; k++, y += 8) for (let x = -4.9; x <= 4.9; x += 0.5) b.add(boxGeo(V(x - 0.02, y, -1.6 - k * 0.3), V(x + 0.02, y + 1.0, -1.55 - k * 0.3)), steel);
  for (let i = 0; i < 24; i++) { const y = i * 0.5, z = 4 - i * 0.33; if (z < -4.5) break; b.add(boxGeo(V(-4.9, y, z - 0.33), V(-3.6, y + 0.12, z)), steel); }
  for (let i = 0; i < 16; i++) { const y = 12 + i * 0.5, z = -1.6 + i * 0.36; b.add(boxGeo(V(-4.9, y, z), V(-3.6, y + 0.12, z + 0.36)), steel); }
  // ground floor console + lever + key panel
  b.add(boxGeo(V(-1.8, 0, -5), V(1.8, 1.1, -4.2)), col("#3e5555")); b.add(boxGeo(V(-1.9, 1.1, -5), V(1.9, 1.18, -4.1)), col("#6a7a78"));
  b.add(boxGeo(V(-1.7, 1.18, -5), V(1.7, 2.6, -4.85)), col("#3e5555"));
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), glow("towerLamp" + (i % 3), ["#ff4a3a", "#3ae07a", "#ffcc33"][i % 3], 2)); l.position.set(-1.3 + i * 0.5, 2.2, -4.84); group.add(l); }
  for (let i = 0; i < 3; i++) { b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20).rotateX(Math.PI / 2).translate(-1.0 + i * 1.0, 1.7, -4.83), col("#e8e2cc")); }
  const lever = new THREE.Group(); lever.position.set(...LEVER_PIVOT); group.add(lever);
  lever.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16).rotateZ(Math.PI / 2), steel));
  lever.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12).translate(0, 0.75, 0), col("#8a3a2a")));
  lever.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 12).rotateZ(Math.PI / 2).translate(0, 1.5, 0), col("#2a2d36")));
  b.add(boxGeo(V(-0.12, 0.2, -4.75), V(0.12, 1.25, -4.3)), col("#2a2d36"));
  const keyPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 32).rotateZ(Math.PI / 2), phong("#b58a3a", "#ffe2a0", 70)); keyPlate.position.set(4.95, 1.45, 1.5); group.add(keyPlate);
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 32).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.6, 0.7), fog: false })); keyRing.position.set(4.91, 1.45, 1.5); group.add(keyRing);
  const sym = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: ctex("keySymbol", 256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = "#ffe9a8"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 70, 0, 7); g.stroke(); for (const a of [0, 2.09, 4.19]) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); g.stroke(); } }), transparent: true, color: new THREE.Color(1.5, 1.4, 1.0), fog: false }));
  sym.position.set(4.93, 2.15, 1.5); sym.rotation.y = -Math.PI / 2; sym.layers.set(NOINK); group.add(sym);
  // gear train + drum + counterweight + lock pin
  const gearM = phong("#6a5a4a", "#c8a878", 40);
  const gA = new THREE.Mesh(gearGeo(2.6, 26, 0.35), gearM); gA.position.set(-1.6, 21.2, -4.3); group.add(gA);
  const gB = new THREE.Mesh(gearGeo(1.4, 14, 0.35), gearM); gB.position.set(2.45, 22.2, -4.3); group.add(gB);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.8, 20).rotateX(Math.PI / 2), steel); drum.position.set(2.45, 22.2, -3.7); group.add(drum);
  for (const g of [gA, gB]) { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 12).rotateX(Math.PI / 2), steel); ax.position.copy(g.position).add(V(0, 0, 0.5)); group.add(ax); }
  const weight = new THREE.Group(); group.add(weight);
  weight.add(new THREE.Mesh(boxGeo(V(-0.9, -0.8, -0.7), V(0.9, 0.8, 0.7)), phong("#3a3d47", "#8a8f99", 25)));
  weight.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 18).translate(0, 1.0, 0), steel));
  for (const s of [-0.6, 0.6]) weight.add(new THREE.Mesh(boxGeo(V(s - 0.08, -0.82, 0.68), V(s + 0.08, 0.82, 0.74)), col("#c2453a")));
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 10).rotateZ(Math.PI / 2), col("#c9ccd2")); group.add(pin);
  b.add(boxGeo(V(3.5, 13.3, -4.9), V(4.2, 14.4, -2.3)), steel);
  const chainM = lam("chainHD", () => ({}));
  const chain = new Strand(30, 0.12, 0.26, chainM, 2); group.add(chain.mesh);
  const chain2 = new Strand(30, 0.1, 0.22, chainM, 2); group.add(chain2.mesh);
  const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 10, 24), steel); pulley.position.set(0, 24.5, -3.9); group.add(pulley);
  // cage lamps (warm) + alarm beacon
  const lampM = glow("cageLamp", "#ffcf8a", 2.4);
  const lamps: THREE.Mesh[] = [];
  for (const [x, y, z] of [[-4.6, 3.6, -2], [4.6, 7.5, 3.6], [-4.6, 9, 3], [0, 11.6, -4.6], [4.6, 15, -4], [-4.6, 19, -3]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampM); l.position.set(x, y, z); group.add(l); lamps.push(l); }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2), fog: false })); beacon.position.set(1.6, 2.8, -4.7); group.add(beacon);
  const beaconGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(2.5, 0.3, 0.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  beaconGlow.scale.setScalar(2.4); beaconGlow.position.copy(beacon.position); beaconGlow.layers.set(NOINK); group.add(beaconGlow);
  // debris for the collapse
  const debris: THREE.Mesh[] = [];
  for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.3 + hash(i, 1) * 0.4, 0.15 + hash(i, 2) * 0.2, 0.25 + hash(i, 3) * 0.3), brickM); d.visible = false; group.add(d); debris.push(d); }
  b.build(group);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = true; o.receiveShadow = true; } });
  ceilM.castShadow = false;
  // the brick walls only receive (they would shade the whole shaft), warm pools under the cage lamps
  group.children.forEach((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === brickM) m.castShadow = false; });
  const poolM = new THREE.MeshBasicMaterial({ map: softDisc(), color: new THREE.Color(0.5, 0.34, 0.16), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (const [x, z] of [[-3.6, -2], [3.4, 3.4], [0, -3.2], [-3.2, 3]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5).rotateX(-Math.PI / 2), poolM); p.position.set(x, 0.03, z); p.layers.set(NOINK); group.add(p); }
  const tmpV = V(0, 0, 0);
  return {
    group,
    update(shot: Shot, t: number, st: Record<string, number>) {
      lever.rotation.x = -0.9 + 1.75 * clamp01(st.lever ?? 0);
      const g = st.gear ?? 0; gA.rotation.z = g; gB.rotation.z = -g * (2.6 / 1.4); drum.rotation.y = 0;
      const wy = 14.6 - 13.2 * clamp01(st.weight ?? 0) ** 2;
      weight.position.set(2.45, wy, -3.7);
      pin.position.set(3.85 + 1.1 * clamp01(st.pin ?? 0), 13.9, -3.7);
      const top = V(2.45 + 0.6, 22.2, -3.7), hook = V(2.45, wy + 1.0, -3.7);
      chain.set(Array.from({ length: 30 }, (_, i) => top.clone().lerp(hook, i / 29).add(V(-0.6 * (i / 29), 0, 0))));
      chain2.mesh.visible = (st.linked ?? 0) > 0;
      if (chain2.mesh.visible) {
        const tip = tmpV.set(0, 1.5, 0).applyAxisAngle(V(1, 0, 0), lever.rotation.x).add(V(...LEVER_PIVOT)).clone();
        const p1 = V(0, 24.1, -3.9), p2 = V(2.0, wy + 0.4, -3.7);
        const pts = [...Array.from({ length: 15 }, (_, i) => tip.clone().lerp(p1, i / 14)), ...Array.from({ length: 15 }, (_, i) => p1.clone().lerp(p2, i / 14).add(V(0, -0.25 * Math.sin((i / 14) * Math.PI) * (1 - clamp01(st.weight ?? 0)), 0)))];
        chain2.set(pts);
      }
      (keyRing.material as THREE.MeshBasicMaterial).color.setRGB(0.3 + 2.2 * (st.key ?? 0), 0.6 + 2.0 * (st.key ?? 0), 0.7 + 2.3 * (st.key ?? 0));
      (sym.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.65 * (st.key ?? 0); (sym.material as THREE.MeshBasicMaterial).transparent = true;
      const flick = st.flicker ? (hash(Math.floor(t * 14), 3) < 0.3 ? 0.15 : 1) : 1;
      lampM.color.setRGB(2.4 * flick, 2.0 * flick, 1.3 * flick);
      const al = st.alarm ?? 0, pulse = al * (0.5 + 0.5 * Math.sin(t * 9));
      beacon.visible = beaconGlow.visible = al > 0; (beacon.material as THREE.MeshBasicMaterial).color.setRGB(0.5 + 3 * pulse, 0.1, 0.08); beaconGlow.material.opacity = pulse;
      beyond.color.setRGB(1.1 + 1.6 * (st.gateOn ?? 0), 1.0 + 1.6 * (st.gateOn ?? 0), 1.3 + 1.8 * (st.gateOn ?? 0));
      const col2 = st.collapse ?? 0;
      debris.forEach((d, i) => {
        const t0 = hash(i, 5) * 3, u = col2 * 4 - t0;
        d.visible = u > 0 && u < 3;
        if (d.visible) { const y0 = 26 - hash(i, 6) * 8; d.position.set(-4 + hash(i, 7) * 8, Math.max(0.1, y0 - 4.9 * u * u), -4 + hash(i, 8) * 8); d.rotation.set(u * 3 * hash(i, 9), u * 2, u * hash(i, 10)); }
      });
      void shot;
    },
  };
};
