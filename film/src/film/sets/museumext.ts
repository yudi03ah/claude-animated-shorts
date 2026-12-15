// The museum outside (ext coordinates): neo-classical front facing +z, portico of six columns at z ~3, steps to the
// plaza (z 9..30), railings + gate at z = 30, the street at z 34..44 and the city behind. st.empty = 1: the city is
// gone (just mud, puddles and rain to the horizon). st.day = 1 for the epilogue (closed, workers).
import * as THREE from "three";
import { Batch, lam, boxGeo, V, addVeg } from "../../engine/build";
import { stoneHD, ctex } from "../../engine/paint";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { paverTex, asphaltTex, asTex, concreteTex } from "./citypaint";
import { col, phong, glow, lamp } from "./kit";
import { facadeMat } from "./city";
import type { Shot } from "../core";
const facadeTex = () => ctex("museumFacade", 2048, 512, (g, r) => {
  g.fillStyle = "#e2d6bf"; g.fillRect(0, 0, 2048, 512);
  for (let y = 0; y < 512; y += 32) { g.fillStyle = "rgba(120,100,80,0.16)"; g.fillRect(0, y, 2048, 2); for (let x = (y / 32) % 2 ? 0 : 48; x < 2048; x += 96) g.fillRect(x, y, 2, 32); }
  for (let i = 0; i < 12; i++) { const cx = 90 + i * 170; if (Math.abs(cx - 1024) < 300) continue;
    g.fillStyle = "#e9e0cc"; g.fillRect(cx - 44, 120, 88, 260); g.fillStyle = "#2a3358"; g.beginPath(); g.moveTo(cx - 34, 370); g.lineTo(cx - 34, 170); g.arc(cx, 170, 34, Math.PI, 0); g.lineTo(cx + 34, 370); g.fill();
    g.strokeStyle = "rgba(220,220,235,0.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 140); g.lineTo(cx, 370); g.moveTo(cx - 34, 260); g.lineTo(cx + 34, 260); g.stroke();
    g.strokeStyle = "rgba(60,45,40,0.55)"; g.lineWidth = 3; g.strokeRect(cx - 44, 120, 88, 260); }
  g.fillStyle = "#c9bca4"; g.fillRect(0, 440, 2048, 72); g.fillStyle = "rgba(60,45,40,0.3)"; g.fillRect(0, 440, 2048, 4);
});
const mudTex = () => ctex("mud", 1024, 1024, (g, r) => {
  g.fillStyle = "#3a3330"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 90; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); void gr; g.fillStyle = r() < 0.5 ? "rgba(70,62,58,0.35)" : "rgba(30,26,26,0.35)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 120, 15 + r() * 60, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(110,130,180,0.25)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 70, 8 + r() * 25, r() * 3, 0, 7); g.fill(); }
});
SETS.museumExt = (): FilmSet => {
  const group = new THREE.Group(); group.name = "museumExt";
  const b = new Batch(), stone = lam("mxStone", () => ({ map: asTex(stoneHD("towerHD"), 1, 1) })), trim = col("#ece3cf");
  // main block + facade
  const fm = lam("mxFacade", () => ({ map: facadeTex() }));
  const fq = new THREE.PlaneGeometry(48, 12); fq.translate(0, 6, 0.02); b.add(fq, fm);
  b.add(boxGeo(V(-24, 0, -30), V(24, 12, 0), 4), stone);
  b.add(boxGeo(V(-24.4, 12, -30.4), V(24.4, 13.2, 0.4)), trim);
  b.add(boxGeo(V(-24.6, 13.2, -30.6), V(24.6, 13.5, 0.6)), col("#cfc3ab"));
  // podium, steps, portico
  b.add(boxGeo(V(-11, 0, 0), V(11, 1.5, 6.5), 2), stone);
  for (let k = 0; k < 5; k++) b.add(boxGeo(V(-8 - k * 0.2, 0, 6.5 + k * 0.5), V(8 + k * 0.2, 1.5 - (k + 1) * 0.3, 7 + k * 0.5)), trim);
  const colG = new THREE.CylinderGeometry(0.55, 0.62, 9, 24);
  for (let i = 0; i < 6; i++) { const x = -8.75 + i * 3.5; b.add(colG.clone().translate(x, 6, 4), col("#efe7d6")); b.add(boxGeo(V(x - 0.8, 1.5, 3.2), V(x + 0.8, 1.9, 4.8)), trim); b.add(boxGeo(V(x - 0.8, 10.4, 3.2), V(x + 0.8, 10.8, 4.8)), trim); }
  b.add(boxGeo(V(-11, 10.8, 0), V(11, 12.4, 5.4)), trim);
  const ped = new THREE.BufferGeometry();
  ped.setAttribute("position", new THREE.Float32BufferAttribute([-11, 12.4, 5.4, 11, 12.4, 5.4, 0, 16.4, 5.4, 11, 12.4, 0, -11, 12.4, 0, 0, 16.4, 0], 3)); ped.computeVertexNormals();
  b.add(ped, col("#e6dcc6"));
  const roofG = new THREE.BufferGeometry();
  roofG.setAttribute("position", new THREE.Float32BufferAttribute([-11.4, 12.3, 5.6, 0, 16.6, 5.6, 0, 16.6, -0.2, -11.4, 12.3, 5.6, 0, 16.6, -0.2, -11.4, 12.3, -0.2, 11.4, 12.3, -0.2, 0, 16.6, -0.2, 0, 16.6, 5.6, 11.4, 12.3, -0.2, 0, 16.6, 5.6, 11.4, 12.3, 5.6], 3)); roofG.computeVertexNormals();
  b.add(roofG, col("#7d8494"));
  b.add(boxGeo(V(-1.6, 1.5, -0.05), V(1.6, 5.8, 0.05)), phong("#6a5434", "#d8b878", 30));
  // emblem disc in the pediment (no lettering)
  b.add(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 32).rotateX(Math.PI / 2).translate(0, 13.9, 5.5), phong("#b58a3a", "#ffe2a0", 60));
  // plaza, lawn, street, fence + gate
  const pv = lam("mxPaver", () => ({ map: asTex(paverTex(), 1, 1) }));
  const plaza = new THREE.PlaneGeometry(60, 23).rotateX(-Math.PI / 2).translate(0, 0.01, 19.5); const puv = plaza.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 7.5, puv.getY(i) * 3);
  b.add(plaza, pv);
  const fence = col("#22232a");
  for (let x = -30; x <= 30; x += 0.35) if (Math.abs(x) > 3) b.add(boxGeo(V(x - 0.03, 0, 29.95), V(x + 0.03, 2.2, 30.05)), fence);
  b.add(boxGeo(V(-30, 2.1, 29.9), V(30, 2.2, 30.1)), fence); b.add(boxGeo(V(-30, 0.3, 29.9), V(30, 0.4, 30.1)), fence);
  for (const x of [-3.2, 3.2]) b.add(boxGeo(V(x - 0.4, 0, 29.6), V(x + 0.4, 3.0, 30.4)), stone);
  for (let x = -3; x <= 3; x += 0.3) b.add(boxGeo(V(x - 0.03, 0, 29.97), V(x + 0.03, 2.6, 30.03)), fence);
  for (const x of [-12, 12]) lamp(b, x, 26, x < 0 ? 0 : Math.PI, 5.5);
  for (const [x, z] of [[-20, 18], [20, 18], [-26, 10], [26, 10]]) addVeg(b, "round", x, 0, z, 7.5, x * 11 + z, 0);
  b.build(group);
  const norm = new THREE.Group(); group.add(norm); // the city around (hidden when empty)
  const nb = new Batch();
  const asp = lam("mxAsphalt", () => ({ map: asTex(asphaltTex(), 1, 1) }));
  const st = new THREE.PlaneGeometry(400, 10).rotateX(-Math.PI / 2).translate(0, 0.005, 39); const suv = st.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < suv.count; i++) suv.setXY(i, suv.getX(i) * 50, suv.getY(i) * 1.25);
  nb.add(st, asp);
  const lawn = lam("mxLawn", () => ({ color: "#4f7a3e" }));
  nb.add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, -0.01, 0), lawn);
  for (let i = 0; i < 26; i++) {
    const x = -140 + (i % 13) * 22 + (i % 3) * 3, z = i < 13 ? 58 + (i % 4) * 6 : -60 - (i % 5) * 8, h = 12 + ((i * 37) % 7) * 7, w = 14 + (i % 3) * 4;
    const m = facadeMat(i % 3 ? "apt" : "office", i % 4) as THREE.Material;
    const g = new THREE.BoxGeometry(w, h, 14); g.translate(x, h / 2, z);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * Math.round(w / 16), uv.getY(k) * h / 32);
    nb.add(g, m);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = s * (40 + k * 18), h = 10 + k * 6, g = new THREE.BoxGeometry(14, h, 16); g.translate(x, h / 2, -6); const uv = g.attributes.uv as THREE.BufferAttribute; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q), uv.getY(q) * h / 32); nb.add(g, facadeMat("apt", (k + 1) % 4) as THREE.Material); }
  nb.build(norm);
  const emptyG = new THREE.Group(); group.add(emptyG);
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam("mxMud", () => ({ map: asTex(mudTex(), 80, 80) })));
  mud.position.y = -0.02; mud.receiveShadow = true; emptyG.add(mud);
  const puddleM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.18, 0.22, 0.36), transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let i = 0; i < 60; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(1, 20), puddleM); p.rotation.x = -Math.PI / 2; const a = (i * 2.39996) % 6.28, d = 12 + ((i * 37) % 140); p.position.set(Math.cos(a) * d, 0.01, 30 + Math.sin(a) * d * 0.8); p.scale.set(2 + (i % 5), 1 + (i % 3) * 0.7, 1); p.layers.set(NOINK); emptyG.add(p); }
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = true; o.receiveShadow = true; } });
  const win = glow("mxWindow", "#ffd89a", 2.0); void win; void concreteTex;
  return {
    group,
    update(shot: Shot, t: number, s: Record<string, number>) { const e = (s.empty ?? 0) > 0; norm.visible = !e; emptyG.visible = e; void shot; void t; },
  };
};
