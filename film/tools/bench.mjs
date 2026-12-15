// usage: node tools/bench.mjs <entry> <compId> <from> <to> <concurrency> '<json list of inputProps variants>'
// Renders the frame range per variant with renderMedia (steady-state cost incl. tab setup) and prints s/frame.
import fs from "node:fs"; import path from "node:path";
const TMP = path.resolve("out/remotion-tmp"); fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition } = await import("@remotion/renderer");
const [entry, id, a, b, conc, variants] = process.argv.slice(2);
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: process.env.GL || "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve("public") });
for (const v of JSON.parse(variants)) {
  const composition = await selectComposition({ serveUrl, id, inputProps: v, browserExecutable, chromiumOptions });
  const t0 = Date.now(); let first = 0;
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: "out/test/bench.mp4", inputProps: v, browserExecutable, chromiumOptions,
    frameRange: [Number(a), Number(b)], concurrency: Number(conc), timeoutInMilliseconds: 600000, logLevel: "error",
    onProgress: ({ renderedFrames }) => { if (renderedFrames === 1 && !first) first = Date.now(); } });
  const n = Number(b) - Number(a) + 1, tot = (Date.now() - t0) / 1000;
  console.log(JSON.stringify(v), `total ${tot.toFixed(1)}s, ${(tot / n).toFixed(2)} s/f, after first ${first ? ((Date.now() - first) / 1000 / (n - 1)).toFixed(2) : "?"} s/f`);
}
