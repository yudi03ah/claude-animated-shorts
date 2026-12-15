// The museum exhibit hall (hall coordinates, metres, floor y = 0) and the glass case with the city inside.
// Room x -20..20, z -14..14, 11 m high; tall windows on the north wall (z = -14); entrance on the south wall; the
// locked research-room door on the east wall. Case: x -3..3, z -2..2, y 0.9..2.9 on a pedestal whose east face is the
// outside controller (keyhole, T-handle, small countdown). Miniature = city group at 1:60 with its floor at y = 0.9.
// "mini" composes the same two groups the other way round: city at 1:1, hall at 60:1 (case floor -> city y = 0).
import * as THREE from "three";
import { Batch, lam, boxGeo, V, addVeg } from "../../engine/build";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { marbleTex, woodPanelTex, plasterTex, ceilingTex, paintingTex, windowView, drawCountdown } from "./hallpaint";
import { col, phong, glow, M4 } from "./kit";
import { asTex } from "./citypaint";
import { ctex } from "../../engine/paint";
export const softDisc = () => ctex("softDisc", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
import type { FilmWorld } from "../world";
import type { Shot } from "../core";
import { hash } from "../core";
import { flashAt } from "../world";

export const MINI = 60, BOX = { x: 3, z: 2, y0: 0.9, y1: 2.9 };
const tub = (b: Batch, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r: number) => {
  const d = c.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 10);
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)));
  b.add(g, m);
};
const chandelier = (g: THREE.Group, x: number, y: number, z: number, s = 1) => {
  const o = new THREE.Group(); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o);
  const brass = phong("#b58a3a", "#ffe2a0", 70), bulb = glow("chandBulb", "#ffe0a0", 3.4);
  o.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6).translate(0, 1.2, 0), brass));
  o.add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 8, 32).rotateX(Math.PI / 2), brass));
  o.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 24).rotateX(Math.PI / 2).translate(0, -0.35, 0), brass));
  o.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12).translate(0, -0.55, 0), brass));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.5 : 0.9, yy = i % 2 ? -0.35 : 0;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.1, 10), brass); cup.position.set(Math.cos(a) * r, yy + 0.05, Math.sin(a) * r); o.add(cup);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), bulb); bl.position.set(Math.cos(a) * r, yy + 0.16, Math.sin(a) * r); o.add(bl);
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), phong("#e8f0ff", "#ffffff", 120)); cr.position.set(Math.cos(a + 0.3) * r * 0.95, yy - 0.18, Math.sin(a + 0.3) * r * 0.95); o.add(cr);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(1.6, 1.25, 0.8), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.setScalar(3.2); halo.layers.set(NOINK); o.add(halo);
  o.traverse((c) => { c.castShadow = false; });
  return o;
};

SETS.hall = (w: FilmWorld): FilmSet => {
  const group = new THREE.Group(); group.name = "hall";
  const b = new Batch();
  const floor = lam("marbleM", () => ({ map: asTex(marbleTex(), 1, 1) }));
  const fg = new THREE.PlaneGeometry(40, 28).rotateX(-Math.PI / 2); const uv = fg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 7);
  b.add(fg, floor);
  const wain = lam("wainM", () => ({ map: asTex(woodPanelTex(), 1, 1) })), plaster = lam("plasterM", () => ({ map: asTex(plasterTex(), 1, 1) })), stone = col("#e6dcc8"), dark = col("#3a2a2a");
  // walls: wainscot 1.3 m + plaster to 11 m, with window / door openings on N, S, E
  const wall = (x0: number, z0: number, x1: number, z1: number, holes: [number, number, number, number][]) => {
    const L = Math.hypot(x1 - x0, z1 - z0), dir = V((x1 - x0) / L, 0, (z1 - z0) / L), n = V(-dir.z, 0, dir.x);
    const put = (u0: number, u1: number, y0: number, y1: number, m: THREE.Material, tile: [number, number]) => {
      if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
      const a = V(x0, 0, z0).addScaledVector(dir, u0), c = V(x0, 0, z0).addScaledVector(dir, u1);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([a.x, y0, a.z, c.x, y0, c.z, c.x, y1, c.z, a.x, y0, a.z, c.x, y1, c.z, a.x, y1, a.z], 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([n.x, 0, n.z]).flat(), 3));
      const uu = (u1 - u0) / tile[0], vv = (y1 - y0) / tile[1];
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, uu, 0, uu, vv, 0, 0, uu, vv, 0, vv], 2));
      b.add(g, m);
    };
    // split the wall into vertical strips around the holes [u0, u1, y0, y1]
    const cuts = [0, L, ...holes.flatMap((h) => [h[0], h[1]])].sort((p, q) => p - q);
    for (let i = 0; i < cuts.length - 1; i++) {
      const u0 = cuts[i], u1 = cuts[i + 1], mid = (u0 + u1) / 2, h = holes.find((hh) => mid > hh[0] && mid < hh[1]);
      if (!h) { put(u0, u1, 0, 1.3, wain, [4, 2]); put(u0, u1, 1.3, 11, plaster, [4, 4]); continue; }
      put(u0, u1, 0, Math.min(1.3, h[2]), wain, [4, 2]); if (h[2] > 1.3) put(u0, u1, 1.3, h[2], plaster, [4, 4]); put(u0, u1, h[3], 11, plaster, [4, 4]);
    }
  };
  const winU = [-13.5, -4.5, 4.5, 13.5];
  wall(-20, -14, 20, -14, winU.map((x) => [x + 20 - 1.6, x + 20 + 1.6, 1.5, 8] as [number, number, number, number]));
  wall(20, 14, -20, 14, [[20 - 1.6, 20 + 1.6, 0, 4.2]]);
  wall(20, -14, 20, 14, [[18 - 1.0, 18 + 1.0, 0, 3.0]]);
  wall(-20, 14, -20, -14, []);
  b.add(boxGeo(V(-20, 1.25, -14), V(20, 1.38, -13.9)), dark); b.add(boxGeo(V(-20, 1.25, 13.9), V(20, 1.38, 14)), dark);
  b.add(boxGeo(V(-20, 1.25, -14), V(-19.9, 1.38, 14)), dark); b.add(boxGeo(V(19.9, 1.25, -14), V(20, 1.38, 14)), dark);
  b.add(boxGeo(V(-20, 10.3, -14), V(20, 11, -13.6)), stone); b.add(boxGeo(V(-20, 10.3, 13.6), V(20, 11, 14)), stone);
  b.add(boxGeo(V(-20, 10.3, -14), V(-19.6, 11, 14)), stone); b.add(boxGeo(V(19.6, 10.3, -14), V(20, 11, 14)), stone);
  // pilasters between the windows / along the walls
  for (const x of [-18, -9, 0, 9, 18]) for (const z of [-13.6, 13.6]) { b.add(boxGeo(V(x - 0.45, 0, z - 0.35), V(x + 0.45, 10.3, z + 0.35)), stone); b.add(boxGeo(V(x - 0.6, 9.9, z - 0.45), V(x + 0.6, 10.3, z + 0.45)), stone); }
  for (const z of [-9, -3, 3, 9]) for (const x of [-19.6, 19.6]) if (!(x > 0 && Math.abs(z - 3) < 1.2)) b.add(boxGeo(V(x - 0.35, 0, z - 0.45), V(x + 0.35, 10.3, z + 0.45)), stone);
  // ceiling: coffers + a skylight strip over the case
  const ceil = lam("cofferM", () => ({ map: asTex(ceilingTex(), 1, 1) }));
  const cg = new THREE.PlaneGeometry(40, 28).rotateX(Math.PI / 2).translate(0, 11, 0); const cuv = cg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getX(i) * 10, cuv.getY(i) * 7);
  b.add(cg, ceil);
  for (let x = -20; x <= 20; x += 4) b.add(boxGeo(V(x - 0.15, 10.55, -14), V(x + 0.15, 11, 14)), stone);
  for (let z = -14; z <= 14; z += 4) b.add(boxGeo(V(-20, 10.55, z - 0.15), V(20, 11, z + 0.15)), stone);
  // windows: frames + mullions + an outside view plane per window (emissive night sky, lightning)
  const viewMats = [0, 1, 2].map((k) => new THREE.MeshBasicMaterial({ map: windowView(k), fog: false }));
  const views: THREE.Mesh[] = [];
  for (const x of winU) {
    const fr = col("#e9e0cc");
    b.add(boxGeo(V(x - 1.75, 1.35, -14.05), V(x + 1.75, 1.5, -13.6)), fr);
    b.add(boxGeo(V(x - 1.75, 8, -14.05), V(x + 1.75, 8.25, -13.6)), fr);
    for (const s of [-1, 1]) b.add(boxGeo(V(x + s * 1.6 - 0.12, 1.5, -14.05), V(x + s * 1.6 + 0.12, 8, -13.7)), fr);
    b.add(boxGeo(V(x - 0.05, 1.5, -14.0), V(x + 0.05, 8, -13.8)), fr);
    for (const y of [3.6, 5.8]) b.add(boxGeo(V(x - 1.6, y - 0.04, -14.0), V(x + 1.6, y + 0.04, -13.8)), fr);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.7), viewMats[0]); v.position.set(x, 4.75, -14.3); v.layers.set(NOINK); group.add(v); views.push(v);
  }
  // god-rays from the windows onto the floor (additive, unlit)
  const shaft = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.2, 0.34), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const shafts: THREE.Mesh[] = [];
  for (const x of winU) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([x - 1.6, 8, -13.8, x + 1.6, 8, -13.8, x + 1.9, 0.02, -6.5, x - 1.6, 8, -13.8, x + 1.9, 0.02, -6.5, x - 1.3, 0.02, -6.5], 3));
    const m = new THREE.Mesh(g, shaft); m.layers.set(NOINK); group.add(m); shafts.push(m);
  }
  // south entrance doors, east research-room door (chained), guard desk, ladder + pendant lamp, cases, paintings
  const doorM = col("#5a3424");
  for (const s of [-1, 1]) b.add(boxGeo(V(s * 0.02, 0, 13.92), V(s * 1.55, 4.1, 14.0)), doorM);
  b.add(boxGeo(V(-1.8, 4.1, 13.8), V(1.8, 4.5, 14)), stone);
  const steel = phong("#5d6470", "#b8c0cc", 40);
  b.add(boxGeo(V(19.88, 0, 17), V(19.96, 2.95, 19)), steel);
  for (const yy of [0.6, 1.5, 2.4]) b.add(boxGeo(V(19.8, yy - 0.05, 17.05), V(19.88, yy + 0.05, 18.95)), col("#3c4150"));
  b.add(boxGeo(V(-9.2, 0, 9.4), V(-6.8, 0.95, 10.4)), col("#6e4a30")); b.add(boxGeo(V(-9.3, 0.95, 9.3), V(-6.7, 1.02, 10.5)), col("#8a5a3a"));
  b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 10).translate(-7.3, 1.17, 9.7), col("#c2453a"));
  b.add(boxGeo(V(-8.6, 1.02, 9.6), V(-8.1, 1.25, 9.9)), col("#2a2d36"));
  const lampDesk = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), glow("deskLamp", "#ffd68a", 2.6)); lampDesk.position.set(-8.8, 1.45, 9.9); group.add(lampDesk);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6).translate(-8.8, 1.2, 9.9), phong("#b58a3a"));
  // stepladder under the pendant lamp Rian fixes (west alcove)
  const lad = col("#c9a24e");
  for (const [x0, z0, x1, z1] of [[-14.4, 8.2, -14.2, 9], [-13.6, 8.2, -13.8, 9], [-14.4, 9.9, -14.2, 9.1], [-13.6, 9.9, -13.8, 9.1]] as const) tub(b, lad, V(x0, 0, z0), V(x1, 2.4, z1), 0.04);
  for (let k = 1; k <= 4; k++) b.add(boxGeo(V(-14.35, k * 0.5, 8.2 + k * 0.17), V(-13.65, k * 0.5 + 0.05, 8.45 + k * 0.17)), lad);
  b.add(new THREE.CylinderGeometry(0.015, 0.015, 6.2, 6).translate(-14, 7.9, 9.0), col("#2a2d36"));
  // a second stepladder beside the case (Darto covers the lid vent during the leak), shown with st.ladder
  const ladder2 = new THREE.Group(); group.add(ladder2); const l2 = new Batch();
  for (const [x0, z0, x1, z1] of [[-1.06, 2.2, -0.96, 2.9], [-0.26, 2.2, -0.36, 2.9], [-1.06, 3.6, -0.96, 2.95], [-0.26, 3.6, -0.36, 2.95]] as const) tub(l2, lad, V(x0, 0, z0), V(x1, 2.0, z1), 0.035);
  for (let k = 1; k <= 3; k++) l2.add(boxGeo(V(-1.02, k * 0.5, 2.2 + k * 0.17), V(-0.3, k * 0.5 + 0.05, 2.45 + k * 0.17)), lad);
  l2.build(ladder2); ladder2.visible = false;
  b.add(new THREE.ConeGeometry(0.45, 0.35, 16, 1, true).translate(-14, 4.7, 9.0), phong("#2f5f4a", "#9fd0b0", 30));
  const pend = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), glow("pendant", "#ffe0a0", 2.6)); pend.position.set(-14, 4.52, 9.0); group.add(pend);
  // display cases on the west wall + paintings
  for (const z of [-8, 0, 8]) {
    b.add(boxGeo(V(-19.4, 0, z - 1.6), V(-17.8, 0.9, z + 1.6)), col("#5a3424"));
    b.add(boxGeo(V(-19.0, 0.9, z - 0.4), V(-18.4, 1.35, z + 0.3)), phong("#b58a3a"));
    b.add(new THREE.TorusGeometry(0.22, 0.05, 8, 18).translate(-18.7, 1.55, z + 0.6), phong("#8d949c"));
  }
  for (const [x, z, ry, k] of [[-19.85, -6, Math.PI / 2, 0], [-19.85, 6, Math.PI / 2, 1], [-4.5, 13.85, Math.PI, 3], [4.5, 13.85, Math.PI, 2], [19.85, -6, -Math.PI / 2, 1]] as const) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), lam("paint" + k, () => ({ map: paintingTex(k) }))); p.position.set(x, 4.2, z); p.rotation.y = ry; group.add(p);
  }
  // potted palms by the entrance
  for (const x of [-3.2, 3.2]) { b.add(new THREE.CylinderGeometry(0.4, 0.3, 0.7, 14).translate(x, 0.35, 12.8), col("#8a4a32")); addVeg(b, "bush", x, 0.6, 12.8, 1.6, x * 77, 0); }
  // ---- pedestal + case frame + controller ----
  const wood = col("#4a2c20"), brass = phong("#b58a3a", "#ffe2a0", 70);
  b.add(boxGeo(V(-3.3, 0, -2.3), V(3.3, 0.86, 2.3)), wood);
  b.add(boxGeo(V(-3.36, 0.82, -2.36), V(3.36, 0.9, 2.36)), brass); b.add(boxGeo(V(-3.36, 0, -2.36), V(3.36, 0.1, 2.36)), brass);
  for (const [x, z] of [[-3, -2], [3, -2], [3, 2], [-3, 2]]) b.add(boxGeo(V(x - 0.03, 0.9, z - 0.03), V(x + 0.03, 2.9, z + 0.03)), brass);
  for (const y of [0.9, 2.9]) { b.add(boxGeo(V(-3.03, y - 0.03, -2.03), V(3.03, y + 0.03, -1.97)), brass); b.add(boxGeo(V(-3.03, y - 0.03, 1.97), V(3.03, y + 0.03, 2.03)), brass);
    b.add(boxGeo(V(-3.03, y - 0.03, -2.03), V(-2.97, y + 0.03, 2.03)), brass); b.add(boxGeo(V(2.97, y - 0.03, -2.03), V(3.03, y + 0.03, 2.03)), brass); }
  b.add(new THREE.TorusGeometry(0.16, 0.02, 8, 24).rotateX(Math.PI / 2).translate(-0.66, 2.9, 0), brass); // lid vent (the drop comes through here)
  // controller on the pedestal's east face
  b.add(boxGeo(V(3.3, 0.15, -0.9), V(3.42, 0.8, 0.9)), col("#2a2d36"));
  const keyPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 28).rotateZ(Math.PI / 2), brass); keyPlate.position.set(3.44, 0.55, -0.45); group.add(keyPlate);
  const keyGlow = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 28).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.4, 2.8), fog: false })); keyGlow.position.set(3.47, 0.55, -0.45); group.add(keyGlow);
  const handle = new THREE.Group(); handle.position.set(3.45, 0.5, 0.45); group.add(handle);
  handle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8).rotateZ(Math.PI / 2).translate(0.17, 0, 0), brass));
  handle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8).rotateX(Math.PI / 2).translate(0.35, 0, 0), col("#c2453a")));
  const cdCv = document.createElement("canvas"); cdCv.width = 512; cdCv.height = 256; const cdTex = new THREE.CanvasTexture(cdCv); cdTex.colorSpace = THREE.SRGBColorSpace;
  const cd = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: cdTex, color: new THREE.Color(1.6, 1.6, 1.6), fog: false })); cd.position.set(3.43, 0.72, 0); cd.rotation.y = Math.PI / 2; group.add(cd);
  const lamps: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 0.4, 0.3), fog: false })); l.position.set(3.43, 0.3, -0.6 + i * 0.4); group.add(l); lamps.push(l); }
  // stanchions + velvet rope
  const ropeM = col("#8a1f2a");
  const posts: [number, number][] = [[-4.6, -3.6], [0, -3.6], [4.6, -3.6], [4.6, 3.6], [0, 3.6], [-4.6, 3.6]];
  for (const [x, z] of posts) { b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 10).translate(x, 0.475, z), brass); b.add(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 14).translate(x, 0.025, z), brass); b.add(new THREE.SphereGeometry(0.06, 10, 8).translate(x, 0.98, z), brass); }
  for (let i = 0; i < posts.length; i++) { const [x0, z0] = posts[i], [x1, z1] = posts[(i + 1) % posts.length]; if (Math.abs(x0 - x1) > 5 && i === 2) continue;
    const pts: THREE.Vector3[] = []; for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push(V(x0 + (x1 - x0) * u, 0.9 - 0.22 * 4 * u * (1 - u), z0 + (z1 - z0) * u)); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.025, 6, false), ropeM); }
  // warm wall sconces (south + west walls) with soft pools on the wall and floor
  const pools: THREE.Mesh[] = [];
  const poolM = new THREE.MeshBasicMaterial({ map: softDisc(), color: new THREE.Color(0.55, 0.36, 0.16), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const sconce = (x: number, z: number, ry: number) => {
    const m = M4(x, 0, z, ry);
    b.add(boxGeo(V(-0.12, 3.0, -0.04), V(0.12, 3.35, 0.08)), brass, m);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), glow("sconce", "#ffd08a", 3.0)); bulb.position.set(0, 3.45, 0.14).applyMatrix4(m); group.add(bulb);
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), poolM); wp.position.set(0, 3.3, 0.02).applyMatrix4(m); wp.rotation.y = ry; wp.layers.set(NOINK); group.add(wp); pools.push(wp);
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), poolM); fp.rotation.x = -Math.PI / 2; fp.position.set(0, 0.03, 1.6).applyMatrix4(m); fp.layers.set(NOINK); group.add(fp); pools.push(fp);
  };
  for (const x of [-13.5, -4.5, 4.5, 13.5]) sconce(x, 13.6, Math.PI);
  for (const z of [-6, 6]) sconce(-19.6, z, Math.PI / 2);
  for (const z of [-6]) sconce(19.6, z, -Math.PI / 2);
  for (const [x, z] of [[-10, 0], [10, 0], [0, 0]]) { const fp = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), poolM); fp.rotation.x = -Math.PI / 2; fp.position.set(x, 0.03, z); fp.layers.set(NOINK); group.add(fp); pools.push(fp); }
  b.build(group);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = true; o.receiveShadow = true; } });
  const chs = [chandelier(group, -10, 8.2, 0), chandelier(group, 10, 8.2, 0), chandelier(group, 0, 8.6, 0, 1.15)];
  // wall clock over the entrance (st.clock = minutes past 9 pm), hands rotate about the face normal (-z)
  const clockG = new THREE.Group(); clockG.position.set(0, 6.4, 13.8); clockG.rotation.y = Math.PI; group.add(clockG);
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.05, 48), lam("hallClock", () => ({ map: ctex("hallClockFace", 512, 512, (g) => {
    g.fillStyle = "#f4ecd8"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.strokeStyle = "#3a2a20"; g.lineWidth = 14; g.stroke();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, r0 = i % 5 ? 214 : 190; g.lineWidth = i % 5 ? 4 : 12; g.beginPath(); g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); g.lineTo(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232); g.stroke(); }
  }) })));
  clockG.add(face);
  clockG.add(new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.08, 10, 48), brass));
  const hand = (len: number, w: number) => { const h = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.03).translate(0, len / 2 - 0.08, 0.04), col("#241726")); h.add(m); clockG.add(h); return h; };
  const hourH = hand(0.55, 0.07), minH = hand(0.85, 0.045);
  // ---- the glass case: 5 panes on the NOINK layer (no depth write: the city's ink and DOF see through) ----
  const glassU = { flash: { value: 0 }, crack: { value: 0 }, glowAmt: { value: 0 } };
  const glassM = new THREE.ShaderMaterial({ uniforms: glassU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec3 vW; varying vec3 vN; varying vec2 vU; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float flash; uniform float crack; uniform float glowAmt; varying vec3 vW; varying vec3 vN; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main(){
        vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), V)), 3.0);
        float streak = smoothstep(0.985, 1.0, sin((vU.x * 3.0 + vU.y * 1.2) * 9.0)) * 0.5 + smoothstep(0.99, 1.0, sin((vU.x * 2.1 - vU.y * 0.7) * 13.0)) * 0.35;
        vec3 c = vec3(0.55, 0.68, 0.9) * (0.05 + 0.35 * f + 0.25 * streak) + vec3(0.7, 0.8, 1.0) * flash * (0.3 + f);
        float a = 0.06 + 0.32 * f + 0.18 * streak + 0.25 * flash;
        // cracks: radial lines from a few impact points, growing with crack
        float cr = 0.0;
        for (int i = 0; i < 3; i++) { vec2 c0 = vec2(0.3 + 0.2 * float(i), 0.35 + 0.15 * float(i)); vec2 d = vU - c0; float ang = atan(d.y, d.x); float r = length(d);
          float ray = 1.0 - smoothstep(0.0, 0.035, abs(fract(ang * 1.4 + h(c0) * 7.0 + r * 0.6) - 0.5) * r * 3.0);
          cr += ray * step(r, crack * (0.25 + 0.12 * float(i))) * step(0.004, r); }
        c = mix(c, vec3(1.4, 1.5, 1.7), clamp(cr, 0.0, 1.0)); a = max(a, clamp(cr, 0.0, 1.0) * 0.9);
        c += vec3(0.9, 1.0, 1.3) * glowAmt; a = max(a, glowAmt * 0.8);
        gl_FragColor = vec4(c, a); }` });
  const box = new THREE.Group(); group.add(box);
  const pane = (w2: number, h2: number, p: THREE.Vector3, ry: number, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w2, h2), glassM); m.position.copy(p); m.rotation.set(rx, ry, 0); m.layers.set(NOINK); m.renderOrder = 4; box.add(m); };
  pane(6, 2, V(0, 1.9, 2), 0); pane(6, 2, V(0, 1.9, -2), Math.PI); pane(4, 2, V(3, 1.9, 0), Math.PI / 2); pane(4, 2, V(-3, 1.9, 0), -Math.PI / 2); pane(6, 4, V(0, 2.9, 0), 0, -Math.PI / 2);
  // case light: a soft upward glow from the city inside (unlit sprite)
  const caseGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(0.9, 0.75, 0.55), transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  caseGlow.position.set(0, 1.6, 0); caseGlow.scale.set(9, 4, 1); caseGlow.layers.set(NOINK); group.add(caseGlow);
  let lastCd = -1;
  const set: FilmSet = {
    group, shadowScale: 1,
    arrange(shot: Shot) {
      const city = w.set("city");
      const inside = shot.set === "mini"; // the additive light pools / shafts are meaningless (and leak) at 60:1
      pools.forEach((p) => (p.visible = !inside)); shafts.forEach((p) => (p.visible = !inside));
      city.group.visible = shot.set === "hall" || shot.set === "mini";
      if (shot.set === "hall") { group.scale.setScalar(1); group.position.set(0, 0, 0); city.group.scale.setScalar(1 / MINI); city.group.position.set(0, BOX.y0 + 0.004, 0); } // 4 mm over the brass top (no z-fight)
    },
    update(shot: Shot, t: number, st: Record<string, number>, cam: THREE.PerspectiveCamera) {
      const fl = flashAt(shot.flashes, t);
      views.forEach((v) => { v.material = viewMats[st.outside ?? 0]; (v.material as THREE.MeshBasicMaterial).color.setScalar(0.9 + 2.4 * fl); });
      (shaft.color as THREE.Color).setRGB(0.12 + 0.5 * fl, 0.15 + 0.55 * fl, 0.26 + 0.7 * fl);
      glassU.flash.value = fl * 0.6; glassU.crack.value = st.crack ?? 0; glassU.glowAmt.value = st.boxGlow ?? 0;
      keyGlow.visible = (st.key ?? 0) > 0; (keyGlow.material as THREE.MeshBasicMaterial).color.setRGB(0.5 * (st.key ?? 0), 2.4 * (st.key ?? 0), 2.8 * (st.key ?? 0));
      handle.rotation.x = (st.handle ?? 0) * 1.2;
      const cdv = st.countdown ?? -1; cd.visible = cdv >= 0;
      if (cdv >= 0 && Math.floor(cdv) !== lastCd) { lastCd = Math.floor(cdv); drawCountdown(cdCv.getContext("2d")!, cdv); cdTex.needsUpdate = true; }
      lamps.forEach((l, i) => (l.material as THREE.MeshBasicMaterial).color.setRGB(st.alarm ? (Math.floor(t * 6 + i) % 2 ? 2.4 : 0.2) : 0.3, 0.25, 0.2));
      ladder2.visible = (st.ladder ?? 0) > 0;
      const mins = st.clock ?? 32; minH.rotation.z = -(mins / 60) * Math.PI * 2; hourH.rotation.z = -((9 + mins / 60) / 12) * Math.PI * 2;
      const chOn = st.chand ?? 1;
      chs.forEach((c) => (c.visible = chOn > 0));
      caseGlow.material.opacity = (st.caseGlow ?? 0.25);
      const city = w.set("city");
      if (city.group.visible) city.update?.(shot, t, st, cam);
      void hash;
    },
  };
  return set;
};

/** inside the case: the city at 1:1, the museum at 60:1 around it (the case floor at city y = 0) */
SETS.mini = (w: FilmWorld): FilmSet => {
  const group = new THREE.Group(); group.name = "mini";
  return {
    group, inkScale: 1,
    arrange(shot: Shot) {
      const hall = w.set("hall"), city = w.set("city");
      hall.group.visible = !((shot.st?.dbgNoHall ?? 0) as number); city.group.visible = true;
      hall.group.scale.setScalar(MINI); hall.group.position.set(0, -BOX.y0 * MINI - 0.5, 0); // case floor just under the road (no z-fight)
      city.group.scale.setScalar(1); city.group.position.set(0, 0, 0);
      void shot;
    },
    update(shot: Shot, t: number, st: Record<string, number>, cam: THREE.PerspectiveCamera) { w.set("hall").update?.(shot, t, st, cam); },
  };
};
export const _m4 = M4;
