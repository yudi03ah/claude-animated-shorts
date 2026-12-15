// SEQ 13-14 (440.6 - 517.0 s): the tower lever, the gate opens and closes, someone must stay; the gears, the chain
// and the counterweight; the glass cracks; two minutes left; the weight drops and the gate opens for good.
import { S, K, A, dof, dofK, ex, talk, glowAt, sparks, Shot } from "./lib";
import { ARM } from "../toon";
import { kick, withShake, clamp01, smooth, V3 } from "../core";
import { walkers } from "../crowd";
import { COUNT } from "./seq2";
const GT = { broken: 1, signal: 0, busX: 26, shift: 0.6, crack: 1, drive: 0 };
/** residents streaming across the gate plaza toward the ring at x 166 */
const rush = (t: number, n: number, k = 1) => walkers(n, 120, 160, -14, 14, t, { mode: "run", v: 3.0 * k, dir: Math.PI / 2, expr: (i) => (i % 4 ? "determined" : "fear"), y: 0.18 });
const towerTop: V3 = [0.6, 1.6, -3.2];
export const SEQ6: Shot[] = [
  S(147, 440.6, 445.7, "tower", "tower", "Inside the tower Rian finds a huge lever wired to the gate", {
    cam: K([440.6, [1.4, 1.7, 4.4], [0, 1.6, -4.0], 46], [445.7, [1.0, 1.6, 1.8], [0, 1.6, -4.4], 40]), st: { lever: 0 },
    cast: (t) => { const k = clamp01((t - 440.8) / 3.6); return [A("rian", 0.2, 3.6 - 6.6 * k, { view: "back", mode: k < 1 ? "walk" : "stand", phase: (t * 1.1) % 1, heading: Math.PI, expr: "determined" }), A("bima", 1.8, 3.8 - 4.0 * k, { mode: k < 1 ? "walk" : "stand", phase: (t * 1.3) % 1, heading: Math.PI + 0.3, expr: "worried", view: "back" }), A("lila", -1.4, 3.6 - 3.6 * k, { mode: k < 1 ? "walk" : "stand", phase: (t * 1.3) % 1, heading: Math.PI - 0.3, expr: "worried", view: "back" })]; } }),
  S(148, 445.7, 447.3, "tower", "tower", "He pulls it", {
    cam: K([445.7, [2.4, 1.5, -2.8], [0, 1.7, -4.0], 40], [447.3, [2.3, 1.45, -2.9], [0, 1.6, -4.0], 38]), st: { lever: (t) => smooth((t - 445.9) / 0.6) },
    cast: (t) => [A("rian", 0.1, -3.2, { expr: "determined", heading: Math.PI, tilt: 6 * smooth((t - 445.9) / 0.6), arms: [ARM.pull(-1, smooth((t - 445.9) / 0.6)), ARM.pull(1, smooth((t - 445.9) / 0.6))], view: "side" })] }),
  S(149, 447.3, 451.0, "mini", "mini", "Far away, a doorway of light opens", {
    cam: K([447.3, [100, 26, -40], [166, 10, 0], 34], [451.0, [104, 24, -38], [166, 10, 0], 30]), st: { ...GT, gate: (t) => smooth((t - 447.6) / 1.6) }, cull: false,
    fx: (t) => [glowAt(166, 10, 0, 30 * smooth((t - 447.6) / 1.6), [1.6, 1.7, 2.2], 0.6)] }),
  S(150, 451.0, 454.2, "hall", "alarm", "Pak Darto turns the outside controller at once", {
    cam: K([451.0, [4.9, 1.1, 1.8], [3.5, 0.6, 0.4], 36], [454.2, [4.7, 1.1, 1.6], [3.5, 0.6, 0.4], 32]), st: { countdown: COUNT, key: 1, handle: (t) => smooth((t - 451.4) / 1.2), alarm: 1, caseGlow: 0.6 },
    cast: (t) => [A("darto", 3.95, 0.9, { expr: "determined", arms: [null, ARM.reach(1, 0.5, 0.75)], heading: -Math.PI / 2, view: "side", tilt: 4 })], dof: dof(8, [3.7, 0.7, 0.6]) }),
  S(151, 454.2, 457.6, "mini", "mini", "Thousands of residents rush toward the light", {
    cam: K([454.2, [130, 9, -24], [160, 4, 6], 46], [457.6, [136, 8, -22], [164, 5, 4], 44]), st: { ...GT, gate: 1 }, cull: false, cast: (t) => rush(t, 40) }),
  S(152, 457.6, 460.0, "tower", "tower", "But when Rian lets go, the lever springs back", {
    cam: K([457.6, [2.6, 1.5, -2.4], [0, 1.6, -4.0], 42], [460.0, [2.7, 1.5, -2.2], [0, 1.5, -4.0], 42]), st: { lever: (t) => 1 - smooth((t - 457.8) / 0.35) },
    cast: (t) => [A("rian", 0.2, -3.0 + 0.6 * smooth((t - 457.8) / 0.5), { expr: ex(t, [457.6, "determined"], [458.0, "shock"]), heading: Math.PI, view: "side", tilt: -5, arms: [ARM.up(-1, 0.3), null] })] }),
  S(153, 460.0, 462.1, "mini", "mini", "...and the gate snaps shut; the crowd stops dead", {
    cam: K([460.0, [130, 9, -24], [160, 4, 6], 46], [462.1, [131, 9, -24], [160, 4, 6], 46]), st: { ...GT, gate: (t) => 1 - smooth((t - 460.05) / 0.35) }, cull: false,
    cast: (t) => rush(t, 40, Math.max(0, 1 - (t - 460) * 2)).map((p) => ({ ...p, mode: t > 460.6 ? "stand" as const : p.mode, expr: t > 460.4 ? "shock" as const : p.expr })) }),
  S(154, 462.1, 465.0, "tower", "tower", "Someone has to hold it down until the city is returned", {
    cam: K([462.1, [1.8, 1.4, -1.6], [0, 1.6, -4.0], 40], [465.0, [1.6, 1.4, -1.8], [0, 1.6, -4.0], 36]), st: { lever: (t) => smooth((t - 462.3) / 0.7) },
    cast: (t) => [A("rian", 0.1, -3.15, { expr: "determined", heading: Math.PI, tilt: 8, arms: [ARM.pull(-1, 0.95), ARM.pull(1, 0.95)], view: "side", headTilt: 2 * Math.sin(t * 20) })] }),
  S(155, 465.0, 467.7, "mini", "mini", "The gate reopens; people pour through", {
    cam: K([465.0, [136, 4.5, -20], [164, 6, 0], 46], [467.7, [138, 4.5, -19], [164, 6, 0], 44]), st: { ...GT, gate: (t) => smooth((t - 465.1) / 0.6) }, cull: false, cast: (t) => rush(t, 26) }),
  S(156, 467.7, 469.5, "tower", "tower", "Bima looks at Rian", {
    cam: K([467.7, [2.8, 1.1, -0.4], [2.0, 1.0, -1.6], 32], [469.5, [2.75, 1.1, -0.45], [2.0, 1.0, -1.6], 30]), st: { lever: 1 },
    cast: () => [A("bima", 2.0, -1.6, { expr: "sad", look: -1, facing: -1 })], dof: dof(12, [2.0, 1.0, -1.6]) }),
  S(157, 469.5, 472.2, "tower", "tower", "'So... someone has to stay'", {
    cam: K([469.5, [2.6, 1.05, -0.7], [2.0, 1.0, -1.6], 28], [472.2, [2.55, 1.05, -0.75], [2.0, 1.0, -1.6], 26]), st: { lever: 1 },
    cast: (t) => [A("bima", 2.0, -1.6, { expr: "sad", talk: talk(t, [469.55, 470.25], [470.42, 471.53]), facing: -1, arms: [null, ARM.hold(1, "toycar")] })], dof: dof(13, [2.0, 1.0, -1.6]) }),
  S(158, 472.2, 474.0, "tower", "tower", "Still holding the lever, Rian looks around", {
    cam: K([472.2, [1.2, 1.2, -1.6], [0.1, 1.6, -3.2], 40], [474.0, [-0.6, 1.1, -1.2], [0.1, 1.7, -3.2], 42]), st: { lever: 1 },
    cast: (t) => [A("rian", 0.1, -3.15, { expr: "worried", heading: Math.PI, arms: [ARM.pull(-1, 0.95), ARM.pull(1, 0.95)], look: Math.sin((t - 472.2) * 3), headTilt: -5 })], dof: dof(9, [0.1, 1.6, -3.15]) }),
  // SEQ 14: the counterweight
  S(159, 474.0, 478.2, "tower", "tower", "Tilt up: at the top of the tower, gears, chains and a huge counterweight", {
    cam: K([474.0, [1.5, 1.4, 1.0], [0.6, 4, -3.6], 60], [478.2, [1.5, 1.2, 1.0], [0.8, 20, -4.0], 64]), st: { lever: 1 } }),
  S(160, 478.2, 482.4, "tower", "tower", "Part of an old lift bridge that no longer works", {
    cam: K([478.2, [-0.5, 20.6, -0.6], [0.2, 21.4, -4.3], 46], [482.4, [0.4, 20.6, -0.4], [0.6, 21.6, -4.3], 44]), st: { lever: 1, gear: (t) => 0.02 * Math.sin(t) }, dof: dof(5, [0.4, 21.5, -4.3]) }),
  S(161, 482.4, 484.4, "tower", "tower", "Rian gets an idea", {
    cam: K([482.4, [1.0, 1.5, -1.6], [0.1, 1.6, -3.15], 30], [484.4, [0.95, 1.52, -1.7], [0.1, 1.6, -3.15], 26]), st: { lever: 1 },
    cast: (t) => [A("rian", 0.1, -3.15, { expr: ex(t, [482.4, "curious"], [483.3, "determined"]), headTilt: t < 483 ? -9 : 0, arms: [ARM.pull(-1, 0.95), ARM.pull(1, 0.95)], facing: 1 })], dof: dof(12, [0.1, 1.6, -3.15]) }),
  S(162, 484.4, 490.6, "tower", "tower", "If the chain is hooked to the lever, the weight can hold it down with nobody there", {
    cam: K([484.4, [3.6, 15.8, 0.6], [2.45, 14.6, -3.7], 40], [486.8, [2.8, 22.6, 0.4], [1.0, 23.6, -3.9], 44], [490.6, [2.6, 3.6, 0.8], [0.1, 1.8, -4.0], 46]), st: { lever: 1, linked: 1 } }),
  S(163, 490.6, 493.5, "tower", "tower", "Rian rigs the mechanism: the chain hook goes onto the lever, sparks fly", {
    cam: K([490.6, [1.6, 1.8, -2.0], [0, 1.9, -3.8], 36], [493.5, [1.4, 1.8, -2.2], [0, 1.9, -3.8], 32]), st: { lever: 0.95, linked: (t) => (t > 492.2 ? 1 : 0) },
    cast: (t) => [A("rian", 0.5, -3.1, { expr: "determined", heading: Math.PI + 0.3, arms: [ARM.reach(-1, 0.4, -0.4), { x: 0.35, y: -0.3 + 0.08 * Math.sin(t * 12), prop: "wrench", front: true }] })],
    fx: (t) => (t > 491.4 && t < 492.6 ? sparks(t, 491.4, 0, 2.6, -4.0, 0.6, 3) : []), dof: dof(9, [0.2, 2.2, -3.9]) }),
  S(164, 493.5, 497.5, "mini", "mini", "Lila and Bima wave the residents on toward the gate", {
    cam: K([493.5, [146, 2.2, 12], [132, 1.8, 2], 42], [497.5, [148, 2.4, 13], [132, 1.8, 2], 40]), st: { ...GT, gate: 1 }, cull: false,
    cast: (t) => [A("lila", 150, 6.4, { y: 0.18, expr: "determined", arms: [ARM.wave(-1, Math.sin(t * 9)), ARM.point(1, 0.4)], heading: -Math.PI / 2 }), A("bima", 151.4, 4.6, { y: 0.18, expr: "determined", arms: [ARM.wave(-1, Math.sin(t * 8 + 1)), null], heading: -Math.PI / 2 }), ...rush(t, 30)] }),
  S(165, 497.5, 501.9, "hall", "museum", "Outside the miniature, cracks race across the glass", {
    cam: K([497.5, [0.5, 1.7, 3.4], [0.3, 1.8, 2.0], 34], [501.9, [0.4, 1.75, 3.0], [0.3, 1.8, 2.0], 30]), st: { crack: (t) => smooth((t - 497.8) / 3.6), countdown: COUNT, caseGlow: 0.6 }, flashes: [499.0], dof: dof(6, [0.3, 1.8, 2.0]) }),
  S(166, 501.9, 507.5, "hall", "alarm", "Pak Darto keeps the controller held although the panel spits sparks", {
    cam: withShake(K([501.9, [5.6, 1.4, -1.6], [4.0, 1.3, 0.8], 42], [507.5, [5.4, 1.4, -1.3], [4.0, 1.3, 0.8], 38]), (t) => 0.3 + kick([503.1, 505.4], 1.5)(t)), st: { crack: 1, countdown: COUNT, alarm: 1, handle: 1, key: 1, caseGlow: 0.6 },
    cast: (t) => [A("darto", 3.95, 0.9, { expr: ex(t, [501.9, "determined"], [503.2, "pained"], [504.4, "determined"]), arms: [ARM.reach(-1, 0.5, 0.7), ARM.reach(1, 0.5, 0.75)], heading: -Math.PI / 2, tilt: 6, facing: -1 })],
    fx: (t) => [...sparks(t, 502, 3.45, 0.7, 0.2, 0.5, 3), ...sparks(t, 503.4, 3.45, 0.35, -0.6, 0.4, 2)] }),
  S(167, 507.5, 509.9, "hall", "alarm", "Two minutes left", {
    cam: K([507.5, [3.95, 0.74, 0.0], [3.43, 0.72, 0.0], 30], [509.9, [3.85, 0.73, 0.0], [3.43, 0.72, 0.0], 26]), st: { crack: 1, countdown: COUNT, alarm: 1 }, dof: dof(8, [3.43, 0.72, 0.0]) }),
  S(168, 509.9, 513.5, "tower", "tower", "Rian pulls out the pin locking the counterweight", {
    cam: K([509.9, [1.0, 13.0, -0.4], [3.5, 13.6, -3.4], 44], [513.5, [0.8, 13.2, -0.6], [3.5, 13.6, -3.4], 40]), st: { lever: 0, linked: 1, pin: (t) => smooth((t - 511.8) / 0.8), flicker: 1 },
    cast: (t) => [A("rian", 3.2, -2.3, { y: 12.05, expr: "determined", heading: Math.PI / 2 + 0.6, tilt: -6 * smooth((t - 511.8) / 0.8), arms: [ARM.reach(-1, 0.6, -0.9), ARM.reach(1, 0.7, -0.9)] })] }),
  S(169, 513.5, 514.6, "tower", "tower", "The weight drops", {
    cam: withShake(K([513.5, [-2.5, 6, 2], [2.45, 9, -3.7], 50], [514.6, [-2.4, 6, 2], [2.45, 6, -3.7], 50]), (t) => kick([514.3], 2)(t)), st: { lever: 0, linked: 1, pin: 1, weight: (t) => clamp01((t - 513.55) / 0.85), gear: (t) => -3 * clamp01((t - 513.55) / 0.85) } }),
  S(170, 514.6, 515.6, "tower", "tower", "The chain snaps taut and yanks the lever down", {
    cam: withShake(K([514.6, [2.2, 1.5, -2.6], [0, 1.6, -4.2], 40], [515.6, [2.2, 1.5, -2.6], [0, 1.5, -4.2], 40]), (t) => kick([514.7], 2.5)(t)), st: { lever: (t) => smooth((t - 514.65) / 0.25), linked: 1, pin: 1, weight: 1 } }),
  S(171, 515.6, 517.0, "mini", "mini", "The gate bursts open again", {
    cam: K([515.6, [140, 6, -16], [166, 10, 0], 46], [517.0, [142, 6, -15], [166, 10, 0], 44]), st: { ...GT, gate: (t) => smooth((t - 515.65) / 0.4) }, cull: false,
    white: (t) => Math.max(0, 0.6 - (t - 515.7) / 0.5) * (t > 515.7 ? 1 : 0), cast: (t) => rush(t, 20) }),
];
export const _u = [dofK, towerTop] as const;
