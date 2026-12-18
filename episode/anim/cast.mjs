// Draw every distinct character pose of the GUARD timeline with templates/bridge/toon.ts.
// Input build/anim/poses-<set>.json (from build.py); output build/anim/cast/<role>/<n>.png
// and build/anim/cast/map.json {role: {frame: n}}. Also draws the signed-contract and
// blank-note prop variants. Usage: CHROMIUM=... node anim/cast.mjs
import { chromium } from "playwright-core";
import { build } from "esbuild";
import fs from "node:fs";

const OUT = "build/anim/cast";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const bundle = await build({ entryPoints: ["../templates/bridge/toon.ts"], bundle: true, write: false, globalName: "cast" });
await page.addScriptTag({ content: bundle.outputFiles[0].text });

// same outfits as episode/art.mjs
const people = {
  hero: ["#ed6727", "nervous", 1], recruit: ["#ed6727", "grin", 1], agent: ["#14646b", "smile", -1],
  guard: ["#31517d", "stern", -1, "#142846"], guest: ["#944385", "neutral", 1], guest2: ["#e0ab32", "smile", 1],
  inside: ["#5f7cd7", "smirk", -1],
};
const map = {};
for (const set of ["office", "vigil"]) {
  const poses = JSON.parse(fs.readFileSync(`build/anim/poses-${set}.json`, "utf8"));
  for (const [role, frames] of Object.entries(poses)) {
    map[role] ??= {};
    const uniq = new Map();
    const dir = `${OUT}/${role}`;
    fs.mkdirSync(dir, { recursive: true });
    for (const [f, p] of Object.entries(frames)) {
      const key = JSON.stringify(p);
      if (!uniq.has(key)) uniq.set(key, uniq.size);
      map[role][f] = uniq.get(key);
    }
    const list = [...uniq.keys()].map((k) => JSON.parse(k));
    const todo = list.map((p, i) => [i, p]).filter(([i]) => !fs.existsSync(`${dir}/${i}.png`) || process.env.FORCE);
    for (let i = 0; i < todo.length; i += 40) {
      const batch = todo.slice(i, i + 40);
      const out = await page.evaluate(([person, batch]) => {
        const [jacket, , , cap] = person;
        return batch.map(([idx, p]) => {
          const c = document.createElement("canvas");
          c.width = 900; c.height = 1500;
          const g = c.getContext("2d");
          g.scale(1.5, 1.5);
          const limb = (h, e, front, over) => ({ ...(h ? { hand: h } : {}), ...(e ? { elbow: e } : {}), front: !!front, over: !!over });
          let hand = null;
          cast.bodyFront(new cast.Pen(g), {
            skin: "#ffffff", jacket, pants: "#223653", boots: "#181625", hat: cap ? "cap" : null, cap, buttons: "#f0dec8",
          }, {
            mode: p.mode || "stand", expr: p.expr === "smirk" ? "smile" : p.expr || "neutral", facing: p.facing ?? 1,
            look: p.look ?? 0, blink: p.blink || 0, tilt: p.tilt || 0, headTilt: p.headTilt || 0, phase: p.phase || 0,
            lift: 40, ...(p.wave != null ? { wave: p.wave } : {}),
            rig: {
              round: true,
              limbs: { left: limb(p.lh, p.le, p.lfront, p.lover), right: limb(p.rh, p.re, p.rfront, p.rover) },
              onHand: (side, xy) => { if (side === "right") hand = xy; },
            },
          });
          if (p.pen && hand) { // ballpoint held in the right hand
            const [x, y] = hand;
            g.lineCap = "round";
            g.strokeStyle = "#241726"; g.lineWidth = 9;
            g.beginPath(); g.moveTo(x + 4, y - 26); g.lineTo(x - 8, y + 22); g.stroke();
            g.strokeStyle = "#2f6fd6"; g.lineWidth = 6;
            g.beginPath(); g.moveTo(x + 4, y - 26); g.lineTo(x - 8, y + 22); g.stroke();
          }
          return [idx, c.toDataURL().split(",")[1]];
        });
      }, [people[role], batch]);
      for (const [idx, data] of out) fs.writeFileSync(`${dir}/${idx}.png`, Buffer.from(data, "base64"));
    }
    console.log("CAST", set, role, list.length, "poses,", todo.length, "drawn");
  }
}
// prop variants: contract with a growing signature, blank back of the note
const props = await page.evaluate(() => {
  const res = {};
  const blue = "#0c2631";
  const sheet = (lines, progress) => {
    const c = document.createElement("canvas");
    c.width = 1600; c.height = 1000;
    const g = c.getContext("2d");
    g.fillStyle = "#fff3da"; g.fillRect(0, 0, 1600, 1000);
    for (let y = 220; y < 940; y += 200) { g.fillStyle = "#c4b9a0"; g.fillRect(80, y, 1440, 3); }
    g.fillStyle = blue; g.font = "bold 88px DejaVu Sans";
    lines.forEach((l, i) => g.fillText(l, 90, 200 + i * 200, 1440));
    if (progress > 0) {
      g.strokeStyle = "#1d3fa8"; g.lineWidth = 11; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath();
      const n = Math.floor(160 * progress);
      for (let i = 0; i <= n; i++) {
        const u = i / 160, x = 760 + u * 700, y = 790 - 55 * Math.sin(u * 23) * Math.exp(-u * 1.2) - 25 * Math.sin(u * 7);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    return c.toDataURL().split(",")[1];
  };
  const pact = ["KONTRAK    /    7 HARI", "Rp1.000.000.000", "Jangan pernah buka pintu.", "Tanda tangan _______________"];
  for (let k = 0; k <= 12; k++) res["pact_sig" + k] = sheet(pact, k / 12);
  res["note_back"] = sheet(["", "", "", ""], 0);
  return res;
});
for (const [k, v] of Object.entries(props)) fs.writeFileSync(`${OUT}/${k}.png`, Buffer.from(v, "base64"));
fs.writeFileSync(`${OUT}/map.json`, JSON.stringify(map));
await browser.close();
