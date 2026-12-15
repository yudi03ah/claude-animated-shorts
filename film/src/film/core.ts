// Shared timeline types, easing and the camera / actor helper DSL used by shots.ts. Times are narration seconds.
import type { Expr, ArmPose, Outfit, PropK } from "./toon";
import type { LightId } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
export const easeIn = (x: number) => clamp01(x) ** 2.2;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const q = (v: number, n = 30) => Math.round(v * n) / n;

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type CamPose = { pos: V3; look: V3; fov?: number; roll?: number };
/** camera keys: [time, pose, ease of the move INTO this key]. Before the first key / after the last: hold (with creep) */
export type CK = [number, CamPose, ("glide" | "lin" | "in" | "out" | "cut")?];
const full = (c: CamPose): Cam => ({ fov: 40, roll: 0, ...c });
const E = { glide, lin: clamp01, in: easeIn, out: easeOut, cut: (x: number) => (x > 0 ? 1 : 0) };
/** keyed camera with an automatic creeping push-in toward the look point (rate per second, reference 0.15-0.35 %/f) */
export const keys = (ks: CK[], creep = 0.06) => (t: number): Cam => {
  let c = full(ks[0][1]);
  for (let i = 1; i < ks.length; i++) {
    const [t1, p, e = "glide"] = ks[i], t0 = ks[i - 1][0];
    if (t < t0) break;
    if (e === "cut") { if (t >= t1) c = full(p); continue; }
    const k = E[e]((t - t0) / Math.max(1e-3, t1 - t0)), b = full(p);
    c = { pos: lerp3(c.pos, b.pos, k), look: lerp3(c.look, b.look, k), fov: lerp(c.fov, b.fov, k), roll: lerp(c.roll, b.roll, k) };
  }
  const k = Math.exp(-creep * Math.max(0, t - ks[0][0]));
  return { ...c, pos: lerp3(c.look, c.pos, k) };
};
/** orbit around a point: angle a (rad, 0 = +z side) from a0 to a1 over [t0, t1] */
export const orbit = (t0: number, t1: number, ctr: V3, r: number, h: number, a0: number, a1: number, fov = 40, lookDy = 0, ease = glide) => (t: number): Cam => {
  const a = lerp(a0, a1, ease((t - t0) / (t1 - t0)));
  return { pos: [ctr[0] + Math.sin(a) * r, ctr[1] + h, ctr[2] + Math.cos(a) * r], look: [ctr[0], ctr[1] + lookDy, ctr[2]], fov, roll: 0 };
};
export const withShake = (cam: (t: number) => Cam, amp: (t: number) => number) => (t: number): Cam => {
  const c = cam(t), a = amp(t);
  if (!a) return c;
  const f = Math.round(t * FPS), s = (n: number) => (hash(f, n) - 0.5) * 2 * a;
  return { ...c, look: [c.look[0] + s(1) * 0.05, c.look[1] + s(2) * 0.05, c.look[2] + s(3) * 0.05], roll: c.roll + s(4) * 0.01 };
};
/** impact kicks: sign flips every frame and decays over 7 frames (reference v14) */
export const kick = (times: number[], g = 1) => (t: number) => {
  let a = 0;
  for (const t0 of times) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};

// ---------------- actors ----------------
export type Mode = "stand" | "walk" | "run" | "sit" | "kneel" | "crouch" | "fall" | "push" | "march" | "stroll";
export type ActorSpec = {
  who: string | Outfit; x: number; y: number; z: number; heading?: number; space?: string;
  mode?: Mode; phase?: number; expr?: Expr; talk?: number; look?: number; arms?: [ArmPose | null, ArmPose | null]; arm?: ArmPose; farArm?: ArmPose;
  view?: "auto" | "front" | "side" | "back"; scale?: number; tilt?: number; headTilt?: number; roll?: number; lie?: boolean; facing?: -1 | 0 | 1;
  blink?: number; noBlob?: boolean; id?: number; mirror?: boolean; yaw?: number; dim?: number;
};
export type FxSpec = {
  key: string; cw: number; ch: number; draw: (p: import("./toon").Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; kind?: "hard" | "soft" | "add"; color?: [number, number, number]; opacity?: number; space?: string; yaw?: number; facing?: boolean;
};
export type SetId = "city" | "hall" | "mini" | "bus" | "museumExt" | "lab" | "oldtown" | "house" | "tower" | "tunnel" | "space" | "blank";
export type Shot = {
  id: number; t0: number; t1: number; set: SetId; light: LightId; note: string;
  cam: (t: number) => Cam; near?: number;
  dof?: (t: number) => { c: number; focus?: V3 };
  cast?: (t: number) => ActorSpec[];
  fx?: (t: number) => FxSpec[];
  st?: Record<string, number | ((t: number) => number)>;
  xf?: number; rain?: number; flashes?: number[]; ink?: number; sun?: { az?: number; el?: number };
  white?: (t: number) => number; black?: (t: number) => number; audio?: string; cull?: boolean; frame?: boolean;
};
/** walking along a polyline at speed v (m/s) from time t0: position, heading and step phase (2 steps per 1.4 m) */
export const walkPath = (pts: [number, number][], t0: number, v: number, t: number, stepLen = 0.7) => {
  const d = Math.max(0, (t - t0) * v);
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    if (d <= acc + L || i === pts.length - 1) {
      const k = Math.min(1, (d - acc) / (L || 1));
      const moving = d < acc + L;
      return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, heading: Math.atan2(bx - ax, bz - az), phase: moving ? ((d / (2 * stepLen)) % 1) : 0, moving };
    }
    acc += L;
  }
  const [x, z] = pts[pts.length - 1];
  return { x, z, heading: 0, phase: 0, moving: false };
};
/** expression timeline: [[t, expr], ...] */
export const exprAt = (tl: [number, Expr][], t: number): Expr => { let e = tl[0][1]; for (const [ti, x] of tl) if (t >= ti - 0.07) e = x; return e; };
/** mouth flap while a line is spoken (voice segments [t0, t1]) */
export const talkAt = (segs: [number, number][], t: number) => {
  for (const [a, b] of segs) if (t >= a && t < b) return (Math.sin((t - a) * 23) + Math.sin((t - a) * 13.7)) > 0.2 ? 1 : 0;
  return undefined;
};
export type { Expr, ArmPose, PropK };
