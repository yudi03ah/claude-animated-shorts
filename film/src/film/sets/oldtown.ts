// The old district inside the case (old-town coordinates): one 1970s street along x (z -4..4) with pastel one-storey
// houses, terraces, low painted fences, classic cars, iron lamps and big rain trees. Tunnel mouth in a stone wall at
// x = -62; playground at (24, -18) with the self-moving swing; Bima's house at (-18, 12) (front to the street, -z);
// the control tower (brick, lift-bridge gear house) at (62, -10) by the canal x 70..80; the gate's glow far east.
// st.swing (angle rad), st.frozen 0..1 (birds hold still, leaves hang), st.vanish (the return wave leaves it), st.gateOn.
import * as THREE from "three";
import { Batch, lam, boxGeo, V, addVeg, house, Style, setSight } from "../../engine/build";
import { ctex, planksHD, stoneHD, brick, rep } from "../../engine/paint";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { asphaltTex, asTex, concreteTex } from "./citypaint";
import { car, col, phong, glow } from "./kit";
import { cityRays } from "./city";
import { softDisc } from "./hall";
import type { Shot } from "../core";
import { hash } from "../core";
const PASTEL: Style[] = [
  { wall: "#cfe3d2", shutter: "#3f7f6a", roof: "#b8644f" }, { wall: "#f0e2b8", shutter: "#5a7fa8", roof: "#c9775a" },
  { wall: "#e9cdbf", shutter: "#3f6f6a", roof: "#a85a48" }, { wall: "#d6dcec", shutter: "#7a4a3a", roof: "#b8644f" },
  { wall: "#f2ead2", shutter: "#2f6a43", roof: "#c06a50" }, { wall: "#e7d3a6", shutter: "#5a4a7a", roof: "#a8604a" },
];
export const BIMA_HOUSE: [number, number] = [-18, 12];
export const TOWER: [number, number] = [62, -10];
export const PLAY: [number, number] = [24, -18];
const ironLamp = (b: Batch, x: number, z: number) => {
  const iron = col("#2a3a34");
  b.add(new THREE.CylinderGeometry(0.08, 0.14, 4.2, 10).translate(x, 2.1, z), iron);
  b.add(new THREE.CylinderGeometry(0.22, 0.28, 0.3, 8).translate(x, 0.15, z), iron);
  b.add(new THREE.ConeGeometry(0.42, 0.35, 6).translate(x, 4.75, z), iron);
  const head = new THREE.CylinderGeometry(0.26, 0.2, 0.5, 6).translate(x, 4.35, z); b.add(head, glow("oldLamp", "#ffe2a8", 2.2));
};
SETS.oldtown = (): FilmSet => {
  const group = new THREE.Group(); group.name = "oldtown";
  setSight(cityRays((s) => (s.set === "oldtown") && s.cull !== false));
  const b = new Batch();
  // ground: old asphalt street, pavements, grass beyond
  const asp = lam("oldAsphalt", () => ({ map: asTex(asphaltTex(), 1, 1), color: new THREE.Color(1.25, 1.2, 1.15) }));
  const road = new THREE.PlaneGeometry(260, 8).rotateX(-Math.PI / 2); const ruv = road.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * 32, ruv.getY(i));
  b.add(road, asp);
  const pave = lam("oldPave", () => ({ map: asTex(concreteTex("oldPaveC", "#c9bfa8"), 1, 1) }));
  for (const s of [-1, 1]) { b.add(boxGeo(V(-130, 0, s > 0 ? 4 : -6.5), V(130, 0.15, s > 0 ? 6.5 : -4), 3), pave); b.add(boxGeo(V(-130, 0, s > 0 ? 3.9 : -4.1), V(130, 0.17, s > 0 ? 4.1 : -3.9)), col("#b7ae9c")); }
  const grass = lam("oldGrass", () => ({ color: "#86a26a" }));
  b.add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, -0.02, 0), grass);
  // houses both sides (fronts to the street), Bima's house is its own
  let x = -56;
  for (const s of [-1, 1]) { x = -56; let k = 0;
    while (x < 52) {
      const w = [8, 9, 10][k % 3], d = 9, h = [3.8, 4.2, 3.6][(k + (s > 0 ? 1 : 0)) % 3], cx = x + w / 2, cz = s * (6.5 + 3 + d / 2);
      const isBima = s > 0 && Math.abs(cx - BIMA_HOUSE[0]) < 5, nearPlay = s < 0 && cx > 12 && cx < 38, nearTower = cx > 46;
      if (!isBima && !nearPlay && !nearTower) house(b, cx, cz, s > 0 ? Math.PI : 0, w, d, h, k + (s > 0 ? 3 : 0), 0, PASTEL);
      // low painted fence with a gate gap
      if (!nearPlay && !nearTower) for (let fx = x + 0.3; fx < x + w - 0.2; fx += 0.32) if (Math.abs(fx - cx) > 0.9) b.add(boxGeo(V(fx - 0.03, 0.15, s * 7.6 - 0.03), V(fx + 0.03, 1.0, s * 7.6 + 0.03)), col(["#3f7f6a", "#f2ead2", "#5a7fa8"][k % 3]));
      if (!nearPlay && !nearTower) b.add(boxGeo(V(x + 0.2, 0.8, s * 7.6 - 0.04), V(x + w - 0.2, 0.86, s * 7.6 + 0.04)), col("#e8e2d0"));
      if (k % 2 === 0 && !nearTower) addVeg(b, "fat", cx + (k % 3) - 1, 0, s * 9.4, 7 + (k % 3), cx * 7 + s, 0);
      x += w + 1.2; k++;
    }
  }
  // Bima's house: pale blue, white trim, a terrace with two posts
  house(b, BIMA_HOUSE[0], BIMA_HOUSE[1] + 4.5, Math.PI, 10, 9, 4.0, 0, 0, [{ wall: "#c9dcef", shutter: "#ffffff", roof: "#b8644f" }]);
  for (const px of [-3, 3]) b.add(boxGeo(V(BIMA_HOUSE[0] + px - 0.12, 0, BIMA_HOUSE[1] - 0.6), V(BIMA_HOUSE[0] + px + 0.12, 3.0, BIMA_HOUSE[1] - 0.36)), col("#f2efe6"));
  b.add(boxGeo(V(BIMA_HOUSE[0] - 3.6, 2.95, BIMA_HOUSE[1] - 0.9), V(BIMA_HOUSE[0] + 3.6, 3.15, BIMA_HOUSE[1] + 0.2)), col("#b8644f"));
  b.add(boxGeo(V(BIMA_HOUSE[0] - 3.6, 0, BIMA_HOUSE[1] - 0.9), V(BIMA_HOUSE[0] + 3.6, 0.25, BIMA_HOUSE[1] + 0.1)), col("#c9bfa8"));
  // street lamps + classic cars
  for (let lx = -50; lx <= 50; lx += 20) ironLamp(b, lx, (lx / 20) % 2 ? 5.6 : -5.6);
  const cars: [number, number, string, number][] = [[-38, 2.6, "#8fb8c9", 4], [-8, -2.6, "#d9a441", 5], [10, 2.6, "#c2453a", 4], [36, -2.6, "#5a8a6a", 5], [-26, -2.6, "#f2ead2", 5]];
  for (const [cx, cz, c, k] of cars) { const o = car(c, k); o.position.set(cx, 0, cz); o.rotation.y = cz > 0 ? Math.PI : 0; group.add(o); }
  // tunnel mouth in a stone embankment (west end)
  const stone = lam("oldStone", () => ({ map: asTex(stoneHD("wallHD"), 1, 1) }));
  b.add(boxGeo(V(-70, 0, -30), V(-62, 9, -5.5), 4), stone); b.add(boxGeo(V(-70, 0, 5.5), V(-62, 9, 30), 4), stone); b.add(boxGeo(V(-70, 6.2, -5.5), V(-62, 9, 5.5), 4), stone);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.45, 8, 24, Math.PI), col("#9a8a74")); arch.rotation.y = Math.PI / 2; arch.position.set(-61.8, 1.2, 0); group.add(arch);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(11, 6.2), new THREE.MeshBasicMaterial({ color: "#07070c" })); dark.rotation.y = Math.PI / 2; dark.position.set(-62.5, 3.1, 0); group.add(dark);
  // playground: sand, swing frame (A-frames), slide, see-saw, bench, low fence
  const [px, pz] = PLAY;
  b.add(new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2).translate(px, 0.02, pz), lam("sand", () => ({ color: "#e2c992" })));
  const wood = col("#a8724a"), paint = col("#c2453a"), metal = phong("#7d8f9a", "#d0d8e0", 40);
  const beam = (a: THREE.Vector3, c: THREE.Vector3, r: number, m: THREE.Material) => { const d = c.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); b.add(g, m); };
  for (const zz of [-2.0, 2.0]) for (const s of [-1, 1]) beam(V(px, 2.8, pz + zz), V(px + s * 1.5, 0, pz + zz), 0.07, metal);
  beam(V(px, 2.8, pz - 2.1), V(px, 2.8, pz + 2.1), 0.08, paint);
  beam(V(px + 5, 0, pz + 3), V(px + 5, 2.2, pz + 3), 0.05, metal); beam(V(px + 5.6, 0, pz + 3), V(px + 5.6, 2.2, pz + 3), 0.05, metal);
  b.add(boxGeo(V(px + 4.95, 2.1, pz + 2.6), V(px + 5.65, 2.2, pz + 3.4)), col("#f2c230"));
  const slide = new THREE.BoxGeometry(0.75, 0.08, 4.4); slide.rotateX(0.52); slide.translate(px + 5.3, 1.1, pz + 1.0); b.add(slide, col("#3f7fc2"));
  b.add(boxGeo(V(px - 6.5, 0.35, pz + 1.9), V(px - 3.5, 0.45, pz + 2.2)), wood); b.add(boxGeo(V(px - 5.05, 0, pz + 1.95), V(px - 4.95, 0.4, pz + 2.15)), metal);
  b.add(boxGeo(V(px - 2, 0.42, pz - 7.2), V(px + 1.5, 0.5, pz - 6.7)), wood); for (const s of [-1.8, 1.3]) b.add(boxGeo(V(px + s - 0.05, 0, pz - 7.1), V(px + s + 0.05, 0.42, pz - 6.8)), metal);
  for (let a2 = 0; a2 < Math.PI * 2; a2 += 0.09) { const fx = px + Math.cos(a2) * 10.5, fz = pz + Math.sin(a2) * 8.5; if (fz < pz + 7) b.add(boxGeo(V(fx - 0.03, 0, fz - 0.03), V(fx + 0.03, 0.8, fz + 0.03)), col("#3f7f6a")); }
  addVeg(b, "fat", px - 9, 0, pz - 6, 9, 77, 0); addVeg(b, "round", px + 10, 0, pz - 8, 8, 78, 0);
  // the swing seats: chains + plank, rotating about the top bar (z axis)
  const swings: THREE.Group[] = [];
  for (const zz of [-0.8, 0.8]) {
    const g = new THREE.Group(); g.position.set(px, 2.8, pz + zz); group.add(g); swings.push(g);
    for (const cz of [-0.25, 0.25]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.15, 6).translate(0, -1.075, cz), metal); g.add(ch); }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.62).translate(0, -2.17, 0), col("#c2453a")); g.add(seat);
    g.traverse((o) => { o.castShadow = true; });
  }
  // control tower (brick, gear house on top) + canal + raised lift bridge + the gate's glow beyond
  const [tx, tz] = TOWER, brickM = lam("towerBrick", () => ({ map: rep(brick(), 2, 8) }));
  b.add(boxGeo(V(tx - 4, 0, tz - 4), V(tx + 4, 24, tz + 4), 4), brickM);
  b.add(boxGeo(V(tx - 4.6, 24, tz - 4.6), V(tx + 4.6, 25, tz + 4.6)), col("#7a6a5a"));
  b.add(boxGeo(V(tx - 3.6, 25, tz - 3.6), V(tx + 3.6, 29, tz + 3.6)), phong("#5f6774", "#c0c8d0", 40));
  const roofP = new THREE.ConeGeometry(5.6, 3.2, 4); roofP.rotateY(Math.PI / 4); roofP.translate(tx, 30.6, tz); b.add(roofP, col("#7d4a3a"));
  for (const y of [5, 11, 17]) for (const [wx, wz] of [[tx + 4.01, tz], [tx, tz + 4.01]]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), glow("towerWin", "#ffd08a", 1.4)); win.position.set(wx, y, wz); win.rotation.y = wx > tx ? Math.PI / 2 : 0; group.add(win); }
  b.add(boxGeo(V(tx - 0.9, 0, tz + 3.95), V(tx + 0.9, 2.6, tz + 4.1)), col("#4a3426"));
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(10, 300).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#4a7a8f" })); canal.position.set(75, -0.8, 0); group.add(canal);
  b.add(boxGeo(V(68.5, -1.5, -150), V(70, 0.15, 150)), stone); b.add(boxGeo(V(80, -1.5, -150), V(81.5, 0.15, 150)), stone);
  const leaf = new THREE.Group(); leaf.position.set(70, 0.2, 0); group.add(leaf);
  leaf.add(new THREE.Mesh(boxGeo(V(0, -0.3, -4), V(10, 0.1, 4)), lam("oldDeck", () => ({ map: rep(planksHD(), 2, 1) }))));
  for (const s of [-3.9, 3.9]) leaf.add(new THREE.Mesh(boxGeo(V(0, 0.1, s - 0.08), V(10, 1.1, s + 0.08)), metal));
  leaf.rotation.z = 1.15; leaf.traverse((o) => { o.castShadow = true; });
  const gateGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(1.6, 1.7, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  gateGlow.position.set(190, 14, 2); gateGlow.scale.set(60, 60, 1); gateGlow.layers.set(NOINK); group.add(gateGlow);
  b.build(group);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = o.castShadow || true; o.receiveShadow = true; } });
  // birds over the street (frozen in time while the machine is off)
  return {
    group,
    update(shot: Shot, t: number, st: Record<string, number>) {
      const sw = st.swing ?? 0.35 * Math.sin(t * 1.6);
      swings.forEach((g, i) => (g.rotation.z = sw * (i ? 0.6 : 1)));
      leaf.rotation.z = st.bridge ?? 1.15;
      gateGlow.visible = (st.gateOn ?? 0) > 0; gateGlow.material.opacity = 0.4 + 0.6 * (st.gateOn ?? 0);
      void shot; void hash;
    },
  };
};
