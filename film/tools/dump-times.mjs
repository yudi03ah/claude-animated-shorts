// writes out/shots.json (id, t0, t1, set, light, note, xf) from src/film/shots.ts (bundled with esbuild for Node)
import { build } from "esbuild"; import fs from "node:fs";
await build({ entryPoints: ["src/film/shots.ts"], bundle: true, platform: "node", format: "esm", outfile: "out/shots.bundle.mjs", logLevel: "error", external: ["three"] });
const m = await import(process.cwd() + "/out/shots.bundle.mjs?" + Date.now());
const list = m.SHOTS.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1, set: s.set, light: s.light, note: s.note, xf: s.xf ?? 0, rain: s.rain ?? 0, flashes: s.flashes ?? [] }));
fs.writeFileSync("out/shots.json", JSON.stringify(list, null, 1));
// sanity: gaps / overlaps / order
let prev = null, issues = 0;
for (const s of list) { if (prev && Math.abs(s.t0 - prev.t1) > 0.001) { console.log(`gap/overlap: ${prev.id} ends ${prev.t1} -> ${s.id} starts ${s.t0}`); issues++; } prev = s; }
console.log(list.length, "shots,", issues, "continuity issues; last ends", prev?.t1);
