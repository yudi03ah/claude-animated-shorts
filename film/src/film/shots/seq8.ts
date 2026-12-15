// SEQ 17-18 (593.7 - 701.6 s): waking up in the hall, the city back outside, Bima and his old brother, the hug;
// days later: the machine taken apart, Wiratma's last photo and its question; the walk home under the stars, the
// stars going out, up through the clouds to the Earth in a glass case, the giant eye, the hand.
import { S, K, A, dof, dofK, ex, talk, glowAt, giantEye, giantHand, Shot } from "./lib";
import { ARM, fxScribble, fxCloud } from "../toon";
import { FxSpec, clamp01, smooth, hash, walkPath } from "../core";
import { walkers } from "../crowd";
const CALM = { crack: 1, caseGlow: 0.15, drive: 0 };
const clouds = (t: number, y0: number, n: number, spread: number, camY: number): FxSpec[] => Array.from({ length: n }, (_, i) => {
  const y = y0 + hash(i, 1) * 160, k = clamp01(1 - Math.abs(camY - y) / 140);
  return { key: `cloud${i % 4}`, cw: 600, ch: 300, draw: (p) => fxCloud(p, i % 4), x: (hash(i, 2) - 0.5) * spread, y, z: (hash(i, 3) - 0.5) * spread, w: 260 + 200 * hash(i, 4), h: 130 + 100 * hash(i, 4), kind: "soft" as const, color: [0.34, 0.38, 0.6] as [number, number, number], opacity: 0.45 + 0.4 * k };
});
export const SEQ8: Shot[] = [
  S(192, 593.7, 597.0, "hall", "museum", "Rian opens his eyes: the museum ceiling, the chandelier", {
    cam: K([593.7, [1.8, 0.35, 3.4], [1.2, 8.6, 1.4], 56], [597.0, [1.8, 0.35, 3.4], [0.6, 8.6, 0.8], 52]), st: CALM, near: 0.05,
    black: (t) => (t < 594.0 ? 1 : t < 594.4 ? 1 - (t - 594.0) / 0.4 : t < 594.7 ? (t - 594.4) / 0.3 * 0.8 : Math.max(0, 0.8 - (t - 594.7) / 0.4)),
    dof: dofK([593.7, 18, [1, 8, 1]], [595.4, 18, [1, 8, 1]], [596.2, 4, [0.6, 8.6, 0.8]]) }),
  S(193, 597.0, 600.1, "hall", "museum", "He is lying on the exhibit-hall floor", {
    cam: K([597.0, [2.2, 3.6, 4.4], [2.2, 0, 3.4], 40], [600.1, [2.2, 3.0, 4.2], [2.2, 0, 3.4], 40]), st: CALM,
    cast: (t) => [A("rian", 2.2, 3.4, { lie: true, y: 0.04, yaw: 0, expr: ex(t, [597, "neutral"], [598.6, "curious"]), blink: t < 598.0 ? 1 : undefined, noBlob: true })] }),
  S(194, 600.1, 602.4, "hall", "museum", "Lila is standing beside him", {
    cam: K([600.1, [2.5, 0.3, 3.6], [3.3, 1.2, 4.8], 46], [602.4, [2.5, 0.3, 3.6], [3.3, 1.25, 4.8], 44]), st: CALM, near: 0.05,
    cast: () => [A("lila", 3.3, 4.8, { expr: "warm", facing: -1 })], dof: dof(6, [3.3, 1.0, 4.8]) }),
  S(195, 602.4, 605.8, "hall", "museum", "Outside the window the city lights are on again", {
    cam: K([602.4, [-3.2, 2.2, -10.4], [-4.5, 3.8, -14.5], 40], [605.8, [-3.6, 2.4, -11.2], [-4.5, 4.0, -14.5], 36]), st: { ...CALM, outside: 2 },
    cast: () => [A("rian", -4.2, -12.4, { view: "back", heading: Math.PI, expr: "awe" }), A("lila", -3.3, -12.2, { view: "back", heading: Math.PI, expr: "awe" })] }),
  S(196, 605.8, 609.8, "city", "night", "Cars fill the streets again; people are home", {
    cam: K([605.8, [-30, 18, 40], [10, 2, -4], 44], [609.8, [-26, 14, 36], [14, 2, -4], 42]), st: { drive: (t) => (t - 600) * 1.3, busX: (t) => -40 + 6 * (t - 605.8), signal: 2, night: 1, broken: 0 },
    cast: (t) => [...walkers(16, -40, 40, 8.8, 11.6, t, { y: 0.18, dir: Math.PI / 2, expr: "smile" }), ...walkers(12, -40, 40, -11.6, -8.8, t, { y: 0.18, dir: -Math.PI / 2, seed: 3, expr: "neutral" })] }),
  S(197, 609.8, 615.0, "hall", "museum", "In a corner of the hall stands a small boy holding a red toy car", {
    cam: K([609.8, [-14, 1.5, 5.6], [-17.4, 1.0, 11.6], 36], [615.0, [-15, 1.3, 7.4], [-17.4, 1.0, 11.6], 30]), st: CALM,
    cast: () => [A("bima", -17.4, 11.6, { expr: "curious", arms: [ARM.hold(-1), ARM.hold(1, "toycar")], facing: 1 })], dof: dof(8, [-17.4, 1.0, 11.6]) }),
  S(198, 615.0, 618.9, "hall", "museum", "He looks at Pak Darto, whose hair is white now", {
    cam: K([615.0, [-19.0, 1.25, 12.0], [-14.6, 1.4, 8.6], 40], [618.9, [-18.8, 1.25, 11.8], [-14.6, 1.45, 8.6], 36]), st: CALM,
    cast: () => [A("bima", -17.6, 11.3, { view: "back", heading: 2.4, expr: "curious", arms: [null, ARM.hold(1, "toycar")] }), A("dartoBare", -14.6, 8.6, { expr: "shock", facing: -1 })], dof: dof(7, [-14.6, 1.45, 8.6]) }),
  S(199, 618.9, 621.5, "hall", "museum", "'Brother, why did you get old?'", {
    cam: K([618.9, [-16.6, 0.95, 10.6], [-17.4, 0.95, 11.6], 30], [621.5, [-16.65, 0.95, 10.65], [-17.4, 0.95, 11.6], 28]), st: CALM,
    cast: (t) => [A("bima", -17.4, 11.6, { expr: "curious", talk: talk(t, [618.9, 621.03]), arms: [null, ARM.hold(1, "toycar")], facing: 1, look: 1 })], dof: dof(13, [-17.4, 0.95, 11.6]) }),
  S(200, 621.5, 623.9, "hall", "museum", "Pak Darto can't answer", {
    cam: K([621.5, [-15.4, 1.5, 9.6], [-14.6, 1.48, 8.6], 30], [623.9, [-15.35, 1.5, 9.55], [-14.6, 1.48, 8.6], 26]), st: CALM,
    cast: () => [A("dartoBare", -14.6, 8.6, { expr: "cry", facing: -1, headTilt: 2 * Math.sin(622 * 9) })], dof: dof(14, [-14.6, 1.48, 8.6]) }),
  S(201, 623.9, 627.6, "hall", "warm", "He kneels and holds his little brother tight", {
    cam: K([623.9, [-13.6, 1.1, 12.6], [-16.4, 1.0, 10.6], 40], [627.6, [-14.2, 1.05, 12.2], [-16.4, 1.0, 10.6], 34]), st: { ...CALM, caseGlow: 0.4 },
    cast: (t) => { const k = smooth((t - 624.0) / 1.4); return [A("dartoBare", -14.6 - 1.5 * k, 8.6 + 1.8 * k, { mode: k > 0.7 ? "kneel" : "walk", phase: (t * 1.2) % 1, expr: "cry", arms: k > 0.8 ? [ARM.hug(-1), ARM.hug(1)] : undefined, heading: 2.3 }), A("bima", -16.8 + 0.4 * k, 11.0 - 0.2 * k, { expr: k > 0.8 ? "smile_closed" : "curious", arms: k > 0.8 ? [ARM.hug(-1), ARM.hug(1)] : [null, ARM.hold(1, "toycar")], heading: -0.8 })]; },
    fx: () => [glowAt(-16.2, 1.4, 10.6, 4, [0.6, 0.42, 0.2], 0.5)] }),
  S(202, 627.6, 631.0, "hall", "warm", "To Bima, his brother was only gone for a little while", {
    cam: K([627.6, [-15.6, 1.0, 12.0], [-16.4, 0.95, 10.75], 30], [631.0, [-15.65, 1.0, 11.95], [-16.4, 0.95, 10.75], 26]), st: { ...CALM, caseGlow: 0.4 },
    cast: () => [A("bima", -16.4, 10.8, { expr: "smile_closed", arms: [ARM.hug(-1), ARM.hug(1)], facing: 1 }), A("dartoBare", -16.1, 10.4, { mode: "kneel", expr: "cry", view: "back", heading: 0.4, arms: [ARM.hug(-1), ARM.hug(1)] })], dof: dof(12, [-16.4, 0.95, 10.75]) }),
  S(203, 631.0, 636.8, "hall", "warm", "But Pak Darto has waited almost his whole life for this hug (slow pull back)", {
    cam: K([631.0, [-17.6, 1.1, 8.9], [-16.1, 1.0, 10.4], 30], [636.8, [-19.6, 2.6, 6.2], [-16.2, 1.0, 10.5], 40]), st: { ...CALM, caseGlow: 0.4 },
    cast: () => [A("dartoBare", -16.1, 10.4, { mode: "kneel", expr: "cry", arms: [ARM.hug(-1), ARM.hug(1)], facing: 1 }), A("bima", -16.4, 10.8, { expr: "smile_closed", view: "back", heading: 2.6, arms: [ARM.hug(-1), ARM.hug(1)] }),
      A("rian", -14.2, 12.4, { expr: "warm", heading: -2.2 }), A("lila", -13.4, 11.6, { expr: "warm", heading: -2.0 })],
    fx: () => [glowAt(-16.2, 1.4, 10.6, 5, [0.6, 0.42, 0.2], 0.5)], dof: dof(8, [-16.2, 1.0, 10.5]) }),
  // SEQ 18: days later
  S(204, 636.8, 640.0, "museumExt", "day", "Days later the museum is closed for good; workers carry out crates", {
    cam: K([636.8, [18, 3, 48], [0, 5, 10], 42], [640.0, [14, 2.6, 44], [0, 5, 10], 40]), xf: 14,
    cast: (t) => [0, 1, 2, 3].map((i) => { const w = walkPath([[-4 + i * 2.6, 9 + i], [-8 + i * 4, 26]], 636.8 - i * 0.6, 1.1, t); return A("npc" + (6 + i * 11 % 64), w.x, w.z, { heading: w.heading, mode: "walk", phase: w.phase, expr: "neutral", arms: [ARM.hold(-1, "toolbox"), ARM.hold(1)], id: 900 + i }); }) }),
  S(205, 640.0, 643.5, "lab", "lab", "Inside, the machine is taken apart so it can never switch on again", {
    cam: K([640.0, [-3.6, 1.8, 3.6], [0, 1.8, -4], 46], [643.5, [-3.0, 1.7, 3.0], [0, 1.8, -4], 44]), st: { door: 1, tubes: 1.6, covered: 0, core: 0 },
    cast: (t) => [A("npc17", -1.2, -2.8, { expr: "neutral", arms: [null, { x: 0.4, y: -0.3 + 0.08 * Math.sin(t * 8), prop: "wrench", front: true }], heading: Math.PI }), A("npc28", 1.4, -2.6, { expr: "neutral", arms: [ARM.hold(-1, "toolbox"), ARM.hold(1)], heading: 3.6 }), A("npc39", 2.6, -1.0, { expr: "neutral", heading: 3.0, mode: "walk", phase: (t * 1.1) % 1 })] }),
  S(206, 643.5, 646.4, "lab", "lab", "Before leaving the research room, Rian finds one last photo of Wiratma", {
    cam: K([643.5, [1.4, 1.6, 3.8], [3.2, 1.2, 1.6], 40], [646.4, [1.6, 1.55, 3.4], [3.2, 1.2, 1.6], 36]), st: { door: 1, tubes: 1.6, core: 0 },
    cast: (t) => [A("rian", 2.8, 2.2, { expr: "curious", heading: 0.8, arms: [null, t < 644.8 ? ARM.reach(1, 0.5, 0.6) : ARM.hold(1, "photo")] })], dof: dof(8, [2.9, 1.3, 2.0]) }),
  S(207, 646.4, 649.3, "lab", "sepia", "The photo: Wiratma long ago beside his new machine, with his two sons (young Darto and Bima)", {
    cam: K([646.4, [2.05, 1.4, 2.1], [2.05, 1.2, -2.6], 38], [649.3, [2.05, 1.4, 1.75], [2.05, 1.2, -2.6], 37]), frame: true, xf: 8, st: { panel: 1, core: 0.6, tubes: 1.6 },
    cast: () => [A("wiratma", 1.3, -2.75, { expr: "smile", arms: [ARM.hip(-1), null], facing: 1, blink: 0 }),
      A("bima", 2.05, -2.35, { expr: "smile_closed", arms: [ARM.hold(-1), ARM.hold(1, "toycar")], facing: 1, blink: 0 }),
      A("dartoYoung", 2.8, -2.55, { expr: "smile", arms: [null, ARM.hip(1)], facing: -1, blink: 0 })] }),
  S(208, 649.3, 652.4, "lab", "lab", "On the back: handwriting", {
    cam: K([649.3, [2.0, 1.4, 2.4], [2.0, 1.0, 1.8], 34], [652.4, [2.0, 1.35, 2.3], [2.0, 1.0, 1.8], 30]), st: { door: 1, tubes: 1.6, core: 0 },
    fx: () => [{ key: "scribble", cw: 768, ch: 512, draw: (p) => fxScribble(p, 5), x: 2.0, y: 0.87, z: 1.8, w: 0.36, h: 0.24, flat: true, rot: 0.08, color: [1, 0.97, 0.9] }], dof: dof(8, [2.0, 0.87, 1.8]) }),
  S(209, 652.4, 656.5, "lab", "lab", "'If a city can be kept inside a case...'", {
    cam: K([652.4, [2.02, 1.18, 1.95], [2.0, 0.87, 1.8], 30], [656.5, [2.04, 1.05, 1.88], [2.02, 0.87, 1.8], 24]), st: { door: 1, tubes: 1.6, core: 0 },
    fx: () => [{ key: "scribble", cw: 768, ch: 512, draw: (p) => fxScribble(p, 5), x: 2.0, y: 0.87, z: 1.8, w: 0.36, h: 0.24, flat: true, rot: 0.08, color: [1, 0.97, 0.9] }], dof: dof(10, [2.02, 0.87, 1.8]) }),
  S(210, 656.5, 661.2, "lab", "lab", "'...what proves our world isn't inside a bigger one?' Rian thinks", {
    cam: K([656.5, [3.6, 1.6, 3.6], [2.8, 1.5, 2.2], 30], [661.2, [3.4, 1.6, 3.3], [2.8, 1.5, 2.2], 26]), st: { door: 1, tubes: 1.4, core: 0 },
    cast: () => [A("rian", 2.8, 2.2, { expr: "curious", arms: [ARM.hold(-1), ARM.hold(1, "photo")], facing: 1, look: -1 })], dof: dof(12, [2.8, 1.5, 2.2]) }),
  S(211, 661.2, 663.1, "lab", "lab", "A small smile", {
    cam: K([661.2, [3.5, 1.5, 3.5], [2.8, 1.45, 2.2], 30], [663.1, [3.45, 1.5, 3.4], [2.8, 1.45, 2.2], 28]), st: { door: 1, tubes: 1.4, core: 0 },
    cast: () => [A("rian", 2.8, 2.2, { expr: "smile", arms: [ARM.hold(-1), ARM.hold(1, "photo")], facing: 1 })], dof: dof(13, [2.8, 1.52, 2.2]) }),
  S(212, 663.1, 666.7, "lab", "lab", "He closes the book and walks home with Lila", {
    cam: K([663.1, [3.6, 1.6, -1.4], [-2, 1.4, 2.8], 46], [666.7, [3.2, 1.6, -0.8], [-5.6, 1.4, 3.0], 46]), st: { door: 1, tubes: 1.4, core: 0 },
    cast: (t) => { const k = clamp01((t - 663.6) / 3); return [A("rian", 2.0 - 6.8 * k, 2.4 + 0.4 * k, { view: k > 0.1 ? "back" : "auto", mode: k > 0 && k < 1 ? "walk" : "stand", phase: (t * 1.1) % 1, heading: -Math.PI / 2, expr: "smile", arms: [null, ARM.hold(1, "book")] }), A("lila", -4.6 - 1.6 * k, 3.4, { view: "back", mode: "walk", phase: (t * 1.3) % 1, heading: -Math.PI / 2, expr: "warm" })]; } }),
  S(213, 666.7, 670.7, "city", "night", "That night the two of them walk home under a clear sky", {
    cam: K([666.7, [-6, 1.6, 22], [10, 6, -10], 46], [670.7, [-4, 2.4, 22], [10, 9, -10], 46]), st: { drive: (t) => t - 600, busOn: 0, signal: 2, night: 1, stars: 1, noMoon: 0 }, xf: 14,
    cast: (t) => [A("rian", 3 + 1.0 * (t - 666.7), 10.2, { y: 0.18, view: "back", heading: Math.PI / 2 + 0.6, mode: "walk", phase: (t * 1.1) % 1, expr: "smile" }), A("lila", 3.8 + 1.0 * (t - 666.7), 11.2, { y: 0.18, view: "back", heading: Math.PI / 2 + 0.6, mode: "walk", phase: (t * 1.3) % 1, expr: "warm" })] }),
  S(214, 670.7, 675.6, "city", "night", "Far above them, a star suddenly goes out", {
    cam: K([670.7, [-4, 2.4, 22], [10, 9, -10], 46], [675.6, [-6, 3.2, 24], [-20, 1600, -900], 56]), st: { drive: (t) => t - 600, busOn: 0, night: 1, stars: 1, starsOut: 672.6 }, cull: false }),
  S(215, 675.6, 679.2, "city", "night", "Then the next one, and the next", {
    cam: K([675.6, [-6, 3.2, 24], [-20, 1600, -900], 56], [679.2, [-6, 3.6, 24], [-60, 1600, -900], 60]), st: { drive: (t) => t - 600, busOn: 0, night: 1, stars: 1, starsOut: 672.6 }, cull: false }),
  S(216, 679.2, 686.5, "city", "night", "Up past the clouds and the atmosphere, something they never imagined", {
    cam: (t) => { const k = smooth((t - 679.2) / 7.3), y = 30 + 1400 * k * k; return { pos: [0, y, 40 - 30 * k], look: [0, y + 400 - 600 * k, -300 + 260 * k], fov: 54, roll: 0.03 * Math.sin(t) }; },
    st: { drive: (t) => t - 600, busOn: 0, night: 1, stars: 1, starsOut: 672.6, fogK: 3 }, cull: false,
    fx: (t) => clouds(t, 260, 22, 900, 30 + 1400 * smooth((t - 679.2) / 7.3) ** 2), black: (t) => Math.max(0, (t - 685.6) / 0.9) }),
  S(217, 686.5, 693.9, "space", "space", "The Earth grows smaller until it is a blue ball inside a glass case", {
    cam: (t) => { const k = smooth((t - 686.5) / 7.4), d = 95 + 420 * k * k; return { pos: [d * 0.35, d * 0.2, d], look: [0, 0, 0], fov: 46, roll: 0 }; },
    st: { stars: 1, box: (t) => clamp01((t - 689.0) / 2.5) }, black: (t) => Math.max(0, 1 - (t - 686.5) / 0.8) }),
  S(218, 693.9, 697.6, "space", "space", "Outside the case a giant eye slowly opens", {
    cam: K([693.9, [180, 110, 520], [0, 40, -200], 48], [697.6, [170, 105, 500], [0, 60, -300], 50]), st: { stars: 1, box: 1 },
    fx: (t) => [giantEye(-60, 160, -1300, 760, smooth((t - 694.6) / 2.6), 0.2, { color: [0.7, 0.72, 0.85] })] }),
  S(219, 697.6, 701.6, "space", "space", "...and a hand begins to reach for it", {
    cam: K([697.6, [170, 105, 500], [0, 60, -300], 50], [701.6, [160, 100, 470], [0, 50, -200], 52]), st: { stars: 1, box: 1 },
    fx: (t) => [giantEye(-60, 160, -1300, 760, 1, 0.2 - 0.3 * smooth((t - 698) / 2), { color: [0.7, 0.72, 0.85] }), giantHand(700 - 420 * smooth((t - 697.8) / 3.6), -120 + 90 * smooth((t - 697.8) / 3.6), -300, 900, 0.7, { color: [0.7, 0.72, 0.85] })],
    black: (t) => Math.max(0, (t - 701.25) / 0.3) }),
];
export const _u = [dofK, walkers, glowAt] as const;
