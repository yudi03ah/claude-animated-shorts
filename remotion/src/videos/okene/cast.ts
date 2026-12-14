// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, Prop, HARRISON, DIVER, SAILOR13, fxHand, fxBubble, fxMote, fxGlow, fxWatch, fxGooRing } from "./toon";
import { FPS, SHOTS, V3, smooth, clamp01, lin, ROOM, WL, LEDGE, DSV, GRAB1, GRAB2, ShipPose } from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; yaw?: number };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const lnameOf = (l: string): "day" | "golden" => (l === "golden" ? "golden" : "day");
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ======================= staging by shot (Okene) =======================
import { camAt } from "./story";
export type Torch = { p: V3; d: V3; len: number };
export type Stage = { places: Place[]; fx: FxPlace[]; torches: Torch[] };
export type Ctx = { pocket: V3; ship: ShipPose; light: string };
const at = (f: number) => f / FPS - LEAD;
const H: Who = { i: 1, o: HARRISON, okey: "harrison" };
const HH_DIVE: Who = { i: 1, o: { ...HARRISON, hat: "dive" }, okey: "harrisonDive" };
const DV = (i: number): Who => ({ i: 10 + i, o: DIVER(i), okey: `diver${i % 4}` });
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** camera basis for screen-anchored cards (POV hands, watch) */
const basis = (id: number, f: number) => {
  const c = camAt(id, f), fw = norm([c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]]);
  const rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw);
  return { pos: c.pos, fw, rt, up };
};
const wrap = (v: number, w: number) => ((v % w) + w) % w - w / 2;
/** marine snow: world-fixed lattice wrapped around the lens, slow drift */
const motes = (out: Stage, cam: CamInfo, t: number, n = 46, box = 9) => {
  for (let i = 0; i < n; i++) {
    const ax = hh(i, 1) * 97, ay = hh(i, 2) * 97, az = hh(i, 3) * 97;
    const x = cam.pos.x + wrap(ax + 0.08 * t - cam.pos.x, box), y = cam.pos.y + wrap(ay - 0.05 * t - cam.pos.y, box * 0.8), z = cam.pos.z + wrap(az + 0.03 * Math.sin(t + i) - cam.pos.z, box);
    const s = 0.025 + 0.04 * hh(i, 4);
    out.fx.push({ key: "mote", cw: 64, ch: 64, draw: fxMote, x, y, z, w: s, h: s, soft: true });
  }
};
/** a stream of bubbles rising from (x, y, z) up to (top) */
const bubbles = (out: Stage, t: number, x: number, y: number, z: number, n = 6, rate = 0.7, rise = 2.6, top = 99, size = 0.09) => {
  for (let k = 0; k < n; k++) {
    const age = (t * rate + k / n + hh(k, Math.round(x * 10)) * 0.3) % 1, yy = y + age * rise;
    if (yy > top) continue;
    const s = size * (0.5 + 0.9 * hh(k, 9)) * (0.7 + 0.6 * age);
    out.fx.push({ key: "bubble", cw: 200, ch: 200, draw: fxBubble, x: x + 0.12 * Math.sin(age * 9 + k), y: yy, z: z + 0.1 * Math.cos(age * 7 + k), w: s, h: s, soft: true });
  }
};
const glow = (out: Stage, p: V3, s: number) => out.fx.push({ key: "glow", cw: 256, ch: 256, draw: fxGlow, x: p[0], y: p[1], z: p[2], w: s, h: s, soft: true });
const torch = (out: Stage, p: V3, d: V3, len = 7, spot = true) => { const n = norm(d); out.torches.push({ p, d: n, len }); if (spot) glow(out, add(p, n, 0.25), 0.5); };
const rings = (out: Stage, t: number, x: number, z: number, n = 2) => {
  for (let k = 0; k < n; k++) { const u = q(((t * 0.6 + k / n + hh(k, Math.round(x)) ) % 1), 30); out.fx.push({ key: `ring${u}`, cw: 600, ch: 600, draw: (p) => fxRing2(p, u), x, y: WL + 0.03, z, w: 1.2, h: 1.2, flat: true }); }
};
const fxRing2 = (p: Pen, u: number) => { for (let k = 0; k < 2; k++) { const v = u - k * 0.3; if (v <= 0 || v >= 1) continue; p.g.beginPath(); p.g.ellipse(300, 300, 60 + 230 * v, 60 + 230 * v, 0, 0, 7); p.g.strokeStyle = "#7fc2d0"; p.g.lineWidth = 10 * (1 - v) + 2; p.g.stroke(); } };
/** a floating / swimming body: upright card, optional roll and flailing arms */
const body = (out: Stage, cam: CamInfo, w: Who, x: number, y: number, z: number, t: number, o: { expr: Expr; mode?: "stand" | "sit"; roll?: number; flail?: number; prop?: Prop; mirror?: boolean; scale?: number; blink?: number[] }) => {
  const fo: FrontOpts = { mode: o.mode ?? "stand", expr: o.expr, blink: lidAt(t, w.i, o.blink ?? []), prop: o.prop ?? null, tilt: 3 * Math.sin(t * 1.4 + w.i),
    armsUp: o.flail !== undefined ? q((t * o.flail + hh(w.i, 7)) % 1, 30) : undefined };
  out.places.push({ ...person(cam, w, x, y, z, { side: false, mirror: !!o.mirror }, fo, {}, o.scale ?? 1), roll: o.roll ?? 0 });
};
const hand = (out: Stage, kind: "bare" | "glove", p: V3, grip: number, rot: number, s = 0.26) => {
  const g = q(grip, 10);
  out.fx.push({ key: `hand${kind}${g}`, cw: 300, ch: 400, draw: (pp) => fxHand(pp, kind, g), x: p[0], y: p[1], z: p[2], w: s * 0.75, h: s, rot });
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo, ctx: Ctx): Stage => {
  const out: Stage = { places: [], fx: [], torches: [] };
  const s = SHOTS[id - 1], f = t * FPS, under = cam.pos.y < (s.light === "dark" ? WL : -0.3);
  LNAME = lnameOf(s.light);
  findSun(cam, SUN);
  const B = basis(id, f);
  switch (s.cast) {
    case "pov": { // first person: the torch, the diver's own glove, then the hand from the dark
      torch(out, add(add(B.pos, B.rt, 0.22), B.up, -0.2), add(B.fw, B.up, f < 120 ? -0.05 : 0.1), 6);
      const g = add(add(add(B.pos, B.fw, 0.62), B.rt, 0.16), B.up, -0.2 + 0.05 * smooth((f - 150) / 50));
      const grip = smooth((f - GRAB1 + 4) / 6);
      hand(out, "glove", g, grip * 0.6, -0.4, 0.3);
      if (f > 140) {
        const k = smooth((f - 140) / 60), hb = add(add(g, B.up, 0.55 * (1 - k) + 0.05), B.rt, -0.03), shake = f > GRAB1 ? 0.015 * Math.sin(f * 1.7) : 0;
        hand(out, "bare", [hb[0], hb[1] + shake, hb[2]], grip, Math.PI + 0.3, 0.3);
      }
      if (f > GRAB1) bubbles(out, t, B.pos[0] + 0.3, B.pos[1] + 0.1, B.pos[2] + 0.2, 10, 1.6, 1.4, WL, 0.06);
      motes(out, cam, t, 40, 6);
      break;
    }
    case "react": {
      body(out, cam, DV(0), 315.9, -40.65, 0.5, t, { expr: "shock", prop: "torch" });
      bubbles(out, t, 315.9, -38.9, 0.5, 14, 1.4, 0.9, WL, 0.08);
      hand(out, "bare", [316.35, -38.85, 0.55], 1, Math.PI + 0.25, 0.26);
      torch(out, [316.4, -39.6, 0.6], [0.3, 1, -0.3], 3);
      motes(out, cam, t, 36, 6);
      break;
    }
    case "wreck": {
      for (const [i, x0, y, z] of [[0, 8, -24.5, 7], [1, -9, -26, 6]] as const) {
        const x = x0 - 0.6 * (t - 10.3);
        body(out, cam, DV(i), x, y, z, t, { expr: "stern", prop: "torch", roll: 0.25, mirror: i === 1 });
        torch(out, [x + 0.5, y + 1.0, z - 0.2], [-0.2, -0.3, -1], 7);
        bubbles(out, t, x, y + 1.9, z, 6, 0.8, 4, 0, 0.1);
      }
      motes(out, cam, t, 50, 14);
      break;
    }
    case "capsize": if (under) { motes(out, cam, t, 40, 12); for (let i = 0; i < 6; i++) bubbles(out, t, -12 + i * 5, ctx.ship.pos[1] + 1.5, (i % 2 ? 2 : -2), 8, 0.9, 6, 0, 0.25); } break;
    case "trapped": {
      const x = f < 871 ? 304.1 + 1.15 * (t - 26.5) : 309.6 + 1.3 * (t - 29.03), y = f < 871 ? -40.6 : -40.7 + 0.25 * (t - 29.03);
      body(out, cam, H, x, y, f < 871 ? -0.1 : 0.15, t, { expr: f < 871 ? "shock" : "pained", flail: 2.2, roll: f < 871 ? -0.35 : 0.3 });
      bubbles(out, t, x, y + 1.55, 0, 8, 1.3, 1.6, -38.7, 0.07);
      if (Math.floor(t * 1.5) % 2 === 0) out.fx.push({ key: "redlamp", cw: 256, ch: 256, draw: (p) => { const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,80,60,0.9)"); gr.addColorStop(1, "rgba(255,40,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }, x: 309, y: -38.8, z: 0.7, w: 1.4, h: 1.4, soft: true });
      motes(out, cam, t, 36, 6);
      break;
    }
    case "pocket": {
      const k = smooth((f - 937) / 12), y = WL - 1.75 + 0.62 * k + 0.03 * Math.sin(t * 3);
      body(out, cam, H, 316.2, y, 0.2, t, { expr: f < 955 ? "shock" : "relief_open", flail: 1.1, blink: [at(955)] });
      rings(out, t, 316.2, 0.2, 3);
      if (f < 960) for (let i = 0; i < 6; i++) { const u = (f - 940) / 20; out.fx.push({ key: "bubble", cw: 200, ch: 200, draw: fxBubble, x: 316.2 + 0.4 * Math.cos(i), y: WL + 0.6 * Math.sin(Math.PI * clamp01(u)) * (0.6 + 0.4 * hh(i)), z: 0.2 + 0.4 * Math.sin(i), w: 0.06, h: 0.06 }); }
      break;
    }
    case "cutaway": case "end": {
      const p = ctx.pocket;
      body(out, cam, H, p[0], p[1] - 1.45, p[2] + 0.2, t, { expr: id === 8 ? "relief" : "nervous", scale: 0.9 });
      glow(out, p, 3.2);
      bubbles(out, t, p[0] - 1, p[1] + 0.8, p[2], 4, 0.4, 3, 0, 0.12);
      motes(out, cam, t, 50, 16);
      break;
    }
    case "survive": case "time": case "light": case "alive": {
      const shiver = f >= 1187 && f < 1335 ? 0.02 * Math.sin(t * 40) : 0;
      const expr: Expr = id === 9 ? (f < 1187 ? "nervous" : f < 1260 ? "pained" : "dazed") : id === 10 ? "dazed" : id === 12 ? (f < 1640 ? "shock" : "relief_open") : (f < 1840 ? "relief_open" : "laugh");
      const sitX = LEDGE[0] + (id === 12 && f > 1690 ? -0.25 : 0);
      body(out, cam, H, sitX + shiver, LEDGE[1], LEDGE[2], t, { expr, mode: "sit", blink: id === 12 ? [at(1640)] : [] });
      for (const k of [0, 1]) { const u = ((t * 0.7 + k * 0.5) % 1); out.fx.push({ key: "glob1", cw: 64, ch: 64, draw: fxMote, x: 316.6 + 0.8 * k, y: -37.5 - 0.9 * u * u, z: -0.6 + k, w: 0.03, h: 0.05, soft: true }); }
      rings(out, t, 316.9, 0.0, 2);
      if (id === 10) {
        const a = (t - 44.5) * 30, wp = add(add(B.pos, B.fw, 0.55), B.rt, -0.12);
        out.fx.push({ key: `watch${q(a % (Math.PI * 2), 40)}`, cw: 300, ch: 300, draw: (p) => fxWatch(p, a), x: wp[0], y: wp[1] - 0.05, z: wp[2], w: 0.16, h: 0.16 });
      }
      if (id === 12) {
        const lk = smooth((f - 1622) / 20);
        glow(out, [317.0, WL - 0.6, 0.6], 1.8 * lk);
        if (f >= 1690) { // under water: the diver below, the bare hand comes down and takes the glove
          body(out, cam, DV(1), 316.5, -41.6, -0.3, t, { expr: "nervous", prop: "torch", mirror: true });
          torch(out, [316.3, -40.6, -0.2], [0.05, 1, 0.3], 2.5);
          const k = smooth((f - 1695) / 22), grip = smooth((f - GRAB2 + 4) / 6);
          hand(out, "glove", [316.25, -39.4 + 0.05 * k, 0.3], grip * 0.6, 0.2, 0.3);
          hand(out, "bare", [316.3, WL - 0.2 - 0.85 * k, 0.32], grip, Math.PI - 0.2, 0.3);
          bubbles(out, t, 316.5, -39.9, -0.3, 10, 1.2, 1.4, WL, 0.07);
          motes(out, cam, t, 30, 5);
        }
      }
      if (id === 13) {
        const k = smooth((f - 1778) / 10);
        body(out, cam, DV(2), 316.6, WL - 1.75 + 0.62 * k, 0.6, t, { expr: f < 1845 ? "shock" : "smile_closed", prop: "torch", blink: [at(1845)] });
        torch(out, [316.9, WL + 0.35, 0.8], [0.3, 1, -0.4], 1.6);
        glow(out, [316.3, WL + 1.0, 1.1], 0.6);
        rings(out, t, 316.6, 0.6, 3);
      }
      break;
    }
    case "divers": {
      const d = t - 46.6;
      if (f < 1484) {
        for (const [i, x, z, dy] of [[0, 9, 12, 0], [1, 11.4, 10.4, 1.2], [2, 7.2, 10.8, -1.5]] as const) {
          const y = -15.6 - 1.6 * d + dy;
          body(out, cam, DV(i), x, y, z, t, { expr: "stern", prop: "torch", roll: 0.08 * Math.sin(t + i) });
          torch(out, [x + 0.5, y + 0.9, z], [-0.3, -1, -0.5], 6);
          bubbles(out, t, x, y + 1.9, z, 8, 0.9, 5, 0, 0.1);
        }
      } else {
        const u = clamp01((t - 49.47) / 4.2), x = 1.2 - 4.2 * u, y = -28.9 + 0.3 * u, z = -6.4 + 2.4 * u;
        if (u < 0.97) { body(out, cam, DV(0), x, y, z, t, { expr: "stern", prop: "torch", mirror: true, roll: -0.2, scale: 1 - 0.3 * u }); torch(out, [x - 0.4, y + 1.0, z + 0.2], [-0.4, 0.05, 1], 5); bubbles(out, t, x, y + 1.9, z, 8, 0.9, 4, 0, 0.1); }
        out.fx.push({ key: "door", cw: 64, ch: 128, draw: (p) => { p.g.fillStyle = "#020608"; p.g.fillRect(0, 0, 64, 128); }, x: -3.2, y: -27.3, z: -3.68, w: 1.0, h: 1.9, yaw: Math.PI });
      }
      motes(out, cam, t, 50, 14);
      break;
    }
    case "ascent": {
      const d = t - 64.37, y = -25.2 + 3.0 * d;
      body(out, cam, HH_DIVE, 1, y, 1.5, t, { expr: "relief", flail: 0.4 });
      body(out, cam, DV(0), -0.3, y - 0.3, 1.1, t, { expr: "smile_closed", prop: "torch" });
      body(out, cam, DV(1), 2.3, y - 0.2, 1.0, t, { expr: "stern", mirror: true });
      for (const x of [-0.3, 1, 2.3]) bubbles(out, t, x, y + 1.9, 1.3, 8, 1.0, 4, 0, 0.1);
      motes(out, cam, t, 46, 12);
      break;
    }
    case "deck": {
      const dy = 0.6 * Math.sin(0.15 * DSV[0] + 0.5 * t) * 0.25 - 1.2 + 1.65 * 1.6;
      const P: [Who, number, number, Expr, Prop | null][] = [[H, -17.5, 1.5, f < 2090 ? "relief" : "laugh", null], [DV(0), -19.0, 0.4, "smile", null], [DV(3), -16.0, 0.1, "grin", null], [{ i: 40, o: SAILOR13, okey: "crew" }, -18.7, -1.6, "smile_closed", null]];
      for (const [w, x, z, expr] of P) {
        const fo: FrontOpts = { mode: "stand", expr, blink: lidAt(t, w.i), wave: w === H && f > 2090 ? q(Math.sin(t * 8), 30) : undefined };
        out.places.push(person(cam, w, DSV[0] + x, dy, DSV[2] + z, { side: false, mirror: false }, fo, {}));
        blob(out, DSV[0] + x, dy, DSV[2] + z);
      }
      break;
    }
  }
  return out;
};
export { FPS };
