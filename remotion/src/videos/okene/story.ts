// Timeline of the Harrison Okene short (Jascon-4, off Nigeria, 26 May 2013): shots timed to the supplied ElevenLabs
// narration (shorts/okene/voice/words.json + phrases.json, frame = phrase start x 30), ship physics (swells, the
// capsize, the sinking), and the template camera grammar (smootherstep glides, cuts on big jumps, creeping holds,
// 7-frame flip kicks). Places: the storm surface around the tug, the seabed wreck at 30 m, the flooded corridor and
// the air-pocket cabin (built away from the wreck at ROOM), and the dive support vessel's deck.
export const FPS = 30;
export const TOTAL = 2404;
export const D0 = 0;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return pts[pts.length - 1][1];
};
const F = (f: number) => f / FPS;

// ---------------- places ----------------
export const SEABED = -30;
export const WRECK_Y = -24; // inverted tug: keel up at -21, wheelhouse roof 1 m into the sand
export const ROOM: V3 = [300, -41, 0]; // corridor floor (old ceiling) start; corridor x 300..314, cabin x 314..318.4
export const WL = -38.4; // water line inside the cabin: 1 m air pocket under the old floor at -37.4
export const LEDGE: V3 = [317.9, WL - 0.05, 0.4];
export const DSV: V3 = [0, 0, -140]; // dive support vessel (deck scenes, seen from below during the dive)

// ---------------- the ship ----------------
/** storm swell height at (x, z) and time t (s); the rogue wave runs in from +z in shot 5 */
export const swell = (x: number, z: number, t: number, calm = 0) => {
  const k = 1 - calm;
  let h = k * (1.1 * Math.sin(0.11 * x + 0.9 * t) + 0.8 * Math.sin(0.07 * z - 0.7 * t + 1.3) + 0.35 * Math.sin(0.23 * (x + z) + 1.7 * t));
  if (t > F(560) && t < F(700)) { const zw = 70 - 26 * (t - F(560)); h += 7.5 * Math.exp(-(((z - zw) / 9) ** 2)) * smooth((t - F(560)) / 0.8); }
  return h + 0.25 * calm * Math.sin(0.15 * x + 0.5 * t);
};
export type ShipPose = { pos: V3; rot: V3 };
/** the tug: riding the swells, hit broadside, rolling over (about its long x axis) and sinking to the seabed */
export const shipPose = (id: number, t: number): ShipPose => {
  if (id !== 4 && id !== 5) return { pos: [0, WRECK_Y, 0], rot: [Math.PI, 0, 0.04] };
  const h = swell(0, 0, t), slope = (swell(0, 2, t) - swell(0, -2, t)) / 4, pitch = (swell(3, 0, t) - swell(-3, 0, t)) / 6;
  const roll = id === 5 ? Math.PI * smooth((t - F(628)) / 2.2) : 0;
  const sink = id === 5 ? smooth((t - F(700)) / 3.2) : 0;
  const y = (1 - sink) * (h - 0.4 * Math.min(1, roll)) + sink * WRECK_Y;
  return { pos: [0, y, 0], rot: [Math.atan(slope) * 0.8 * (1 - Math.min(1, roll)) + roll, 0, Math.atan(pitch) * 0.6 * (1 - sink) + 0.04 * sink] };
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "storm" | "deep" | "dark";
export type ShotDef = { id: number; a: number; b: number; light: Light; cast: string; cut?: "near"; sea?: "storm" | "calm"; sunAz?: number; sunEl?: number; sunDir?: V3 };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 267, light: "dark", cast: "pov" },
  { id: 2, a: 267, b: 308, light: "dark", cast: "react" },
  { id: 3, a: 308, b: 433, light: "deep", cast: "wreck" },
  { id: 4, a: 433, b: 586, light: "storm", cast: "storm", sea: "storm" },
  { id: 5, a: 586, b: 795, light: "storm", cast: "capsize", sea: "storm" },
  { id: 6, a: 795, b: 937, light: "dark", cast: "trapped" },
  { id: 7, a: 937, b: 1005, light: "dark", cast: "pocket" },
  { id: 8, a: 1005, b: 1093, light: "deep", cast: "cutaway", cut: "near" },
  { id: 9, a: 1093, b: 1335, light: "dark", cast: "survive" },
  { id: 10, a: 1335, b: 1398, light: "dark", cast: "time" },
  { id: 11, a: 1398, b: 1616, light: "deep", cast: "divers", sea: "calm" },
  { id: 12, a: 1616, b: 1778, light: "dark", cast: "light" },
  { id: 13, a: 1778, b: 1931, light: "dark", cast: "alive" },
  { id: 14, a: 1931, b: 2030, light: "deep", cast: "ascent", sea: "calm" },
  { id: 15, a: 2030, b: 2148, light: "golden", cast: "deck", sea: "calm", sunAz: 20, sunEl: 8 },
  { id: 16, a: 2148, b: TOTAL, light: "deep", cast: "end", cut: "near", sea: "calm" },
];
export const XFADE: Record<number, number> = { 4: 10, 6: 8, 11: 8, 15: 8, 16: 10 };
export const FLASH_AT = -100; // no flash in this short
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
/** the grab in the opening (POV) and in shot 12: 0 open .. 1 closed */
export const GRAB1 = 213, GRAB2 = 1722;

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
  for (let i = 1; i < keys.length; i++) { const k = keys[i]; if (f < k.f) break; cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24))); }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0); let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const orbit = (c: V3, r: number, h: number, a0: number, w: number, f0: number, look: V3, fov = 42) => (f: number): Shot => {
  const a = a0 + w * (f - f0) / FPS;
  return { pos: [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)], look, fov };
};
const R = ROOM;
// 1 POV: glide down the flooded corridor into the cabin, tilt up to the surface, the hand comes down
const S1a = (f: number): Shot => { const x = 302.2 + 9.6 * glide(f / 132); return { pos: [x, -39.9 + 0.06 * Math.sin(f / 9), 0.05 * Math.sin(f / 13)], look: [x + 4, -39.85, 0.25 * Math.sin(f / 21)], fov: 56, roll: 0.03 * Math.sin(f / 17) }; };
const S1b = (f: number): Shot => dolly([315.2, -40.1, 0.3], [316.6, WL - 0.1, 0.2], pushK(f, 120, 0.003, 0.007, 30), { fov: 54, roll: -0.04 });
const S2a = (f: number) => dolly([316.9, -39.25, 1.6], [315.9, -39.35, 0.5], pushK(f, 267, 0.004), { fov: 40, roll: 0.05 });
const S3a = orbit([0, -26, 0], 26, 2.5, 0.9, 0.06, 308, [0, -26.5, 0], 44);
const S4a = (f: number) => { const a = 0.7 + 0.08 * (f - 433) / FPS; return { pos: [34 * Math.sin(a), 12, 34 * Math.cos(a)] as V3, look: [0, 2.5, 0] as V3, fov: 44 }; };
const S5a = (f: number) => dolly([6, 5.5, 30], [0, 3, 0], pushK(f, 586, 0.002), { fov: 46, roll: -0.04 });
const S5b = (f: number) => dolly([18, 6, 20], [0, 4.5, 0], pushK(f, 628, 0.002), { fov: 48, roll: 0.05 });
const S5c = (f: number): Shot => { const y = shipPose(5, f / FPS).pos[1]; return { pos: [16, y + 4.5 - 0.02 * (f - 700), 15], look: [0, y - 1, 0], fov: 48, roll: 0.03 }; };
const S6a = (f: number): Shot => { const x = 304.5 + 1.15 * (f - 795) / FPS; return { pos: [x + 1.6, -39.9, 0.62], look: [x - 0.4, -40.0, -0.1], fov: 50, roll: 0.04 }; };
const S6b = (f: number) => dolly([313.2, -40.2, -0.5], [309.5, -39.9, 0.2], pushK(f, 871, 0.003), { fov: 46, roll: -0.05 });
const S7a = (f: number) => dolly([317.3, WL + 0.3, 1.9], [316.2, WL + 0.15, 0.2], pushK(f, 937, 0.004, 0.008, 30), { fov: 40 });
const S8a = orbit([3.5, -26, -1.6], 12, 0.8, Math.PI - 0.35, 0.05, 1005, [3.8, -26.3, -1.6], 44);
const S9a = (f: number) => dolly([316.0, WL + 0.75, 1.9], [317.8, WL + 0.6, 0.35], pushK(f, 1093, 0.0022), { fov: 40, roll: 0.03 });
const S9b = (f: number) => dolly([317.0, WL + 0.2, 1.6], [317.9, WL - 0.1, 0.4], pushK(f, 1187, 0.0025), { fov: 42, roll: -0.04 });
const S9c = (f: number) => dolly([314.6, WL + 0.85, -1.6], [317.4, WL + 0.3, 0.6], pushK(f, 1260, 0.002), { fov: 46 });
const S10a = (f: number) => dolly([317.0, WL + 0.7, 1.2], [317.9, WL + 0.6, 0.4], pushK(f, 1335, 0.004), { fov: 38, roll: 0.06 * Math.sin(f / 20) });
const S11a = (f: number): Shot => { const d = (f - 1398) / FPS; return { pos: [22, -12 - 1.2 * d, 30], look: [9, -14 - 1.6 * d, 12], fov: 46, roll: 0.03 }; };
const S11b = (f: number) => dolly([1.5, -28.2, -11], [-2.6, -27.8, -3.8], pushK(f, 1484, 0.0025), { fov: 44, roll: -0.03 });
const S12a = (f: number) => dolly([315.0, WL + 0.55, 1.7], [317.6, WL + 0.35, 0.4], pushK(f, 1616, 0.003, 0.007, 30), { fov: 44 });
const S12b = (f: number) => dolly([315.6, -39.6, 1.9], [316.3, WL - 0.45, 0.2], pushK(f, 1690, 0.004), { fov: 44, roll: 0.05 });
const S13a = (f: number) => dolly([314.4, WL + 0.6, 1.6], [317.3, WL + 0.3, 0.45], pushK(f, 1778, 0.0025, 0.006, 30), { fov: 46, roll: -0.03 });
const S14a = (f: number): Shot => { const d = (f - 1931) / FPS; return { pos: [6, -24 + 3.0 * d, 9], look: [1, -22.5 + 3.1 * d, 1.5], fov: 44, roll: 0.03 }; };
const S15a = (f: number) => dolly([DSV[0] - 13.5, 3.6, DSV[2] + 7.0], [DSV[0] - 17.6, 2.7, DSV[2] + 0.4], pushK(f, 2030, 0.0025), { fov: 42 });
const S16a = orbit([3.5, -26, -1.6], 14, 1.2, Math.PI + 0.3, 0.05, 2148, [3.8, -26.3, -1.6], 44);
const S16b = (f: number): Shot => {
  const a = S16a(2252), s = glide((f - 2252) / 140);
  return { pos: [a.pos[0] + 4 * s, a.pos[1] + 24 * s, a.pos[2] - 8 * s], look: [3.8, -26.3 + 28 * s, -1.6], fov: 44 + 6 * s, roll: 0 };
};
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 120, dur: 30, s: S1b }],
  2: [{ f: 267, s: S2a }],
  3: [{ f: 308, s: S3a }],
  4: [{ f: 428, s: S4a }],
  5: [{ f: 586, s: S5a }, { f: 628, cut: true, s: S5b }, { f: 700, cut: true, s: S5c }],
  6: [{ f: 791, s: S6a }, { f: 871, cut: true, s: S6b }],
  7: [{ f: 937, s: S7a }],
  8: [{ f: 1005, s: S8a }],
  9: [{ f: 1093, s: S9a }, { f: 1187, cut: true, s: S9b }, { f: 1260, cut: true, s: S9c }],
  10: [{ f: 1335, s: S10a }],
  11: [{ f: 1394, s: S11a }, { f: 1484, cut: true, s: S11b }],
  12: [{ f: 1616, s: S12a }, { f: 1690, cut: true, s: S12b }],
  13: [{ f: 1778, s: S13a }],
  14: [{ f: 1931, s: S14a }],
  15: [{ f: 2026, s: S15a }],
  16: [{ f: 2144, s: S16a }, { f: 2252, cut: true, s: S16b }],
};
const KICKS: [number, number][] = [[F(GRAB1), 1.0], [F(612), 1.6], [F(640), 0.8], [F(950), 0.6], [F(GRAB2), 1.0], [F(1785), 0.7]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 8 }, { f: 120, cInf: 12 }, { f: 267, cInf: 14 }, { f: 308, cInf: 0 }, { f: 433, cInf: 0 }, { f: 795, cInf: 10 },
  { f: 937, cInf: 14 }, { f: 1005, cInf: 0 }, { f: 1093, cInf: 12 }, { f: 1260, cInf: 8 }, { f: 1335, cInf: 14 }, { f: 1398, cInf: 0 },
  { f: 1484, cInf: 8 }, { f: 1616, cInf: 12 }, { f: 1690, cInf: 14 }, { f: 1778, cInf: 12 }, { f: 1931, cInf: 6 }, { f: 2030, cInf: 10 },
  { f: 2148, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)], k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
