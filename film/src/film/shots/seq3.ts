// SEQ 7-8 (197.3 - 276.4 s): inside the case, Lila, the broken east, the drop of rain, the flood, the underpass.
import { S, K, A, dof, dofK, ex, talk, giantHead, glowAt, Shot } from "./lib";
import { ARM, fxDrop, fxSplash, fxRing } from "../toon";
import { FxSpec, V3, kick, withShake, clamp01, smooth, q } from "../core";
import { panic, walkers, pathActor } from "../crowd";
import { COUNT } from "./seq2";
const IN = { broken: 1, signal: 0, busX: 26, cars: 1 };
const drop = (t0: number, t1: number) => (t: number) => clamp01((t - t0) / (t1 - t0));
const splash = (t: number, t0: number, x: number, z: number, s: number): FxSpec[] => {
  const u = q(clamp01((t - t0) / 1.6), 30);
  return u <= 0 || u >= 1 ? [] : [{ key: `splash${u}`, cw: 800, ch: 800, draw: (p) => fxSplash(p, u), x, y: s * 0.42, z, w: s, h: s, kind: "hard" }];
};
export const SEQ3: Shot[] = [
  // SEQ 7: inside
  S(71, 197.3, 199.2, "mini", "mini", "POV: eyes open, blurry, on a city intersection", {
    cam: K([197.3, [1, 1.6, 6], [0, 2.4, -20], 50], [199.2, [1, 1.6, 5.6], [0, 2.2, -20], 48]), st: { ...IN, drive: 0 },
    black: (t) => (t < 197.6 ? 1 : t < 197.9 ? 1 - (t - 197.6) / 0.3 : t < 198.25 ? (t - 197.9) / 0.35 * 0.85 : Math.max(0, 0.85 - (t - 198.25) / 0.3)),
    cast: (t) => panic(16, 0, -14, 16, t, 7), dof: dofK([197.3, 20, [0, 1.6, -3]], [198.5, 20, [0, 1.6, -3]], [199.1, 6, [0, 1.6, -14]]) }),
  S(72, 199.2, 202.8, "mini", "mini", "Wide: Rian stands in the middle of a crossroads full of panicking people", {
    cam: K([199.2, [-14, 4.5, 16], [0, 1.4, 0], 46], [202.8, [-17, 2.4, 9], [0, 1.6, 0], 44]), st: { ...IN, drive: 0 },
    cast: (t) => [A("rian", 0.4, 0.6, { expr: "shock", heading: 0.7, arms: [null, ARM.hold(1, "key")] }), ...panic(24, 0, 0, 22, t, 8)] }),
  S(73, 202.8, 204.0, "mini", "mini", "Low angle: he looks up", {
    cam: K([202.8, [1.2, 0.9, 2.3], [0.4, 1.8, 0.6], 40], [204.0, [1.2, 0.8, 2.2], [0.4, 1.9, 0.6], 38]), st: { ...IN, drive: 0 },
    cast: (t) => [A("rian", 0.4, 0.6, { expr: ex(t, [202.8, "shock"], [203.3, "awe"]), headTilt: -6, look: 0 })], dof: dof(9, [0.4, 1.5, 0.6]) }),
  S(74, 204.0, 207.3, "mini", "mini", "His view up: the sky is now the museum's ceiling, far beyond the glass lid", {
    cam: K([204.0, [0.4, 1.6, 0.6], [6, 120, -30], 70], [207.3, [0.4, 1.6, 0.6], [14, 120, -40], 66]), st: { ...IN, drive: 0 }, cull: false }),
  S(75, 207.3, 210.7, "mini", "mini", "The chandelier hangs there like a gigantic sun", {
    cam: K([207.3, [10, 2, 40], [0, 430, 0], 30], [210.7, [10, 2, 40], [0, 440, 0], 24]), st: { ...IN, drive: 0 }, cull: false }),
  S(76, 210.7, 213.7, "mini", "mini", "Pak Darto's face looks in through the glass, huge and worried", {
    cam: K([210.7, [1.5, 2.2, 96], [24, 62, 150], 46], [213.7, [1.5, 2.4, 94], [24, 64, 150], 42]), st: { ...IN, drive: 0 }, cull: false,
    cast: () => [A("dartoBare", 0.35, 2.55, { space: "hall", expr: "worried", heading: Math.PI, scale: 1.4, noBlob: true, look: -1 })] }),
  S(77, 213.7, 216.3, "mini", "mini", "Rian spots Lila by the blue bus; she turns", {
    cam: K([213.7, [6, 1.7, 2.5], [24, 1.3, -9.4], 40], [216.3, [8, 1.7, 0.5], [24, 1.3, -9.4], 36]), st: { ...IN, drive: 0 },
    cast: (t) => [A("rian", 9.5, -1.2, { view: "back", heading: 1.9, expr: "worried" }), A("lila", 24, -9.6, { y: 0.18, expr: ex(t, [213.7, "fear"], [215.2, "shock"]), heading: t < 215.0 ? 0 : 2.0, arms: [null, ARM.phone(1)] }), ...walkers(6, 15, 40, -11.6, -8.6, t, { mode: "run", expr: "fear", y: 0.18, dir: Math.PI / 2 })],
    dof: dof(6, [24, 1.3, -9.4]) }),
  S(78, 216.3, 218.4, "mini", "mini", "Lila runs and throws her arms around her brother", {
    cam: K([216.3, [15, 1.3, -1.0], [19, 1.1, -6.2], 42], [218.4, [15.5, 1.3, -1.6], [17.6, 1.1, -5.0], 38]), st: { ...IN, drive: 0 },
    cast: (t) => { const k = smooth((t - 216.4) / 1.4); return [A("rian", 17.2, -4.6, { mode: t > 217.6 ? "kneel" : "stand", expr: t > 217.6 ? "warm" : "worried", heading: 2.6, arms: t > 217.7 ? [ARM.hug(-1), ARM.hug(1)] : undefined }),
      A("lila", 23 - 5.3 * k, -9.2 + 4.0 * k, { y: 0.18 * (1 - k), mode: k < 1 ? "run" : "stand", phase: ((t - 216.3) * 2) % 1, heading: -0.9, expr: k < 1 ? "cry" : "cry", arms: k > 0.9 ? [ARM.hug(-1), ARM.hug(1)] : undefined })]; },
    dof: dof(8, [18, 1.1, -5]) }),
  S(79, 218.4, 220.1, "mini", "mini", "In his arms, teary: 'We can go home, right?'", {
    cam: K([218.4, [19.2, 1.15, -3.6], [17.5, 1.0, -4.85], 38], [220.1, [19.0, 1.15, -3.7], [17.5, 1.0, -4.85], 34]), st: { ...IN, drive: 0 },
    cast: (t) => [A("rian", 17.25, -4.62, { mode: "kneel", expr: "warm", heading: 2.6, arms: [ARM.hug(-1), ARM.hug(1)] }), A("lila", 17.7, -5.0, { expr: "cry", talk: talk(t, [218.45, 220.07]), arms: [ARM.hug(-1), ARM.hug(1)], facing: -1 })],
    dof: dof(12, [17.6, 1.05, -4.9]) }),
  S(80, 220.1, 223.6, "mini", "mini", "Rian nods, though he has no idea how yet", {
    cam: K([220.1, [18.8, 1.25, -3.2], [17.2, 1.15, -4.6], 34], [223.6, [18.6, 1.25, -3.4], [17.2, 1.15, -4.6], 30]), st: { ...IN, drive: 0 },
    cast: (t) => [A("rian", 17.25, -4.62, { mode: "kneel", expr: ex(t, [220.1, "determined"], [221.4, "worried"]), headTilt: t < 221.2 ? 9 * Math.sin((t - 220.1) * 9) * clamp01(1.1 - (t - 220.1)) : 0, arms: [ARM.hug(-1), ARM.hug(1)], facing: 1 })],
    dof: dof(12, [17.25, 1.15, -4.62]) }),
  S(81, 223.6, 226.2, "mini", "mini", "The blueprint on his phone: the evacuation gate at the city's east end", {
    cam: K([223.6, [17.4, 1.55, -3.6], [17.6, 1.1, -4.4], 30], [226.2, [17.5, 1.5, -3.7], [17.7, 1.1, -4.4], 26]), st: { ...IN, drive: 0 },
    cast: () => [A("rian", 17.6, -4.6, { expr: "curious", heading: 0, arms: [ARM.hold(-1, "map"), ARM.hold(1)] }), A("lila", 16.8, -4.2, { expr: "worried", heading: 0.4 })],
    dof: dof(10, [17.6, 1.1, -4.4]) }),
  S(82, 226.2, 228.7, "mini", "mini", "Down the main street to the east: the gate's faint glow at the very end", {
    cam: K([226.2, [20, 1.8, -2], [166, 10, 0], 34], [228.7, [24, 1.9, -1.6], [166, 10, 0], 30]), st: { ...IN, drive: 0, gate: 0.25 }, cull: false,
    cast: () => [A("rian", 21.5, -3.4, { view: "back", heading: Math.PI / 2, expr: "determined" }), A("lila", 21.0, -1.9, { view: "back", heading: Math.PI / 2, expr: "worried" })], dof: dof(4, [22, 1.4, -2.6]) }),
  S(83, 228.7, 232.2, "mini", "mini", "But the bridge across the canal has snapped and dropped into the water", {
    cam: K([228.7, [124, 3.0, -13], [142, -0.5, 0], 46], [232.2, [123, 4.0, -15], [142, -0.5, 1], 44]), st: { ...IN, drive: 0, gate: 0.25 }, flashes: [230.4],
    cast: () => [A("rian", 126.5, -6.2, { view: "back", heading: 1.3, expr: "shock" }), A("lila", 125.6, -4.6, { view: "back", heading: 1.2, expr: "fear" })] }),
  S(84, 232.2, 236.7, "mini", "mini", "Aerial: whole blocks slide and tilt like puzzle pieces that no longer fit", {
    cam: K([232.2, [-60, 150, 170], [0, 0, 0], 44], [236.7, [-30, 120, 150], [10, 0, 0], 44]), st: { ...IN, drive: 0, shift: (t) => smooth((t - 232.4) / 3.6) }, cull: false,
    fx: () => [] }),
  // SEQ 8: the drop of rain
  S(85, 236.7, 240.5, "mini", "mini", "Looking for another way; Lila points at the sky", {
    cam: K([236.7, [-6, 1.4, 6], [-10, 1.6, 1], 40], [240.5, [-5.6, 1.4, 5.4], [-10, 1.9, 1], 38]), st: { ...IN, drive: 0, shift: 1 },
    cast: (t) => [A("lila", -10.4, 0.8, { expr: ex(t, [236.7, "worried"], [238.5, "shock"]), arms: t > 238.4 ? [null, ARM.point(1, 1.3)] : undefined, facing: 1, talk: talk(t, [238.6, 239.4]) }),
      A("rian", -11.8, 1.6, { expr: ex(t, [236.7, "worried"], [239.2, "curious"]), headTilt: t > 239.2 ? -8 : 0, heading: 1.2 })], dof: dof(9, [-10.8, 1.3, 1]) }),
  S(86, 240.5, 244.4, "mini", "mini", "Low angle: something huge and clear is falling, slowly", {
    cam: K([240.5, [-14, 1.2, 14], [-40, 160, 0], 54], [244.4, [-14, 1.0, 14], [-40, 150, 0], 52]), st: { ...IN, drive: 0, shift: 1, drop: drop(240.5, 254.3), dropX: -40 }, cull: false,
    cast: (t) => [A("lila", -12.2, 10.4, { expr: "awe", arms: [null, ARM.point(1, 1.3)], view: "back", heading: Math.PI }), A("rian", -13.6, 11.0, { expr: "awe", view: "back", heading: Math.PI })] }),
  S(87, 244.4, 248.4, "hall", "museum", "Outside the case: just one raindrop from the leaking museum roof", {
    cam: (t) => { const u = clamp01((t - 244.6) / 3.6), y = 11 - 8.0 * u * u; return { pos: [-1.1, Math.max(3.4, y - 0.2), 1.1], look: [-0.66, y - 0.1, 0], fov: 38, roll: 0 }; }, flashes: [245.6], st: { countdown: COUNT, caseGlow: 0.5 },
    fx: (t) => { const u = clamp01((t - 244.6) / 3.6), y = 11 - 8.0 * u * u; return [{ key: "drop", cw: 256, ch: 320, draw: fxDrop, x: -0.66, y, z: 0, w: 0.22, h: 0.28, kind: "soft" }]; }, dof: (t) => ({ c: 8, focus: [-0.66, 11 - 8.0 * clamp01((t - 244.6) / 3.6) ** 2, 0] }) }),
  S(88, 248.4, 254.2, "mini", "mini", "To the people inside it's a lake falling from the sky; its shadow swallows the street", {
    cam: K([248.4, [-20, 1.5, 22], [-36, 60, -6], 50], [254.2, [-22, 1.3, 24], [-38, 40, -4], 54]), st: { ...IN, drive: 0, shift: 1, drop: drop(240.5, 254.3), dropX: -40, lights: (t) => 1 - 0.5 * smooth((t - 251) / 3) }, cull: false,
    cast: (t) => [...panic(16, -24, 18, 10, t, 9), A("lila", -21, 20.5, { expr: "fear", heading: -2.6 }), A("rian", -19.8, 21.2, { expr: "fear", heading: -2.6, arms: [ARM.reach(-1, 0.8, 0.2), null] })] }),
  S(89, 254.2, 256.6, "mini", "mini", "IMPACT: the drop slams into the road, a white explosion of water", {
    cam: withShake(K([254.2, [-4, 3, 30], [-40, 8, 0], 52], [256.6, [-2, 3.4, 34], [-40, 10, 0], 54]), (t) => 1.5 * kick([254.3, 254.7], 3)(t) + (t > 254.3 ? 0.6 : 0)),
    st: { ...IN, drive: 0, shift: 1, drop: 1, dropX: -40, wave: (t) => 15 + 40 * (t - 254.3), flood: (t) => 0.4 * clamp01((t - 254.6) / 2) }, cull: false,
    white: (t) => (t > 254.3 && t < 254.5 ? 0.8 : 0), fx: (t) => [...splash(t, 254.3, -40, 0, 90), ...splash(t, 254.45, -28, 12, 40), ...splash(t, 254.5, -52, -10, 46)] }),
  S(90, 256.6, 260.8, "mini", "mini", "A wall of water sweeps the cars away and crashes into the shops", {
    cam: withShake(K([256.6, [30, 6, -20], [-10, 2, 0], 48], [260.8, [34, 7, -24], [0, 2, 0], 46]), () => 0.5),
    st: { ...IN, drive: 0, shift: 1, dropX: -40, wave: (t) => 110 + 32 * (t - 256.6), flood: (t) => 0.4 + 1.0 * clamp01((t - 256.6) / 4) }, cull: false,
    cast: (t) => panic(12, 10, -8, 10, t, 10).map((p) => ({ ...p, y: 0.18 })), fx: (t) => splash(t, 258.2, 18, 12, 30) }),
  S(91, 260.8, 263.6, "mini", "mini", "Rian drags Lila up the steps of a building", {
    cam: K([260.8, [-15.5, 1.5, -6], [-22, 1.6, -12.6], 42], [263.6, [-17.5, 2.6, -6.5], [-25, 2.6, -12.6], 42]), st: { ...IN, drive: 0, shift: 0.3, flood: (t) => 0.5 + 0.3 * clamp01((t - 260.8) / 3) },
    cast: (t) => { const k = clamp01((t - 260.9) / 2.6), x = -19.6 - 5.4 * k, y = 0.18 + Math.min(3.08, k * 5.4 * 0.69); return [A("rian", x - 0.8, -12.8, { y: Math.min(3.26, y + 0.5), mode: "run", phase: ((t - 260.8) * 2) % 1, heading: -Math.PI / 2, expr: "determined", arms: [null, ARM.reach(1, 0.9, 0.3)] }), A("lila", x + 0.4, -12.8, { y, mode: "run", phase: ((t - 260.8) * 2.2) % 1, heading: -Math.PI / 2, expr: "fear", arms: [ARM.reach(-1, 0.9, -0.1), null] })]; } }),
  S(92, 263.6, 266.6, "mini", "mini", "The water rushes past right beneath their feet", {
    cam: withShake(K([263.6, [-25, 2.2, -10.4], [-26, 3.6, -12.8], 46], [266.6, [-24.6, 2.1, -10.2], [-26, 3.7, -12.8], 44]), () => 0.25),
    st: { ...IN, drive: 0, shift: 0.3, flood: 1.9, wave: 400, dropX: -40 }, cull: false,
    cast: () => [A("rian", -26.8, -12.95, { y: 3.26, expr: "fear", heading: 0.2 }), A("lila", -25.9, -12.95, { y: 3.26, expr: "fear", arms: [ARM.reach(-1, 0.7, 0.2), null], heading: 0.3 })], fx: (t) => splash(t, 264.0, -23, -10.5, 6) }),
  S(93, 266.6, 268.2, "mini", "mini", "He calls Pak Darto: close the leak in the roof!", {
    cam: K([266.6, [-25.0, 4.7, -11.0], [-26.6, 4.85, -12.9], 34], [268.2, [-25.1, 4.7, -11.1], [-26.6, 4.85, -12.9], 30]), st: { ...IN, flood: 1.9, shift: 0.3 }, cull: false,
    cast: (t) => [A("rian", -26.6, -12.95, { y: 3.26, expr: "determined", arms: [null, ARM.phone(1)], talk: talk(t, [266.6, 268.1]), facing: 1 })], dof: dof(10, [-26.6, 4.85, -12.9]) }),
  S(94, 268.2, 270.0, "hall", "museum", "Pak Darto climbs the stepladder with a bucket toward the leak", {
    cam: K([268.2, [-3.4, 1.7, 5.6], [-0.66, 2.4, 2.4], 44], [270.0, [-3.2, 1.9, 5.3], [-0.66, 2.7, 2.4], 42]), flashes: [268.9], st: { countdown: COUNT, caseGlow: 0.5, ladder: 1 },
    cast: (t) => [A("darto", -0.66, 2.75, { y: 0.5 + 0.5 * clamp01((t - 268.3) / 1.4), expr: "determined", arms: [ARM.up(-1, 0.7), ARM.hold(1, "bucket")], heading: Math.PI })] }),
  S(95, 270.0, 273.1, "mini", "mini", "Too late: the main street is a river, cars bobbing in it", {
    cam: K([270.0, [-60, 14, 26], [20, 0, -2], 44], [273.1, [-50, 12, 22], [30, 0, -2], 42]), st: { ...IN, flood: 1.9, wave: 400, dropX: -40, shift: 0.3 }, cull: false }),
  S(96, 273.1, 276.4, "mini", "mini", "They head down into the underpass beneath the city", {
    cam: K([273.1, [-38.5, 2.0, -6.6], [-44, 0.6, -10.4], 40], [276.4, [-39.5, 1.8, -7.2], [-44, 0.2, -10.2], 38]), st: { ...IN, flood: 0.25, shift: 0.3 },
    cast: (t) => { const k = clamp01((t - 273.4) / 2.6); return [A("rian", -42.6 - 1.2 * k, -8.8 - 1.4 * k, { y: 0.18 - 0.9 * k, mode: "walk", phase: ((t - 273) * 1.2) % 1, heading: -2.4, expr: "determined", arms: [null, ARM.hold(1, "phone")] }), A("lila", -41.8 - 1.1 * k, -8.2 - 1.3 * k, { y: 0.18 - 0.75 * k, mode: "walk", phase: ((t - 273) * 1.4) % 1, heading: -2.4, expr: "worried" })]; },
    fx: (t) => [glowAt(-43.4, 1.0, -9.6, 1.5, [0.6, 0.8, 1.0], 0.6)] }),
];
export const _u = [giantHead, walkers, pathActor, fxRing] as const;
export type _V = V3;
