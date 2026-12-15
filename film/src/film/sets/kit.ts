// Small procedural props shared by the sets: cars, bus, street lamps, traffic lights, poles + wires, benches, signs.
// Everything goes through the engine's two-tone Lambert (lam) so it takes the world ink, light and grade.
import * as THREE from "three";
import { Batch, lam, boxGeo, V } from "../../engine/build";
import { twoTone } from "../../engine/shade";
import { NOINK } from "../../engine/ink";

/** emissive materials that switch on at night (intensity set per shot by the sets) */
export const GLOW: { m: THREE.MeshBasicMaterial; base: THREE.Color }[] = [];
export const glow = (key: string, col: string, k = 2.2) => {
  const c = new THREE.Color(col).multiplyScalar(k);
  const m = new THREE.MeshBasicMaterial({ color: c.clone(), fog: false });
  m.name = key; GLOW.push({ m, base: c });
  return m;
};
export const setGlow = (on: number) => { for (const g of GLOW) g.m.color.copy(g.base).multiplyScalar(0.12 + 0.88 * on); };
const MATS = new Map<string, THREE.Material>();
export const col = (c: string, liftK = 1) => {
  let m = MATS.get(c + liftK);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ color: c }), liftK); MATS.set(c + liftK, m); }
  return m;
};
export const phong = (c: string, spec = "#9aa0aa", sh = 50) => {
  let m = MATS.get("ph" + c);
  if (!m) { m = twoTone(new THREE.MeshPhongMaterial({ color: c, specular: spec, shininess: sh }), 0.2); MATS.set("ph" + c, m); }
  return m;
};
const glassMat = () => phong("#33456e", "#c8d6ff", 80);
const tireMat = () => col("#1d1c22");
const M4 = (x: number, y: number, z: number, ry = 0, s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(...s));
const RB = (w: number, h: number, d: number, r: number) => { // rounded box (soft cartoon bodies)
  const g = new THREE.BoxGeometry(w, h, d, 6, 4, 6), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    q.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
    const e = v.clone().sub(q); if (e.lengthSq() > 1e-8) { e.setLength(r); p.setXYZ(i, q.x + e.x, q.y + e.y, q.z + e.z); }
  }
  g.computeVertexNormals(); return g;
};
/** cartoon car along +x, wheels on y = 0. kind 0 sedan, 1 hatch, 2 van, 3 taxi, 4 classic 70s beetle, 5 classic sedan */
export const car = (color: string, kind = 0) => {
  const g = new THREE.Group(), body = col(color), glass = glassMat();
  const classic = kind >= 4;
  const L = kind === 2 ? 4.8 : kind === 4 ? 4.0 : 4.3, Wd = 1.8, h = kind === 2 ? 1.0 : 0.62;
  const b = new THREE.Mesh(RB(L, h, Wd, 0.22), body); b.position.y = 0.32 + h / 2; g.add(b);
  const cw = kind === 2 ? L * 0.62 : kind === 4 ? L * 0.55 : L * 0.5, ch = kind === 2 ? 0.75 : kind === 4 ? 0.62 : 0.56;
  const cab = new THREE.Mesh(RB(cw, ch, Wd * 0.92, kind === 4 ? 0.28 : 0.16), body); cab.position.set(kind === 2 ? -0.35 : -0.1, 0.32 + h + ch / 2 - 0.04, 0); g.add(cab);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.86, ch * 0.62), glass); w.position.set(cab.position.x, cab.position.y + 0.02, s * Wd * 0.465); w.rotation.y = s < 0 ? Math.PI : 0; g.add(w); }
  const fw = new THREE.Mesh(new THREE.PlaneGeometry(Wd * 0.8, ch * 0.6), glass); fw.position.set(cab.position.x + cw / 2 + 0.005, cab.position.y + 0.02, 0); fw.rotation.y = Math.PI / 2; g.add(fw);
  for (const [x, z] of [[L * 0.32, Wd / 2 - 0.05], [-L * 0.32, Wd / 2 - 0.05], [L * 0.32, -Wd / 2 + 0.05], [-L * 0.32, -Wd / 2 + 0.05]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16).rotateX(Math.PI / 2), tireMat()); w.position.set(x, 0.34, z); g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 12).rotateX(Math.PI / 2), col(classic ? "#d9dde2" : "#9aa0a8")); hub.position.copy(w.position); g.add(hub);
  }
  const hl = glow("headlight", "#fff1c8", 2.6), tl = glow("taillight", "#ff4a3a", 2.2);
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(classic ? new THREE.CircleGeometry(0.12, 14) : new THREE.PlaneGeometry(0.3, 0.14), hl); a.position.set(L / 2 + 0.01, 0.62, s * 0.6); a.rotation.y = Math.PI / 2; g.add(a);
    const c2 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.14), tl); c2.position.set(-L / 2 - 0.01, 0.64, s * 0.62); c2.rotation.y = -Math.PI / 2; g.add(c2);
  }
  if (classic) { const bump = col("#d9dde2"); for (const s of [-1, 1]) { const bb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, Wd * 0.95), bump); bb.position.set(s * (L / 2 + 0.02), 0.42, 0); g.add(bb); } }
  if (kind === 3) { const sign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.2), glow("taxi", "#ffe28a", 1.6)); sign.position.set(-0.1, cab.position.y + ch / 2 + 0.08, 0); g.add(sign); }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return g;
};
/** city bus along +x (12 m), blue livery, open interior (floor, seats, poles, ceiling lights), windows are real glass */
export const bus = (livery = "#2f6fc7") => {
  const g = new THREE.Group(), L = 11.6, Wd = 2.5, H = 3.0;
  const shell = col(livery), white = col("#eef1f4"), dark = col("#2a2d36"), seat = col("#c2453a"), floor = col("#5a5f6a");
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(L, 0.2, Wd), floor, 0, 0.55, 0);
  // lower body sides + front/back, upper window band left open (glass planes), roof
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(L, 0.95, 0.08), shell, 0, 0.97, s * (Wd / 2 - 0.04));
    add(new THREE.BoxGeometry(L, 0.18, 0.09), white, 0, 1.5, s * (Wd / 2 - 0.04));
    add(new THREE.BoxGeometry(L, 0.42, 0.08), shell, 0, H - 0.21, s * (Wd / 2 - 0.04));
    for (let x = -L / 2 + 0.06; x <= L / 2; x += 1.45) add(new THREE.BoxGeometry(0.12, 1.0, 0.1), dark, x, 2.08, s * (Wd / 2 - 0.04));
  }
  add(new THREE.BoxGeometry(0.1, 1.5, Wd), shell, -L / 2, 1.25, 0);
  add(new THREE.BoxGeometry(0.1, 0.5, Wd), shell, L / 2, 0.8, 0);
  add(new THREE.BoxGeometry(L + 0.1, 0.12, Wd + 0.06), white, 0, H, 0);
  add(new THREE.BoxGeometry(L - 0.4, 0.3, 1.2), white, -0.4, H + 0.18, 0);
  // wheels
  for (const [x, z] of [[L * 0.32, 1.15], [-L * 0.3, 1.15], [L * 0.32, -1.15], [-L * 0.3, -1.15]]) {
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 18).rotateX(Math.PI / 2), tireMat(), x, 0.5, z);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 12).rotateX(Math.PI / 2), col("#9aa0a8"), x, 0.5, z);
  }
  // seats: rows on both sides, facing +x
  for (let x = -L / 2 + 1.2; x < L / 2 - 2.2; x += 1.0) for (const z of [-0.78, 0.78]) {
    add(new THREE.BoxGeometry(0.5, 0.12, 0.85), seat, x, 1.08, z);
    add(new THREE.BoxGeometry(0.12, 0.62, 0.85), seat, x - 0.25, 1.4, z);
  }
  // poles + ceiling light strips
  const pole = phong("#c9cdd4", "#ffffff", 80);
  for (let x = -L / 2 + 1.7; x < L / 2 - 1; x += 2.0) for (const z of [-0.32, 0.32]) add(new THREE.CylinderGeometry(0.025, 0.025, 2.35, 8), pole, x, 1.82, z);
  add(new THREE.CylinderGeometry(0.02, 0.02, L - 1, 8).rotateZ(Math.PI / 2), pole, 0, 2.65, 0.42);
  add(new THREE.CylinderGeometry(0.02, 0.02, L - 1, 8).rotateZ(Math.PI / 2), pole, 0, 2.65, -0.42);
  for (const z of [-0.55, 0.55]) add(new THREE.BoxGeometry(L - 1.2, 0.04, 0.16), glow("busLight", "#eaf4ff", 1.5), 0, H - 0.08, z);
  // windscreen frame + driver area + front lights + destination board (blank lit band)
  add(new THREE.BoxGeometry(0.1, 0.25, Wd), dark, L / 2, H - 0.12, 0);
  add(new THREE.BoxGeometry(0.06, 0.22, Wd * 0.7), glow("destBoard", "#ffb347", 1.8), L / 2 + 0.03, H - 0.32, 0);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.14, 0.34), glow("busHead", "#fff1c8", 2.6), L / 2 + 0.03, 0.75, s * 0.9);
  // glass: windows (sides + front) on the NOINK layer so their faces never hide the ink behind them
  const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.68, 0.9), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: true });
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.2, 1.0), gm); w.position.set(0, 2.08, s * (Wd / 2 - 0.02)); w.layers.set(NOINK); g.add(w); }
  const fw = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 0.1, 1.85), gm); fw.position.set(L / 2 + 0.02, 1.85, 0); fw.rotation.y = Math.PI / 2; fw.layers.set(NOINK); g.add(fw);
  return g;
};
/** street lamp: pole + arm + glowing head (+ an unlit warm pool decal is added by the set) */
export const lamp = (b: Batch, x: number, z: number, yaw: number, h = 7, y = 0) => {
  const pole = col("#3c4150"), m = M4(x, y, z, yaw);
  b.add(new THREE.CylinderGeometry(0.09, 0.13, h, 10).translate(0, h / 2, 0), pole, m);
  b.add(new THREE.BoxGeometry(1.6, 0.1, 0.1).translate(0.75, h - 0.1, 0), pole, m);
  b.add(new THREE.BoxGeometry(0.6, 0.14, 0.32).translate(1.45, h - 0.2, 0), col("#2b2f3a"), m);
  b.add(new THREE.BoxGeometry(0.5, 0.04, 0.24).translate(1.45, h - 0.29, 0), glow("lampHead", "#ffd68a", 3.2), m);
};
export const trafficLight = (g: THREE.Group, x: number, z: number, yaw: number) => {
  const o = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = yaw;
  const pole = col("#3c4150");
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.2, 10).translate(0, 2.6, 0), pole); o.add(p);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.12).translate(2.1, 5.0, 0), pole); o.add(arm);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 0.4).translate(4.0, 4.4, 0), col("#262a33")); o.add(box);
  const lights: THREE.Mesh[] = [];
  ["#ff3b30", "#ffcc33", "#34e07a"].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(c), fog: false }));
    m.position.set(4.0, 4.8 - i * 0.4, 0.205); o.add(m); lights.push(m);
    const vis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.16), pole); vis.position.set(4.0, 4.95 - i * 0.4, 0.27); o.add(vis);
  });
  o.traverse((c) => { c.castShadow = true; });
  g.add(o);
  /** state 0 red, 1 yellow, 2 green */
  return (state: number, night: number) => lights.forEach((m, i) => {
    const on = i === (state === 2 ? 2 : state === 1 ? 1 : 0);
    (m.material as THREE.MeshBasicMaterial).color.set(["#ff3b30", "#ffcc33", "#34e07a"][i]).multiplyScalar(on ? 2.4 + 1.2 * night : 0.12);
  });
};
export const bench = (b: Batch, x: number, z: number, yaw: number) => {
  const m = M4(x, 0, z, yaw), wood = col("#a8724a"), iron = col("#3c4150");
  b.add(new THREE.BoxGeometry(1.8, 0.08, 0.45).translate(0, 0.45, 0), wood, m);
  b.add(new THREE.BoxGeometry(1.8, 0.4, 0.06).translate(0, 0.75, -0.2), wood, m);
  for (const s of [-0.8, 0.8]) b.add(new THREE.BoxGeometry(0.06, 0.45, 0.4).translate(s, 0.22, 0), iron, m);
};
/** utility pole with a transformer box; wires are added by the caller as sagging strands between poles */
export const pole = (b: Batch, x: number, z: number, h = 9) => {
  const m = M4(x, 0, z), c = col("#7d7a78");
  b.add(new THREE.CylinderGeometry(0.12, 0.17, h, 10).translate(0, h / 2, 0), c, m);
  b.add(new THREE.BoxGeometry(1.8, 0.12, 0.12).translate(0, h - 0.6, 0), c, m);
  if ((Math.abs(x * 7 + z * 3) | 0) % 3 === 0) b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 10).translate(0.45, h - 1.8, 0), col("#8d949c"), m);
};
export const wire = (b: Batch, a: THREE.Vector3, c: THREE.Vector3, sag = 0.6, th = 0.025) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(a.clone().lerp(c, u).add(V(0, -sag * 4 * u * (1 - u), 0))); }
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, th, 4, false), col("#1d1c22"));
};
export { boxGeo, M4, RB };
