// SEQ 15-16 (517.0 - 593.7 s): the wave of light takes the city home, the old district stays, Bima is refused, the
// red mark, the toy car, the key's symbol, the second door of light, the run as the tower falls, 3-2-1, white.
import { S, K, A, dof, dofK, ex, talk, glowAt, sparks, Shot } from "./lib";
import { ARM, fxDiagram, fxSpark } from "../toon";
import { FxSpec, kick, withShake, clamp01, smooth, hash, q } from "../core";
import { walkers } from "../crowd";
import { COUNT } from "./seq2";
const GT = { broken: 1, signal: 0, busX: 26, shift: 0.6, crack: 1, drive: 0 };
const page = (kind: number, x: number, y: number, z: number, w: number): FxSpec => ({ key: `diagram${kind}`, cw: 1024, ch: 640, draw: (p) => fxDiagram(p, kind), x, y, z, w, h: w * 0.625, kind: "hard", color: [0.95, 0.92, 0.85], flat: true });
/** light motes rising where things dissolve */
const rise = (t: number, n: number, cx: number, cz: number, r: number, y0 = 0, space?: string): FxSpec[] => Array.from({ length: n }, (_, i) => {
  const u = ((t * 0.5 + hash(i, 1)) % 1);
  return glowAt(cx + (hash(i, 2) - 0.5) * r * 2, y0 + u * r * 1.2, cz + (hash(i, 3) - 0.5) * r * 2, r * 0.05 * (1 - u * 0.5), [1.6, 1.6, 1.9], 0.9 * (1 - u), space);
});
export const SEQ7: Shot[] = [
  S(172, 517.0, 520.0, "mini", "mini", "A wave of light spreads across the whole city", {
    cam: K([517.0, [60, 140, 150], [40, 0, 0], 44], [520.0, [50, 130, 140], [30, 0, 0], 44]), st: { ...GT, gate: 1, vanish: (t) => 20 + 60 * (t - 517.0), keep: 0 }, cull: false,
    fx: (t) => rise(t, 30, 100, 0, 60, 0) }),
  S(173, 520.0, 524.4, "mini", "mini", "Streets, buildings, cars and people dissolve back to where they belong", {
    cam: K([520.0, [-10, 2, 14], [20, 8, -10], 46], [524.4, [-12, 2.2, 15], [20, 10, -10], 46]), st: { ...GT, gate: 1, vanish: (t) => 200 + 22 * (t - 520) },
    cast: (t) => walkers(10, -4, 30, -12, 10, t, { mode: "walk", dir: Math.PI / 2, expr: "awe", y: 0.18 }).map((p, i) => ({ ...p, dim: 1 + 2 * clamp01((t - 521 - i * 0.2) / 1.5), scale: 1 - clamp01((t - 522 - i * 0.2) / 1.2) })),
    fx: (t) => rise(t, 26, 8, -2, 14, 0) }),
  S(174, 524.4, 529.2, "oldtown", "sepia", "But the old district where Bima lives stays inside the case", {
    cam: K([524.4, [-40, 30, 40], [10, 0, 0], 44], [529.2, [-36, 26, 36], [14, 0, 0], 44]), st: { gateOn: 1 }, cull: false,
    fx: (t) => rise(t, 20, 160, 0, 40, 0) }),
  S(175, 529.2, 533.6, "mini", "mini", "Bima tries to step through the gate", {
    cam: K([529.2, [150, 2.2, -9], [161, 2.2, 0.4], 44], [533.6, [151, 2.2, -8.6], [161, 2.2, 0.4], 40]), st: { ...GT, gate: 1, vanish: 900 }, cull: false,
    cast: (t) => [A("bima", 158.5 + 2.6 * clamp01((t - 529.3) / 3.6), 0.4, { y: 0.18, mode: "walk", phase: (t * 1.3) % 1, heading: Math.PI / 2, expr: "worried", view: "back", arms: [null, ARM.hold(1, "toycar")] }),
      A("rian", 155.5, -1.2, { y: 0.18, expr: "worried", heading: 1.4, view: "back" }), A("lila", 155.0, 1.4, { y: 0.18, expr: "worried", heading: 1.6, view: "back" })] }),
  S(176, 533.6, 535.7, "mini", "mini", "The light pushes him back", {
    cam: withShake(K([533.6, [158, 1.2, -4.2], [161.4, 1.0, 0.4], 36], [535.7, [157.8, 1.2, -4.0], [160.4, 0.9, 0.4], 36]), (t) => kick([533.65], 2)(t)), st: { ...GT, gate: 1, vanish: 900 }, cull: false,
    cast: (t) => { const k = smooth((t - 533.65) / 0.6); return [A("bima", 161.4 - 1.4 * k, 0.4, { y: 0.18, mode: k > 0.9 ? "sit" : "fall", expr: ex(t, [533.6, "shock"], [534.8, "sad"]), heading: Math.PI / 2 })]; },
    fx: (t) => (t < 534.3 ? [glowAt(162, 1.2, 0.4, 3, [1.8, 1.8, 2.2], 0.8)] : []) }),
  S(177, 535.7, 540.1, "mini", "mini", "Rian opens the blueprint book: a red mark on the map", {
    cam: K([535.7, [156.4, 1.65, -0.8], [156.4, 1.0, -1.5], 34], [540.1, [156.45, 1.5, -0.9], [156.4, 1.0, -1.5], 30]), st: { ...GT, gate: 1, vanish: 900 }, cull: false,
    fx: () => [page(1, 156.4, 1.0, -1.5, 0.9)], dof: dof(6, [156.4, 1.0, -1.5]) }),
  S(178, 540.1, 546.4, "mini", "mini", "The old district uses a different return path, cut since the very first test", {
    cam: K([540.1, [156.2, 1.5, -1.0], [156.1, 1.0, -1.6], 30], [546.4, [156.7, 1.35, -1.1], [156.75, 1.0, -1.55], 22]), st: { ...GT, gate: 1, vanish: 900 }, cull: false,
    fx: () => [page(1, 156.4, 1.0, -1.5, 0.9)], dof: dof(8, [156.5, 1.0, -1.55]) }),
  S(179, 546.4, 551.2, "mini", "mini", "Bima looks down, then hands his red toy car to Rian", {
    cam: K([546.4, [158.2, 1.1, -3.2], [157.2, 1.0, -0.8], 34], [551.2, [158.0, 1.05, -2.9], [157.2, 0.95, -0.8], 30]), st: { ...GT, gate: 1, vanish: 900 }, cull: false,
    cast: (t) => [A("bima", 157.9, -0.2, { y: 0.18, expr: ex(t, [546.4, "sad"], [548.6, "warm"]), headTilt: t < 548 ? 8 : 0, arms: [null, t < 548.4 ? ARM.hold(1, "toycar") : ARM.give(1, "toycar")], heading: -2.4 }),
      A("rian", 156.4, -1.2, { y: 0.18, mode: "kneel", expr: "sad", heading: 1.0, arms: [null, t > 549.2 ? ARM.hold(1, "toycar") : ARM.reach(1, 0.7, 0.2)] })], dof: dof(9, [157.2, 1.0, -0.6]) }),
  S(180, 551.2, 554.9, "mini", "mini", "'Please tell my brother I still remember him'", {
    cam: K([551.2, [156.9, 1.22, -1.7], [157.9, 1.16, -0.2], 32], [554.9, [156.95, 1.22, -1.75], [157.9, 1.16, -0.2], 28]), st: { ...GT, gate: 1, vanish: 900 }, cull: false,
    cast: (t) => [A("bima", 157.9, -0.2, { y: 0.18, expr: "warm", talk: talk(t, [551.25, 554.31]), facing: -1 })], dof: dof(13, [157.9, 1.16, -0.2]) }),
  S(181, 554.9, 557.8, "mini", "mini", "Rian stares at the operator key in his hand", {
    cam: K([554.9, [156.0, 1.25, -1.6], [156.4, 0.95, -1.2], 28], [557.8, [156.05, 1.22, -1.55], [156.4, 0.95, -1.2], 24]), st: { ...GT, gate: 1, vanish: 900 }, cull: false,
    cast: () => [A("rian", 156.4, -1.2, { y: 0.18, mode: "kneel", expr: "curious", heading: 1.0, arms: [ARM.hold(-1, "key"), ARM.hold(1, "toycar")] })],
    fx: () => [glowAt(156.3, 0.95, -1.15, 0.5, [0.4, 1.4, 1.6], 0.7)], dof: dof(12, [156.35, 0.95, -1.2]) }),
  S(182, 557.8, 564.1, "tower", "tower", "The key carries the same symbol as the old path's lock in the tower", {
    cam: K([557.8, [3.6, 2.0, 1.5], [4.95, 2.15, 1.5], 30], [561.0, [3.8, 1.8, 1.5], [4.95, 1.45, 1.5], 30], [564.1, [3.9, 1.6, 1.4], [4.95, 1.45, 1.5], 24]), st: { lever: 1, linked: 1, weight: 1, pin: 1, key: (t) => 0.15 + 0.25 * Math.sin(t * 4) ** 2 }, dof: dof(8, [4.95, 1.7, 1.5]) }),
  // SEQ 16: the escape
  S(183, 564.1, 567.4, "tower", "tower", "He runs to the panel and pushes the key in", {
    cam: K([564.1, [0.5, 1.5, 3.4], [4.6, 1.4, 1.5], 44], [567.4, [2.6, 1.5, 3.2], [4.9, 1.45, 1.5], 38]), st: { lever: 1, linked: 1, weight: 1, pin: 1, key: (t) => (t > 566.6 ? 0.4 : 0.1), flicker: 1 },
    cast: (t) => { const k = clamp01((t - 564.2) / 1.8); return [A("rian", 1.0 + 3.0 * k, 3.4 - 1.9 * k, { mode: k < 1 ? "run" : "stand", phase: (t * 2) % 1, heading: Math.PI / 2 - 0.4, expr: "determined", arms: k < 1 ? undefined : [null, ARM.reach(1, 0.6, 0.1)] })]; } }),
  S(184, 567.4, 571.7, "tower", "tower", "One second. Nothing happens", {
    cam: K([567.4, [2.0, 1.4, 4.0], [3.6, 1.45, 1.6], 40], [571.7, [2.4, 1.4, 3.6], [3.6, 1.45, 1.6], 34]), st: { lever: 1, linked: 1, weight: 1, pin: 1, key: 0.4 },
    cast: () => [A("rian", 4.0, 1.5, { expr: "worried", heading: Math.PI / 2, arms: [null, ARM.reach(1, 0.6, 0.1)] }), A("lila", 2.4, 2.6, { expr: "worried", heading: 1.0 }), A("bima", 3.0, 3.2, { expr: "worried", heading: 1.2, arms: [null, ARM.hold(1)] })], dof: dof(7, [3.6, 1.4, 2.0]) }),
  S(185, 571.7, 575.1, "oldtown", "nostalgia", "Then a second door of light opens", {
    cam: K([571.7, [50, 2.0, 10], [66, 6, -4], 46], [575.1, [48, 2.2, 11], [66, 7, -4], 44]), st: { gateOn: 1 },
    fx: (t) => [glowAt(68, 4.5, 1, 1 + 9 * smooth((t - 572.0) / 1.6), [2.0, 2.0, 2.4], 0.95), glowAt(68, 4.5, 1, 3 + 4 * smooth((t - 572.0) / 1.6), [3, 3, 3.2], 0.9)], white: (t) => Math.max(0, 0.4 - (t - 572.1) / 0.6) * (t > 572.1 ? 1 : 0) }),
  S(186, 575.1, 577.8, "oldtown", "nostalgia", "Rian takes Bima's hand and Lila's", {
    cam: K([575.1, [58, 1.0, 4.2], [60, 0.9, 1.4], 32], [577.8, [58.2, 1.0, 4.0], [60, 0.9, 1.4], 28]), st: { gateOn: 1 },
    cast: () => [A("rian", 60, 1.2, { expr: "determined", arms: [ARM.reach(-1, 0.5, 0.6), ARM.reach(1, 0.5, 0.6)], heading: 0.3 }), A("bima", 59.2, 1.6, { expr: "determined", arms: [null, ARM.reach(1, 0.45, 0.1)] }), A("lila", 60.8, 1.6, { expr: "determined", arms: [ARM.reach(-1, 0.45, 0.1), null] })],
    fx: () => [glowAt(68, 4.5, 1, 9, [2, 2, 2.4], 0.9)], dof: dof(10, [60, 0.9, 1.4]) }),
  S(187, 577.8, 583.3, "oldtown", "nostalgia", "They run together toward the light as the tower comes down behind them", {
    cam: withShake(K([577.8, [74, 1.6, 6], [60, 3, -2], 48], [583.3, [76, 1.8, 6.5], [64, 4, -4], 48]), (t) => 0.4 + kick([579.2, 581.0], 2)(t)), st: { gateOn: 1 },
    cast: (t) => { const x = 58 + 2.6 * (t - 577.8); return [A("rian", x, 1.0, { mode: "run", phase: (t * 1.9) % 1, heading: Math.PI / 2, expr: "determined" }), A("bima", x - 0.9, 1.9, { mode: "run", phase: (t * 2.1) % 1, heading: Math.PI / 2, expr: "fear" }), A("lila", x - 0.8, 0.1, { mode: "run", phase: (t * 2.2) % 1, heading: Math.PI / 2, expr: "fear" })]; },
    fx: (t) => [glowAt(76, 4.5, 1, 10, [2, 2, 2.4], 0.9), ...Array.from({ length: 12 }, (_, i) => { const u = clamp01((t - 578.4 - i * 0.25) / 1.6); return { key: `debris${i % 3}`, cw: 128, ch: 96, draw: (p: import("../toon").Pen) => p.poly([[10, 20], [110, 10], [118, 80], [20, 88]], "#8a5a4a", 8), x: 60 + (hash(i, 1) - 0.5) * 6, y: 26 - 26 * u * u, z: -10 + (hash(i, 2) - 0.5) * 6, w: 1.2, h: 0.9, rot: u * 6 * hash(i, 3), kind: "hard" as const }; })] }),
  S(188, 583.3, 586.5, "hall", "alarm", "Outside, Pak Darto shouts his little brother's name", {
    cam: withShake(K([583.3, [1.4, 1.6, 5.0], [0.4, 1.55, 3.0], 34], [586.5, [1.2, 1.6, 4.6], [0.4, 1.55, 3.0], 30]), () => 0.3), st: { crack: 1, countdown: COUNT, alarm: 1, boxGlow: (t) => 0.3 + 0.2 * Math.sin(t * 9), caseGlow: 0.8 },
    cast: (t) => [A("darto", 0.4, 3.0, { expr: "scream", arms: [ARM.reach(-1, 0.9, 0.0), ARM.reach(1, 0.9, 0.0)], facing: 0, talk: talk(t, [583.6, 585.9]) })], dof: dof(10, [0.4, 1.55, 3.0]) }),
  S(189, 586.5, 588.2, "hall", "alarm", "Three, two, one", {
    cam: K([586.5, [3.9, 0.74, 0.0], [3.43, 0.72, 0.0], 26], [588.2, [3.8, 0.73, 0.0], [3.43, 0.72, 0.0], 22]), st: { crack: 1, countdown: (t) => Math.max(0, 3 - Math.floor((t - 586.5) / 0.5)), alarm: 1 }, dof: dof(8, [3.43, 0.72, 0.0]) }),
  S(190, 588.2, 591.8, "hall", "museum", "White light fills the museum", {
    cam: K([588.2, [8, 2.4, 9], [0, 1.5, 0], 46], [591.8, [9, 2.6, 10], [0, 1.5, 0], 48]), st: { crack: 1, boxGlow: (t) => clamp01((t - 588.3) / 0.6) * 2, caseGlow: 2 },
    white: (t) => clamp01((t - 588.5) / 0.9) }),
  S(191, 591.8, 593.7, "hall", "museum", "Then the whole hall falls silent", {
    cam: K([591.8, [9.4, 2.7, 10.4], [0, 1.4, 0], 48], [593.7, [9.6, 2.8, 10.6], [0, 1.4, 0], 48]), st: { crack: 1, caseGlow: 0.1, chand: 1, drive: 0 },
    white: (t) => Math.max(0, 1 - (t - 591.8) / 1.6) }),
];
export const _u = [dofK, sparks, fxSpark, walkers, q, COUNT] as const;
