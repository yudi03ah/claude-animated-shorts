// Timeline of "Tsunami Sirup Gula yang Menghancurkan Kota" (the Great Molasses Flood, Boston, 15 Jan 1919):
// shots timed to the narration (shorts/molasses/voice/words.json, frames = word start x 30), the story state of the
// tank (leaks, paint, rivets, burst), the flood physics (a radial wave out of the tank) and the camera grammar of the
// template: smootherstep glides 18-40 f, cuts on big jumps, every hold creeps, 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 2020;
export const D0 = 0; // ground level (build.ts places houses on it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- the place (metres; y up; Commercial Street runs along x) ----------------
export const TANK: V3 = [0, 0, -24]; // tank centre on the ground
export const TR = 13.5, TH = 15; // 27 m across, 15 m tall (90 x 50 ft)
export const QUAY = -42; // harbour edge (water for z < QUAY)
export const WATER_Y = -1.6;
export const EL_Y = 7.2; // top of the elevated railway girders
export const FIREHOUSE: V3 = [-34, 0, -16];
export const DOOR: V3 = [6, 0, 9.5]; // the doorstep of the last shot (south row, fronts at z = 9.5)
export const PLATE: V3 = [20.5, 0, -30.2]; // torn plate the investigator studies
export const BOARD: V3 = [15.6, 0, -27.6]; // chalkboard
export const BENCH: V3 = [40, 0, -34]; // inspector's bench
/** a point on the tank wall at angle a (0 = toward the street, +z; positive toward +x), height y */
export const wall = (a: number, y: number, out = 0): V3 => [TANK[0] + (TR + out) * Math.sin(a), y, TANK[2] + (TR + out) * Math.cos(a)];

// ---------------- the flood (sb = seconds since the burst) ----------------
/** speed factor by direction: fastest toward the street (+z), slow toward the harbour */
export const dirK = (th: number) => 1 + 0.25 * Math.cos(th) - 0.15 * Math.cos(th) ** 2 + (Math.cos(th) < 0 ? 0.45 * Math.cos(th) : 0);
/** front radius from the tank centre */
export const frontR = (th: number, sb: number) => (sb <= 0 ? 0 : TR + 92 * (1 - Math.exp(-sb / 5.5)) * dirK(th));
export const crestH = (sb: number) => 7.2 * Math.exp(-sb / 2.6) + 0.35;
export const settle = (sb: number) => 0.85 * (1 - Math.exp(-sb / 2.5));
/** molasses surface height at (x, z); <= 0 means dry */
export const floodH = (x: number, z: number, sb: number) => {
  if (sb <= 0) return 0;
  const dx = x - TANK[0], dz = z - TANK[2], r = Math.hypot(dx, dz), th = Math.atan2(dx, dz);
  const R = frontR(th, sb), C = crestH(sb), S = settle(sb), W = 2.6 + 1.6 * sb;
  // the collapsing column of the tank's contents
  const core = TH * Math.max(0, 1 - sb / 1.1) ** 1.4 * Math.exp(-((r / (TR * (1 + 0.6 * sb))) ** 4));
  let h = 0;
  if (r <= R) h = S * (0.75 + 0.25 * Math.exp(-r / 40)) + C * Math.exp(-(((R - r) / W) ** 2));
  else if (r < R + 2.2) h = (S + C) * (1 - (r - R) / 2.2) ** 1.6;
  return Math.max(h, core);
};
/** stiffening with the evening cold (0 runny .. 1 stiff): slows ripples, dulls the gloss */
export const coldK = (light: Light) => (light === "golden" ? 1 : 0);

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type TankState = "grey" | "leak" | "paint" | "brown" | "pop" | "burst" | "wreck";
export type ShotDef = {
  id: number; a: number; b: number; light: Light; cast: string;
  /** seconds since the burst at shot time t (negative / -999 = before) */
  sb: (t: number) => number;
  tank: TankState; paint?: (t: number) => number; roofOff?: boolean; train?: boolean; flood?: boolean;
  sunAz?: number; sunEl?: number;
  /** world direction TOWARD the sun (overrides the camera-relative az/el) */
  sunDir?: V3;
};
const F = (f: number) => f / FPS;
const before = () => -999;
export const SHOTS: ShotDef[] = [
  // hook (flash-forward): stroll, burst on "tiba-tiba" (83), the wave at the lens ~170, flash 178 (slow motion x0.26)
  { id: 1, a: 0, b: 186, light: "day", cast: "hook", sunAz: 165, sb: (t) => (t < F(83) ? -1 : (t - F(83)) * 0.26), tank: "burst", flood: true },
  { id: 2, a: 186, b: 270, light: "day", cast: "glazed", sb: () => 40, tank: "wreck", flood: true },
  { id: 3, a: 270, b: 405, light: "day", cast: "aerial", sb: before, tank: "grey", train: true, sunAz: 140 },
  { id: 4, a: 405, b: 554, light: "day", cast: "base", sb: before, tank: "grey", roofOff: true },
  { id: 5, a: 554, b: 609, light: "day", cast: "kids", sb: before, tank: "leak" },
  { id: 6, a: 609, b: 680, light: "day", cast: "boss", sb: before, tank: "leak" },
  { id: 7, a: 680, b: 825, light: "day", cast: "painters", sb: before, tank: "paint", sunAz: 200, paint: (t) => lin([[F(680), 0.12], [F(742), 0.45], [F(825), 0.97]], t) },
  { id: 8, a: 825, b: 936, light: "day", cast: "noon", sb: (t) => (t - F(936)), tank: "pop", train: true },
  { id: 9, a: 936, b: 962, light: "day", cast: "burst", sb: (t) => (t - F(936)) * 0.55, tank: "burst", flood: true },
  { id: 10, a: 962, b: 1110, light: "day", cast: "run", sb: (t) => (t < F(1051) ? 0.5 + (t - F(962)) * 0.28 : 2.2 + (t - F(1051)) * 2.2), tank: "burst", flood: true },
  { id: 11, a: 1110, b: 1210, light: "day", cast: "smash", sb: (t) => (t < F(1164) ? 0.95 + (t - F(1110)) * 0.45 : 30 + (t - F(1164))), tank: "burst", flood: true },
  { id: 12, a: 1210, b: 1310, light: "golden", cast: "cold", sunDir: [-0.55, 0.42, -0.72], sb: () => 3600, tank: "wreck", flood: true },
  { id: 13, a: 1310, b: 1410, light: "golden", cast: "stuck", sunDir: [-0.55, 0.42, -0.72], sb: () => 3600, tank: "wreck", flood: true },
  { id: 14, a: 1410, b: 1590, light: "golden", cast: "rescue", sb: () => 5400, tank: "wreck", flood: true, sunDir: [-0.55, 0.42, -0.72] },
  { id: 15, a: 1590, b: 1755, light: "day", cast: "probe", sb: before, tank: "wreck" },
  { id: 16, a: 1755, b: 1870, light: "day", cast: "inspect", sb: before, tank: "wreck" },
  { id: 17, a: 1870, b: TOTAL, light: "golden", cast: "kid", sb: before, tank: "wreck", sunAz: 35, sunEl: 10 },
];
/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 12: 8, 15: 8, 17: 8 };
export const FLASH_AT = 178;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** rivet pops before the burst (story seconds relative to the burst) */
export const POPS = [-1.05, -0.8, -0.58, -0.4, -0.25, -0.12];
/** firehouse knocked off its foundation: 0 .. 1 */
export const firehouseK = (id: number, sb: number) => (id >= 12 || (id === 11 && sb > 20) ? 1 : id === 11 ? smooth((sb - 1.3) / 0.6) : 0);
/** elevated railway girder bent by the wave: 0 .. 1 */
export const elBendK = (id: number, sb: number) => (id === 15 || id === 16 || id === 17 ? 0 : sb > 0.9 ? smooth((sb - 0.9) / 0.8) : 0);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const slide = (s: (f: number) => Shot, f0: number, v: V3) => (f: number): Shot => {
  const c = s(f), d = (f - f0) / FPS;
  return { ...c, pos: [c.pos[0] + v[0] * d, c.pos[1] + v[1] * d, c.pos[2] + v[2] * d], look: [c.look[0] + v[0] * d, c.look[1] + v[1] * d, c.look[2] + v[2] * d] };
};

// framings
const S1a = slide((f) => dolly([7.5, 1.75, 3.4], [-3, 1.45, 1.6], pushK(f, 0, 0.002), { fov: 42 }), 0, [0.55, 0, 0]);
const S1b = (f: number) => dolly([13, 1.1, 6.5], [-2, 7.5, -16], pushK(f, 100, 0.0025, 0.006, 30), { fov: 52, roll: -0.04 });
const S1c = (f: number) => dolly([0.0, 1.5, 8.4], [-2.0, 2.4, 3.2], pushK(f, 144, 0.004), { fov: 42, roll: 0.05 });
const S2a = (f: number) => dolly([-3.2, 1.25, 6.1], [-4, 0.95, 2.8], pushK(f, 186, 0.0025, 0.006, 30), { fov: 38 });
const S3a = (f: number) => zoom([-52, 36, -104], [6, 3, -6], 44, pushK(f, 266, 0.0018));
const S3b = (f: number) => zoom([-34, 26, -92], [4, 4, -10], 40, pushK(f, 364, 0.0015, 0.005, 30));
const S4a = (f: number) => dolly([10.5, 0.9, -5.2], [1.5, 13, -15], pushK(f, 405, 0.0022), { fov: 54, roll: 0.03 });
const S4b = (f: number) => dolly([9, 27, -8], [0, 11, -24], pushK(f, 484, 0.0028), { fov: 50 });
const S5a = (f: number) => dolly([6.4, 1.3, -4.6], [5.0, 1.25, -10.8], pushK(f, 554, 0.0028), { fov: 40, roll: -0.03 });
const S6a = (f: number) => dolly([-4.9, 1.75, -2.6], [-5.3, 1.35, -10.2], pushK(f, 609, 0.0025), { fov: 40 });
const S6b = (f: number) => dolly([-4.4, 1.7, -4.4], [-4.8, 1.45, -10.0], pushK(f, 646, 0.002), { fov: 38, roll: 0.04 });
const S7a = (f: number) => zoom([24, 3.4, -5.2], [-1, 6.5, -21], 48, pushK(f, 676, 0.0018));
const S7b = (f: number) => dolly([-6.3, 2.5, -7.2], [-7.6, 2.2, -12.2], pushK(f, 742, 0.0025, 0.005, 30), { fov: 40, roll: -0.035 });
const S8a = slide((f) => dolly([-19, 2.3, 6.6], [7, 5.2, -12], pushK(f, 825, 0.0015), { fov: 46 }), 825, [0.35, 0, 0]);
const S8b = (f: number) => dolly([3.6, 2.4, -7.3], [2.25, 2.9, -10.95], pushK(f, 893, 0.003, 0.007, 30), { fov: 38 });
const S9a = (f: number) => dolly([50, 19, -9], [0, 6, -24], pushK(f, 936, 0.003), { fov: 46, roll: 0.045 });
const S10a = slide((f) => dolly([31, 1.65, 3.2], [12, 2.4, -1.0], pushK(f, 962, 0.002), { fov: 46 }), 962, [2.2, 0, 0]);
const S10b = (f: number) => dolly([23, 2.6, 14.5], [3, 3.6, -2], pushK(f, 1018, 0.0025), { fov: 48, roll: -0.04 });
const S10c = (f: number) => dolly([30, 62, 34], [0, 0, -12], pushK(f, 1051, 0.0015), { fov: 50 });
const S11a = (f: number) => zoom([-50, 6, -38], [-28, 4, -15], 46, pushK(f, 1106, 0.002));
const S11b = (f: number) => dolly([6.6, 1.9, 8.6], [6.4, 1.0, 1.2], pushK(f, 1164, 0.0025, 0.006, 30), { fov: 46, roll: 0.035 });
const S12a = (f: number) => zoom([-10.1, 2.05, 5.9], [-10, 2.0, 3.7], 36, pushK(f, 1206, 0.002, 0.006, 30));
const S12b = (f: number) => dolly([-22, 4.2, -6], [0, 1, -2], pushK(f, 1249, 0.0018), { fov: 46 });
const S13a = (f: number) => dolly([4.4, 1.45, 6.0], [1.6, 1.0, 2.0], pushK(f, 1310, 0.0025), { fov: 40 });
const S13b = (f: number) => dolly([3.0, 1.3, 4.9], [1.7, 1.0, 2.0], pushK(f, 1352, 0.002, 0.005, 30), { fov: 38, roll: -0.04 });
const S14a = (f: number) => dolly([-20, 6, -12], [-2, 0.8, 0], pushK(f, 1406, 0.0015), { fov: 46 });
const S14b = (f: number) => dolly([9.5, 1.65, 5.2], [3, 1.25, 1.2], pushK(f, 1505, 0.002), { fov: 42 });
const S15a = (f: number) => dolly([20.6, 1.45, -25.9], [20.0, 0.95, -29.6], pushK(f, 1590, 0.0028), { fov: 40, roll: 0.03 });
const S15b = (f: number) => dolly([16.25, 1.8, -22.3], [15.9, 1.6, -27.3], pushK(f, 1677, 0.0025, 0.006, 30), { fov: 40 });
const S16a = (f: number) => dolly([41.8, 1.8, -30.6], [40.1, 1.05, -33.6], pushK(f, 1755, 0.0025), { fov: 40 });
const S16b = (f: number) => dolly([42.3, 1.75, -31.1], [41.9, 0.95, -34.1], pushK(f, 1813, 0.002, 0.006, 30), { fov: 40, roll: 0.035 });
const S17a = (f: number) => dolly([6.6, 1.0, 6.6], [6.0, 0.95, 8.8], pushK(f, 1866, 0.0025, 0.005, 30), { fov: 38 });
/** crane out over the street to the harbour at sunset */
const S17b = (f: number): Shot => {
  const a = S17a(1958), s = glide((f - 1958) / 62), r = 1 - s, C: V3 = [8, 9, 4], B: V3 = [18, 26, 20], L: V3 = [-2, 2, -30];
  return { pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * B[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * s) as V3, fov: (a.fov ?? 40) + (46 - (a.fov ?? 40)) * s, roll: 0 };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 100, cut: true, s: S1b }, { f: 144, cut: true, s: S1c }],
  2: [{ f: 186, s: S2a }, { f: 227, dur: 20, s: rolled(S2a, 0.04) }],
  3: [{ f: 266, s: S3a }, { f: 364, dur: 30, s: S3b }],
  4: [{ f: 405, s: S4a }, { f: 484, cut: true, s: S4b }],
  5: [{ f: 554, s: S5a }],
  6: [{ f: 609, s: S6a }, { f: 646, dur: 22, s: S6b }],
  7: [{ f: 676, s: S7a }, { f: 742, cut: true, s: S7b }],
  8: [{ f: 825, s: S8a }, { f: 893, cut: true, s: S8b }],
  9: [{ f: 936, s: S9a }],
  10: [{ f: 962, s: S10a }, { f: 1018, cut: true, s: S10b }, { f: 1051, cut: true, s: S10c }],
  11: [{ f: 1106, s: S11a }, { f: 1164, cut: true, s: S11b }],
  12: [{ f: 1206, s: S12a }, { f: 1249, cut: true, s: S12b }],
  13: [{ f: 1310, s: S13a }, { f: 1352, dur: 26, s: S13b }],
  14: [{ f: 1406, s: S14a }, { f: 1505, cut: true, s: S14b }],
  15: [{ f: 1586, s: S15a }, { f: 1677, cut: true, s: S15b }],
  16: [{ f: 1751, s: S16a }, { f: 1813, cut: true, s: S16b }],
  17: [{ f: 1866, s: S17a }, { f: 1958, cut: true, s: S17b }],
};

// impact kicks (story time in seconds of the film): burst, rivet pops, the firehouse, the stamp, the wave at the lens
const KICKS: [number, number][] = [[F(936), 1.8], [F(905), 0.35], [F(913), 0.35], [F(920), 0.4], [F(927), 0.45], [F(931), 0.5],
  [F(1137), 0.9], [F(1851), 0.5], [F(166), 0.7]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: () => [-3, 1.6, 1.6] }, // strollers MS
  { f: 100, cInf: 0 }, // the wave over the roofs: sharp
  { f: 144, cInf: 14, focus: () => [-2.2, 1.6, 4.2] }, // shocked face, the wave soft behind
  { f: 186, cInf: 14, focus: () => [-4, 1.1, 2.8] }, // glazed man
  { f: 270, cInf: 0 }, // aerial
  { f: 405, cInf: 6 }, // low angle up the tank: mild
  { f: 484, cInf: 0 }, // inside the tank
  { f: 554, cInf: 13 }, // leak CU (focus = look)
  { f: 609, cInf: 11 }, // worker + boss MS
  { f: 680, cInf: 0 }, // painters wide
  { f: 742, cInf: 12 }, // painter MS
  { f: 825, cInf: 0 }, // noon street
  { f: 893, cInf: 14 }, // rivets CU
  { f: 936, cInf: 0 }, // burst, running, aerial
  { f: 1018, cInf: 7 }, // under the El
  { f: 1051, cInf: 0 },
  { f: 1164, cInf: 11 }, // trapped people MS
  { f: 1210, cInf: 15, focus: () => [-10, 2.0, 3.6] }, // thermometer CU
  { f: 1249, cInf: 0 }, // golden flood wide
  { f: 1310, cInf: 12 }, // stuck man + sailor
  { f: 1410, cInf: 0 }, // aftermath wide
  { f: 1505, cInf: 10 }, // stretcher MS
  { f: 1590, cInf: 13 }, // investigator + plate
  { f: 1677, cInf: 10 }, // chalkboard
  { f: 1755, cInf: 12 }, // inspector
  { f: 1870, cInf: 14 }, // kid CU
  { f: 1958, dur: 40, cInf: 0 }, // crane out
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
