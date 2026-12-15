// Permanent character designs (one Outfit each, re-used in every shot) + the NPC generator.
import type { Outfit } from "./toon";
const INKD = "#1c1a22";
export const RIAN: Outfit = { jacket: "#24375f", pants: "#2a2d38", boots: INKD, hairStyle: "short", hair: "#17141b", zip: true, reflect: "#c4cdd8" };
export const LILA: Outfit = { jacket: "#f3c22c", pants: "#2c3142", boots: "#c8473f", skirt: "#33467f", hairStyle: "pigtails", hair: "#17141b", hairTie: "#e2453c", bag: "#d3547c", zip: true, build: "kid" };
export const DARTO: Outfit = { jacket: "#5e7091", pants: "#2c3140", boots: INKD, hat: "guardcap", cap: "#2b3d60", hairStyle: "bald", hair: "#f1f1f3", moustache: "#b9b9c4", badge: "#e8c45a", collar: "#4d5d7b", build: "stout" };
export const DARTO_BARE: Outfit = { ...DARTO, hat: null };
export const BIMA: Outfit = { jacket: "#f4efe4", stripes: "#cf4a3c", pants: "#7a5536", shorts: true, boots: "#f2efe6", hairStyle: "bowl", hair: "#1b1613", build: "kid" };
export const WIRATMA: Outfit = { jacket: "#a8b8cc", coat: "#ece7da", tie: "#7a3b2e", pants: "#4a4038", boots: "#3a2a22", glasses: true, hairStyle: "parted", hair: "#2a2522", moustache: "#2a2522" };
/** Darto as a teenager in the old family photo (same guard-blue family colour, dark hair) */
export const DARTO_YOUNG: Outfit = { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#3a2a22", hairStyle: "short", hair: "#1b1613", collar: "#e8e2d4" };
const COATS = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9", "#c2913a", "#4a4f6a", "#a3444f", "#3d7f73"];
const PANTS = ["#3b3f52", "#2d3344", "#4a4038", "#384a5a", "#55463a"];
const HAIRS = ["#17141b", "#2a201a", "#3a2a1e", "#17141b", "#4a3a2e"];
/** bus passengers, residents, workers and families: deterministic variety */
export const npc = (i: number): Outfit => {
  const k = i % 10, kid = i % 7 === 3, old = i % 9 === 5, worker = i % 11 === 6;
  const o: Outfit = { jacket: COATS[(i * 3) % 10], pants: PANTS[i % 5], boots: INKD, hairStyle: old ? "bald" : i % 3 === 1 ? "bob" : "short", hair: old ? "#e8e8ea" : HAIRS[i % 5] };
  if (kid) Object.assign(o, { build: "kid", bag: i % 2 ? "#3f7fc2" : "#d3547c" });
  if (i % 5 === 2 && !kid) Object.assign(o, { skirt: COATS[(i * 7 + 3) % 10] });
  if (worker) Object.assign(o, { hat: "hardhat", reflect: "#f2f2d8", jacket: "#e8752a" });
  if (i % 8 === 4 && !worker) Object.assign(o, { hat: "cap", cap: COATS[(i + 5) % 10] });
  if (i % 6 === 1) o.glasses = true;
  if (k === 9 && !kid) o.moustache = "#2a201a";
  if (old) o.build = "stout";
  return o;
};
/** Darto over the years in the time-lapse: a young guard (black hair), middle-aged (grey), then today */
export const DARTO_GUARD_YOUNG: Outfit = { ...DARTO, hairStyle: "short", hair: "#1b1613", moustache: undefined, build: "adult" };
export const DARTO_MID: Outfit = { ...DARTO, hairStyle: "short", hair: "#8a8a92", moustache: "#5a5a62" };
export const OUTFITS: Record<string, Outfit> = { rian: RIAN, lila: LILA, darto: DARTO, dartoBare: DARTO_BARE, bima: BIMA, wiratma: WIRATMA, dartoYoung: DARTO_YOUNG, dartoGuardYoung: DARTO_GUARD_YOUNG, dartoMid: DARTO_MID };
for (let i = 0; i < 64; i++) OUTFITS["npc" + i] = npc(i);
