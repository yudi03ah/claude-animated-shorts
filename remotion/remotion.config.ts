// Remotion CLI config (studio / still / render). CPU-only Linux cloud: no GPU, so Chromium renders WebGL through
// ANGLE on SwiftShader ("swangle"), Remotion's recommended renderer for three.js on machines without a GPU.
// The look is unchanged (same shaders, same post chain, same MSAA 4); only the speed differs.
// Per-machine overrides (env vars):
//   REMOTION_GL=angle              desktop with a GPU (the original Windows setup); angle-egl on a cloud GPU
//   REMOTION_BROWSER=/path/chrome  Chrome Headless Shell to use (default: first found of the paths below, else
//                                  Remotion's own download, which needs remotion.media)
//   REMOTION_CONCURRENCY=1         parallel tabs (SwiftShader already spreads over every core)
import fs from "node:fs";
import os from "node:os";
import { Config } from "@remotion/cli/config";

type GL = "angle" | "egl" | "swiftshader" | "swangle" | "vulkan" | "angle-egl";
const gl = (process.env.REMOTION_GL as GL) || "swangle";
const browser = [
  process.env.REMOTION_BROWSER,
  `${os.homedir()}/.cache/cartoon-3d-short/chrome-headless-shell-linux64/chrome-headless-shell`, // setup.sh download
  "/opt/pw-browsers/chromium_headless_shell", // Claude Code cloud image (Playwright)
].find((p) => p && fs.existsSync(p));

// Playwright's headless-shell wrapper strips --use-gl/--use-angle unless this is set: keep Remotion's GL switches.
process.env.CHROMIUM_KEEP_GL_SWITCHES = "1";
Config.setChromiumOpenGlRenderer(gl);
if (gl === "swangle" || gl === "swiftshader") Config.setChromiumFlags({ "enable-unsafe-swiftshader": true }); // software WebGL opt-in (Chrome 137+)
if (browser) Config.setBrowserExecutable(browser);
Config.setConcurrency(Number(process.env.REMOTION_CONCURRENCY || 1));
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setDelayRenderTimeoutInMilliseconds(300000); // software WebGL: the first frame (kit + HD canvas textures) is slow
Config.setOverwriteOutput(true);
