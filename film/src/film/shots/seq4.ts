// SEQ 9-10 (276.4 - 348.5 s): the tunnel, the old district stuck in time, Bima on the swing set, his house.
import { S, K, A, dof, dofK, ex, talk, glowAt, Shot } from "./lib";
import { ARM, fxBird } from "../toon";
import { FxSpec, clamp01, smooth, hash, q } from "../core";
const H = [-18, 12] as const; // Bima's house (front terrace at z ~ 11.2)
const P = [24, -18] as const;  // playground: bench at (22.6, -25), swings at x 24
/** birds over the street: frozen (wing fixed, in place) or flying off (t since release) */
const birds = (t: number, frozen: number, cx: number, cz: number, rel = -1): FxSpec[] => Array.from({ length: 9 }, (_, i) => {
  const fly = rel >= 0 && t > rel ? t - rel : 0, w = frozen ? 0.6 : q(0.5 + 0.5 * Math.sin(t * 14 + i), 10);
  return { key: `bird${w}`, cw: 128, ch: 64, draw: (p) => fxBird(p, w), x: cx + (hash(i, 1) - 0.5) * 14 + fly * (4 + 3 * hash(i, 2)), y: 7 + hash(i, 3) * 5 + fly * 2.2, z: cz + (hash(i, 4) - 0.5) * 10, w: 0.9, h: 0.45, kind: "hard" as const, color: [0.6, 0.6, 0.65] as [number, number, number] };
});
const motes = (t: number, cx: number, cy: number, cz: number, r = 3): FxSpec[] => Array.from({ length: 14 }, (_, i) => glowAt(cx + (hash(i, 1) - 0.5) * r * 2, cy + (hash(i, 2) - 0.5) * r + 0.15 * Math.sin(t * 0.7 + i), cz + (hash(i, 3) - 0.5) * r * 2, 0.06, [1.2, 1.0, 0.7], 0.7));
export const SEQ4: Shot[] = [
  S(97, 276.4, 279.3, "tunnel", "tower", "Through the dripping underpass toward a bright opening", {
    cam: K([276.4, [0.6, 1.6, -8], [0, 1.4, -60], 46], [279.3, [0.4, 1.6, -22], [0, 1.4, -80], 44]),
    cast: (t) => [A("rian", -0.5, -13 - 3.1 * (t - 276.4), { view: "back", mode: "walk", phase: ((t - 276.4) * 1.1) % 1, heading: Math.PI, expr: "determined", arms: [null, ARM.hold(1, "phone")] }),
      A("lila", 0.6, -12.6 - 3.1 * (t - 276.4), { view: "back", mode: "walk", phase: ((t - 276.4) * 1.3) % 1, heading: Math.PI, expr: "worried" })] }),
  S(98, 279.3, 281.1, "oldtown", "nostalgia", "Out of the tunnel: a completely different district, faded and still", {
    cam: K([279.3, [-58, 1.7, 0.6], [0, 4, 0], 46], [281.1, [-55, 2.4, 0.6], [0, 4, 0], 46]), xf: 12,
    cast: (t) => [A("rian", -54.5 + 0.6 * (t - 279.3), -0.8, { view: "back", heading: Math.PI / 2, mode: "walk", phase: (t * 1.1) % 1, expr: "awe" }), A("lila", -55 + 0.6 * (t - 279.3), 0.9, { view: "back", heading: Math.PI / 2, mode: "walk", phase: (t * 1.3) % 1, expr: "curious" })],
    white: (t) => Math.max(0, 0.7 - (t - 279.3) / 0.6) }),
  S(99, 281.1, 284.4, "oldtown", "nostalgia", "Old houses stand among classic cars (tracking along the kerb)", {
    cam: K([281.1, [-44, 1.0, -1.6], [-36, 1.4, 5], 40], [284.4, [-30, 1.0, -1.6], [-22, 1.4, 5], 40], [284.4, [-30, 1.0, -1.6], [-22, 1.4, 5], 40]), dof: dof(4, [-34, 1.2, 4]) }),
  S(100, 284.4, 288.9, "oldtown", "nostalgia", "No digital lights, no engines, no grown-ups: just the two of them in a silent street", {
    cam: K([284.4, [-4, 5.5, -10], [-14, 1, 0], 44], [288.9, [-6, 6.5, -12], [-14, 1, 0], 42]), fx: (t) => [...motes(t, -12, 2.5, 0, 5), ...birds(t, 1, -10, -2)],
    cast: (t) => [A("rian", -15, -0.5, { expr: "curious", heading: 2.4 + 0.5 * Math.sin(t * 0.8) }), A("lila", -13.8, 0.6, { expr: "worried", heading: -0.6 + 0.4 * Math.sin(t * 0.6 + 1) })] }),
  S(101, 288.9, 294.1, "oldtown", "nostalgia", "In a playground a swing creaks slowly back and forth, though there is no wind", {
    cam: K([288.9, [14, 1.4, -10], [24, 1.6, -18], 40], [294.1, [17, 1.3, -12], [24, 1.6, -18], 34]), st: { swing: (t) => 0.32 * Math.sin((t - 288.9) * 1.7) }, fx: (t) => motes(t, 22, 2, -16, 3), dof: dof(6, [24, 1.4, -18.8]) }),
  S(102, 294.1, 297.1, "oldtown", "nostalgia", "A boy sits alone on the bench (back to us, slow arc round)", {
    cam: K([294.1, [21.4, 1.3, -30.5], [22.6, 1.0, -25], 38], [297.1, [26.5, 1.3, -29.6], [22.6, 1.0, -25], 36]), st: { swing: (t) => 0.2 * Math.sin((t - 288.9) * 1.7) },
    cast: (t) => [A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: "sad", heading: 0.1, headTilt: -8 })], dof: dof(9, [22.6, 1.0, -25]) }),
  S(103, 297.1, 298.6, "oldtown", "nostalgia", "He looks up: 'You're lost too?'", {
    cam: K([297.1, [22.9, 1.05, -22.8], [22.6, 1.0, -25.1], 32], [298.6, [22.85, 1.05, -23.0], [22.6, 1.0, -25.1], 30]),
    cast: (t) => [A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: ex(t, [297.1, "sad"], [297.5, "curious"]), talk: talk(t, [297.1, 298.28]), facing: 0 })], dof: dof(12, [22.6, 1.0, -25.1]) }),
  S(104, 298.6, 302.1, "oldtown", "nostalgia", "His name is Bima. About ten years old", {
    cam: K([298.6, [25.5, 1.3, -21.0], [22.8, 0.9, -25], 40], [302.1, [25.0, 1.3, -21.6], [22.8, 0.9, -25], 36]),
    cast: () => [A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: "warm", facing: 1 }), A("lila", 24.0, -23.0, { expr: "curious", heading: -2.4 }), A("rian", 25.3, -22.8, { expr: "curious", heading: -2.6, view: "back" })], dof: dof(7, [22.8, 1.0, -25]) }),
  S(105, 302.1, 305.2, "oldtown", "nostalgia", "Lila crouches to him and asks how long he has been here", {
    cam: K([302.1, [21.4, 0.95, -22.4], [23.6, 0.9, -24.2], 36], [305.2, [21.6, 0.95, -22.6], [23.6, 0.9, -24.2], 32]),
    cast: (t) => [A("lila", 23.6, -24.0, { mode: "crouch", expr: "worried", talk: talk(t, [302.2, 304.6]), heading: -2.2 }), A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: "curious" })], dof: dof(9, [23.6, 0.8, -24.1]) }),
  S(106, 305.2, 308.6, "oldtown", "nostalgia", "Bima only says his father hasn't come to pick him up yet", {
    cam: K([305.2, [23.4, 0.95, -23.4], [22.6, 0.95, -25.1], 32], [308.6, [23.3, 0.95, -23.6], [22.6, 0.95, -25.1], 28]),
    cast: (t) => [A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: "sad", talk: talk(t, [305.3, 307.9]), look: -1, facing: -1 })], dof: dof(12, [22.6, 0.95, -25.1]) }),
  S(107, 308.6, 310.3, "lab", "lab", "Memory flash: the photo on Wiratma's desk", {
    cam: K([308.6, [4.55, 1.12, 1.62], [4.6, 1.05, 1.36], 22], [310.3, [4.56, 1.1, 1.58], [4.6, 1.05, 1.36], 18]), st: { tubes: 0.4, panel: 1, core: 0.6 }, xf: 6,
    white: (t) => Math.max(0, 0.6 - (t - 308.6) / 0.3) }),
  S(108, 310.3, 312.0, "oldtown", "nostalgia", "Rian recognises the boy's face", {
    cam: K([310.3, [24.0, 1.55, -23.6], [25.3, 1.5, -22.6], 30], [312.0, [24.1, 1.55, -23.7], [25.3, 1.5, -22.6], 26]), xf: 6,
    cast: (t) => [A("rian", 25.3, -22.6, { expr: ex(t, [310.3, "curious"], [311.0, "shock"]), facing: -1 })], dof: dof(12, [25.3, 1.5, -22.6]) }),
  S(109, 312.0, 316.1, "oldtown", "nostalgia", "Bima is the child who vanished decades ago (dolly zoom)", {
    cam: (t) => { const k = smooth((t - 312.0) / 4.0), d = 4.2 - 2.6 * k, fov = 2 * Math.atan(Math.tan((20 * Math.PI) / 180) * 4.2 / d) * 180 / Math.PI; return { pos: [25.3 - 0.4, 1.5, -22.6 - d] as [number, number, number], look: [25.3, 1.5, -22.6], fov, roll: 0 }; },
    cast: () => [A("rian", 25.3, -22.6, { expr: "shock", facing: 0 })], dof: dof(10, [25.3, 1.5, -22.6]) }),
  S(110, 316.1, 318.9, "oldtown", "nostalgia", "Strange: he hasn't aged a single day", {
    cam: K([316.1, [22.75, 0.98, -23.9], [22.6, 0.98, -25.1], 28], [318.9, [22.7, 0.98, -24.1], [22.6, 0.98, -25.1], 24]),
    cast: () => [A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: "neutral", facing: 0 })], dof: dof(12, [22.6, 0.98, -25.1]) }),
  S(111, 318.9, 322.7, "oldtown", "sepia", "When the machine is off, time here freezes: the swing stops mid-air, birds hang in the sky", {
    cam: K([318.9, [16, 1.6, -9], [24, 2.6, -18], 44], [322.7, [16.4, 1.6, -9.4], [24, 2.6, -18], 42]), st: { swing: 0.42 },
    cast: () => [A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: "neutral", blink: 0 }), A("lila", 24.0, -23.0, { expr: "worried", blink: 0, heading: -2.4 }), A("rian", 25.3, -22.6, { expr: "shock", blink: 0, heading: -2.6 })],
    fx: (t) => birds(t, 1, 22, -16) }),
  S(112, 322.7, 326.4, "oldtown", "nostalgia", "When it runs, time moves again for a while: the swing swings, the birds fly off", {
    cam: K([322.7, [16.4, 1.6, -9.4], [24, 2.6, -18], 42], [326.4, [15.6, 2.0, -9], [26, 4.0, -18], 44]), st: { swing: (t) => 0.42 * Math.cos((t - 322.7) * 1.9) },
    cast: (t) => [A("bima", 22.6, -25.1, { y: 0.06, mode: "sit", expr: "neutral" }), A("lila", 24.0, -23.0, { expr: ex(t, [322.7, "worried"], [323.6, "awe"]), heading: -2.4 }), A("rian", 25.3, -22.6, { expr: "awe", heading: -2.6 })],
    fx: (t) => birds(t, 0, 22, -16, 323.0), white: (t) => Math.max(0, 0.35 - (t - 322.7) / 0.4) }),
  // SEQ 10: Bima's house
  S(113, 326.4, 328.7, "oldtown", "nostalgia", "Bima leads them to his house", {
    cam: K([326.4, [-13, 1.3, 9.8], [-20, 1.4, 4], 40], [328.7, [-14, 1.3, 10.4], [-19, 1.6, 9], 40]),
    cast: (t) => { const k = clamp01((t - 326.5) / 2.2); return [A("bima", -21 + 2 * k, 4 + 6.6 * k, { mode: "walk", phase: (t * 1.3) % 1, heading: 0.3, expr: "warm" }), A("lila", -22.6 + 2 * k, 2.8 + 6 * k, { mode: "walk", phase: (t * 1.3) % 1, heading: 0.35, expr: "curious" }), A("rian", -23.8 + 2 * k, 1.8 + 6 * k, { mode: "walk", phase: (t * 1.05) % 1, heading: 0.35, expr: "curious" })]; } }),
  S(114, 328.7, 331.8, "house", "warm", "Inside, the wall is covered in dozens of little chalk marks (slow pan)", {
    cam: K([328.7, [-1.4, 1.75, -2.4], [-3.95, 1.75, -2.4], 46], [331.8, [-1.4, 1.75, 1.4], [-3.95, 1.75, 1.6], 46]), st: { tally: 88 }, xf: 10 }),
  S(115, 331.8, 335.6, "house", "warm", "Bima adds one more mark, then looks at the window", {
    cam: K([331.8, [-1.6, 1.4, 1.2], [-3.7, 1.25, 1.6], 38], [335.6, [-1.5, 1.4, 1.0], [-3.6, 1.25, 1.4], 34]), st: { tally: (t) => (t < 333.0 ? 88 : 89) },
    cast: (t) => [A("bima", -3.35, 1.7, { expr: ex(t, [331.8, "neutral"], [333.4, "sad"]), arms: [null, t < 333.2 ? { x: 0.45, y: 0.1, front: true, prop: "chalk" } : ARM.hold(1, "chalk")], look: t > 333.6 ? -1 : 0, heading: -1.3 })], dof: dof(10, [-3.35, 1.25, 1.7]) }),
  S(116, 335.6, 338.3, "house", "warm", "On the table: three dinner plates", {
    cam: K([335.6, [0.8, 2.6, 1.6], [0.8, 0.8, 0.25], 40], [338.3, [0.8, 2.1, 1.1], [0.8, 0.8, 0.25], 38]), st: { tally: 89 }, dof: dof(8, [0.8, 0.82, 0.25]) }),
  S(117, 338.3, 343.0, "house", "warm", "He always sets them: for himself, for his father, for his big brother (focus moves plate to plate)", {
    cam: K([338.3, [2.4, 1.45, 1.7], [0.8, 0.85, 0.25], 36], [343.0, [2.2, 1.4, 1.5], [0.8, 0.85, 0.25], 32]), st: { tally: 89 },
    cast: () => [A("bima", 1.9, -0.6, { expr: "warm", arms: [ARM.reach(-1, 0.7, 0.4), null], heading: -1.7 })],
    dof: dofK([338.3, 10, [0.35, 0.83, 0.55]], [339.9, 10, [0.35, 0.83, 0.55]], [340.4, 10, [1.25, 0.83, 0.55]], [341.5, 10, [1.25, 0.83, 0.55]], [342.0, 10, [0.8, 0.83, -0.2]]) }),
  S(118, 343.0, 345.6, "house", "warm", "'If they come, we can eat together'", {
    cam: K([343.0, [1.0, 1.1, -1.9], [1.9, 1.0, -0.55], 32], [345.6, [1.05, 1.1, -1.8], [1.9, 1.0, -0.55], 28]), st: { tally: 89 },
    cast: (t) => [A("bima", 1.9, -0.55, { expr: "warm", talk: talk(t, [343.06, 345.51]), facing: -1 })], dof: dof(12, [1.9, 1.0, -0.55]) }),
  S(119, 345.6, 348.5, "house", "warm", "Lila goes quiet", {
    cam: K([345.6, [-0.4, 1.05, 0.2], [-1.4, 1.0, 1.6], 30], [348.5, [-0.45, 1.05, 0.3], [-1.4, 1.0, 1.6], 26]), st: { tally: 89 },
    cast: () => [A("lila", -1.4, 1.6, { expr: "sad", facing: 1, headTilt: 4 })], dof: dof(12, [-1.4, 1.0, 1.6]) }),
];
