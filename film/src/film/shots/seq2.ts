// SEQ 4-6 (99.4 - 197.3 s): the city is gone, the machine room, Wiratma's story (sepia), the countdown, the key.
import { S, K, A, dof, dofK, ex, talk, glowAt, sparks, Shot } from "./lib";
import { ARM } from "../toon";
import { V3, kick, withShake, clamp01, smooth } from "../core";
import { walkers } from "../crowd";
const NIGHT = { flashes: [] as number[] };
const cd = (t0: number, s0: number) => (t: number) => Math.max(0, s0 - (t - t0)); // countdown seconds from s0 at t0
// the countdown starts at 45:00 when the panel wakes (156.2 s); 15:00 left at 415.6 s in the story (time compressed)
export const COUNT = (t: number) => t < 156.2 ? -1 : t < 420 ? 2700 - (t - 156.2) * ((2700 - 900) / (415.6 - 156.2)) : t < 507.6 ? 900 - (t - 415.6) * ((900 - 120) / (507.6 - 415.6)) : Math.max(0, 120 - (t - 507.6) * (117 / (586.5 - 507.6)) - (t > 586.5 ? (t - 586.5) * 1.4 : 0));
export const SEQ2: Shot[] = [
  // SEQ 4: the city is gone
  S(39, 99.4, 101.6, "hall", "museum", "Rian backs away from the case, pale; his raised hand drops", {
    cam: K([99.4, [1.6, 1.55, 6.2], [-0.3, 1.5, 3.0], 38], [101.6, [1.9, 1.55, 6.8], [-0.3, 1.45, 3.4], 40]), flashes: [100.2],
    cast: (t) => [A("rian", -0.3, 2.7 + 0.9 * smooth((t - 99.5) / 1.6), { expr: "fear", heading: Math.PI, arms: [ARM.up(-1, 0.75 - 0.75 * smooth((t - 99.6) / 1.2)), ARM.phone(1)], tilt: 3 })],
    dof: dof(9, [-0.3, 1.5, 3.2]) }),
  S(40, 101.6, 103.8, "hall", "museum", "He runs to the tall window (side tracking)", {
    cam: (t) => { const k = clamp01((t - 101.7) / 2.0), x = -1.4 - 3.2 * k, z = 3.2 - 14.6 * k; return { pos: [x + 4.2, 1.35, z + 1.2], look: [x - 0.2, 1.2, z - 0.8], fov: 44, roll: 0 }; },
    cast: (t) => { const k = clamp01((t - 101.7) / 2.0); return [A("rian", -1.4 - 3.2 * k, 3.2 - 14.6 * k, { mode: "run", phase: ((t - 101.6) * 1.8) % 1, heading: Math.PI + 0.2, expr: "fear" })]; }, flashes: [103.2] }),
  S(41, 103.8, 106.6, "hall", "museum", "Over his shoulder at the window: outside there is nothing but dark rain", {
    cam: K([103.8, [-3.4, 1.75, -9.9], [-4.6, 3.2, -14.5], 46], [106.6, [-3.6, 1.8, -10.4], [-4.6, 3.4, -14.5], 42]), flashes: [105.0], st: { outside: 1 },
    cast: () => [A("rian", -4.0, -11.6, { expr: "shock", heading: Math.PI, view: "back", arms: [ARM.reach(-1, 0.55, -0.35), null] })], dof: dof(4, [-4.5, 4, -14.3]) }),
  S(42, 106.6, 110.0, "museumExt", "storm", "The museum stands alone on an empty plain: no roads, no houses, no towers", {
    cam: K([106.6, [30, 6, 90], [0, 6, 0], 40], [110.0, [44, 16, 130], [0, 5, 0], 42]), rain: 1, flashes: [107.4, 108.9], st: { empty: 1 } }),
  S(43, 110.0, 113.0, "museumExt", "storm", "Ground level: rain hammers the puddles of an empty field to the horizon (crane up)", {
    cam: K([110.0, [8, 0.35, 70], [-30, 0.8, 10], 50], [113.0, [8, 2.6, 72], [-30, 3, 10], 48]), rain: 1.2, flashes: [111.8], st: { empty: 1 }, dof: dof(5, [0, 0.4, 62]) }),
  S(44, 113.0, 117.4, "hall", "museum", "Slow push into the glowing case: everyone is in there now", {
    cam: K([113.0, [2.6, 1.9, 5.6], [0, 1.2, 0], 36], [117.4, [1.2, 1.6, 3.0], [0, 1.1, 0], 30]),
    st: { drive: (t) => t - 60, busX: 20, signal: 2, caseGlow: 0.6 },
    cast: (t) => [...walkers(14, -60, 60, 8.8, 11.6, t, { space: "city", y: 0.18, dir: Math.PI / 2, mode: "run", expr: "fear" }), ...walkers(10, -60, 60, -11.6, -8.8, t, { space: "city", y: 0.18, dir: -Math.PI / 2, seed: 4, mode: "run", expr: "fear" })],
    dof: dof(8, [0, 1.0, 0.2]), ink: 0.5 }),
  // SEQ 5: the machine
  S(45, 117.4, 120.6, "hall", "museum", "Pak Darto hurries in with his flashlight", {
    cam: K([117.4, [-3, 1.3, 7.5], [-6, 1.2, 12], 44], [120.6, [-2.4, 1.3, 6.4], [-3.4, 1.3, 8], 42]),
    cast: (t) => { const k = clamp01((t - 117.5) / 2.8); return [A("darto", -6.5 + 3.0 * k, 12.4 - 4.0 * k, { mode: "run", phase: ((t - 117.4) * 1.4) % 1, heading: 2.5, expr: "worried", arms: [null, ARM.hold(1, "flashlight")] })]; } }),
  S(46, 120.6, 123.3, "hall", "museum", "Pak Darto sees the case: shock", {
    cam: K([120.6, [-1.4, 1.55, 6.2], [-2.4, 1.5, 7.8], 34], [123.3, [-1.5, 1.55, 6.0], [-2.4, 1.5, 7.8], 30]),
    cast: (t) => [A("darto", -2.4, 7.8, { expr: ex(t, [120.6, "worried"], [121.3, "shock"]), arms: [null, ARM.hold(1, "flashlight")], facing: -1 })], dof: dof(12, [-2.4, 1.5, 7.8]) }),
  S(47, 123.3, 127.1, "hall", "museum", "He unlocks the chained research-room door; the chain drops, the door swings open", {
    cam: K([123.3, [16.2, 1.6, 16.0], [19.6, 1.5, 18], 40], [127.1, [15.6, 1.7, 15.2], [19.6, 1.5, 18], 38]), st: { },
    cast: (t) => [A("darto", 18.9, 17.6, { heading: Math.PI / 2, expr: "determined", arms: [ARM.reach(-1, 0.6, 0.0), ARM.reach(1, 0.7, -0.1)], view: "side" })],
    fx: (t) => (t > 125.4 ? [glowAt(19.7, 1.6, 18, 2.8 * smooth((t - 125.4) / 1.2), [0.5, 0.8, 0.9], 0.7)] : []), dof: dof(8, [19.2, 1.5, 17.8]) }),
  S(48, 127.1, 129.5, "lab", "lab", "Pak Darto in the doorway: 'That machine should be dead'", {
    cam: K([127.1, [-4.4, 1.5, 3.4], [-6.3, 1.5, 3.0], 34], [129.5, [-4.6, 1.5, 3.3], [-6.3, 1.5, 3.0], 30]), st: { door: 1, tubes: 0.3, core: 0.05 },
    cast: (t) => [A("darto", -6.3, 3.0, { expr: "worried", arms: [null, ARM.hold(1, "flashlight")], talk: talk(t, [127.12, 129.16]), facing: 1 })], dof: dof(12, [-6.3, 1.5, 3.0]) }),
  S(49, 129.5, 131.8, "lab", "lab", "The research room: an electronic panel wall, dead dials, dust in the flashlight beams", {
    cam: K([129.5, [-5.6, 1.7, 4.6], [0, 2.0, -4.5], 52], [131.8, [-4.4, 1.8, 3.4], [0.6, 2.0, -4.5], 50]), st: { door: 1, tubes: 0.25, core: 0.05 },
    cast: () => [A("rian", -4.9, 2.2, { view: "back", heading: Math.PI * 0.85, expr: "curious" }), A("darto", -6.0, 3.6, { view: "back", heading: Math.PI * 0.8, expr: "worried", arms: [null, ARM.hold(1, "flashlight")] })],
    fx: (t) => [glowAt(-2, 2.4, -1, 4, [0.35, 0.38, 0.32], 0.5)] }),
  S(50, 131.8, 134.5, "lab", "lab", "Insert: on the desk, the archive of the inventor Wiratma: a framed photo, blueprints", {
    cam: K([131.8, [3.9, 1.32, 3.1], [4.5, 1.0, 1.35], 34], [134.5, [4.2, 1.25, 2.6], [4.55, 1.02, 1.35], 28]), st: { door: 1, tubes: 0.3 }, dof: dof(10, [4.55, 1.02, 1.35]) }),
  // Wiratma's story (sepia flashback)
  S(51, 134.5, 137.4, "lab", "sepia", "Decades ago: Wiratma at his new machine, pulling the main lever", {
    cam: K([134.5, [-2.2, 1.7, 2.6], [2.2, 1.8, -3.8], 44], [137.4, [-1.4, 1.7, 1.6], [2.6, 1.9, -4.2], 40]), st: { panel: 1, core: 0.8, lever: (t) => smooth((t - 135.6) / 0.8), tubes: 1.6 }, xf: 10,
    cast: (t) => [A("wiratma", 3.3, -4.3, { heading: Math.PI, view: t < 135.6 ? "front" : "front", expr: "determined", arms: [null, ARM.pull(1, smooth((t - 135.6) / 0.8))] })], dof: dof(6, [3.2, 1.6, -4.3]) }),
  S(52, 137.4, 140.8, "hall", "sepia", "His idea: fold the whole city into the case to keep it safe from disaster", {
    cam: K([137.4, [5.5, 3.2, 6.5], [0, 1.3, 0], 42], [140.8, [4.2, 2.6, 5.0], [0, 1.4, 0], 40]), st: { drive: 0, busX: 20, boxGlow: (t) => 0.4 + 0.3 * Math.sin(t * 5), caseGlow: 0.9 },
    cast: () => [A("wiratma", -2.8, 3.4, { expr: "awe", arms: [ARM.reach(-1, 0.8, 0.0), null], heading: 2.6 })],
    fx: (t) => [glowAt(0, 1.8, 0, 7 + Math.sin(t * 3), [1.0, 0.9, 0.7], 0.7)] }),
  S(53, 140.8, 143.7, "lab", "alarm", "But the first test failed: sparks, alarm, Wiratma recoils", {
    cam: withShake(K([140.8, [-1.5, 1.6, 2.2], [1.5, 2.2, -4.0], 46, 0.04], [143.7, [-1.2, 1.6, 1.8], [1.5, 2.2, -4.0], 44, -0.04]), (t) => 0.4 + kick([141.1, 142.3], 2)(t)),
    st: { panel: 1, alarm: 1, core: (t) => 0.6 + 0.4 * Math.sin(t * 30), tubes: (t) => (Math.floor(t * 8) % 2 ? 1.6 : 0.2) },
    cast: (t) => [A("wiratma", 1.4, -2.2, { expr: ex(t, [140.8, "shock"], [142.0, "fear"]), arms: [ARM.cover(-1), ARM.up(1, 0.6)], heading: Math.PI, tilt: 4 })],
    fx: (t) => [...sparks(t, 140.8, 0, 2.4, -3.0, 1.6, 4), ...sparks(t, 141.3, -2.8, 2.9, -5.2, 1.2, 3)] }),
  S(54, 143.7, 147.9, "hall", "sepia", "A boy was caught inside the machine's light and never came back", {
    cam: K([143.7, [4.8, 1.7, 7.2], [0.4, 1.3, 1.6], 40], [147.9, [4.2, 1.6, 6.4], [0.4, 1.3, 1.6], 36]), st: { boxGlow: (t) => 0.9 * (1 - smooth((t - 145.8) / 1.6)), caseGlow: 1.0, drive: 0 },
    cast: (t) => [A("bima", 0.4, 2.35, { expr: "shock", heading: 0, dim: 1 + 1.5 * smooth((t - 144.6) / 1.2), scale: 1 - 0.85 * smooth((t - 145.4) / 1.6), noBlob: true }),
      A("wiratma", 2.2 - 0.6 * clamp01((t - 144) / 2), 3.6 - 0.5 * clamp01((t - 144) / 2), { expr: "scream", heading: 3.8, arms: [ARM.reach(-1, 1.0, -0.2), null], mode: "run", phase: ((t - 143.7) * 1.5) % 1 })],
    fx: (t) => [glowAt(0.4, 1.0, 2.35, 3 + 2 * Math.sin(t * 6), [1.4, 1.3, 1.1], 0.8)], dof: dof(6, [0.4, 1.0, 2.35]) }),
  S(55, 147.9, 150.7, "lab", "sepia", "The machine is switched off and covered with dust sheets", {
    cam: K([147.9, [-3.5, 1.8, 3.8], [0, 1.6, -4.0], 44], [150.7, [-2.6, 1.6, 2.6], [0, 1.6, -4.0], 40]), st: { covered: 1, tubes: 0.4, core: 0 },
    cast: () => [A("wiratma", -1.2, 0.2, { view: "back", heading: Math.PI, expr: "sad", tilt: 4, headTilt: -6 })] }),
  S(56, 150.7, 153.6, "museumExt", "sepia", "The research centre becomes a museum", {
    cam: K([150.7, [0, 3, 40], [0, 8, 0], 44], [153.6, [0, 2.4, 34], [0, 9, 0], 42]), st: {} }),
  // present: the panel wakes, the countdown
  S(57, 153.6, 156.1, "lab", "lab", "Suddenly the control panel lights up, lamp by lamp; Rian and Pak Darto jump back", {
    cam: K([153.6, [-3.0, 1.6, 3.4], [0.5, 2.0, -4.4], 46], [156.1, [-2.6, 1.6, 2.8], [0.5, 2.1, -4.4], 42]), xf: 10,
    st: { panel: (t) => smooth((t - 153.8) / 1.2), core: (t) => 0.8 * smooth((t - 154.4) / 1.4), tubes: 0.3, door: 1 },
    cast: (t) => [A("rian", -1.2, -0.6, { expr: ex(t, [153.6, "curious"], [154.0, "shock"]), heading: Math.PI, tilt: t > 154.1 ? 5 : 0 }), A("darto", -2.4, 0.4, { expr: ex(t, [153.6, "worried"], [154.0, "shock"]), heading: Math.PI, arms: [null, ARM.hold(1, "flashlight")] })] }),
  S(58, 156.1, 160.5, "lab", "lab", "A countdown appears on the screen: forty-five minutes", {
    cam: K([156.1, [0, 2.95, -2.4], [0, 2.95, -5.3], 40], [160.5, [0, 2.95, -3.6], [0, 2.95, -5.3], 34]),
    st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 }, dof: dof(4, [0, 2.95, -5.3]) }),
  // SEQ 6: the rules, the key
  S(59, 160.5, 166.2, "lab", "lab", "Pak Darto explains: when time runs out, the space inside the case locks", {
    cam: K([160.5, [-0.4, 1.55, 0.8], [-1.9, 1.5, -1.0], 38], [166.2, [-0.2, 1.55, 0.5], [-1.9, 1.5, -1.0], 34]), st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("darto", -1.9, -1.0, { expr: "worried", talk: talk(t, [160.6, 165.8]), arms: [ARM.reach(-1, 0.8, 0.2), ARM.hold(1, "flashlight")], facing: 1 }), A("rian", 0.6, -0.8, { expr: "worried", view: "back", heading: -2.3 })],
    dof: dof(10, [-1.9, 1.5, -1.0]) }),
  S(60, 166.2, 169.5, "hall", "museum", "Light crawls over the glass: everyone inside will be trapped for good", {
    cam: K([166.2, [3.8, 2.6, 4.6], [0, 1.4, 0], 40], [169.5, [3.2, 2.2, 3.8], [0, 1.4, 0], 36]),
    st: { drive: (t) => t - 60, busX: 30, signal: 0, boxGlow: (t) => 0.15 + 0.15 * Math.sin(t * 7), caseGlow: 0.6 },
    cast: (t) => walkers(16, -60, 60, 8.8, 11.6, t, { space: "city", y: 0.18, dir: Math.PI / 2, mode: "run", expr: "fear" }), dof: dof(7, [0, 1.2, 0.5]), ink: 0.5 }),
  S(61, 169.5, 171.8, "lab", "lab", "Rian tries to shut the machine down: switches, buttons", {
    cam: K([169.5, [3.4, 1.65, -2.2], [1.4, 1.5, -4.5], 42], [171.8, [3.2, 1.6, -2.4], [1.4, 1.45, -4.5], 38]), st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("rian", 1.6, -3.7, { expr: "determined", heading: Math.PI, arms: [ARM.reach(-1, 0.4, 0.1), ARM.reach(1, 0.45 + 0.1 * Math.sin(t * 9), 0.05)] })] }),
  S(62, 171.8, 173.9, "lab", "alarm", "The system refuses: red flash, sparks, Rian jerks his hands back", {
    cam: withShake(K([171.8, [3.6, 1.7, -1.8], [1.5, 1.6, -4.4], 42], [173.9, [3.8, 1.7, -1.5], [1.5, 1.6, -4.4], 44]), (t) => kick([172.0], 2.5)(t)),
    st: { panel: 1, alarm: 1, core: 1, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("rian", 1.7, -3.3, { expr: ex(t, [171.8, "shock"], [172.8, "fear"]), heading: Math.PI, tilt: t > 172 ? 6 : 0, arms: [ARM.cover(-1), ARM.up(1, 0.5)] })],
    fx: (t) => sparks(t, 171.9, 1.4, 1.4, -4.4, 1.2, 4) }),
  S(63, 173.9, 177.5, "lab", "lab", "The blueprint: the evacuation gate must be opened from inside the case", {
    cam: K([173.9, [3.1, 2.25, 2.9], [3.1, 0.86, 1.9], 44], [177.5, [3.15, 2.0, 2.7], [3.1, 0.86, 1.9], 38]), st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("darto", 2.1, 1.7, { expr: "worried", arms: [ARM.reach(-1, 0.6, 0.5), null], heading: 1.3, talk: talk(t, [173.9, 177.0]) })], dof: dof(8, [3.1, 0.86, 1.95]) }),
  S(64, 177.5, 180.8, "lab", "lab", "Pak Darto opens a drawer: a circular key that lets an operator into the miniature", {
    cam: K([177.5, [2.4, 1.35, 4.3], [3.4, 0.7, 3.2], 40], [180.8, [2.5, 1.3, 4.1], [3.5, 0.8, 3.1], 36]), st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("darto", 4.0, 2.9, { expr: "awe", arms: [ARM.hold(-1), t > 178.8 ? ARM.hold(1, "key") : ARM.reach(1, 0.3, 0.6)], heading: -1.2 })],
    fx: (t) => (t > 178.8 ? [glowAt(4.06, 1.05, 3.1, 0.35, [0.4, 1.4, 1.6], 0.7)] : []), dof: dof(9, [3.8, 0.9, 3.0]) }),
  S(65, 180.8, 183.4, "lab", "lab", "He holds the glowing key up", {
    cam: K([180.8, [2.0, 1.5, 4.4], [3.2, 1.5, 2.8], 36], [183.4, [2.2, 1.5, 4.2], [3.2, 1.5, 2.8], 32]), st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("darto", 3.2, 2.8, { expr: "worried", arms: [null, { x: 0.45, y: -0.6, front: true, prop: "key" }], talk: talk(t, [181.0, 182.9]), facing: -1 })],
    fx: () => [glowAt(3.05, 1.82, 2.95, 0.35, [0.4, 1.4, 1.6], 0.7)], dof: dof(10, [3.2, 1.6, 2.8]) }),
  S(66, 183.4, 185.8, "lab", "lab", "Rian takes it without hesitating", {
    cam: K([183.4, [1.0, 1.45, 0.4], [2.6, 1.35, 2.8], 42], [185.8, [1.1, 1.45, 0.6], [2.6, 1.35, 2.8], 38]), st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("rian", 2.0, 2.5, { expr: "determined", heading: 0.6, arms: [null, t < 184.3 ? ARM.reach(1, 0.9, 0.0) : ARM.hold(1, "key")] }), A("darto", 3.3, 3.2, { expr: "worried", view: "back", heading: 2.8 })],
    dof: dof(9, [2.0, 1.5, 2.5]) }),
  S(67, 185.8, 189.2, "lab", "lab", "'You stay here, sir. I'll bring them home.'", {
    cam: K([185.8, [1.0, 1.6, 4.6], [2.0, 1.55, 2.5], 34], [189.2, [1.2, 1.6, 4.3], [2.0, 1.55, 2.5], 30]), st: { panel: 1, core: 0.8, countdown: COUNT, tubes: 0.3 },
    cast: (t) => [A("rian", 2.0, 2.5, { expr: "determined", talk: talk(t, [185.84, 186.92], [187.22, 188.75]), arms: [null, ARM.hold(1, "key")], facing: -1 })], dof: dof(12, [2.0, 1.55, 2.5]) }),
  S(68, 189.2, 191.8, "hall", "museum", "Insert: the key goes into the round slot on the case; it lights up", {
    cam: K([189.2, [4.2, 0.65, -0.1], [3.44, 0.55, -0.45], 30], [191.8, [4.0, 0.6, -0.25], [3.44, 0.55, -0.45], 24]), st: { key: (t) => smooth((t - 190.0) / 0.6), countdown: COUNT, caseGlow: 0.5 },
    cast: (t) => [A("rian", 4.0, -0.9, { expr: "determined", heading: -Math.PI / 2, arms: [null, ARM.reach(1, 0.55, 0.55)], view: "side" })], dof: dof(9, [3.44, 0.55, -0.45]) }),
  S(69, 189.2 + 2.6, 194.8, "hall", "museum", "White light wraps around Rian", {
    cam: K([191.8, [6.8, 1.6, 2.4], [3.9, 1.3, -0.6], 40], [194.8, [6.4, 1.6, 2.0], [3.9, 1.4, -0.6], 36]), st: { key: 1, countdown: COUNT, boxGlow: (t) => 0.2 * smooth((t - 192) / 2), caseGlow: 0.7 },
    cast: (t) => [A("rian", 3.9, -0.6, { expr: ex(t, [191.8, "determined"], [193.2, "awe"]), dim: 1 + 1.8 * smooth((t - 192.2) / 2.2), arms: [ARM.up(-1, 0.4), ARM.reach(1, 0.55, 0.4)], facing: -1 }), A("darto", 6.0, 2.6, { view: "back", heading: -2.2, expr: "shock" })],
    fx: (t) => [glowAt(3.9, 1.2, -0.6, 2 + 3 * smooth((t - 192.2) / 2.2), [1.6, 1.6, 1.5], 0.9)] }),
  S(70, 194.8, 197.3, "hall", "museum", "In an instant he is gone; Pak Darto alone, sparkles drift into the case", {
    cam: K([194.8, [6.6, 1.7, 2.6], [3.6, 1.3, -0.4], 42], [197.3, [7.0, 1.9, 3.2], [3.0, 1.3, -0.2], 44]), st: { key: 1, countdown: COUNT, caseGlow: 0.6 },
    white: (t) => (t < 195.15 ? clamp01((t - 194.8) / 0.12) : Math.max(0, 1 - (t - 195.15) / 0.45)),
    cast: (t) => [A("darto", 6.0, 2.6, { expr: ex(t, [194.8, "shock"], [196.0, "worried"]), heading: -2.2, arms: [ARM.cover(-1), null] })],
    fx: (t) => [glowAt(3.9, 1.3 - 0.5 * clamp01(t - 195), -0.6, 1.2, [1.4, 1.5, 1.6], 0.6 * (1 - clamp01((t - 195) / 2)))] }),
];
export const _v3: V3 = [0, 0, 0];
