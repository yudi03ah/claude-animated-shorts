// usage: node scripts/bridge-stills.mjs <outPrefix> <frame,frame,...> [scale] [compositionId]  (bundles once, jpeg)
// BRIDGE_ENTRY=src/sandboxes/<name>/index.tsx renders a sandbox copy instead of the main project entry.
// Linux cloud port of the original Windows script: WebGL renderer from REMOTION_GL (default "swangle" = ANGLE on
// SwiftShader, CPU only; use "angle" on a desktop GPU), browser from REMOTION_BROWSER (default: Remotion's own
// Chrome Headless Shell, fetched by `npx remotion browser ensure`). Look and post chain are identical.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
// Remotion bundles copy public/ into the temp dir and never delete it: keep them in REMOTION_TMP (default .remotion-tmp)
const tmp = path.resolve(process.env.REMOTION_TMP || ".remotion-tmp");
fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.TMPDIR = tmp;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [prefix, frames, scale = "0.5", id = "BridgeShort"] = process.argv.slice(2);
if (!prefix || !frames) { console.error("usage: node scripts/bridge-stills.mjs <outPrefix> <f1,f2,...> [scale] [compositionId]"); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(prefix + "x")), { recursive: true });
const gl = process.env.REMOTION_GL || "swangle";
const browserExecutable = [process.env.REMOTION_BROWSER, `${os.homedir()}/.cache/cartoon-3d-short/chrome-headless-shell-linux64/chrome-headless-shell`,
  "/opt/pw-browsers/chromium_headless_shell"].find((p) => p && fs.existsSync(p)) || null;
process.env.CHROMIUM_KEEP_GL_SWITCHES = "1"; // Playwright's headless-shell wrapper strips --use-gl/--use-angle otherwise
const chromiumOptions = { gl, ...(gl === "swangle" || gl === "swiftshader" ? { flags: { "enable-unsafe-swiftshader": true } } : {}) };
// A/B test props, e.g. BRIDGE_PROPS='{"post":{"ink":false}}' (see the PostToggles in Bridge.tsx)
const inputProps = JSON.parse(process.env.BRIDGE_PROPS || "{}");
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000 });
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale), inputProps,
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
