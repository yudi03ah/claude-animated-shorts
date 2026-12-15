// SEQ 1-3 (0 - 99.4 s): hook in the bus (flash-forward), the giant eye, the museum, the miniature comes alive.
import { S, K, KM, Kc, A, dof, dofK, ex, talk, giantEye, giantHead, giantHand, glowAt, Shot } from "./lib";
import { ARM } from "../toon";
import { ActorSpec, V3, hash, kick, withShake, clamp01, smooth } from "../core";
import { walkers, panic } from "../crowd";

// ---- the bus in the hook: eastbound on the main street ----
const B = (t: number) => -95 + 5.5 * t;
const bl = (t: number, lx: number, ly: number, lz: number): V3 => [B(t) + lx, ly, -4.2 + lz];
const L = (lx: number, ly: number, lz: number): V3 => [lx, ly, -4.2 + lz];
const BO = (dt = 0) => (t: number): V3 => [B(t - dt), 0, 0];
const SEATS: [number, number][] = [];
for (const x of [-3.6, -2.6, -1.6, -0.6, 0.4, 1.4, 2.4]) for (const z of [-0.78, 0.78]) SEATS.push([x, z]);
/** passengers (Lila on the right window seat at x 0.4); scared 0..1 -> fear, >1 scream + arms */
const passengers = (t: number, scared: number, skip: number[] = []): ActorSpec[] => SEATS.map(([x, z], i) => {
  if ((x === 0.4 && z > 0) || skip.includes(i) || i % 4 === 3) return null;
  const k = i * 5 + 2, scream = scared > 1 && hash(i, 4) < 0.7;
  return A("npc" + (k % 64), B(t) + x + 0.05, z - 4.2, { y: 0.95, mode: "sit", expr: scream ? "scream" : scared > 0 ? (i % 2 ? "fear" : "shock") : "neutral", id: 500 + i,
    arms: scream && i % 3 === 0 ? [ARM.up(-1, 0.9), ARM.up(1, 0.9)] : scream && i % 3 === 1 ? [ARM.cover(-1), ARM.cover(1)] : i % 5 === 2 && scared > 0 ? [null, ARM.point(1, 0.4)] : undefined });
}).filter(Boolean) as ActorSpec[];
const lilaBus = (t: number, o: Partial<ActorSpec> = {}) => A("lila", B(t) + 0.45, -4.2 + 0.78, { y: 0.95, mode: "sit", id: 11, ...o });
const busSt = { drive: (t: number) => t * 0.8, busX: B, signal: 2, busOn: 1 };
const MIN = { flashes: [0.35, 7.1, 12.6, 19.2] };

// ---- museum hall positions ----
const CASE: V3 = [0, 1.4, 0];
export const SEQ1: Shot[] = [
  // 1 first frame: frightened passengers, the girl on the phone
  S(1, 0, 2.1, "mini", "mini", "Bus interior from the front: passengers frightened, Lila on the phone; bus shakes", {
    cam: withShake(KM(BO(0), [0, L(5.2, 1.95, 0.1), L(-3.5, 1.35, 0.25), 62, 0.03], [2.1, L(4.7, 1.9, 0.15), L(-3.5, 1.35, 0.3), 60, 0.05]), (t) => 0.5 + 0.5 * Math.sin(t * 9)),
    st: busSt, ...MIN, cast: (t) => [...passengers(t, 0.7), lilaBus(t, { expr: "fear", arms: [null, ARM.phone(1)] })], dof: dof(6, bl(0, 0.4, 1.6, 0.6)) }),
  S(2, 2.1, 4.1, "mini", "mini", "CU Lila (yellow jacket) phone at ear, eyes widen, turns to the window", {
    cam: withShake(KM(BO(0), [2.1, L(1.02, 1.66, -0.06), L(0.45, 1.66, 0.78), 40], [4.1, L(0.96, 1.66, 0.0), L(0.45, 1.66, 0.8), 36]), () => 0.3),
    st: busSt, ...MIN, cast: (t) => [lilaBus(t, { expr: ex(t, [2.1, "worried"], [2.9, "shock"], [3.5, "fear"]), arms: [null, ARM.phone(1)], look: t > 3.4 ? 1 : 0 }), ...passengers(t, 0.6).slice(4, 8)],
    dof: dof(13, bl(3, 0.45, 1.66, 0.78)) }),
  S(3, 4.1, 6.6, "mini", "mini", "Passengers along the window scream and point outside (kick on 'berteriak')", {
    cam: withShake(KM(BO(0), [4.1, L(1.3, 2.15, -0.1), L(-2.0, 1.45, 0.78), 52, -0.05], [6.6, L(0.9, 2.1, -0.05), L(-2.4, 1.45, 0.78), 50, -0.02]), (t) => 0.5 + kick([5.4], 3)(t)),
    st: busSt, ...MIN, cast: (t) => passengers(t, t > 5.2 ? 2 : 0.8), dof: dof(9, bl(5, -1.6, 1.6, 0.78)) }),
  // 2 the eye behind the skyscrapers
  S(4, 6.6, 9.3, "mini", "mini", "POV through the bus window: towers slide past, a giant eye watches between them (rack focus glass -> eye)", {
    cull: false,
    cam: KM(BO(0), [6.6, L(-1.05, 2.05, 0.95), [14, 62, 120], 54], [9.3, L(-1.05, 2.05, 0.95), [10, 64, 120], 52]),
    st: busSt, ...MIN, near: 0.05,
    fx: (t) => [giantHead("rian", B(t) + 18, 64, 175, 150, { expr: "curious", look: -1, blink: 0 }, { color: [0.78, 0.8, 0.95] })],
    dof: dofK([6.6, 9, [B(6.6) - 8, 6, 14]], [7.6, 9, [B(7.6) - 8, 6, 14]], [8.4, 4, [B(8.4) + 18, 64, 175]]) }),
  S(5, 9.3, 11.5, "mini", "mini", "Low street angle: the blue bus comes on, a giant face looms over the skyline", {
    cull: false,
    cam: K([9.3, [12, 0.7, -12.5], [-60, 20, 30], 50, 0.04], [11.5, [11, 0.9, -12], [-60, 24, 34], 48, 0.06]),
    st: busSt, ...MIN, fx: (t) => [giantHead("rian", -150, 95, 95, 210, { expr: "curious", look: 1, blink: 0 }, { color: [0.78, 0.8, 0.95] })],
    cast: (t) => walkers(6, -40, 20, 9, 11.5, t, { mode: "run", dir: Math.PI / 2, expr: "fear", y: 0.18 }) }),
  S(6, 11.5, 14.1, "mini", "mini", "ECU the giant eye: the pupil slides, following the bus", {
    cull: false,
    cam: K([11.5, [-20, 3, -2], [-150, 96, 120], 16], [14.1, [-20, 3, -2], [-150, 94, 120], 13]),
    st: busSt, ...MIN, fx: (t) => [giantEye(-150, 95, 120, 95, 0.8 - 0.1 * Math.sin(t), -0.8 + 0.55 * (t - 11.5))], dof: dof(0) }),
  // 3 the whisper
  S(7, 14.1, 17.6, "mini", "mini", "Lila looks at her phone screen (glow on her face), then lifts it and whispers", {
    cam: KM(BO(0), [14.1, L(1.0, 1.66, -0.1), L(0.45, 1.55, 0.78), 40], [17.6, L(0.95, 1.66, -0.05), L(0.45, 1.6, 0.78), 36]),
    st: busSt, ...MIN, cast: (t) => [lilaBus(t, { expr: ex(t, [14.1, "fear"], [15.5, "worried"]), arms: [null, t < 16.2 ? ARM.phoneLook(1) : ARM.phone(1)] }), ...passengers(t, 1.2).slice(6, 10)],
    fx: (t) => (t < 16.2 ? [glowAt(B(t) + 0.55, 1.42, -4.2 + 0.6, 0.5, [0.3, 0.5, 0.8], 0.8)] : []), dof: dof(11, bl(15, 0.45, 1.6, 0.78)) }),
  S(8, 17.6, 20.9, "mini", "mini", "CU Lila whispering into the phone, eyes to the window; behind her the eye slides along with the bus", {
    cam: KM(BO(0), [17.6, L(0.98, 1.68, 0.02), L(0.4, 1.66, 0.85), 38], [20.9, L(0.95, 1.68, 0.05), L(0.4, 1.66, 0.85), 34]),
    st: busSt, ...MIN, cast: (t) => [lilaBus(t, { expr: "fear", arms: [null, ARM.phone(1)], look: 1, talk: talk(t, [17.94, 18.6], [19.12, 20.59]) })],
    fx: (t) => [giantHead("rian", B(t) - 20, 40, 150, 120, { expr: "curious", look: -1, blink: 0 }, { color: [0.78, 0.8, 0.95] })], dof: dof(12, bl(19, 0.4, 1.66, 0.82)) }),
  // 4 reverse: the brother outside the glass
  S(9, 20.9, 23.7, "mini", "mini", "From inside the box: Rian's giant face behind the glass slowly pulls away, phone at his ear", {
    cull: false,
    cam: K([20.9, [2, 2.4, 92], [-14, 46, 150], 50, -0.03], [23.7, [2, 2.6, 90], [-14, 44, 150], 48, -0.03]),
    st: { ...busSt, busX: 60 }, ...MIN,
    cast: (t) => [A("rian", -0.3, 2.45 + 0.6 * smooth((t - 21.2) / 2.5), { space: "hall", expr: "awe", arms: [null, ARM.phone(1)], heading: Math.PI, scale: 1.25, noBlob: true })] }),
  S(10, 23.7, 26.86, "hall", "museum", "Hall wide from behind the case: Rian steps back from the glowing case, phone at his ear (crane up)", {
    cam: K([23.7, [2.4, 1.75, 6.6], [-0.3, 1.45, 2.6], 42], [26.86, [3.6, 3.6, 8.8], [-0.3, 1.3, 2.4], 46]),
    st: { drive: (t) => t, busX: 40, signal: 2, caseGlow: 0.45 }, flashes: [24.6], cast: (t) => [A("rian", -0.3, 2.9 + 0.5 * smooth((t - 23.7) / 2.4), { expr: "fear", arms: [null, ARM.phone(1)], heading: Math.PI })],
    dof: dof(4, [-0.3, 1.4, 3.2]) }),
  // 5 thirty minutes earlier
  S(11, 26.86, 28.6, "hall", "museum", "White flash: the hall clock's hands spin back half an hour", {
    cam: K([26.86, [0.2, 6.3, 11.4], [0, 6.4, 13.8], 34], [28.6, [0.15, 6.35, 11.9], [0, 6.4, 13.8], 32]),
    st: { clock: (t) => 32 - 30 * smooth((t - 26.9) / 1.5) }, white: (t) => (t < 27.0 ? 1 : Math.max(0, 1 - (t - 27.0) / 0.25)) }),
  S(12, 28.6, 30.8, "hall", "museum", "The case at rest: the miniature city still and dark, dust in the light; slow dolly", {
    cam: K([28.6, [-5.2, 1.5, 3.6], [0, 1.25, 0], 36], [30.8, [-4.6, 1.6, 4.2], [0.3, 1.25, 0], 36]),
    st: { drive: 0, signal: 0, busX: -40, lights: 0.35, caseGlow: 0.12 }, dof: dof(7, CASE) }),
  // SEQ 2: the museum
  S(13, 30.8, 34.1, "museumExt", "storm", "Heavy rain on the closed museum; crane down from the pediment to the locked gate", {
    cam: K([30.8, [3, 20, 44], [0, 13, 0], 44], [34.1, [6, 3.2, 50], [0, 6, 0], 46]), rain: 1, flashes: [31.7] }),
  S(14, 34.1, 36.6, "hall", "museum", "Rian, the technician, walks in with his toolbox (side tracking)", {
    cam: (t) => { const xr = -4.2 - 1.25 * (t - 34.1); return { pos: [xr + 1.6, 1.4, 7.4], look: [xr - 0.4, 1.15, 10.6], fov: 42, roll: 0 }; },
    cast: (t) => { const x = -4.2 - 1.25 * (t - 34.1); return [A("rian", x, 10.6, { heading: -Math.PI / 2, mode: "walk", phase: ((t - 34.1) * 0.9) % 1, expr: "neutral", arms: [null, ARM.hold(1, "toolbox")] })]; },
    dof: dof(5) }),
  S(15, 36.6, 39.5, "hall", "museum", "Pak Darto, the night guard, at his desk with a flashlight and tea; he nods", {
    cam: K([36.6, [-8.3, 1.5, 8.2], [-8.0, 1.4, 10.9], 38], [39.5, [-8.2, 1.48, 8.5], [-8.0, 1.42, 10.9], 34]),
    cast: (t) => [A("darto", -8.0, 10.95, { expr: ex(t, [36.6, "neutral"], [38.0, "smile"]), headTilt: t > 38 && t < 38.6 ? 8 * Math.sin((t - 38) * 10) : 0, arms: [ARM.hold(-1, "cup"), ARM.hold(1, "flashlight")] })],
    dof: dof(10, [-8, 1.5, 10.9]) }),
  S(16, 39.5, 42.8, "hall", "museum", "Hall reveal: crane down from the chandelier onto the glass case and its miniature city", {
    cam: K([39.5, [0.6, 7.4, 6.5], [0, 1.6, 0], 46], [42.8, [2.6, 2.4, 6.8], [0, 1.4, 0], 44]), flashes: [40.2],
    st: { drive: 0, signal: 0, busX: -40, lights: 0.35, caseGlow: 0.18 }, cast: () => [A("darto", -6.5, 7.5, { expr: "neutral", heading: 2.6 }), A("rian", -12.6, 9.6, { expr: "neutral", heading: -2 })] }),
  S(17, 42.8, 45.9, "mini", "museum", "Macro over the miniature: their own city in perfect detail (tilt-shift)", {
    cam: K([42.8, [-70, 46, 60], [-10, 0, -10], 40], [45.9, [-30, 40, 70], [10, 0, -6], 40]),
    st: { drive: 0, signal: 0, busX: -40, lights: 0.3, chand: 1, fogK: 8 }, dof: dofK([42.8, 16, [-20, 0, 0]], [45.9, 16, [5, 0, 0]]) }),
  S(18, 45.9, 48.4, "hall", "museum", "Rian reaches for the glass; Pak Darto steps in and stops him", {
    cam: K([45.9, [3.6, 1.55, 5.6], [0.6, 1.35, 2.4], 40], [48.4, [3.2, 1.55, 5.2], [0.4, 1.4, 2.6], 38]),
    cast: (t) => [A("rian", 0.9, 2.75, { expr: ex(t, [45.9, "curious"], [47.0, "shock"]), heading: Math.PI, arms: [null, t < 47 ? ARM.reach(1, 0.85, 0.2) : null] }),
      A("darto", -0.7 + 0.6 * smooth((t - 46.2) / 0.6), 3.2, { expr: "stern", heading: 1.2, arms: [ARM.reach(-1, 0.9, 0.1), null] })], dof: dof(9, [0.2, 1.4, 3]) }),
  S(19, 48.4, 51.0, "hall", "museum", "CU Pak Darto, stern, shakes his head: nobody touches the miniature", {
    cam: K([48.4, [-0.2, 1.5, 5.4], [-0.15, 1.45, 3.2], 32], [51.0, [-0.2, 1.5, 5.0], [-0.15, 1.45, 3.2], 30]),
    cast: (t) => [A("darto", -0.15, 3.2, { expr: "stern", headTilt: 7 * Math.sin((t - 48.4) * 7) * clamp01(1.4 - (t - 48.4)), facing: 0 })], dof: dof(12, [-0.15, 1.45, 3.2]) }),
  S(20, 51.0, 54.3, "hall", "museum", "Rian up the stepladder fixing the pendant lamp with a screwdriver; the bulb flickers", {
    cam: K([51.0, [-12.4, 2.2, 6.4], [-14, 3.3, 8.8], 44], [54.3, [-12.6, 2.4, 6.8], [-14, 3.5, 8.8], 40]),
    st: { pendant: (t) => (Math.floor(t * 9) % 3 ? 1 : 0.2) }, cast: (t) => [A("rian", -14, 8.7, { y: 1.95, expr: "neutral", arms: [ARM.reach(-1, 0.3, -1.15), { x: 0.28, y: -1.2, prop: "screwdriver", pr: Math.sin(t * 6) * 0.3 }] })] }),
  S(21, 54.3, 57.4, "hall", "museum", "A car horn from the exhibit hall: Rian freezes and turns his head", {
    cam: K([54.3, [-12.7, 3.45, 6.8], [-14, 3.38, 8.7], 34], [57.4, [-12.8, 3.45, 7.1], [-14, 3.38, 8.7], 30]),
    cast: (t) => [A("rian", -14, 8.7, { y: 1.95, expr: ex(t, [54.3, "neutral"], [55.4, "curious"]), look: t > 55.4 ? 1 : 0, facing: t > 55.6 ? 1 : 0, arms: [null, { x: 0.28, y: -0.6, prop: "screwdriver" }] })], dof: dof(11, [-14, 3.38, 8.7]) }),
  S(22, 57.4, 59.4, "hall", "museum", "Back view: Rian walks toward the glowing case in the dark hall", {
    cam: K([57.4, [-10.4, 0.9, 8.6], [-2.5, 1.3, 1.5], 46], [59.4, [-9.4, 0.95, 7.6], [-1.8, 1.3, 1.2], 44]),
    st: { drive: 0, busX: -40, caseGlow: 0.5, lights: 0.7 },
    cast: (t) => { const k = (t - 57.4) / 2.0; return [A("rian", -8.2 + 4.2 * k, 6.4 - 3.0 * k, { heading: Math.atan2(4.2, -3.0), mode: "walk", phase: ((t - 57.4) * 0.9) % 1, expr: "curious" })]; } }),
  // SEQ 3: the miniature comes alive
  S(23, 59.4, 62.3, "mini", "museum", "Macro at street level inside the case: a parked car switches on its lights and rolls away", {
    cam: K([59.4, [-34, 1.1, 9.6], [-6, 1.2, -4.2], 40], [62.3, [-32, 1.0, 9.0], [-2, 1.2, -4.2], 40]),
    st: { drive: (t) => Math.max(0, t - 59.9) * 1.0, signal: 2, busX: -120, lights: (t) => (t < 59.9 ? 0.25 : 1), fogK: 8 }, dof: dof(16, [-18, 1, -4]) }),
  S(24, 62.3, 65.0, "mini", "museum", "Traffic light CU: red -> green, tiny cars roll underneath", {
    cam: K([62.3, [-4.6, 4.6, -5.8], [-5.6, 4.4, -10.3], 30], [65.0, [-4.3, 4.3, -5.2], [-5.6, 4.3, -10.3], 34]),
    st: { drive: (t) => 2.4 + (t - 62.3) * (t > 63.1 ? 1 : 0.1), signal: (t) => (t < 62.9 ? 0 : t < 63.15 ? 1 : 2), busX: -120, fogK: 8 }, dof: dof(12, [-5.6, 4.4, -10.3]) }),
  S(25, 65.0, 68.4, "hall", "museum", "Rian's view over the case: ant-sized people walk on the pavements", {
    cam: K([65.0, [0.5, 2.75, 1.4], [0.15, 0.92, 0.17], 24], [68.4, [0.25, 2.65, 1.3], [-0.1, 0.92, 0.17], 20]),
    st: { drive: (t) => 5 + (t - 65), signal: 2, busX: -120, caseGlow: 0.4 },
    cast: (t) => [...walkers(10, -50, 50, 8.8, 11.6, t, { space: "city", y: 0.18, dir: Math.PI / 2 }), ...walkers(8, -50, 50, -11.6, -8.8, t, { space: "city", y: 0.18, dir: -Math.PI / 2, seed: 2 })],
    dof: dof(10, [0, 0.95, 0.17]), ink: 0.4 }),
  S(26, 68.4, 71.7, "hall", "museum", "Rian, amused, leans over the case: just a mechanical toy", {
    cam: K([68.4, [0.5, 1.8, 1.4], [-0.4, 1.55, 2.6], 38], [71.7, [0.4, 1.78, 1.55], [-0.4, 1.55, 2.6], 34]),
    st: { caseGlow: 0.5 }, cast: (t) => [A("rian", -0.4, 2.6, { expr: ex(t, [68.4, "curious"], [69.2, "smile"]), tilt: -4, arms: [null, { x: 0.12, y: 0.06, front: true }], heading: Math.PI - 0.3 })],
    dof: dof(10, [-0.4, 1.55, 2.6]) }),
  S(27, 71.7, 74.6, "hall", "museum", "From above the glass: the tiny blue bus drives along the main street", {
    cam: K([71.7, [-0.9, 2.3, 1.3], [-0.75, 0.9, -0.07], 22], [74.6, [-0.35, 2.3, 1.3], [-0.25, 0.9, -0.07], 22]),
    st: { drive: (t) => 9 + (t - 71.7), signal: 2, busX: (t) => -45 + 11 * (t - 71.7), caseGlow: 0.4 },
    cast: (t) => walkers(8, -60, 10, 8.8, 11.6, t, { space: "city", y: 0.18, dir: Math.PI / 2 }), dof: (t) => ({ c: 12, focus: [(-45 + 11 * (t - 71.7)) / 60, 0.9, -0.07] }), ink: 0.4 }),
  S(28, 74.6, 77.4, "hall", "museum", "Rian recognises it: his little sister's bus. Worry", {
    cam: K([74.6, [-0.1, 1.62, 4.4], [-0.35, 1.58, 2.6], 32], [77.4, [-0.1, 1.6, 4.1], [-0.35, 1.58, 2.6], 28]),
    cast: (t) => [A("rian", -0.35, 2.6, { expr: ex(t, [74.6, "curious"], [75.6, "worried"]), look: -1 + 0.6 * (t - 74.6), tilt: -3 })], dof: dof(12, [-0.35, 1.58, 2.6]) }),
  S(29, 77.4, 78.9, "hall", "museum", "Insert: his phone rings and lights up in his hand", {
    cam: K([77.4, [-0.05, 1.3, 3.7], [-0.25, 1.15, 2.65], 26], [78.9, [-0.05, 1.28, 3.55], [-0.25, 1.15, 2.65], 24]),
    cast: (t) => [A("rian", -0.35, 2.6, { expr: "curious", arms: [null, ARM.phoneLook(1)] })], fx: (t) => [glowAt(-0.2, 1.2, 2.75, 0.35 + 0.08 * Math.sin(t * 20), [0.4, 0.7, 1.0], 0.9)], dof: dof(12, [-0.25, 1.15, 2.65]) }),
  S(30, 78.9, 82.2, "mini", "mini", "Inside the bus: Lila on the phone, looking up through the window", {
    cam: KM(BO(70), [78.9, L(1.0, 1.64, -0.08), L(0.45, 1.72, 0.78), 40], [82.2, L(0.95, 1.62, -0.05), L(0.45, 1.72, 0.78), 36]),
    st: { drive: (t) => t - 60, busX: (t) => B(t - 70), signal: 2 }, flashes: [80.6],
    cast: (t) => [A("lila", B(t - 70) + 0.45, -3.42, { y: 0.95, mode: "sit", id: 11, expr: ex(t, [78.9, "curious"], [80.4, "worried"]), look: 1, arms: [null, ARM.phone(1)], talk: talk(t, [78.93, 82.06]) }), ...passengers(t - 70, 0.2).slice(5, 9)],
    dof: dof(11, bl(10, 0.45, 1.66, 0.78)) }),
  S(31, 82.2, 83.8, "hall", "museum", "Rian puzzled on the phone ('What? Lightning?'); lightning flashes the windows", {
    cam: K([82.2, [-1.6, 1.6, 5.4], [-0.35, 1.55, 2.6], 34], [83.8, [-1.5, 1.6, 5.1], [-0.35, 1.55, 2.6], 32]), flashes: [82.95],
    cast: (t) => [A("rian", -0.35, 2.6, { expr: "curious", arms: [null, ARM.phone(1)], talk: talk(t, [82.26, 82.76], [82.96, 83.59]), facing: -1 })], dof: dof(10, [-0.35, 1.55, 2.6]) }),
  S(32, 83.8, 85.5, "mini", "mini", "Lila CU, scared, points up: 'No, there's a human face'", {
    cam: KM(BO(70), [83.8, L(1.0, 1.55, -0.08), L(0.45, 1.75, 0.78), 40], [85.5, L(0.95, 1.52, -0.05), L(0.45, 1.8, 0.78), 38]),
    st: { drive: (t) => t - 60, busX: (t) => B(t - 70), signal: 2 },
    cast: (t) => [A("lila", B(t - 70) + 0.45, -3.42, { y: 0.95, mode: "sit", id: 11, expr: "fear", arms: [ARM.point(-1, 1.2), ARM.phone(1)], talk: talk(t, [83.86, 85.16]) })], dof: dof(12, bl(14, 0.45, 1.66, 0.78)) }),
  S(33, 85.5, 88.2, "hall", "museum", "Profile: Rian brings his face right up to the glass", {
    cam: K([85.5, [3.2, 1.65, 2.75], [0, 1.6, 2.4], 34], [88.2, [2.6, 1.62, 2.75], [-0.2, 1.6, 2.35], 30]),
    st: { caseGlow: 0.55 }, cast: (t) => [A("rian", -0.3, 2.55 - 0.25 * smooth((t - 85.5) / 2), { expr: "curious", tilt: -6, heading: Math.PI, view: "side", arms: undefined, arm: ARM.phone(1) })], dof: dof(10, [-0.3, 1.6, 2.4]) }),
  S(34, 88.2, 90.6, "hall", "museum", "POV push down through the glass toward the tiny bus", {
    cam: K([88.2, [-0.3, 1.75, 2.35], [-0.15, 0.95, -0.07], 30], [90.6, [-0.12, 1.12, 0.55], [-0.12, 0.93, -0.07], 22, 0, "in"]), near: 0.01,
    st: { drive: (t) => t - 60, busX: (t) => -12 + 0.6 * (t - 88.2), signal: 2, caseGlow: 0.5 }, dof: dof(12, [-0.13, 0.93, -0.07]), ink: 0.3 }),
  S(35, 90.6, 93.2, "mini", "mini", "Through the bus window: a little girl in a yellow jacket holding a phone", {
    cam: K([90.6, [-6.2, 2.4, 3.6], [-9.2, 1.7, -3.4], 30], [93.2, [-6.6, 2.1, 2.4], [-9.4, 1.7, -3.4], 24]), xf: 8,
    st: { drive: (t) => t - 60, busX: -10, signal: 2 },
    cast: () => [A("lila", -10 + 0.45, -3.42, { y: 0.95, mode: "sit", id: 11, expr: "fear", arms: [null, ARM.phone(1)], look: 1 }), ...passengers(0, 1).map((p) => ({ ...p, x: p.x - B(0) - 10 + 0.0 }))],
    dof: dof(12, [-9.55, 1.66, -3.42]) }),
  S(36, 93.2, 95.0, "hall", "museum", "Rian slowly raises his hand toward the glass", {
    cam: K([93.2, [0.6, 1.5, 4.6], [-0.3, 1.7, 2.5], 38], [95.0, [0.5, 1.45, 4.3], [-0.3, 1.8, 2.5], 36]),
    cast: (t) => [A("rian", -0.3, 2.6, { expr: "curious", arms: [ARM.up(-1, smooth((t - 93.3) / 1.4) * 0.75), ARM.phone(1)] })], dof: dof(9, [-0.3, 1.7, 2.6]) }),
  S(37, 95.0, 96.8, "mini", "mini", "Inside the bus: Lila screams, everyone screams", {
    cam: withShake(KM(BO(70), [95.0, L(4.4, 1.9, 0.1), L(-2.5, 1.4, 0.4), 56, 0.05], [96.8, L(3.9, 1.85, 0.12), L(-2.5, 1.4, 0.4), 54, -0.04]), (t) => 0.8 + kick([95.05], 3)(t)),
    st: { drive: (t) => t - 60, busX: (t) => B(t - 70), signal: 2 }, flashes: [95.3],
    cast: (t) => [...passengers(t - 70, 2), A("lila", B(t - 70) + 0.45, -3.42, { y: 0.95, mode: "sit", id: 11, expr: "scream", arms: [ARM.cover(-1), ARM.phone(1)] })], dof: dof(6, bl(25, 0.45, 1.6, 0.78)) }),
  S(38, 96.8, 99.4, "mini", "mini", "Street level: a giant hand looms over the buildings; residents flee", {
    cull: false,
    cam: withShake(K([96.8, [6, 0.9, -8], [-20, 40, 130], 54, 0.05], [99.4, [5, 1.1, -7], [-22, 44, 130], 52, 0.07]), (t) => kick([97.6], 2)(t)),
    st: { drive: (t) => t - 60, busX: 30, signal: 2 }, flashes: [97.6],
    fx: (t) => [giantHand(-22 + 6 * Math.sin(t), 58 + 6 * smooth((t - 96.8) / 2), 150, 140, 0.6 + 0.2 * smooth((t - 96.8) / 2), { color: [0.8, 0.8, 0.92] })],
    cast: (t) => panic(14, -10, 6, 14, t, 3) }),
];
