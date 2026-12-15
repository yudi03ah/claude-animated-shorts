// SEQ 11-12 (348.5 - 440.6 s): the two controllers, the phone call, the red toy car, who Pak Darto really is, 15
// minutes, and the city starting to tear apart on the way to the tower.
import { S, K, A, dof, dofK, ex, talk, glowAt, Shot } from "./lib";
import { ARM, fxDiagram } from "../toon";
import { FxSpec, kick, withShake, clamp01, smooth, hash } from "../core";
import { walkers, panic } from "../crowd";
import { COUNT } from "./seq2";
const page = (kind: number, x: number, y: number, z: number, w: number, yaw?: number): FxSpec => ({ key: `diagram${kind}`, cw: 1024, ch: 640, draw: (p) => fxDiagram(p, kind), x, y, z, w, h: w * 0.625, kind: "hard", color: [0.95, 0.92, 0.85], yaw });
const IN = { broken: 1, signal: 0, busX: 26, shift: 0.35 };
export const SEQ5: Shot[] = [
  S(120, 348.5, 352.7, "house", "warm", "Rian asks Bima whether he knows where the gate is", {
    cam: K([348.5, [-0.6, 1.6, -1.6], [0.9, 1.55, 1.7], 36], [352.7, [-0.4, 1.6, -1.4], [0.9, 1.55, 1.7], 32]), st: { tally: 89 },
    cast: (t) => [A("rian", 0.9, 1.7, { expr: "worried", talk: talk(t, [348.6, 351.9]), facing: -1 }), A("bima", 2.2, 0.2, { expr: "curious", view: "back", heading: 2.6 })], dof: dof(10, [0.9, 1.55, 1.7]) }),
  S(121, 352.7, 357.0, "house", "warm", "Bima fetches the blueprint book his father left behind", {
    cam: K([352.7, [1.6, 1.3, 0.6], [3.6, 1.3, -0.6], 40], [357.0, [1.4, 1.3, 0.4], [3.2, 1.2, -0.5], 38]), st: { tally: 89, book: (t) => (t < 354.6 ? 1 : 0) },
    cast: (t) => [A("bima", 3.1, -0.4, { expr: ex(t, [352.7, "determined"], [355.2, "warm"]), heading: t < 355 ? Math.PI / 2 : -1.6, arms: [null, t < 354.6 ? ARM.reach(1, 0.7, -0.6) : ARM.hold(1, "book")] })], dof: dof(9, [3.2, 1.2, -0.5]) }),
  S(122, 357.0, 362.0, "house", "warm", "The book: the gate has two controllers, one inside the city, one outside", {
    cam: K([357.0, [0.8, 1.55, 0.6], [0.8, 0.82, 0.2], 34], [362.0, [0.85, 1.35, 0.5], [0.85, 0.82, 0.2], 30]), st: { tally: 89, book: 0, plates: 0 },
    fx: () => [{ ...page(0, 0.8, 0.83, 0.2, 0.95), flat: true, rot: Math.PI }], dof: dof(6, [0.8, 0.82, 0.2]) }),
  S(123, 362.0, 364.7, "tower", "tower", "One: the great lever inside the tower...", {
    cam: K([362.0, [1.6, 1.8, -2.4], [0, 1.8, -4.4], 38], [364.7, [1.3, 1.9, -2.6], [0, 1.9, -4.4], 34]), st: { lever: 0 }, dof: dof(8, [0, 1.8, -4.4]) }),
  S(124, 364.7, 367.8, "hall", "museum", "...the other: the handle on the case's pedestal, outside. Both at once", {
    cam: K([364.7, [4.6, 0.9, 1.4], [3.45, 0.5, 0.45], 32], [367.8, [4.4, 0.85, 1.2], [3.45, 0.5, 0.45], 28]), st: { countdown: COUNT, key: 1, caseGlow: 0.5 }, dof: dof(9, [3.45, 0.5, 0.45]) }),
  S(125, 367.8, 370.0, "house", "warm", "Rian calls Pak Darto to tell him", {
    cam: K([367.8, [2.4, 1.55, 3.0], [1.0, 1.55, 1.9], 34], [370.0, [2.3, 1.55, 2.9], [1.0, 1.55, 1.9], 30]), st: { tally: 89 },
    cast: (t) => [A("rian", 1.0, 1.9, { expr: "determined", arms: [null, ARM.phone(1)], talk: talk(t, [368.0, 369.9]), facing: 1 })], dof: dof(11, [1.0, 1.55, 1.9]) }),
  S(126, 370.0, 375.9, "hall", "museum", "When he says the name Bima, the line goes silent; Pak Darto freezes", {
    cam: K([370.0, [5.6, 1.6, 5.4], [3.6, 1.5, 3.2], 34], [375.9, [4.8, 1.55, 4.4], [3.6, 1.5, 3.2], 26]), st: { countdown: COUNT, caseGlow: 0.5 }, flashes: [371.2],
    cast: (t) => [A("darto", 3.6, 3.2, { expr: ex(t, [370.0, "worried"], [372.2, "shock"], [374.5, "sad"]), arms: [null, t < 373 ? ARM.phone(1) : { x: 0.3, y: 0.1, front: true, prop: "phone" }], blink: t > 372.4 && t < 375 ? 0 : undefined, facing: -1 })],
    dof: dof(10, [3.6, 1.5, 3.2]) }),
  S(127, 375.9, 377.6, "house", "warm", "'Sir, can you still hear me?'", {
    cam: K([375.9, [1.6, 1.58, 2.8], [1.0, 1.55, 1.9], 30], [377.6, [1.55, 1.58, 2.75], [1.0, 1.55, 1.9], 28]), st: { tally: 89 },
    cast: (t) => [A("rian", 1.0, 1.9, { expr: "worried", arms: [null, ARM.phone(1)], talk: talk(t, [375.85, 376.97]), facing: 1 })], dof: dof(12, [1.0, 1.55, 1.9]) }),
  S(128, 377.6, 384.4, "hall", "museum", "A long silence. Then Pak Darto answers, his voice shaking", {
    cam: K([377.6, [4.3, 1.5, 4.2], [3.6, 1.48, 3.2], 30], [384.4, [4.0, 1.5, 3.75], [3.6, 1.48, 3.2], 24]), st: { countdown: COUNT, caseGlow: 0.5, chand: 1 },
    cast: (t) => [A("darto", 3.6, 3.2, { expr: ex(t, [377.6, "sad"], [381.0, "cry"]), arms: [null, ARM.phone(1)], headTilt: 1.5 * Math.sin(t * 17), facing: -1 })], dof: dof(12, [3.6, 1.48, 3.2]) }),
  S(129, 384.4, 388.5, "hall", "museum", "'Ask him if he still has a little red toy car'", {
    cam: K([384.4, [3.9, 1.5, 3.95], [3.6, 1.5, 3.2], 26], [388.5, [3.85, 1.5, 3.85], [3.6, 1.5, 3.2], 22]), st: { countdown: COUNT, caseGlow: 0.5 },
    cast: (t) => [A("darto", 3.6, 3.2, { expr: "cry", arms: [null, ARM.phone(1)], talk: talk(t, [384.37, 387.56]), facing: -1 })], dof: dof(14, [3.6, 1.5, 3.2]) }),
  S(130, 388.5, 391.8, "house", "warm", "Bima pulls a small car out of his trouser pocket", {
    cam: K([388.5, [2.2, 0.95, 0.2], [2.0, 0.75, -0.9], 30], [391.8, [2.15, 0.98, 0.0], [2.0, 0.85, -0.9], 26]), st: { tally: 89 },
    cast: (t) => [A("bima", 2.0, -0.9, { expr: "curious", arms: [null, t < 389.6 ? ARM.hip(1) : { x: 0.3, y: 0.3 - 0.2 * smooth((t - 389.6) / 0.8), front: true, prop: "toycar" }], heading: 0.2 })], dof: dof(12, [2.0, 0.8, -0.9]) }),
  S(131, 391.8, 395.5, "house", "warm", "'It's a present from my big brother'", {
    cam: K([391.8, [2.5, 0.95, 0.35], [2.0, 0.95, -0.9], 30], [395.5, [2.4, 0.95, 0.25], [2.0, 0.95, -0.9], 26]), st: { tally: 89 },
    cast: (t) => [A("bima", 2.0, -0.9, { expr: "warm", arms: [null, { x: 0.25, y: 0.15, front: true, prop: "toycar" }], talk: talk(t, [391.86, 395.31]), facing: 1 })], dof: dof(12, [2.0, 0.95, -0.9]) }),
  S(132, 395.5, 398.9, "house", "warm", "'He said when I'm scared, I should hold on to it'", {
    cam: K([395.5, [2.15, 0.85, -0.35], [2.0, 0.85, -0.9], 26], [398.9, [2.12, 0.86, -0.45], [2.0, 0.86, -0.9], 22]), st: { tally: 89 },
    cast: (t) => [A("bima", 2.0, -0.9, { expr: "smile_closed", arms: [ARM.hold(-1), ARM.hold(1, "toycar")], talk: talk(t, [395.6, 398.6]) })], dof: dof(14, [2.0, 0.86, -0.9]) }),
  S(133, 398.9, 402.2, "hall", "museum", "Outside the case, Pak Darto slides down to the floor", {
    cam: K([398.9, [6.0, 1.2, 2.2], [3.6, 0.9, 3.0], 40], [402.2, [5.7, 1.0, 2.3], [3.6, 0.7, 3.0], 38]), st: { countdown: COUNT, caseGlow: 0.55 },
    cast: (t) => { const k = smooth((t - 399.2) / 1.6); return [A("darto", 3.6, 3.0, { mode: k < 0.5 ? "stand" : k < 0.9 ? "crouch" : "sit", y: 0, expr: "cry", arms: [null, k < 0.6 ? ARM.phone(1) : ARM.hold(1, "phone")], facing: -1 })]; } }),
  S(134, 402.2, 404.0, "oldtown", "sepia", "An old photo: the teenage Pak Darto with little Bima and the red car. Bima is his brother", {
    cam: K([402.2, [-18, 1.3, 8.4], [-18, 1.25, 11.6], 34], [404.0, [-18, 1.3, 8.8], [-18, 1.25, 11.6], 32]), frame: true, xf: 8,
    cast: () => [A("dartoYoung", -18.5, 11.6, { expr: "smile", arms: [ARM.hug(-1), null], facing: 1, blink: 0 }), A("bima", -17.5, 11.5, { expr: "smile_closed", arms: [null, ARM.hold(1, "toycar")], blink: 0 })] }),
  S(135, 404.0, 405.9, "hall", "dawn", "For decades he guarded the museum: a young guard beside the case...", {
    cam: K([404.0, [6.6, 1.4, 5.2], [3.6, 0.9, 2.9], 40], [405.9, [6.4, 1.4, 5.0], [3.6, 0.9, 2.9], 40]), xf: 10, st: { caseGlow: 0.2 },
    cast: () => [A("dartoGuardYoung", 3.6, 3.0, { mode: "sit", expr: "neutral", facing: -1 })] }),
  S(136, 405.9, 407.7, "hall", "museum", "...grey-haired...", {
    cam: K([405.9, [6.4, 1.4, 5.0], [3.6, 0.9, 2.9], 40], [407.7, [6.2, 1.4, 4.8], [3.6, 0.9, 2.9], 40]), xf: 10, st: { caseGlow: 0.25 },
    cast: () => [A("dartoMid", 3.6, 3.0, { mode: "sit", expr: "sad", facing: -1 })] }),
  S(137, 407.7, 409.6, "hall", "museum", "...hoping the machine would one day switch on again", {
    cam: K([407.7, [6.2, 1.4, 4.8], [3.6, 0.9, 2.9], 40], [409.6, [6.0, 1.35, 4.6], [3.6, 0.9, 2.9], 38]), xf: 10, st: { caseGlow: 0.5, countdown: COUNT },
    cast: () => [A("darto", 3.6, 3.0, { mode: "sit", expr: "sad", facing: -1 })] }),
  S(138, 409.6, 415.3, "hall", "museum", "He has lost his father, but never stopped waiting for his little brother", {
    cam: K([409.6, [4.3, 0.95, 3.9], [3.6, 0.85, 3.0], 30], [415.3, [4.1, 0.95, 3.6], [3.6, 0.85, 3.0], 26]), st: { caseGlow: 0.55, countdown: COUNT },
    cast: () => [A("darto", 3.6, 3.0, { mode: "sit", expr: "cry", arms: [ARM.hold(-1), ARM.hold(1, "photo")], facing: -1 })], dof: dof(12, [3.6, 0.8, 3.0]) }),
  S(139, 415.3, 420.9, "hall", "museum", "Now he has fifteen minutes to bring him home. He gets up", {
    cam: K([415.3, [4.3, 0.75, 0.3], [3.43, 0.72, 0.0], 30], [417.6, [4.4, 0.85, 0.6], [3.43, 0.72, 0.0], 26], [417.8, [5.8, 1.2, 4.8], [3.6, 1.3, 3.0], 40, 0, "cut"], [420.9, [5.6, 1.1, 4.5], [3.6, 1.4, 3.0], 36]),
    st: { caseGlow: 0.55, countdown: COUNT },
    cast: (t) => [A("darto", 3.6, 3.0, { mode: t < 418.8 ? "sit" : t < 419.4 ? "crouch" : "stand", expr: t < 419 ? "cry" : "determined", arms: [null, ARM.hold(1, "photo")], facing: -1 })] }),
  // SEQ 12: to the tower
  S(140, 420.9, 424.6, "oldtown", "nostalgia", "Bima leads Rian and Lila at a run toward the control tower", {
    cam: (t) => { const x = 10 + 5.2 * (t - 420.9); return { pos: [x + 3.5, 1.4, -6.8], look: [x + 4.5, 1.3, 0.2], fov: 46, roll: 0 }; },
    cast: (t) => { const x = 10 + 5.2 * (t - 420.9); return [A("bima", x + 3, -0.6, { mode: "run", phase: (t * 2.0) % 1, heading: Math.PI / 2, expr: "determined", arms: [null, ARM.point(1, 0.5)] }), A("lila", x + 1.4, 0.9, { mode: "run", phase: (t * 2.1) % 1, heading: Math.PI / 2, expr: "determined" }), A("rian", x, -0.2, { mode: "run", phase: (t * 1.8) % 1, heading: Math.PI / 2, expr: "determined" })]; } }),
  S(141, 424.6, 429.3, "mini", "mini", "On the way they call the residents to follow them to the gate", {
    cam: K([424.6, [66, 1.6, -4.0], [50, 1.4, 0], 44], [429.3, [68, 1.7, -4.2], [52, 1.4, 0], 42]), st: { ...IN, shift: 0.08, drive: 0 },
    cast: (t) => [A("lila", 56 + 0.9 * (t - 424.6), -1.2, { expr: "determined", arms: [ARM.wave(-1, Math.sin(t * 9)), null], mode: "walk", phase: (t * 1.4) % 1, heading: Math.PI / 2 }),
      ...walkers(22, 10, 60, -7, 7, t, { mode: "walk", v: 1.6, dir: Math.PI / 2, expr: (i) => (i % 3 ? "worried" : "determined") })] }),
  S(142, 429.3, 431.7, "mini", "mini", "But the city begins to change", {
    cam: K([429.3, [-80, 60, 90], [20, 10, 0], 42], [431.7, [-76, 56, 86], [20, 10, 0], 40]), st: { ...IN, drive: 0, shift: (t) => 0.35 + 0.3 * smooth((t - 429.4) / 2.2), flicker: 1 }, flashes: [430.4], cull: false }),
  S(143, 431.7, 433.1, "mini", "mini", "Buildings slide", {
    cam: withShake(K([431.7, [32, 1.8, 3.5], [14, 12, 36], 48], [433.1, [32, 1.8, 3.2], [14, 13, 36], 48]), (t) => 0.4 + kick([432.0], 2)(t)), st: { ...IN, drive: 0, shift: (t) => 0.65 + 0.35 * smooth((t - 431.8) / 1.0), flicker: 1 }, cull: false,
    cast: (t) => panic(10, 24, 9.5, 5, t, 12) }),
  S(144, 433.1, 434.4, "mini", "mini", "The road splits open", {
    cam: withShake(K([433.1, [12, 3.4, -10], [-6, 0, 4], 50], [434.4, [12, 3.2, -9.5], [-6, 0, 4], 50]), () => 0.5), st: { ...IN, drive: 0, shift: 1, crack: (t) => smooth((t - 433.15) / 0.9), flicker: 1 }, cull: false,
    cast: (t) => panic(8, 0, 0, 10, t, 13) }),
  S(145, 434.4, 436.3, "mini", "mini", "Street lamps flicker", {
    cam: K([434.4, [-22, 1.5, -13.5], [-6, 6, -9.5], 40], [436.3, [-22, 1.5, -13.0], [-6, 6.4, -9.5], 38]), st: { ...IN, drive: 0, shift: 1, crack: 1, flicker: 1, lights: (t) => (hash(Math.floor(t * 10), 2) < 0.4 ? 0.1 : 1) }, cull: false }),
  S(146, 436.3, 440.6, "mini", "mini", "Space itself feels pulled in every direction", {
    cam: (t) => { const k = smooth((t - 436.3) / 4.3), d = 26 - 14 * k, fov = 2 * Math.atan(Math.tan((24 * Math.PI) / 180) * 26 / d) * 180 / Math.PI; return { pos: [0, 2 + 6 * k, d] as [number, number, number], look: [0, 6, 0], fov: Math.min(100, fov), roll: 0.05 * Math.sin(t * 2) }; },
    st: { ...IN, drive: 0, shift: 1, crack: 1, stretch: (t) => smooth((t - 436.4) / 3), flicker: 1 }, cull: false,
    cast: (t) => [A("rian", 0, 2, { expr: "fear", heading: Math.PI, arms: [ARM.up(-1, 0.4), null] }), A("lila", 1.2, 2.6, { expr: "fear" }), A("bima", -1.1, 2.8, { expr: "fear", arms: [null, ARM.hold(1, "toycar")] })] }),
];
export const _u = [dofK, glowAt, clamp01] as const;
