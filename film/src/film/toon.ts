// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#fef9f6"; // the channel look: white heads (characters.md fill #fef9f6, lavender shade)
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];
const SH_WHITE: C3 = [0.92, 0.9, 0.96]; // white heads: lavender shadow (characters.md)
const skinSh = (s: string): C3 => (parseInt(s.slice(1, 3), 16) > 0xf0 && parseInt(s.slice(5, 7), 16) > 0xe8 ? SH_WHITE : SH_SKIN);

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  // film additions (Kota di Dalam Kotak Kaca)
  hairStyle?: "short" | "bob" | "pigtails" | "bald" | "bowl" | "parted";
  glasses?: boolean; bag?: string; stripes?: string; zip?: boolean; reflect?: string; badge?: string; collar?: string; tie?: string;
  coat?: string; shorts?: boolean; socks?: string; skirt?: string; hairTie?: string;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "fear" | "sad" | "cry" | "curious" | "determined" | "awe" | "talk" | "warm" | "scream" | "worried";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  fear: { eye: ["shock", "shock"], brow: [-8, 3], mouth: "wave" },
  scream: { eye: ["shock", "shock"], brow: [-8, 3], mouth: "O" },
  sad: { eye: ["lid", "lid"], brow: [-5, 4], mouth: "frown" },
  cry: { eye: ["squeeze", "squeeze"], brow: [-6, 4], mouth: "frown" },
  curious: { eye: ["dot", "dot"], brow: [-4, -6], mouth: "o" },
  determined: { eye: ["lid", "lid"], brow: [5, -3], mouth: "dash" },
  awe: { eye: ["shock", "shock"], brow: [-6, -6], mouth: "o" },
  talk: { eye: ["dot", "dot"], brow: [-1, -2], mouth: "grin" },
  warm: { eye: ["happy", "happy"], brow: [-3, 2], mouth: "smile" },
  worried: { eye: ["small", "small"], brow: [-5, 3], mouth: "frown" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const talkMouth = (k: MouthK, expr: Expr, talk?: number): MouthK => {
  if (talk === undefined) return k;
  const scared = expr === "fear" || expr === "scream" || expr === "shock" || expr === "awe";
  if (talk > 0.5) return scared ? "O" : expr === "sad" || expr === "cry" || expr === "worried" ? "o" : "grin";
  return k === "grin" || k === "O" || k === "laugh" || k === "o" ? (scared ? "wave" : "dash") : k;
};
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false, talk?: number, glasses?: boolean) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, talkMouth(F.mouth, expr, talk), mx, my, u);
  if (glasses) {
    for (const side of [-1, 1]) p.ell(fx + side * ex, ey, 12 * u, 10.5 * u, null, 2.8 * u);
    p.stroke([[fx - ex + 12 * u, ey - u], [fx + ex - 12 * u, ey - u]], 2.6 * u);
  }
  if (expr === "cry") for (const side of [-1, 1]) {
    const x = fx + side * ex;
    p.stroke([[x, ey + 6 * u], [x + side * u, ey + 18 * u], [x + side * 2 * u, ey + 34 * u]], 6.5 * u, INK);
    p.stroke([[x, ey + 6 * u], [x + side * u, ey + 18 * u], [x + side * 2 * u, ey + 34 * u]], 4 * u, "#8fd0ff");
  }
  if (expr === "fear" || expr === "worried") p.ell(cx - 40 * u * (facing || 1), cy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false, talk?: number, glasses?: boolean) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, talkMouth(F.mouth, expr, talk), hx + 33 * u, hy + 21 * u, u, 0.62);
  if (glasses) { p.ell(ex, ey, 12 * u, 10.5 * u, null, 2.8 * u); p.stroke([[ex - 12 * u, ey - 2 * u], [hx - 20 * u, ey - 6 * u]], 2.6 * u); }
  if (expr === "cry") { p.stroke([[ex, ey + 6 * u], [ex - u, ey + 30 * u]], 6.5 * u, INK); p.stroke([[ex, ey + 6 * u], [ex - u, ey + 30 * u]], 4 * u, "#8fd0ff"); }
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "guardcap") {
    const col = o.cap ?? "#2c3f63", yb = crown + 0.24 * HH, top = crown - 0.06 * HH, wb = 0.47 * W, wt = 0.58 * W, sx = side ? 8 * u : 0;
    const body = R([[cx - wb + sx, yb], [cx + wb + sx, yb], [cx + wt + sx + (side ? 10 * u : 0), top + 0.05 * HH], [cx + wt * 0.8 + sx, top - 0.02 * HH], [cx - wt * 0.8 + sx, top - 0.02 * HH], [cx - wt + sx - (side ? 6 * u : 0), top + 0.05 * HH]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt, yb - 0.04 * HH], [cx + wt, yb - 0.04 * HH]]), "#1d2230", 0.08 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) p.poly(R([[cx + 30 * u, yb - 2 * u], [cx + 66 * u, yb + 7 * u], [cx + 30 * u, yb + 7 * u]]), "#16171b", 2.5 * u);
    else { const [px, py] = R([[cx + 3 * u * facing, yb + 1 * u]])[0]; p.ell(px, py, 36 * u, 0.055 * HH, "#16171b", 2.5 * u, 0, 180, deg); }
    const [bx, by] = R([[cx + (side ? 26 * u : 0), yb - 0.17 * HH]])[0];
    p.poly([[bx, by - 7 * u], [bx + 6 * u, by - 3 * u], [bx + 5 * u, by + 5 * u], [bx, by + 8 * u], [bx - 5 * u, by + 5 * u], [bx - 6 * u, by - 3 * u]], o.badge ?? "#e8c45a", 1.8 * u);
  } else if (o.hat === "hardhat") {
    const col = o.cap ?? "#f2b632", yb = crown + 0.3 * HH, [bx, by] = R([[cx + (side ? 6 * u : 0), yb]])[0];
    p.shadedFill(ellPts(bx, by, 0.5 * W, 0.42 * HH, 180, 360), col, mul(col, SH_FELT), light, 0.5 * W, 0.4);
    p.poly(ellPts(bx, by, 0.5 * W, 0.42 * HH, 180, 360), null, ow);
    p.ell(bx, by + 2 * u, 0.6 * W, 0.05 * HH, shade(col, 0.85), ow * 0.8);
    p.stroke([[bx, by - 0.4 * HH], [bx, by - 0.02 * HH]], 4 * u, shade(col, 0.8));
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number];

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type PropK = "phone" | "flashlight" | "toycar" | "screwdriver" | "map" | "book" | "key" | "wrench" | "chalk" | "photo" | "plate" | "bucket" | "toolbox" | "cup" | null;
/** hand target: x in head widths W from the body centre (+ = screen right), y in head heights HH below the chin (- = above);
 *  front = drawn over the torso, late = drawn over the head (phone at the ear, hands on the face) */
export type ArmPose = { x: number; y: number; front?: boolean; late?: boolean; prop?: PropK; finger?: boolean; pr?: number };
export const ARM = {
  phone: (s: number): ArmPose => ({ x: s * 0.4, y: -0.42, late: true, prop: "phone" }),
  phoneLook: (s: number): ArmPose => ({ x: s * 0.2, y: 0.28, front: true, prop: "phone" }),
  point: (s: number, up = 0.3): ArmPose => ({ x: s * 1.08, y: -up, finger: true }),
  up: (s: number, k = 1): ArmPose => ({ x: s * (0.5 + 0.15 * k), y: 0.9 - 2.15 * k }),
  cover: (s: number): ArmPose => ({ x: s * 0.2, y: -0.22, late: true }),
  hold: (s: number, prop: PropK = null): ArmPose => ({ x: s * 0.16, y: 0.4, front: true, prop }),
  give: (s: number, prop: PropK = null): ArmPose => ({ x: s * 0.62, y: 0.25, front: true, prop }),
  reach: (s: number, x = 0.95, y = -0.55): ArmPose => ({ x: s * x, y }),
  hip: (s: number): ArmPose => ({ x: s * 0.66, y: 0.82 }),
  head: (s: number): ArmPose => ({ x: s * 0.42, y: -1.02, late: true }),
  pull: (s: number, k: number): ArmPose => ({ x: s * 0.14, y: -1.25 + 1.55 * k, front: true }),
  hug: (s: number): ArmPose => ({ x: -s * 0.28, y: 0.36, front: true }),
  wave: (s: number, k: number): ArmPose => ({ x: s * (0.85 + 0.18 * k), y: -0.95 }),
  pump: (s: number, k: number): ArmPose => ({ x: s * 0.6, y: 0.35 - 0.32 * k, front: k > 0 }),
};
export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall" | "run" | "kneel" | "crouch"; look?: number; blink?: boolean | number; lift?: number;
  arms?: [ArmPose | null, ArmPose | null]; talk?: number; back?: boolean;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1, talk } = opts;
  let armsOpt = opts.arms;
  if (mode === "run" && !armsOpt) armsOpt = [ARM.pump(-1, Math.sin(2 * Math.PI * phase)), ARM.pump(1, -Math.sin(2 * Math.PI * phase))];
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase)
    : mode === "run" ? 0.035 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : mode === "kneel" ? sole - 0.62 * Bd.legs * HH : mode === "crouch" ? sole - 0.72 * Bd.legs * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (mode === "kneel" || mode === "crouch") {
    for (const side of [-1, 1]) {
      const kneel = mode === "kneel" && side < 0;
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * (kneel ? 20 : 40) * u, kneel ? sole - 6 * u : hipY + 0.5 * (sole - hipY)];
      const f: P2 = [300 + side * (kneel ? 30 : 30) * u, sole - 4 * u];
      p.stroke(kneel ? [h, k] : curve(h, k, f), legW, legCol);
      if (!kneel) footStroke(p, [f[0] - side * 3 * u, f[1]], [f[0] + side * 13 * u, f[1] + 0.5 * u], footW, footCol);
      else footStroke(p, [k[0], k[1]], [k[0] - side * 10 * u, k[1] + 2 * u], footW, footCol);
    }
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : mode === "run" ? lift * 1.7 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : mode === "run" ? 2.4 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" || mode === "run" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean; late?: boolean; pose?: ArmPose };
  const arms: Arm[] = [];
  const poseArm = (side: number, a: ArmPose): Arm => {
    const S = sh(side), Ht: P2 = [300 + a.x * W, chin + a.y * HH], l1 = 0.5 * HH, l2 = 0.5 * HH;
    let dx = Ht[0] - S[0], dy = Ht[1] - S[1], d = Math.hypot(dx, dy);
    const dc = clamp(d, 0.08 * HH, l1 + l2 - 0.5);
    if (d < 1e-3) { dx = 0; dy = 1; d = 1; }
    const ux = dx / d, uy = dy / d, aa = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc), hh2 = Math.sqrt(Math.max(0, l1 * l1 - aa * aa));
    const Pm: P2 = [S[0] + ux * aa, S[1] + uy * aa], e1: P2 = [Pm[0] - uy * hh2, Pm[1] + ux * hh2], e2: P2 = [Pm[0] + uy * hh2, Pm[1] - ux * hh2];
    const score = (e: P2) => side * (e[0] - S[0]) + 0.35 * (e[1] - S[1]);
    const E = score(e1) > score(e2) ? e1 : e2, Hd: P2 = [S[0] + ux * Math.min(d, l1 + l2 - 0.5), S[1] + uy * Math.min(d, l1 + l2 - 0.5)];
    return { pts: [S, E, Hd], front: !!a.front, late: !!a.late, pose: a };
  };
  if (armsOpt && mode !== "sit" && mode !== "fall") {
    for (const [i, side] of [[0, -1], [1, 1]] as const) {
      const a = armsOpt[i];
      arms.push(a ? poseArm(side, a) : { pts: hang(side, side < 0 ? -sw : sw), front: false });
    }
  } else if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a: Arm) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
    if (a.pose?.finger) { const [e, h] = [a.pts[1], a.pts[2]], l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1; p.stroke([h, [h[0] + (h[0] - e[0]) / l * 13 * u, h[1] + (h[1] - e[1]) / l * 13 * u]], 3.4 * u); }
    if (a.pose?.prop) heldProp(p, a.pose.prop, a.pts[2][0], a.pts[2][1], u, a.pts[2][0] > 300 ? 1 : -1, a.pose.pr ?? 0);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front && !a.late) drawArm(a);
  if (o.coat && mode !== "sit") { // long open lab coat behind / around the torso
    const C: Blob = { a: ((Bd.tw / 2) * W) / 1.0, b: 0.5 * ((torsoBot + 0.42 * HH) - (chin - 0.2 * HH)), nTop: 2.2, nBot: 3.2, egg: 0.08, asym: 0, rot: 0, noise: 0.006, seed: seed + 11 };
    const cp = blobPts(tcx, torsoBot + 0.42 * HH - C.b, C);
    p.gradFill(cp, o.coat, mul(o.coat, SH_CLOTH), light); p.inkRing(cp, ow * 0.9, thick);
  }
  if (o.skirt && !o.dress && mode !== "sit") {
    const y0 = torsoBot - 0.08 * HH, y1 = torsoBot + 0.3 * HH, w0 = 0.82 * T.a, w1 = 1.12 * T.a;
    const sk: P2[] = [[tcx - w0, y0], [tcx + w0, y0], [tcx + w1, y1], [tcx - w1, y1]];
    p.gradFill(sk, o.skirt, mul(o.skirt, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    for (const k of [-0.5, 0, 0.5]) p.stroke([[tcx + k * w0, y0 + 0.05 * HH], [tcx + k * w1 * 1.05, y1 - 2 * u]], 1.6 * u, mul(o.skirt, [0.6, 0.6, 0.66]));
  }
  if (o.shorts && mode !== "sit") {
    const y0 = torsoBot - 0.08 * HH, y1 = torsoBot + 0.22 * HH;
    const sp2: P2[] = [[tcx - 0.86 * T.a, y0], [tcx + 0.86 * T.a, y0], [tcx + 0.95 * T.a, y1], [tcx + 0.08 * T.a, y1], [tcx, y1 - 0.06 * HH], [tcx - 0.08 * T.a, y1], [tcx - 0.95 * T.a, y1]];
    p.gradFill(sp2, o.pants, mul(o.pants, SH_CLOTH), light); p.poly(sp2, null, ow * 0.8);
  }
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (opts.back) { if (o.stripes) clothDetail(p, { ...o, zip: false, tie: undefined, badge: undefined }, tcx, chin, torsoBot, T.a, HH, u, 0); return; }
      clothDetail(p, o, tcx, chin, torsoBot, T.a, HH, u, facing);
      if (o.zip || o.stripes || o.reflect || o.tie) return;
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
    if (o.bag && opts.back) { p.poly(rrect(tcx - 0.62 * T.a, chin + 0.08 * HH, tcx + 0.62 * T.a, chin + 0.78 * HH, 14 * u), o.bag, ow * 0.9); p.poly(rrect(tcx - 0.42 * T.a, chin + 0.42 * HH, tcx + 0.42 * T.a, chin + 0.68 * HH, 8 * u), mul(o.bag, [0.85, 0.85, 0.9]), ow * 0.6); }
    else if (o.bag) for (const s2 of [-1, 1]) p.band([[tcx + s2 * 0.55 * T.a, chin + 0.02 * HH], [tcx + s2 * 0.62 * T.a, chin + 0.62 * HH]], o.bag, 4.2 * u, 1.3 * u);
    if (o.collar && !opts.back) for (const s2 of [-1, 1]) p.poly([[tcx, chin + 0.02 * HH], [tcx + s2 * 0.42 * T.a, chin - 0.02 * HH], [tcx + s2 * 0.3 * T.a, chin + 0.16 * HH]], o.collar, 1.4 * u);
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front && !a.late) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  hairDraw(p, o, H, 300, hc, light, thick, ow, "front", true, facing);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, skinSh(skin)), light, H.a);
  p.inkRing(hp, ow, thick);
  hairDraw(p, o, H, 300, hc, light, thick, ow, opts.back ? "back" : "front", false, facing, hp);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  if (!opts.back) faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", talk, o.glasses);
  p.rot = A ? [rad(A), 300, hipY] : null;
  for (const a of arms) if (a.late) drawArm(a);
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push" | "walk" | "run" | "kneel"; blink?: boolean | number; stomp?: number; pose?: number;
  /** near-arm override (x forward in W from the chest, y in HH below the chin), far arm follows loosely; talk 0..1 opens the mouth */
  arm?: ArmPose; farArm?: ArmPose; talk?: number; headTilt?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", blink = false, pose = 0, light = DEF_LIGHT, seed = 1 } = opts;
  const mode0 = opts.mode ?? "march", mode = mode0 === "walk" || mode0 === "run" ? "march" : mode0;
  const run = mode0 === "run", walk = mode0 === "walk";
  const stomp = walk ? 0.55 : run ? 1.5 : opts.stomp ?? 1, stride = (opts.stride ?? 1) * (run ? 1.55 : walk ? 0.9 : 1);
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = run ? 12 + 3 * Math.cos(2 * two * phase) : walk ? 2.5 + 1.5 * Math.cos(2 * two * phase) : 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else if (mode === "kneel") {
    hipY = ankY - 0.55 * legLen;
    legs.push({ ank: [300 - 0.42 * legLen, ankY], pitch: rad(-60), near: false }, { ank: [300 + 0.3 * legLen, ankY], pitch: 0, near: true });
    lean = 6;
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else if (run) {
    const bent = (k: number): [P2, P2, P2] => { const e: P2 = [S[0] + Math.sin(k) * aLen * 0.45, S[1] + Math.cos(k) * aLen * 0.45]; return [S, e, [e[0] + Math.cos(k) * aLen * 0.42, e[1] - Math.sin(k) * aLen * 0.42]]; };
    near = bent(rad(-55) * nearFwd); far = bent(rad(55) * nearFwd);
  } else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  const ikArm = (a: ArmPose): [P2, P2, P2] => {
    const Ht: P2 = [tcx + a.x * W, chin + a.y * HH], l1 = aLen * 0.5, l2 = aLen * 0.5, d = Math.hypot(Ht[0] - S[0], Ht[1] - S[1]) || 1;
    const dc = clamp(d, 0.1 * HH, l1 + l2 - 0.5), ux = (Ht[0] - S[0]) / d, uy = (Ht[1] - S[1]) / d, aa = dc / 2, hh2 = Math.sqrt(Math.max(0, l1 * l1 - aa * aa));
    const e: P2 = [S[0] + ux * aa + uy * hh2 * (ux >= 0 ? 1 : -1) * 0, S[1] + uy * aa + Math.abs(ux) * hh2];
    return [S, e, [S[0] + ux * Math.min(d, l1 + l2 - 0.5), S[1] + uy * Math.min(d, l1 + l2 - 0.5)]];
  };
  if (opts.arm) near = ikArm(opts.arm);
  if (opts.farArm) far = ikArm(opts.farArm);
  if (o.bag) { const bx = tcx - T.a - 16 * u; p.poly(rrect(bx - 4 * u, chin + 0.05 * HH, bx + 34 * u, chin + 0.75 * HH, 12 * u), o.bag, ow * 0.85); p.stroke([[bx + 6 * u, chin + 0.35 * HH], [bx + 26 * u, chin + 0.35 * HH]], 1.6 * u); }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (o.bag) p.band([[tcx - 0.2 * T.a, chin + 0.04 * HH], [tcx - 0.55 * T.a, chin + 0.62 * HH]], o.bag, 4.2 * u, 1.3 * u);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  if (opts.arm?.finger) { const [e, h] = [near[1], near[2]], l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1; p.stroke([h, [h[0] + (h[0] - e[0]) / l * 13 * u, h[1] + (h[1] - e[1]) / l * 13 * u]], 3.4 * u); }
  if (opts.arm?.prop) heldProp(p, opts.arm.prop, near[2][0], near[2][1], u, 1, opts.arm.pr ?? 0);
  // ---- head ----
  const hx = 300 + 4 * u;
  if (opts.headTilt) p.rot = [rad((lean || 0) + opts.headTilt), 300, hipY];
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  hairDraw(p, o, H, hx, hc, light, thick, ow, "side", true, 1);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, skinSh(skin)), light, H.a);
  p.inkRing(hp, ow, thick);
  hairDraw(p, o, H, hx, hc, light, thick, ow, "side", false, 1, hp);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", opts.talk, o.glasses);
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

// ======================= film additions: held props, clothing details, hair, back view =======================
/** small props drawn at a hand (design units; s = which side of the body the hand is on) */
export const heldProp = (p: Pen, k: PropK, hx: number, hy: number, u: number, s: number, rot = 0) => {
  const R = (pts: P2[]) => rotPts(pts, rot, hx, hy);
  switch (k) {
    case "phone":
      p.poly(R(rrect(hx - 9 * u, hy - 16 * u, hx + 9 * u, hy + 14 * u, 3 * u)), "#2a2b36", 2.4 * u);
      p.poly(R(rrect(hx - 6 * u, hy - 12 * u, hx + 6 * u, hy + 9 * u, 2 * u)), "#bfe6ff", 0);
      break;
    case "flashlight":
      p.band(R([[hx - s * 4 * u, hy + 6 * u], [hx + s * 26 * u, hy - 4 * u]]), "#3d4048", 8 * u, 1.8 * u, "round");
      p.poly(R([[hx + s * 22 * u, hy - 12 * u], [hx + s * 32 * u, hy - 14 * u], [hx + s * 32 * u, hy + 4 * u], [hx + s * 22 * u, hy + 4 * u]]), "#5a5e68", 2 * u);
      p.ell(hx + s * 33 * u, hy - 5 * u, 3 * u, 8 * u, "#fff6c8", 1.5 * u);
      break;
    case "toycar": {
      const c = "#d8312c";
      p.poly(R(rrect(hx - 22 * u, hy - 10 * u, hx + 22 * u, hy + 6 * u, 5 * u)), c, 2.4 * u);
      p.poly(R([[hx - 11 * u, hy - 10 * u], [hx - 6 * u, hy - 20 * u], [hx + 8 * u, hy - 20 * u], [hx + 13 * u, hy - 10 * u]]), c, 2.4 * u);
      p.poly(R([[hx - 7 * u, hy - 11 * u], [hx - 4 * u, hy - 17 * u], [hx + 6 * u, hy - 17 * u], [hx + 9 * u, hy - 11 * u]]), "#bfe3ff", 0);
      for (const wx of [-13, 13]) { const [x, y] = R([[hx + wx * u, hy + 6 * u]])[0]; p.ell(x, y, 5.5 * u, 5.5 * u, "#22222a", 1.5 * u); p.dot(x, y, 2 * u, "#c9ccd2"); }
      p.ell(...R([[hx + 20 * u, hy - 4 * u]])[0], 2.5 * u, 2 * u, "#ffe9a0", 0);
      break;
    }
    case "screwdriver":
      p.band(R([[hx, hy], [hx + s * 6 * u, hy - 30 * u]]), "#9aa0a8", 2.6 * u, 1 * u, "round");
      p.band(R([[hx - s * 1 * u, hy + 6 * u], [hx + s * 1.5 * u, hy - 8 * u]]), "#f2c230", 7 * u, 1.6 * u, "round");
      break;
    case "wrench":
      p.band(R([[hx, hy + 4 * u], [hx + s * 4 * u, hy - 32 * u]]), "#8d949c", 6 * u, 1.6 * u, "round");
      p.ell(...R([[hx + s * 5 * u, hy - 36 * u]])[0], 8 * u, 7 * u, "#8d949c", 2 * u);
      break;
    case "map": case "book": {
      const bg = k === "book" ? "#2d5d9f" : "#efe6cf", ln = k === "book" ? "#d8ecff" : "#7b8fb5";
      p.poly(R([[hx - 26 * u, hy - 20 * u], [hx + 26 * u, hy - 24 * u], [hx + 28 * u, hy + 12 * u], [hx - 24 * u, hy + 16 * u]]), bg, 2.4 * u);
      for (let i = 0; i < 3; i++) p.stroke(R([[hx - 18 * u, hy - 10 * u + i * 8 * u], [hx + 18 * u, hy - 12 * u + i * 8 * u]]), 1.6 * u, ln);
      p.ell(...R([[hx + 10 * u, hy - 2 * u]])[0], 5 * u, 5 * u, null, 1.6 * u);
      break;
    }
    case "key":
      p.ell(hx + s * 4 * u, hy - 10 * u, 13 * u, 13 * u, "#e3b341", 2.4 * u);
      p.ell(hx + s * 4 * u, hy - 10 * u, 6 * u, 6 * u, "#8ff4ff", 1.6 * u);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.dot(hx + s * 4 * u + Math.cos(a) * 9.5 * u, hy - 10 * u + Math.sin(a) * 9.5 * u, 1.3 * u, "#8a6a1c"); }
      break;
    case "chalk": p.band(R([[hx, hy], [hx + s * 4 * u, hy - 12 * u]]), "#f6f3ea", 4 * u, 1 * u, "round"); break;
    case "photo":
      p.poly(R([[hx - 16 * u, hy - 24 * u], [hx + 18 * u, hy - 22 * u], [hx + 16 * u, hy + 6 * u], [hx - 18 * u, hy + 4 * u]]), "#f4efe2", 2 * u);
      p.poly(R([[hx - 12 * u, hy - 19 * u], [hx + 14 * u, hy - 17 * u], [hx + 12 * u, hy + 1 * u], [hx - 14 * u, hy - 1 * u]]), "#b49a72", 0);
      break;
    case "plate": p.ell(hx, hy - 4 * u, 20 * u, 6 * u, "#f7f4ee", 2 * u); break;
    case "toolbox":
      p.poly(R(rrect(hx - 30 * u, hy + 4 * u, hx + 30 * u, hy + 34 * u, 4 * u)), "#c2453a", 2.4 * u);
      p.stroke(R([[hx - 30 * u, hy + 14 * u], [hx + 30 * u, hy + 14 * u]]), 2 * u, "#7a2a22");
      p.arc(hx, hy + 4 * u, 12 * u, 9 * u, 180, 360, 3 * u);
      break;
    case "cup": p.poly(R([[hx - 9 * u, hy - 16 * u], [hx + 9 * u, hy - 16 * u], [hx + 7 * u, hy + 4 * u], [hx - 7 * u, hy + 4 * u]]), "#f2efe6", 2 * u); p.arc(hx + 10 * u, hy - 7 * u, 5 * u, 6 * u, -80, 80, 2.4 * u); break;
    case "bucket":
      p.poly(R([[hx - 16 * u, hy - 4 * u], [hx + 16 * u, hy - 4 * u], [hx + 12 * u, hy + 26 * u], [hx - 12 * u, hy + 26 * u]]), "#3f7fc2", 2.4 * u);
      p.arc(hx, hy - 4 * u, 16 * u, 14 * u, 180, 360, 2 * u);
      break;
  }
};

/** stripes, zip, reflective band, badge, tie, pocket: drawn inside the torso clip */
const clothDetail = (p: Pen, o: Outfit, tcx: number, chin: number, bot: number, ta: number, HH: number, u: number, facing: number) => {
  if (o.stripes) for (let y = chin + 0.08 * HH; y < bot; y += 0.15 * HH) p.band([[tcx - 1.3 * ta, y], [tcx + 1.3 * ta, y]], o.stripes, 0.065 * HH, 0);
  if (o.reflect) { const y = chin + 0.55 * (bot - chin); p.band([[tcx - 1.3 * ta, y], [tcx + 1.3 * ta, y]], o.reflect, 0.075 * HH, 1.2 * u); }
  if (o.zip) { p.stroke([[tcx + 2 * u * facing, chin + 0.02 * HH], [tcx + 2 * u * facing, bot]], 2 * u, mul(o.jacket, [0.45, 0.45, 0.5])); p.dot(tcx + 2 * u * facing, chin + 0.18 * HH, 2.5 * u, "#c9ccd2"); }
  if (o.tie) { p.poly([[tcx - 4 * u, chin + 0.03 * HH], [tcx + 4 * u, chin + 0.03 * HH], [tcx + 6 * u, chin + 0.5 * HH], [tcx, chin + 0.58 * HH], [tcx - 6 * u, chin + 0.5 * HH]], o.tie, 1.4 * u); }
  if (o.badge) { const x = tcx - 0.45 * ta, y = chin + 0.28 * HH; p.poly([[x, y - 8 * u], [x + 7 * u, y - 4 * u], [x + 6 * u, y + 6 * u], [x, y + 9 * u], [x - 6 * u, y + 6 * u], [x - 7 * u, y - 4 * u]], o.badge, 1.6 * u); }
};

/** hair styles (front / side / back views). behind = parts drawn before the head (bob volume, pigtails, side tufts) */
export const hairDraw = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number,
  view: "front" | "side" | "back", behind: boolean, facing = 0, hp?: P2[]) => {
  const st = o.hairStyle, col = o.hair ?? "#1d1a22";
  if (!st) return;
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b;
  const fill = (pts: P2[], k = 0.85) => { p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a, 0.35); p.inkRing(pts, ow * k, thick); };
  if (behind) {
    if (st === "bob" || st === "pigtails") {
      const dx = view === "side" ? -14 * u : 0;
      fill(blobPts(cx + dx, hc + 0.12 * H.b, { ...H, a: H.a * 1.1, b: H.b * 1.06, asym: 0, egg: 0.06, seed: H.seed + 5 }));
    }
    if (st === "pigtails") {
      const sides = view === "side" ? [-1] : [-1, 1];
      for (const sd of sides) {
        const tx = cx + sd * (view === "side" ? 1.0 : 1.08) * H.a + (view === "side" ? -10 * u : 0), ty = hc - 0.05 * H.b;
        const tp = ellPts(tx + sd * 6 * u, ty + 18 * u, 0.3 * H.a, 0.46 * H.b, 0, 360, sd * 22);
        fill(tp, 0.8);
        p.ell(tx - sd * 2 * u, ty - 12 * u, 6 * u, 6 * u, o.hairTie ?? "#e2453c", 1.6 * u);
      }
    }
    if (st === "bald") {
      const sides = view === "side" ? [-1] : [-1, 1];
      for (const sd of sides) {
        const tx = cx + sd * (view === "side" ? 0.82 : 0.96) * H.a, ty = hc + 0.06 * H.b;
        fill(ellPts(tx, ty, 0.2 * H.a, 0.3 * H.b, 0, 360, sd * 12), 0.75);
      }
    }
    return;
  }
  if (!hp) return;
  if (view === "back") {
    if (st === "bald") { p.arc(cx, crown + 0.3 * HH, 0.32 * W, 0.12 * HH, 200, 340, 2 * u, mul(col, [0.8, 0.8, 0.8])); return; }
    const cut = hc + (st === "short" || st === "parted" ? 0.45 : 0.7) * H.b;
    const n = hp.length, start = Math.max(0, hp.findIndex(([, y], i) => y < cut && !(hp[(i + n - 1) % n][1] < cut)));
    const arc = [...hp.slice(start), ...hp.slice(0, start)].filter(([, y]) => y < cut).map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length > 3) fill(arc);
    if (st === "pigtails") for (const sd of [-1, 1]) {
      const tx = cx + sd * 1.08 * H.a, ty = hc - 0.05 * H.b;
      fill(ellPts(tx + sd * 6 * u, ty + 18 * u, 0.3 * H.a, 0.46 * H.b, 0, 360, sd * 22), 0.8);
      p.ell(tx - sd * 2 * u, ty - 12 * u, 6 * u, 6 * u, o.hairTie ?? "#e2453c", 1.6 * u);
    }
    return;
  }
  if (st === "bald") { // a few strands over the crown
    for (const k of [-1, 0, 1]) p.arc(cx + k * 10 * u + (view === "side" ? -8 * u : 0), crown + 0.06 * HH, 14 * u, 6 * u, 200, 330, 1.8 * u, mul(col, [0.7, 0.7, 0.72]));
    return;
  }
  const side = view === "side";
  const cutTop = crown + ({ short: 0.32, parted: 0.3, bowl: 0.46, bob: 0.36, pigtails: 0.36 } as Record<string, number>)[st] * HH;
  const lock = st === "bob" || st === "pigtails" || st === "bowl";
  const lockY = hc + (st === "bowl" ? 0.15 : 0.55) * H.b, lockX = (st === "bowl" ? 0.8 : 0.74) * H.a;
  const keep = (x: number, y: number) => y < cutTop || (lock && (side ? x < cx - 4 * u : Math.abs(x - cx) > lockX) && y < lockY)
    || (side && !lock && x < cx - 10 * u && y < hc + 0.4 * H.b);
  const n = hp.length, start = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
  const arc = [...hp.slice(start), ...hp.slice(0, start)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.035, hc + (y - hc) * 1.035] as P2);
  if (arc.length < 3) return;
  // inner edge: from the last kept point back to the first along the fringe (scallops), skipping the face
  const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
  const inner: P2[] = [];
  if (lock && !side) {
    const xr = cx + lockX, xl = cx - lockX;
    inner.push([xr, y0], [xr, cutTop]);
    for (let i = 1; i < 7; i++) inner.push([xr + ((xl - xr) * i) / 7, cutTop + (i % 2 ? 4 * u : 0)]);
    inner.push([xl, cutTop], [xl, y1]);
  } else if (side) { // profile: fringe over the brow, then back behind the eye and down to the nape
    const way: P2[] = [[cx + 0.2 * H.a, cutTop + 5 * u], [cx - 0.1 * H.a, cutTop + 2 * u], [cx - 0.38 * H.a, hc - 0.02 * H.b], [cx - 0.5 * H.a, hc + 0.3 * H.b]];
    way.forEach((q2, i) => inner.push([q2[0], q2[1] + (i % 2 ? 0 : 3 * u)]));
  } else for (let i = 1; i < 6; i++) inner.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
  fill([...arc, ...inner], 1);
  if (st === "parted") p.stroke([[cx + (side ? -4 : 14) * u, crown + 2 * u], [cx + (side ? 2 : 10) * u, cutTop - 6 * u]], 1.4 * u);
  if (st === "short") p.stroke([[cx + (side ? -10 : 8) * u, crown + 4 * u], [cx + (side ? -2 : 2) * u, cutTop - 8 * u]], 1.2 * u);
};

// ---------------- giant views (the miniature's sky): head crop, eye, hand ----------------
/** a character's head (+ shoulders) cropped from the front drawing: canvas 900 x 1000 */
export const headCard = (p: Pen, o: Outfit, fo: FrontOpts, zoom = 1) => {
  const g = p.g, kid = o.build === "kid";
  g.save();
  const cx = 300, cy = kid ? 420 : 330, s = 3.0 * zoom;
  g.translate(450 - cx * s, 520 - cy * s); g.scale(s, s);
  bodyFront(new Pen(g), o, { mode: "stand", ...fo });
  g.restore();
};
/** detailed giant eye for the ending (900 x 600): open 0..1 (lids), look -1..1 */
export const fxEye = (p: Pen, open: number, look = 0, col = "#5a7fa8") => {
  const g = p.g, cx = 450, cy = 300, rx = 330, ry = 200 * Math.max(0.02, open);
  g.clearRect(0, 0, 900, 600);
  p.poly(ellPts(cx, cy + 6, 438, 270), "#fef9f6", 0); // the skin round the eye (an almond patch, the rest of the card is empty)
  if (open > 0.03) {
    p.ell(cx, cy, rx, ry, "#fbfbff", 0);
    p.clip(ellPts(cx, cy, rx, ry), () => {
      const ix = cx + look * 90;
      p.ell(ix, cy, 120, 120, col, 0); p.ell(ix, cy, 120, 120, null, 10);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; p.stroke([[ix + Math.cos(a) * 60, cy + Math.sin(a) * 60], [ix + Math.cos(a) * 112, cy + Math.sin(a) * 112]], 5, mul(col, [0.7, 0.7, 0.8])); }
      p.ell(ix, cy, 58, 58, INK, 0);
      p.ell(ix - 30, cy - 34, 16, 12, "#ffffff", 0);
      p.ell(cx, cy - ry * 0.9, rx, ry * 0.35, "rgba(60,40,80,0.18)", 0);
    });
  }
  p.ell(cx, cy, rx, ry, null, 16);
  for (let i = -3; i <= 3; i++) { const a = rad(-90 + i * 18), x = cx + Math.cos(a) * rx * 0.95, y = cy - ry * 0.98 + (1 - Math.cos(rad(i * 18))) * ry * 0.4; p.stroke([[x, y], [x + i * 9, y - 46]], 9); }
  p.arc(cx, cy - ry - 40, rx * 0.9, 50, 200, 340, 14);
};
/** cartoon hand, palm toward the viewer (800 x 1000): fingers spread 0..1, curl 0..1 */
export const fxHand = (p: Pen, spread = 0.6, curl = 0) => {
  const palm: P2[] = []; const cx = 400, cy = 640;
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; palm.push([cx + 190 * Math.cos(a) * (1 - 0.08 * Math.sin(a)), cy + 210 * Math.sin(a)]); }
  const fingers: [number, number, number][] = [[-150, -0.55 - 0.35 * spread, 230], [-60, -0.16 * spread - 0.08, 300], [40, 0.05, 320], [130, 0.18 * spread + 0.1, 290], [190, 0.5 + 0.3 * spread, 210]];
  for (const [fx0, a, L] of fingers) {
    const base: P2 = [cx + fx0, cy - 150 + Math.abs(fx0) * 0.2], ang = a - Math.PI / 2, l = L * (1 - 0.45 * curl);
    const tip: P2 = [base[0] + Math.cos(ang) * l, base[1] + Math.sin(ang) * l];
    p.line([base, tip], SKIN, 92, true);
  }
  p.poly(palm, SKIN, 14);
  for (const [fx0, a, L] of fingers) {
    const base: P2 = [cx + fx0, cy - 150 + Math.abs(fx0) * 0.2], ang = a - Math.PI / 2, l = L * (1 - 0.45 * curl);
    p.stroke([[base[0] + Math.cos(ang) * l * 0.55 - 20, base[1] + Math.sin(ang) * l * 0.55], [base[0] + Math.cos(ang) * l * 0.55 + 20, base[1] + Math.sin(ang) * l * 0.55]], 6, mul(INK, [1.6, 1.6, 1.6]));
  }
  p.arc(cx - 30, cy + 40, 110, 60, 200, 320, 7);
};
/** soft glow disc / light burst / sparkle (unlit, additive): 256 x 256 */
export const fxGlow = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
export const fxSpark = (p: Pen, t: number) => {
  const c = 128;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + t * 2, r0 = 10 + 30 * t, r1 = 40 + 80 * t; p.stroke([[c + Math.cos(a) * r0, c + Math.sin(a) * r0], [c + Math.cos(a) * r1, c + Math.sin(a) * r1]], 8 * (1 - t) + 2, i % 2 ? "#fff3a0" : "#ffffff"); }
  if (t < 0.4) p.ell(c, c, 26 * (1 - t), 26 * (1 - t), "#ffffff", 0);
};
/** chalk tally marks on a 1024 x 512 wall patch: n marks in groups of five */
export const fxTally = (p: Pen, n: number) => {
  const g = p.g; g.clearRect(0, 0, 1024, 512); g.strokeStyle = "rgba(245,242,232,0.9)"; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const grp = Math.floor(i / 5), k = i % 5, col = grp % 9, row = Math.floor(grp / 9), x0 = 40 + col * 108, y0 = 40 + row * 118;
    g.lineWidth = 7 + ((i * 7) % 3);
    g.beginPath();
    if (k < 4) { g.moveTo(x0 + k * 18, y0 + ((i * 13) % 7)); g.lineTo(x0 + k * 18 + ((i * 5) % 5) - 2, y0 + 84); }
    else { g.moveTo(x0 - 8, y0 + 70); g.lineTo(x0 + 70, y0 + 16); }
    g.stroke();
  }
};
/** handwriting on the back of the photo: unreadable cursive scribble lines (no real text) */
export const fxScribble = (p: Pen, lines = 5) => {
  const g = p.g; g.fillStyle = "#efe6d0"; g.fillRect(0, 0, 768, 512);
  g.strokeStyle = "#2c3a6a"; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round";
  for (let l = 0; l < lines; l++) {
    const y = 90 + l * 78, len = l === lines - 1 ? 380 : 600; g.beginPath(); g.moveTo(80, y);
    for (let x = 80; x < 80 + len; x += 12) g.lineTo(x, y + Math.sin(x * 0.21 + l) * 14 + Math.sin(x * 0.53) * 7 - (x % 96 < 12 ? 10 : 0));
    g.stroke();
  }
  g.lineWidth = 4; g.beginPath(); g.moveTo(560, 430); g.bezierCurveTo(600, 380, 640, 470, 690, 410); g.stroke();
};
/** a flock bird silhouette (frozen or flapping): 128 x 64, wing 0..1 */
export const fxBird = (p: Pen, wing: number) => {
  const w = 40 * (0.3 + 0.7 * wing);
  p.stroke([[14, 34 - w * 0.6], [40, 36], [64, 40], [88, 36], [114, 34 - w * 0.6]], 7, "#2a2530");
};

/** a falling water drop (unlit card, 256 x 320): teardrop with a highlight and a darker rim */
export const fxDrop = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 100 * (1 - 0.55 * Math.max(0, -Math.sin(a)) ** 3); pts.push([128 + Math.cos(a) * r * 0.95, 200 + Math.sin(a) * r * (Math.sin(a) < 0 ? 1.8 : 1)]); }
  p.poly(pts, "rgba(170,215,255,0.55)", 8);
  p.ell(95, 205, 18, 34, "rgba(255,255,255,0.85)", 0, 0, 360, 20);
};
/** blueprint-book pages (1024 x 640, blue paper, no lettering): 0 = the gate and its two controllers (inside / outside),
 *  1 = the city map with the old district's return path broken (red mark) */
export const fxDiagram = (p: Pen, kind: number) => {
  const g = p.g;
  g.fillStyle = "#e9e2cc"; g.fillRect(0, 0, 1024, 640); g.fillStyle = "#1f4f8f"; g.fillRect(24, 24, 976, 592);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(508, 24, 8, 592);
  g.strokeStyle = "rgba(200,225,255,0.16)"; g.lineWidth = 1; for (let x = 24; x < 1000; x += 28) { g.beginPath(); g.moveTo(x, 24); g.lineTo(x, 616); g.stroke(); } for (let y = 24; y < 616; y += 28) { g.beginPath(); g.moveTo(24, y); g.lineTo(1000, y); g.stroke(); }
  g.strokeStyle = "#e8f2ff"; g.lineWidth = 5; g.lineCap = "round";
  if (kind === 0) {
    g.beginPath(); g.arc(512, 300, 110, 0, 7); g.stroke(); g.beginPath(); g.arc(512, 300, 78, 0, 7); g.stroke();
    g.strokeRect(120, 180, 250, 240); g.setLineDash([12, 10]); g.strokeRect(654, 150, 300, 300); g.setLineDash([]);
    for (const [x, y] of [[245, 330], [804, 330]]) { g.beginPath(); g.moveTo(x, y + 40); g.lineTo(x, y - 30); g.stroke(); g.beginPath(); g.arc(x, y - 44, 14, 0, 7); g.fillStyle = "#ffcf5a"; g.fill(); g.stroke(); }
    g.setLineDash([8, 8]); g.beginPath(); g.moveTo(260, 300); g.lineTo(400, 300); g.moveTo(624, 300); g.lineTo(790, 300); g.stroke(); g.setLineDash([]);
    g.fillStyle = "rgba(232,242,255,0.85)"; for (let i = 0; i < 6; i++) g.fillRect(140 + i * 128, 520 + (i % 2) * 20, 70, 6);
  } else {
    g.strokeRect(90, 110, 620, 420); for (const x of [210, 330, 450, 570]) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x, 530); g.stroke(); } for (const y of [215, 320, 425]) { g.beginPath(); g.moveTo(90, y); g.lineTo(710, y); g.stroke(); }
    g.beginPath(); g.arc(880, 320, 52, 0, 7); g.stroke();
    g.setLineDash([12, 10]); g.beginPath(); g.moveTo(710, 320); g.lineTo(828, 320); g.stroke(); g.setLineDash([]);
    g.strokeStyle = "#ffcf5a"; g.beginPath(); g.arc(150, 470, 40, 0, 7); g.stroke();
    g.setLineDash([12, 10]); g.beginPath(); g.moveTo(190, 450); g.quadraticCurveTo(500, 600, 836, 352); g.stroke(); g.setLineDash([]);
    g.strokeStyle = "#ff4a3a"; g.lineWidth = 12; g.beginPath(); g.arc(150, 470, 62, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(420, 500); g.lineTo(480, 560); g.moveTo(480, 500); g.lineTo(420, 560); g.stroke();
  }
};
