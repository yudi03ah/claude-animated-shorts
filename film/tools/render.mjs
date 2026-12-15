// Segment renderer with checkpoint / resume.
// usage: node tools/render.mjs [segFrames=600] [concurrency=1] [onlySegs=all|"3,4,9"] [from=0] [to=end]
// Writes out/segments/seg_###.mp4 (H.264 yuv420p, CRF 17, 1920x1080, 30 fps, no audio). A segment counts as done when
// its file exists and ffprobe reports the exact frame count; renders go to a .part file renamed on success, so a killed
// run never leaves a broken segment. Progress + timings are appended to out/segments/render.log (JSON lines).
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const TMP = path.resolve("out/remotion-tmp"); fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition, openBrowser } = await import("@remotion/renderer");
const [segF = "600", conc = "1", only = "all", fromS = "0", toS = ""] = process.argv.slice(2);
const SEG = Number(segF), OUT = path.resolve("out/segments"); fs.mkdirSync(OUT, { recursive: true });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const log = (o) => fs.appendFileSync(path.join(OUT, "render.log"), JSON.stringify({ at: new Date().toISOString(), ...o }) + "\n");
const frames = (f) => { try { return parseInt(execFileSync("ffprobe", ["-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f]).toString().trim(), 10); } catch { return -1; } };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.tsx"), publicDir: path.resolve("public") });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions });
const composition = await selectComposition({ serveUrl, id: "Film", puppeteerInstance });
const N = composition.durationInFrames, nSeg = Math.ceil(N / SEG);
const want = only === "all" ? [...Array(nSeg).keys()] : only.split(",").map(Number);
const lo = Number(fromS), hi = toS ? Number(toS) : nSeg - 1;
for (const i of want) {
  if (i < lo || i > hi) continue;
  const a = i * SEG, b = Math.min(N - 1, a + SEG - 1), out = path.join(OUT, `seg_${String(i).padStart(3, "0")}.mp4`);
  if (fs.existsSync(out) && frames(out) === b - a + 1) { console.log("skip", i); continue; }
  const part = out.replace(".mp4", ".part.mp4"), t0 = Date.now();
  console.log(`render seg ${i} frames ${a}-${b}`);
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 17, pixelFormat: "yuv420p", x264Preset: "medium", muted: true, outputLocation: part,
    frameRange: [a, b], concurrency: Number(conc), puppeteerInstance, timeoutInMilliseconds: 900000, logLevel: "error",
    onProgress: ({ renderedFrames }) => { if (renderedFrames % 60 === 0) process.stdout.write(`  ${i}: ${renderedFrames}/${b - a + 1}\n`); } });
  const n = frames(part);
  if (n !== b - a + 1) { log({ seg: i, error: `frame count ${n} != ${b - a + 1}` }); console.log("BAD", i, n); continue; }
  fs.renameSync(part, out);
  const s = (Date.now() - t0) / 1000; log({ seg: i, a, b, secs: s, sPerFrame: s / (b - a + 1) }); console.log(`done seg ${i} in ${s.toFixed(0)}s (${(s / (b - a + 1)).toFixed(2)} s/f)`);
}
await puppeteerInstance.close({ silent: true });
