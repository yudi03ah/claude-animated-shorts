// The modern city (the one that ends up in the glass box). City coordinates: metres, intersection at the origin,
// east = +x. Box limits (the miniature is 1:60 inside a 6 x 4 x 2 m case): x -178..178, z -118..118, roofs < 110 m.
// N-S streets x = -120 -60 0 60 120, E-W streets z = -60 0 60; canal x 134..146 with the main-street bridge; gate
// plaza x 150..178 with the evacuation gate at (166, 0, 0). Blocks are separate groups so they can shift (puzzle),
// sink in the flood and dissolve in the return wave.
import * as THREE from "three";
import { Batch, lam, boxGeo, V, addVeg, inTheWay, setSight, Ray } from "../../engine/build";
import { rng } from "../../engine/paint";
import { NOINK } from "../../engine/ink";
import { SETS } from "./index";
import { asphaltTex, laneTex, zebraTex, paverTex, curbTex, rukoTex, officeTex, aptTex, roofTopTex, concreteTex, asTex } from "./citypaint";
import { car, bus, lamp, trafficLight, bench, pole, wire, col, glow, setGlow, M4, phong } from "./kit";
import { hash, Shot, clamp01, smooth } from "../core";
import { SHOTS } from "../shots";
import { waterMat } from "./water";

export const SX = [-120, -60, 0, 60, 120], SXW = [12, 12, 14, 12, 12], SZ = [-60, 0, 60], SZW = [12, 16, 12];
export const GATE = new THREE.Vector3(166, 0, 0);
const NIGHT = new Set(["storm", "night", "mini", "museum", "tower", "alarm", "lab"]);
type Facade = { m: THREE.MeshLambertMaterial };
const facades = new Map<string, THREE.MeshLambertMaterial>();
export const facadeMat = (kind: "ruko" | "office" | "apt", v: number, wm = 8, hm = 15) => {
  const key = `${kind}${v}_${wm}_${hm}`;
  let m = facades.get(key);
  if (!m) {
    const map = kind === "ruko" ? rukoTex(v, wm, hm, false) : kind === "office" ? officeTex(v, false) : aptTex(v, false);
    const em = kind === "ruko" ? rukoTex(v, wm, hm, true) : kind === "office" ? officeTex(v, true) : aptTex(v, true);
    m = lam("fac" + key, () => ({ map, emissiveMap: em, emissive: new THREE.Color(1.5, 1.32, 1.05), emissiveIntensity: 0 }));
    facades.set(key, m);
  }
  return m;
};
export const cityRays = (pred: (s: Shot) => boolean, toCity: (p: THREE.Vector3) => THREE.Vector3 = (p) => p): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) if (pred(s)) for (let t = s.t0; t < s.t1; t += 0.25) {
    const c = s.cam(t), o = toCity(V(...c.pos)), look = toCity(V(...c.look)), fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw), ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (16 / 9);
    for (const [sx, sy] of [[0, 0], [-0.55, 0], [0.55, 0], [0, 0.5], [0, -0.4]]) out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

let OX = 0, OZ = 0; // world offset of the block being built (building() works in block-local coordinates)
type Block = { g: THREE.Group; c: THREE.Vector3; off: [number, number, number, number]; h: number };
const quadUp = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** building box with a facade texture wrapped round it (u per facade width), flat roof with parapet + roof clutter */
const building = (b: Batch, x0: number, x1: number, z0: number, z1: number, h: number, fm: THREE.Material, r: () => number, sideM?: THREE.Material, tile = 0) => {
  const w = x1 - x0, d = z1 - z0;
  if (inTheWay(x0 + OX - 0.5, x1 + OX + 0.5, 0, h + 1, z0 + OZ - 0.5, z1 + OZ + 0.5)) return;
  const faces: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, number][] = [
    [V(x0, 0, z1), V(x1, 0, z1), V(x1, h, z1), V(x0, h, z1), w], [V(x1, 0, z0), V(x0, 0, z0), V(x0, h, z0), V(x1, h, z0), w],
    [V(x0, 0, z0), V(x0, 0, z1), V(x0, h, z1), V(x0, h, z0), d], [V(x1, 0, z1), V(x1, 0, z0), V(x1, h, z0), V(x1, h, z1), d],
  ];
  for (const [a, bb, c, dd, len] of faces) {
    const g = new THREE.BufferGeometry(), n = new THREE.Vector3().subVectors(bb, a).cross(new THREE.Vector3().subVectors(dd, a)).normalize();
    g.setAttribute("position", new THREE.Float32BufferAttribute([a, bb, c, a, c, dd].flatMap((v) => [v.x, v.y, v.z]), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([n.x, n.y, n.z]).flat(), 3));
    const side = sideM && Math.abs(n.x) > 0.5 && w < d, tl = side || tile ? 16 : 0;
    const u1 = tl ? Math.max(1, Math.round(len / tl)) : 1, v1 = tl ? h / 32 : 1;
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u1, 0, u1, v1, 0, 0, u1, v1, 0, v1], 2));
    b.add(g, side ? sideM! : fm);
  }
  const roof = lam("roofTopM", () => ({ map: roofTopTex() }));
  b.add(quadUp(x0, x1, z0, z1, h, w / 6, d / 6), roof);
  const par = col("#d8d2c6");
  for (const [a0, a1, c0, c1] of [[x0, x1, z1 - 0.25, z1], [x0, x1, z0, z0 + 0.25], [x0, x0 + 0.25, z0, z1], [x1 - 0.25, x1, z0, z1]]) b.add(boxGeo(V(a0, h, c0), V(a1, h + 0.7, c1)), par);
  if (w > 5 && r() < 0.7) { // water tank / AC boxes
    const tx = x0 + w * (0.25 + 0.5 * r()), tz = z0 + d * (0.3 + 0.4 * r());
    if (r() < 0.5) { b.add(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 14).translate(tx, h + 1.6, tz), col("#3f7fc2")); b.add(boxGeo(V(tx - 1, h, tz - 1), V(tx + 1, h + 0.8, tz + 1)), col("#8d949c")); }
    else for (let k = 0; k < 3; k++) b.add(boxGeo(V(tx + k * 1.3, h, tz), V(tx + k * 1.3 + 1, h + 0.8, tz + 0.7)), col("#c9ccd2"));
  }
};

SETS.city = () => {
  const group = new THREE.Group(); group.name = "city";
  const r = rng(4242);
  // sight lines: every full-scale city shot (the miniature views look from outside the box and need no culling)
  setSight(cityRays((s) => (s.set === "city" || s.set === "mini") && s.cull !== false));
  // ---- ground: asphalt everywhere, lane decals, zebras ----
  const gb = new Batch();
  const asp = lam("asphaltM", () => ({ map: asTex(asphaltTex(), 1, 1) }));
  gb.add(quadUp(-178, 178, -118, 118, 0, 356 / 8, 236 / 8), asp);
  const decal = (key: string, tex: THREE.Texture) => { const m = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.name = key; return m; };
  const centerM = decal("laneC", laneTex("center")), edgeM = decal("laneE", laneTex("edge")), zebM = decal("zebra", zebraTex());
  for (const m of [centerM, edgeM, zebM]) { (m.map as THREE.Texture).wrapT = THREE.RepeatWrapping; }
  const decals = new THREE.Group(); decals.layers.set(NOINK);
  const strip = (m: THREE.Material, cx: number, cz: number, w: number, len: number, alongX: boolean) => {
    const g = new THREE.PlaneGeometry(w, len, 1, 1); g.rotateX(-Math.PI / 2); if (alongX) g.rotateY(Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (len / 64));
    const o = new THREE.Mesh(g, m); o.position.set(cx, 0.012, cz); o.receiveShadow = true; o.layers.set(NOINK); decals.add(o);
  };
  SZ.forEach((z, i) => { strip(centerM, 0, z, SZW[i], 356, true); strip(edgeM, 0, z, SZW[i] - 0.6, 356, true); });
  SX.forEach((x, i) => { strip(centerM, x, 0, SXW[i], 236, false); strip(edgeM, x, 0, SXW[i] - 0.6, 236, false); });
  for (const x of SX) for (const z of SZ) for (const [dx, dz, ax] of [[0, 1, true], [0, -1, true], [1, 0, false], [-1, 0, false]] as const) {
    const hw = SXW[SX.indexOf(x)] / 2, hz = SZW[SZ.indexOf(z)] / 2;
    if (ax) strip(zebM, x, z + dz * (hz + 2), SXW[SX.indexOf(x)], 3, true); else strip(zebM, x + dx * (hw + 2), z, SZW[SZ.indexOf(z)], 3, false);
  }
  group.add(decals);
  gb.build(group);
  // ---- blocks ----
  const xs = [-178, ...SX, 130], zs = [-118, ...SZ, 118];
  const halfX = (x: number) => (SX.includes(x) ? SXW[SX.indexOf(x)] / 2 : 0), halfZ = (z: number) => (SZ.includes(z) ? SZW[SZ.indexOf(z)] / 2 : 0);
  const blocks: Block[] = [];
  const paver = lam("paverM", () => ({ map: asTex(paverTex(), 1, 1) })), curb = lam("curbM", () => ({ map: curbTex() }));
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const X0 = xs[i] + halfX(xs[i]), X1 = xs[i + 1] - halfX(xs[i + 1]), Z0 = zs[j] + halfZ(zs[j]), Z1 = zs[j + 1] - halfZ(zs[j + 1]);
    if (X1 - X0 < 6) continue;
    const g = new THREE.Group(), b = new Batch(), cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    g.position.set(cx, 0, cz); OX = cx; OZ = cz;
    const L = (x: number, z: number) => [x - cx, z - cz] as const;
    // sidewalk slab + striped curb
    const [a0, c0] = L(X0, Z0), [a1, c1] = L(X1, Z1);
    b.add(boxGeo(V(a0, 0, c0), V(a1, 0.18, c1), 4), paver);
    for (const [p0, p1, q0, q1] of [[a0, a1, c0, c0 + 0.25], [a0, a1, c1 - 0.25, c1], [a0, a0 + 0.25, c0, c1], [a1 - 0.25, a1, c0, c1]]) b.add(boxGeo(V(p0, 0, q0), V(p1, 0.2, q1), 2), curb);
    const IX0 = a0 + 4, IX1 = a1 - 4, IZ0 = c0 + 4, IZ1 = c1 - 4;
    const outer = Math.abs(cx) > 125 || Math.abs(cz) > 62;
    let maxH = 0;
    if (IX1 - IX0 > 8 && IZ1 - IZ0 > 8) {
      // shophouse rows along the four street faces
      const row = (u0: number, u1: number, along: "x" | "z", fixed: number, dir: number) => {
        let u = u0;
        while (u < u1 - 4) {
          const w = Math.min(u1 - u, [6, 7, 8][Math.floor(r() * 3)]), fl = 2 + Math.floor(r() * 3), h = 4 + fl * 3.4 + 0.8, dep = 10, v = Math.floor(r() * 8);
          const fm = facadeMat("ruko", v, w, h);
          if (along === "x") building(b, u, u + w, dir > 0 ? fixed - dep : fixed, dir > 0 ? fixed : fixed + dep, h, fm, r, facadeMat("apt", v % 4));
          else building(b, dir > 0 ? fixed - dep : fixed, dir > 0 ? fixed : fixed + dep, u, u + w, h, fm, r, facadeMat("apt", v % 4));
          maxH = Math.max(maxH, h); u += w;
        }
      };
      if (!outer) { row(IX0, IX1, "x", IZ1, 1); row(IX0, IX1, "x", IZ0, -1); row(IZ0 + 10, IZ1 - 10, "z", IX1, 1); row(IZ0 + 10, IZ1 - 10, "z", IX0, -1); }
      // towers in the middle (taller toward the outer ring = skyline)
      const n = outer ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const fw = 14 + r() * 8, fd = 14 + r() * 8, hx = (IX0 + IX1) / 2 + (n > 1 ? (k ? 1 : -1) * (IX1 - IX0) * 0.22 : 0), hz = (IZ0 + IZ1) / 2 + (r() - 0.5) * 6;
        const h = outer ? 45 + r() * 60 : 28 + r() * 30, v = Math.floor(r() * 4);
        const fm = r() < 0.55 ? facadeMat("office", v) : facadeMat("apt", v);
                building(b, hx - fw / 2, hx + fw / 2, hz - fd / 2, hz + fd / 2, Math.min(h, 104), fm, r, undefined, 1);
        maxH = Math.max(maxH, h);
      }
    }
    // trees + lamps + benches along the curb (skipped where a lens looks through)
    const tb = new Batch();
    for (const [p0, p1, q, along] of [[a0, a1, c0 + 1.2, "x"], [a0, a1, c1 - 1.2, "x"], [c0, c1, a0 + 1.2, "z"], [c0, c1, a1 - 1.2, "z"]] as const) {
      for (let u = p0 + 6; u < p1 - 4; u += 14) {
        const [x, z] = along === "x" ? [u, q] : [q, u];
        const wx = x + cx, wz = z + cz;
        if ((Math.round(u) / 14 + i + j) % 2 === 0) {
          if (!inTheWay(wx - 2, wx + 2, 0, 8, wz - 2, wz + 2, true)) addVeg(tb, r() < 0.7 ? "round" : "tall", x, 0.18, z, 6 + r() * 2.5, wx * 13 + wz * 7, Math.abs(wx) > 100 ? 1 : 0);
        } else if (!inTheWay(wx - 0.5, wx + 0.5, 0, 7, wz - 0.5, wz + 0.5, true)) lamp(tb, x, z, along === "x" ? (q > 0 ? Math.PI / 2 : -Math.PI / 2) : (q > 0 ? Math.PI : 0), 7, 0.18);
      }
    }
    tb.build(g);
    b.build(g);
    g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    const ang = (hash(i * 7 + j, 3) - 0.5) * 0.12;
    blocks.push({ g, c: V(cx, 0, cz), off: [(hash(i, j) - 0.5) * 8, (hash(i * 3, j) - 0.5) * 9, (hash(i, j * 5) - 0.5) * 8, ang], h: maxH });
    group.add(g);
  }
  // ---- intersection furniture, bus stop, poles + wires ----
  const fb = new Batch();
  const setSignals: ((s: number, n: number) => void)[] = [];
  for (const [x, z, yaw] of [[-9.5, -10.5, 0], [9.5, 10.5, Math.PI], [9.5, -10.5, Math.PI / 2], [-9.5, 10.5, -Math.PI / 2]] as const) setSignals.push(trafficLight(group, x, z, yaw));
  fb.add(boxGeo(V(24, 0.18, -12.2), V(31, 2.8, -11.4)), col("#9fb6c8"));
  fb.add(boxGeo(V(23.8, 2.8, -12.6), V(31.2, 3.0, -10.6)), col("#2f6fc7"));
  bench(fb, 27.5, -11.7, 0);
  for (let x = -170; x < 175; x += 30) if (Math.abs(x) > 14 && !inTheWay(x - 0.4, x + 0.4, 0, 9, -9.3, -8.7, true)) pole(fb, x, -9, 9);
  for (let x = -170; x + 30 < 175; x += 30) if (Math.abs(x) > 14 && Math.abs(x + 30) > 14) for (const dz of [-0.7, 0, 0.7]) wire(fb, V(x + dz * 0.4, 8.4, -9 + dz), V(x + 30 + dz * 0.4, 8.4, -9 + dz), 0.7);
  fb.build(group);
  // ---- exterior stair + landing on the north side of the main street (the flood refuge) and the underpass entrance ----
  const conc = lam("stairConc", () => ({ map: asTex(concreteTex("stairC", "#c9c2b6"), 1, 1) })), rail2 = col("#3c4150");
  for (let k = 0; k < 14; k++) fb.add(boxGeo(V(-20 - k * 0.32, 0.18, -13.4), V(-19.68 - k * 0.32, 0.18 + (k + 1) * 0.22, -12.2)), conc);
  fb.add(boxGeo(V(-28.5, 0.18, -13.6), V(-24.3, 3.26, -12.2)), conc);
  for (let x = -28.4; x < -19.6; x += 0.5) fb.add(boxGeo(V(x - 0.025, x < -24.3 ? 3.26 : 0.18 + Math.max(0, (-19.68 - x) / 0.32 + 1) * 0.22, -12.25), V(x + 0.025, (x < -24.3 ? 3.26 : 0.18 + Math.max(0, (-19.68 - x) / 0.32 + 1) * 0.22) + 1.0, -12.2)), rail2);
  fb.add(boxGeo(V(-28.5, 4.2, -12.3), V(-19.6, 4.26, -12.2)), rail2);
  // underpass entrance (stairs down under a canopy) on the north pavement at x -44
  fb.add(boxGeo(V(-47, 0.18, -11.8), V(-41, 0.6, -11.4)), conc); fb.add(boxGeo(V(-47, 0.18, -10), V(-46.6, 1.1, -8.6)), conc); fb.add(boxGeo(V(-41.4, 0.18, -10), V(-41, 1.1, -8.6)), conc);
  fb.add(boxGeo(V(-47.2, 3.0, -12), V(-40.8, 3.2, -8.4)), col("#2f6a5a"));
  for (const x of [-47, -41]) fb.add(boxGeo(V(x - 0.08, 0.18, -11.9), V(x + 0.08, 3.0, -11.7)), rail2);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#07070b" })); hole.position.set(-44, 0.2, -10); group.add(hole);
  fb.build(group); // second build: the stair + underpass pieces were added after the first one
  // ---- canal + bridge (east) and the gate plaza ----
  const cb = new Batch();
  const stone = lam("canalStone", () => ({ map: asTex(concreteTex("canalC", "#a39a8c"), 1, 1) }));
  cb.add(boxGeo(V(130, -3.5, -118), V(134, 0.18, 118), 4), stone); cb.add(boxGeo(V(146, -3.5, -118), V(150, 0.18, 118), 4), stone);
  cb.add(boxGeo(V(150, -0.2, -118), V(178, 0.18, 118), 6), lam("plazaM", () => ({ map: asTex(paverTex(), 6, 30) })));
  cb.build(group);
  const canalW = new THREE.Mesh(new THREE.PlaneGeometry(12, 236).rotateX(-Math.PI / 2), waterMat("canal", "#2a5a8a", "#1a3a5c")); canalW.position.set(140, -1.2, 0); canalW.receiveShadow = true; group.add(canalW);
  const deckM = lam("bridgeDeck", () => ({ map: asTex(asphaltTex(), 1, 1) })), rail = col("#c9ccd2");
  const bridge = new THREE.Group(); group.add(bridge);
  const seg = (x0: number, x1: number) => { const s = new THREE.Group(); const m = new THREE.Mesh(boxGeo(V(0, -0.6, -8), V(x1 - x0, 0.15, 8)), deckM); s.add(m);
    for (const z of [-7.8, 7.8]) s.add(new THREE.Mesh(boxGeo(V(0, 0.15, z - 0.1), V(x1 - x0, 1.1, z + 0.1)), rail));
    s.position.set(x0, 0.03, 0); s.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); bridge.add(s); return s; };
  const bA = seg(126, 136), bB = seg(136, 144), bC = seg(144, 154);
  const gate = new THREE.Group(); gate.position.copy(GATE); group.add(gate);
  const ringM = phong("#5f6774", "#d0d6e0", 60);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.8, 16, 64), ringM); ring.position.y = 10; ring.rotation.y = Math.PI / 2; gate.add(ring);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(boxGeo(V(-1.2, 0, s * 9.2 - 1.2), V(1.2, 7, s * 9.2 + 1.2)), ringM); gate.add(p); }
  const portalU = { time: { value: 0 }, open: { value: 0 } };
  const portal = new THREE.Mesh(new THREE.CircleGeometry(8.3, 64), new THREE.ShaderMaterial({ uniforms: portalU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; uniform float open; varying vec2 vU;
      void main(){ vec2 p = vU - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
        float rings = 0.5 + 0.5 * sin(r * 26.0 - time * 6.0 + sin(a * 5.0 + time) * 0.6);
        float core = 1.0 - smoothstep(0.0, 1.0, r);
        float iris = 1.0 - smoothstep(open * 1.05 - 0.08, open * 1.05 + 0.001, r);
        vec3 c = mix(vec3(0.6, 0.85, 1.6), vec3(2.6, 2.5, 2.2), core * core) * (0.65 + 0.35 * rings);
        gl_FragColor = vec4(c * iris, iris * (0.75 + 0.25 * core)); }` }));
  portal.position.y = 10; portal.rotation.y = Math.PI / 2; portal.layers.set(NOINK); gate.add(portal);
  gate.traverse((o) => { o.castShadow = true; });
  // ---- vehicles ----
  const lanes: { x0: number; z: number; dir: number; axis: "x" | "z"; len: number }[] = [];
  for (const z of [-4.2, 4.2]) lanes.push({ x0: z < 0 ? -170 : 170, z, dir: z < 0 ? 1 : -1, axis: "x", len: 296 });
  for (const x of [3.2, -3.2]) lanes.push({ x0: x > 0 ? -110 : 110, z: x, dir: x > 0 ? 1 : -1, axis: "z", len: 220 });
  const cars: { o: THREE.Group; lane: number; s0: number; v: number; float: number }[] = [];
  const cols = ["#d8312c", "#f2f2f2", "#2a2d36", "#3f7fc2", "#e0a02a", "#9aa0a8", "#2f8a54", "#c2453a", "#f2f2f2", "#5a4a8a"];
  for (let i = 0; i < 26; i++) {
    const o = car(cols[i % 10], i % 9 === 4 ? 3 : i % 5 === 2 ? 1 : i % 7 === 3 ? 2 : 0);
    group.add(o); cars.push({ o, lane: i % 4, s0: hash(i, 1) * 280, v: 7 + hash(i, 2) * 4, float: hash(i, 3) });
  }
  const theBus = bus(); group.add(theBus); theBus.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.Mesh).layers.isEnabled(NOINK)) { o.castShadow = o.position.y < 1.4; o.receiveShadow = true; } });
  // ---- flood water, wave wall, giant drop ----
  const floodM = waterMat("flood", "#4f86b8", "#2d5a8c", true);
  const floodMesh = new THREE.Mesh(new THREE.PlaneGeometry(356, 236, 1, 1).rotateX(-Math.PI / 2), floodM); floodMesh.visible = false; floodMesh.receiveShadow = true; group.add(floodMesh);
  const waveG = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true, 0, Math.PI * 2);
  const waveM = waterMat("wave", "#9fd2f0", "#4f86b8", true, true);
  const wave = new THREE.Mesh(waveG, waveM); wave.visible = false; group.add(wave);
  const dropM = new THREE.MeshPhongMaterial({ color: new THREE.Color(0.75, 0.88, 1.0), transparent: true, opacity: 0.42, shininess: 120, specular: new THREE.Color(1, 1, 1), depthWrite: false });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), dropM); drop.visible = false; drop.layers.set(NOINK); group.add(drop);
  const dropRim = new THREE.Mesh(new THREE.SphereGeometry(1.0, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(vec3(0.85, 0.95, 1.2) * f, f * 0.9); }" }));
  dropRim.layers.set(NOINK); drop.add(dropRim);
  // ---- road cracks (black jagged rifts that open along the streets) ----
  const crackM = new THREE.MeshBasicMaterial({ color: "#050408", side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const cracks: THREE.Mesh[] = [];
  for (const [x0, z0, x1, z1] of [[-60, 1.5, 60, -2], [-4, -60, 3, 60], [10, 30, 70, 58], [-90, -40, -20, -6]] as const) {
    const n = 28, pos: number[] = [], L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, w0 = 0.6 + 1.4 * hash(i, x0), w1 = 0.6 + 1.4 * hash(i + 1, x0), j0 = (hash(i, z0) - 0.5) * 3, j1 = (hash(i + 1, z0) - 0.5) * 3;
      const ax = x0 + (x1 - x0) * u0 + nx * j0, az = z0 + (z1 - z0) * u0 + nz * j0, bx = x0 + (x1 - x0) * u1 + nx * j1, bz = z0 + (z1 - z0) * u1 + nz * j1;
      pos.push(ax - nx * w0, 0.03, az - nz * w0, bx - nx * w1, 0.03, bz - nz * w1, bx + nx * w1, 0.03, bz + nz * w1, ax - nx * w0, 0.03, az - nz * w0, bx + nx * w1, 0.03, bz + nz * w1, ax + nx * w0, 0.03, az + nz * w0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, crackM); m.visible = false; group.add(m); cracks.push(m);
  }
  // ---- return wave: a bright expanding wall from the gate ----
  const glowWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 140, 64, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  glowWall.visible = false; glowWall.layers.set(NOINK); group.add(glowWall);
  const pool = glow("lampPool", "#ffd68a", 1); void pool;

  return {
    group,
    update(shot: Shot, t: number, st: Record<string, number>) {
      const night = st.night ?? (NIGHT.has(shot.light) ? 1 : 0), flick = st.flicker ? (hash(Math.floor(t * 12), 4) < 0.35 ? 0.15 : 1) : 1;
      setGlow(night * flick * (st.lights ?? 1));
      for (const m of facades.values()) m.emissiveIntensity = night * (st.lights ?? 1) * flick * (shot.light === "mini" ? 0.8 : 1);
      setSignals.forEach((f) => f(st.signal ?? 2, night));
      portalU.time.value = t; portalU.open.value = st.gate ?? 0; gate.visible = (st.gateOn ?? 1) > 0;
      // bridge: intact, or broken (the middle span hangs into the canal)
      const br = st.broken ?? 0;
      bB.position.set(136, 0.03 - 2.4 * br, 0); bB.rotation.z = -0.32 * br; bA.rotation.z = 0.05 * br; bC.rotation.z = -0.07 * br;
      // puzzle shift
      const sh = st.shift ?? 0, va = st.vanish ?? -1;
      for (const bl of blocks) {
        const k = sh * smooth(clamp01(sh * 1.4 - hash(bl.c.x, bl.c.z) * 0.4));
        bl.g.position.set(bl.c.x + bl.off[0] * k, bl.off[1] * k * 0.6, bl.c.z + bl.off[2] * k); bl.g.rotation.y = bl.off[3] * k;
        const d = bl.c.distanceTo(GATE), gone = va < 0 ? 0 : clamp01((va - d) / 25);
        const str = st.stretch ?? 0, wob = str * Math.sin(t * 3 + bl.c.x * 0.05);
        bl.g.scale.set(1 + 0.15 * wob, Math.max(0.001, (1 - gone) * (1 + 0.6 * str * (0.5 + 0.5 * Math.sin(t * 2.2 + bl.c.z * 0.07)))), 1 - 0.12 * wob); bl.g.visible = gone < 0.999 || (st.keep ?? 0) > 0;
      }
      cracks.forEach((m, i) => { const k = clamp01((st.crack ?? 0) * 1.6 - i * 0.2); m.visible = k > 0; m.scale.set(1, 1, 1); (m.material as THREE.MeshBasicMaterial).opacity = 1; m.position.y = 0; void k; });
      glowWall.visible = va > 0 && va < 400; glowWall.scale.set(va, 1, va); glowWall.position.set(GATE.x, 60, GATE.z);
      // traffic
      const drive = st.drive ?? 0, flood = st.flood ?? -1, waveX = st.wave ?? -999;
      cars.forEach((c, i) => {
        const L = lanes[c.lane], s = (c.s0 + c.v * drive) % L.len, p = L.x0 + L.dir * s;
        let x = L.axis === "x" ? p : L.z, z = L.axis === "x" ? L.z : p, y = 0, ry = L.axis === "x" ? (L.dir > 0 ? 0 : Math.PI) : (L.dir > 0 ? -Math.PI / 2 : Math.PI / 2), rx = 0;
        if (waveX > -999 && Math.abs(x - (st.dropX ?? -40)) < waveX) { const k = clamp01((waveX - Math.abs(x - (st.dropX ?? -40))) / 30); x += Math.sign(x - (st.dropX ?? -40)) * 14 * k * (0.6 + c.float); y = Math.max(0, (flood > 0 ? flood : 1.2) - 0.5) * k; ry += 1.4 * k * (c.float - 0.5); rx = 0.3 * k * Math.sin(t * 2 + i); }
        c.o.position.set(x, y, z); c.o.rotation.set(rx, ry, 0);
        const bx = x, bz = z, bl = blocks.length ? 1 : 0; void bx; void bz; void bl;
        c.o.visible = (st.cars ?? 1) > 0 && (va < 0 || Math.hypot(x - GATE.x, z) > va);
      });
      // the blue bus: st.busX (position along the eastbound lane), st.busOn
      theBus.visible = (st.busOn ?? 1) > 0 && (va < 0 || Math.hypot((st.busX ?? 20) - GATE.x, -4.2) > va);
      theBus.position.set(st.busX ?? 20, 0, st.busZ ?? -4.2); theBus.rotation.set(0, st.busYaw ?? 0, st.busRoll ?? 0);
      // flood + wave + drop
      floodMesh.visible = flood > 0; floodMesh.position.y = flood; (floodM as THREE.ShaderMaterial).uniforms && ((floodM as THREE.ShaderMaterial).uniforms.time.value = t);
      wave.visible = waveX > -999 && waveX < 300; if (wave.visible) { const hgt = 9 * (1 - clamp01(waveX / 260)) + 1.5; wave.scale.set(waveX, hgt, waveX); wave.position.set(st.dropX ?? -40, hgt / 2 - 0.5, 0); (waveM as THREE.ShaderMaterial).uniforms.time.value = t; }
      drop.visible = (st.drop ?? -1) >= 0;
      if (drop.visible) { const R = 26; drop.scale.set(R, R * (1 + 0.15 * clamp01(st.drop)), R); drop.position.set(st.dropX ?? -40, R + 260 * (1 - st.drop), 0); }
    },
  };
};
export const unused = [col, V, NOINK, M4, inTheWay, setSight] as const;
