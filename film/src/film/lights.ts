// Light presets for "Kota di Dalam Kotak Kaca". Same contract as the bridge template (engine/shade.ts two-tone world,
// engine/cardshade.ts character cards): the key light is camera-relative and frozen per shot (az from the view axis,
// el elevation); lit / shade / lift are linear multipliers. Night looks follow references/reports/lighting.md:
// night L* p50 ~32 with violet darks (hue ~300), interiors dark with warm brights, heads stay near white (V ~.97).
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  blob: C3; actorShadow: boolean;
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
};
export type WorldLook = { sky: { c: string[]; e: number[] }; bounce: C3; sat: number; cloud: { lit: string; mid: string; shade: string }; stars?: number; moon?: boolean };
export type LightId = "day" | "golden" | "storm" | "night" | "museum" | "mini" | "lab" | "sepia" | "nostalgia" | "warm" | "tower" | "alarm" | "space" | "dawn" | "white";

const base = {
  lambert: 0.35, sideK: 0.84, term: 0.2, charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, actorShadow: false,
  skyCurve: [0, 0.5, 0.6] as C3, sunDisc: "#000000", sunCol: "#ffffff", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55, bias: -0.00025, normalBias: 0.015,
};
export const LIGHTS: Record<LightId, LightPreset> = {
  day: { ...base, az: 75, el: 48, lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], charTint: [1.0, 0.94, 0.92], sideTint: [0.92, 0.9, 0.96],
    blob: [0.62, 0.58, 0.58], top: "#3e7fd2", hor: "#b8d0ec", fog: "#b8d0ec", fogNear: 25, fogFar: 300 },
  dawn: { ...base, az: 60, el: 30, lit: [1.5, 1.38, 1.18], shade: [0.27, 0.27, 0.38], lift: [0.05, 0.06, 0.12], charTint: [1.0, 0.95, 0.9], sideTint: [0.9, 0.9, 0.98],
    blob: [0.62, 0.58, 0.6], top: "#5a8fd6", hor: "#f2d6b8", fog: "#d9d2d8", fogNear: 30, fogFar: 320 },
  golden: { ...base, az: 6, el: 7, lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], term: 0.07, charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25,
    sideTint: [0.85, 0.8, 0.95], blob: [0.75, 0.74, 0.9], actorShadow: true, top: "#6a4f8c", hor: "#ffd08a", fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e", sunCol: "#ffab5e", sunI: 5.5 },
  // rainy night: cool moon key, violet darks, wet blue fog close in
  storm: { ...base, az: 120, el: 38, lit: [0.5, 0.62, 0.95], shade: [0.1, 0.11, 0.24], lift: [0.03, 0.035, 0.09], charTint: [0.78, 0.86, 1.0], sideTint: [0.85, 0.85, 1.0],
    blob: [0.55, 0.55, 0.75], top: "#0b1230", hor: "#2b3460", fog: "#28305a", fogNear: 12, fogFar: 190 },
  night: { ...base, az: 110, el: 40, lit: [0.62, 0.7, 1.05], shade: [0.12, 0.12, 0.28], lift: [0.03, 0.04, 0.1], charTint: [0.82, 0.88, 1.0], sideTint: [0.86, 0.86, 1.0],
    blob: [0.55, 0.55, 0.78], top: "#08102e", hor: "#2d3a74", fog: "#2f3a70", fogNear: 40, fogFar: 420 },
  // museum hall at night: moonlight through tall windows (cool key) + warm lamps (emissive + pools)
  museum: { ...base, az: -65, el: 34, lit: [0.62, 0.68, 0.98], shade: [0.13, 0.12, 0.24], lift: [0.04, 0.035, 0.08], charTint: [0.86, 0.88, 1.0], sideTint: [0.9, 0.86, 1.0],
    blob: [0.5, 0.48, 0.66], top: "#0d1024", hor: "#1d2142", fog: "#1a1d38", fogNear: 30, fogFar: 140 },
  // inside the box: the chandelier above is the sun (warm, high), the far museum dissolves into dark blue
  mini: { ...base, az: 40, el: 62, lit: [1.25, 1.08, 0.82], shade: [0.16, 0.15, 0.3], lift: [0.04, 0.04, 0.1], charTint: [1.0, 0.93, 0.84], sideTint: [0.88, 0.86, 1.0],
    blob: [0.5, 0.48, 0.66], top: "#141634", hor: "#2a2850", fog: "#24223f", fogNear: 160, fogFar: 2600 },
  lab: { ...base, az: -40, el: 40, lit: [0.85, 0.9, 0.95], shade: [0.13, 0.14, 0.22], lift: [0.03, 0.05, 0.07], charTint: [0.92, 0.97, 1.0], sideTint: [0.88, 0.9, 1.0],
    blob: [0.5, 0.52, 0.62], top: "#101a22", hor: "#1d2a34", fog: "#17222c", fogNear: 20, fogFar: 90 },
  // flashback: warm faded paper
  sepia: { ...base, az: 50, el: 42, lit: [1.35, 1.15, 0.82], shade: [0.3, 0.25, 0.24], lift: [0.06, 0.05, 0.04], charTint: [1.0, 0.92, 0.8], sideTint: [0.95, 0.9, 0.86],
    blob: [0.7, 0.62, 0.55], top: "#b89a72", hor: "#e8d2a8", fog: "#d9c29a", fogNear: 30, fogFar: 220 },
  // the old district: soft hazy afternoon, desaturated, a little dusty
  nostalgia: { ...base, az: 40, el: 30, lit: [1.38, 1.22, 0.95], shade: [0.27, 0.25, 0.33], lift: [0.06, 0.06, 0.1], charTint: [1.0, 0.93, 0.85], sideTint: [0.92, 0.9, 0.96],
    blob: [0.64, 0.6, 0.62], actorShadow: false, top: "#7d8fae", hor: "#e6cfa8", fog: "#d7c4a4", fogNear: 25, fogFar: 260 },
  warm: { ...base, az: 30, el: 22, lit: [1.42, 1.02, 0.62], shade: [0.2, 0.16, 0.26], lift: [0.06, 0.04, 0.06], charTint: [1.0, 0.86, 0.7], sideTint: [0.92, 0.85, 0.9],
    blob: [0.6, 0.52, 0.55], top: "#3a2a3a", hor: "#8a5a4a", fog: "#5a4040", fogNear: 15, fogFar: 80 },
  tower: { ...base, az: -50, el: 45, lit: [1.05, 0.88, 0.66], shade: [0.12, 0.12, 0.22], lift: [0.04, 0.035, 0.07], charTint: [1.0, 0.92, 0.82], sideTint: [0.88, 0.86, 1.0],
    blob: [0.5, 0.48, 0.6], top: "#151226", hor: "#3a2c3a", fog: "#2a2234", fogNear: 25, fogFar: 160 },
  alarm: { ...base, az: -30, el: 40, lit: [1.35, 0.42, 0.36], shade: [0.12, 0.05, 0.12], lift: [0.06, 0.01, 0.05], charTint: [1.0, 0.7, 0.68], sideTint: [0.9, 0.75, 0.9],
    blob: [0.5, 0.4, 0.5], top: "#250a14", hor: "#5a1a24", fog: "#3a1020", fogNear: 20, fogFar: 120 },
  space: { ...base, az: 80, el: 10, lit: [1.6, 1.5, 1.4], shade: [0.04, 0.05, 0.1], lift: [0.01, 0.01, 0.03], charTint: [1, 1, 1], sideTint: [0.9, 0.9, 1.0],
    blob: [0.5, 0.5, 0.6], top: "#01020a", hor: "#03061a", fog: "#000000", fogNear: 5000, fogFar: 9000 },
  white: { ...base, az: 0, el: 60, lit: [1.8, 1.8, 1.8], shade: [1.2, 1.2, 1.3], lift: [0.2, 0.2, 0.2], charTint: [1, 1, 1], sideTint: [1, 1, 1],
    blob: [0.9, 0.9, 0.9], top: "#ffffff", hor: "#ffffff", fog: "#ffffff", fogNear: 1, fogFar: 60 },
};
const CL = { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" }, CN = { lit: "#5a6496", mid: "#3c4478", shade: "#262c58" };
export const LOOK: Record<LightId, WorldLook> = {
  day: { sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] }, bounce: [0, 0, 0], sat: 1.08, cloud: CL },
  dawn: { sky: { c: ["#f2d6b8", "#d8c8d4", "#a9bce4", "#7fa3de", "#5a8fd6"], e: [0, 4, 10, 20, 45] }, bounce: [0.02, 0.01, 0], sat: 1.05, cloud: { lit: "#fff2e2", mid: "#e8dcea", shade: "#b8b8da" } },
  golden: { sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] }, bounce: [0.04, 0.02, 0], sat: 1.1, cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" } },
  storm: { sky: { c: ["#2b3460", "#232b54", "#1a2146", "#121834", "#0b1230"], e: [0, 4, 10, 22, 50] }, bounce: [0, 0, 0], sat: 1.0, cloud: { lit: "#46507e", mid: "#323a66", shade: "#20264a" } },
  night: { sky: { c: ["#2d3a74", "#223066", "#182456", "#0f1a44", "#08102e"], e: [0, 4, 10, 22, 50] }, bounce: [0, 0, 0], sat: 1.05, cloud: CN, stars: 1, moon: true },
  museum: { sky: { c: ["#1d2142", "#171a36", "#12142c", "#0f1124", "#0d1024"], e: [0, 4, 10, 22, 50] }, bounce: [0, 0, 0], sat: 1.0, cloud: CN },
  mini: { sky: { c: ["#3a3560", "#2c2a50", "#211f40", "#181734", "#141634"], e: [0, 4, 10, 22, 50] }, bounce: [0.02, 0.01, 0], sat: 1.06, cloud: CN },
  lab: { sky: { c: ["#1d2a34", "#18242e", "#141e28", "#101a22", "#101a22"], e: [0, 4, 10, 22, 50] }, bounce: [0, 0, 0], sat: 0.95, cloud: CN },
  sepia: { sky: { c: ["#e8d2a8", "#dcc49a", "#cbb088", "#bfa27e", "#b89a72"], e: [0, 4, 10, 22, 50] }, bounce: [0.03, 0.02, 0], sat: 0.55, cloud: { lit: "#f6ead2", mid: "#e2d2b4", shade: "#c8b494" } },
  nostalgia: { sky: { c: ["#e6cfa8", "#cfc2ae", "#aab3c2", "#8d9eb8", "#7d8fae"], e: [0, 4, 10, 22, 50] }, bounce: [0.03, 0.02, 0], sat: 0.78, cloud: { lit: "#f8eedc", mid: "#e2d8cc", shade: "#b8b4c4" } },
  warm: { sky: { c: ["#8a5a4a", "#6a4a46", "#4e3a40", "#3a2a3a", "#3a2a3a"], e: [0, 4, 10, 22, 50] }, bounce: [0.04, 0.02, 0], sat: 1.02, cloud: CN },
  tower: { sky: { c: ["#3a2c3a", "#2e2434", "#241c2e", "#1a1528", "#151226"], e: [0, 4, 10, 22, 50] }, bounce: [0.02, 0.01, 0], sat: 1.0, cloud: CN },
  alarm: { sky: { c: ["#5a1a24", "#4a1420", "#3a101c", "#2e0c18", "#250a14"], e: [0, 4, 10, 22, 50] }, bounce: [0.03, 0, 0], sat: 1.05, cloud: CN },
  space: { sky: { c: ["#03061a", "#020410", "#01030c", "#01020a", "#01020a"], e: [0, 4, 10, 22, 50] }, bounce: [0, 0, 0], sat: 1.05, cloud: CN, stars: 1 },
  white: { sky: { c: ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"], e: [0, 4, 10, 22, 50] }, bounce: [0, 0, 0], sat: 1, cloud: CL },
};
