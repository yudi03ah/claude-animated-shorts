// Painted textures for the modern city (Canvas2D, cached by key): asphalt with lane marks, pavers, striped curbs,
// shophouse ("ruko") facades with shutters / shopfronts / blank icon signboards, glass office towers, apartment
// blocks, flat roofs. Each facade has an emissive twin (lit windows + signs) used at night.
import * as THREE from "three";
import { ctex, rng } from "../../engine/paint";

type G = CanvasRenderingContext2D;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const blot = (g: G, x: number, y: number, rad: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};
const grain = (g: G, r: () => number, W: number, H: number, n: number, cols: string[]) => {
  for (let i = 0; i < n; i++) { g.fillStyle = pick(r, cols); g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
};

/** asphalt, 1024 px = 8 m, no marks (marks are their own decals) */
export const asphaltTex = () => ctex("asphalt", 1024, 1024, (g, r) => {
  g.fillStyle = "#4b4b55"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) blot(g, r() * 1024, r() * 1024, U(r, 40, 160), r() < 0.5 ? "40,40,48" : "92,90,98", U(r, 0.08, 0.2));
  grain(g, r, 1024, 1024, 26000, ["#5a5a64", "#3d3d46", "#62606a", "#45444e"]);
  g.strokeStyle = "rgba(28,26,32,0.55)"; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += U(r, -40, 40); y += U(r, -40, 40); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(34,33,40,0.35)"; const x = r() * 900, y = r() * 900; g.fillRect(x, y, U(r, 60, 160), U(r, 40, 120)); }
});
/** lane marks on a transparent strip (white dashes / solid edge lines), 256 x 1024 = 16 m across x 64 m along */
export const laneTex = (kind: "center" | "edge") => ctex("lane" + kind, 256, 1024, (g) => {
  g.clearRect(0, 0, 256, 1024);
  g.fillStyle = "rgba(240,238,228,0.92)";
  if (kind === "center") for (let y = 0; y < 1024; y += 128) g.fillRect(124, y + 20, 8, 72);
  else { g.fillRect(14, 0, 6, 1024); g.fillRect(236, 0, 6, 1024); }
});
export const zebraTex = () => ctex("zebra", 512, 256, (g) => {
  g.clearRect(0, 0, 512, 256); g.fillStyle = "rgba(242,240,232,0.95)";
  for (let x = 8; x < 512; x += 64) g.fillRect(x, 0, 34, 256);
});
export const paverTex = () => ctex("paver", 512, 512, (g, r) => {
  g.fillStyle = "#9a9590"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) {
    const c = pick(r, ["#b6aea4", "#aca499", "#beb6ab", "#a39b91", "#b2706a", "#a8a4a0"]);
    g.fillStyle = c; g.fillRect(x + 3, y + 3, 58, 58);
    g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x + 3, y + 3, 58, 4);
  }
  grain(g, r, 512, 512, 6000, ["rgba(60,55,50,0.25)", "rgba(255,255,255,0.12)"]);
});
export const curbTex = () => ctex("curb", 512, 64, (g) => {
  for (let x = 0; x < 512; x += 128) { g.fillStyle = "#f1efe8"; g.fillRect(x, 0, 64, 64); g.fillStyle = "#2a2a30"; g.fillRect(x + 64, 0, 64, 64); }
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 50, 512, 14);
});
export const concreteTex = (key = "concrete", base = "#b9b4ad") => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) blot(g, r() * 512, r() * 512, U(r, 20, 90), r() < 0.5 ? "90,85,80" : "255,255,255", U(r, 0.05, 0.12));
  grain(g, r, 512, 512, 7000, ["rgba(70,66,62,0.2)", "rgba(255,255,255,0.1)"]);
  g.strokeStyle = "rgba(70,66,62,0.3)"; g.lineWidth = 2; for (let y = 0; y < 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
});

const ICONS = ["cup", "bread", "phone", "shirt", "pill", "bowl", "wrench", "flower"];
const icon = (g: G, kind: string, x: number, y: number, s: number, col: string) => {
  g.fillStyle = col; g.strokeStyle = col; g.lineWidth = s * 0.12; g.lineCap = "round";
  g.beginPath();
  switch (kind) {
    case "cup": g.fillRect(x - s * 0.3, y - s * 0.3, s * 0.5, s * 0.6); g.arc(x + s * 0.28, y, s * 0.16, -1.4, 1.4); g.stroke(); break;
    case "bread": g.ellipse(x, y, s * 0.45, s * 0.28, 0, 0, 7); g.fill(); break;
    case "phone": g.fillRect(x - s * 0.2, y - s * 0.38, s * 0.4, s * 0.76); break;
    case "shirt": g.moveTo(x - s * 0.4, y - s * 0.3); g.lineTo(x + s * 0.4, y - s * 0.3); g.lineTo(x + s * 0.25, y + s * 0.4); g.lineTo(x - s * 0.25, y + s * 0.4); g.fill(); break;
    case "pill": g.moveTo(x - s * 0.1, y - s * 0.4); g.lineTo(x + s * 0.1, y - s * 0.4); g.lineTo(x + s * 0.1, y - s * 0.1); g.lineTo(x + s * 0.4, y - s * 0.1); g.lineTo(x + s * 0.4, y + s * 0.1);
      g.lineTo(x + s * 0.1, y + s * 0.1); g.lineTo(x + s * 0.1, y + s * 0.4); g.lineTo(x - s * 0.1, y + s * 0.4); g.lineTo(x - s * 0.1, y + s * 0.1); g.lineTo(x - s * 0.4, y + s * 0.1); g.lineTo(x - s * 0.4, y - s * 0.1); g.lineTo(x - s * 0.1, y - s * 0.1); g.fill(); break;
    case "bowl": g.arc(x, y - s * 0.05, s * 0.4, 0, Math.PI); g.fill(); g.fillRect(x - s * 0.45, y - s * 0.1, s * 0.9, s * 0.08); break;
    case "wrench": g.moveTo(x - s * 0.35, y + s * 0.35); g.lineTo(x + s * 0.25, y - s * 0.25); g.stroke(); g.beginPath(); g.arc(x + s * 0.28, y - s * 0.28, s * 0.14, 0, 7); g.stroke(); break;
    default: for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.2, y + Math.sin(a) * s * 0.2, s * 0.16, 0, 7); g.fill(); }
  }
};

/** shophouse facade, wm wide x hm tall (m), 64 px/m; nf floors of 3.4 m (ground 4 m); emissive twin when lit=true */
export const rukoTex = (v: number, wm: number, hm: number, lit: boolean) => ctex(`ruko${v}_${wm}_${hm}_${lit ? 1 : 0}`, Math.round(wm * 64), Math.round(hm * 64), (g, r0) => {
  const r = rng(v * 7919 + wm * 31 + hm), PX = 64, W = wm * PX, H = hm * PX, m = (x: number) => x * PX;
  const walls = ["#e7d9bd", "#cfe0e6", "#f0e6cf", "#e5c9a8", "#d9e4cf", "#ead2c8", "#d5d0e4", "#f2ddb0"];
  const wall = walls[v % walls.length], signs = ["#c8392f", "#2f6db5", "#2f8a54", "#e0a02a", "#7a4ab0", "#d45a2a", "#1f8a8a", "#b8325a"];
  if (lit) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); } else { g.fillStyle = wall; g.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) blot(g, r() * W, r() * H, U(r, 20, 80), r() < 0.5 ? "120,100,80" : "255,255,255", 0.07); }
  const gH = m(4), floors = Math.max(1, Math.floor((hm - 4 - 0.8) / 3.4));
  // ground floor: shutter or glass shop
  const shop = r() < 0.55;
  if (!lit) {
    g.fillStyle = "#5b5f69"; g.fillRect(m(0.3), H - gH + m(1.1), W - m(0.6), gH - m(1.1));
    if (shop) {
      const gl = g.createLinearGradient(0, H - gH, 0, H); gl.addColorStop(0, "#7d93b8"); gl.addColorStop(1, "#4b5c80"); g.fillStyle = gl; g.fillRect(m(0.4), H - gH + m(1.2), W - m(0.8), gH - m(1.2));
      for (let x = m(0.6); x < W - m(0.6); x += m(0.5)) { g.fillStyle = pick(r, ["#e8b04a", "#d9574a", "#6aa35a", "#efe4d0", "#5a8fd0"]); g.fillRect(x, H - m(1.6) + U(r, -10, 10), m(0.32), m(0.4)); }
      g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(m(0.6), H - gH + m(1.4), m(0.12), gH - m(1.6));
      g.strokeStyle = "#2c2f38"; g.lineWidth = 4; g.strokeRect(m(0.4), H - gH + m(1.2), W - m(0.8), gH - m(1.2)); g.beginPath(); g.moveTo(W / 2, H - gH + m(1.2)); g.lineTo(W / 2, H); g.stroke();
    } else {
      g.fillStyle = "#9ca1aa"; g.fillRect(m(0.4), H - gH + m(1.2), W - m(0.8), gH - m(1.2));
      for (let y = H - gH + m(1.25); y < H; y += 7) { g.fillStyle = "rgba(40,44,52,0.35)"; g.fillRect(m(0.4), y, W - m(0.8), 2); }
      g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(m(0.4), H - gH + m(1.2), W - m(0.8), 6);
    }
  } else if (shop && r() < 0.8) { g.fillStyle = "#ffd9a0"; g.fillRect(m(0.4), H - gH + m(1.2), W - m(0.8), gH - m(1.2)); }
  // signboard band with an icon (no lettering)
  const sc = signs[(v * 3 + Math.floor(r() * 8)) % 8];
  g.fillStyle = lit ? sc : sc; g.fillRect(m(0.2), H - gH + m(0.15), W - m(0.4), m(0.85));
  if (!lit) { g.strokeStyle = "rgba(30,25,30,0.7)"; g.lineWidth = 3; g.strokeRect(m(0.2), H - gH + m(0.15), W - m(0.4), m(0.85)); }
  icon(g, pick(r, ICONS), m(0.9), H - gH + m(0.58), m(0.6), lit ? "#ffffff" : "#fff8e8");
  for (let i = 0; i < 3; i++) { g.fillStyle = lit ? "#ffffff" : "rgba(255,250,235,0.85)"; g.fillRect(m(1.6) + i * m(1.1), H - gH + m(0.45), m(0.8), m(0.08)); g.fillRect(m(1.6) + i * m(1.1), H - gH + m(0.65), m(0.6), m(0.08)); }
  // upper floors: window rows
  for (let fl = 0; fl < floors; fl++) {
    const y0 = H - gH - m(fl * 3.4) - m(2.6), nw = Math.max(1, Math.floor(wm / 2.4));
    for (let i = 0; i < nw; i++) {
      const cx = ((i + 0.5) * W) / nw, ww = Math.min(m(1.6), W / nw - m(0.5)), wh = m(1.5);
      const on = r() < 0.42;
      if (lit) { if (on) { g.fillStyle = pick(r, ["#ffd38a", "#ffe6b8", "#cfe4ff", "#ffc46a"]); g.fillRect(cx - ww / 2, y0, ww, wh); } continue; }
      const gl = g.createLinearGradient(0, y0, 0, y0 + wh); gl.addColorStop(0, "#8fa3cf"); gl.addColorStop(1, "#5a6a9a");
      g.fillStyle = "#f4f1ea"; g.fillRect(cx - ww / 2 - 5, y0 - 5, ww + 10, wh + 10);
      g.fillStyle = gl; g.fillRect(cx - ww / 2, y0, ww, wh);
      g.fillStyle = "#e9e6df"; g.fillRect(cx - 2, y0, 4, wh);
      g.fillStyle = "rgba(255,255,255,0.35)"; g.save(); g.beginPath(); g.rect(cx - ww / 2, y0, ww, wh); g.clip(); g.translate(cx - ww * 0.2, y0 + wh / 2); g.rotate(0.7); g.fillRect(-4, -wh, 8, wh * 2); g.restore();
      if (r() < 0.3) { g.fillStyle = pick(r, ["#f3d3d8", "#e9e1c8", "#d0e2cc"]); g.fillRect(cx - ww / 2, y0, ww * 0.35, wh); }
      g.strokeStyle = "rgba(40,36,44,0.6)"; g.lineWidth = 2; g.strokeRect(cx - ww / 2 - 5, y0 - 5, ww + 10, wh + 10);
      if (r() < 0.35) { g.fillStyle = "#dcdcd6"; g.fillRect(cx + ww / 2 - m(0.7), y0 + wh + m(0.15), m(0.75), m(0.45)); g.strokeStyle = "#555"; g.strokeRect(cx + ww / 2 - m(0.7), y0 + wh + m(0.15), m(0.75), m(0.45)); }
    }
    if (!lit) { g.fillStyle = "rgba(60,50,50,0.25)"; g.fillRect(0, y0 + m(2.35), W, m(0.12)); }
  }
  if (!lit) { g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(0, 0, W, m(0.25)); g.fillStyle = "rgba(60,50,50,0.3)"; g.fillRect(0, m(0.25), W, 4); }
});

/** glass office tower facade: 2 m panels, 3.6 m floors; 32 px/m; lit twin = random lit office panels */
export const officeTex = (v: number, lit: boolean) => ctex(`office${v}_${lit ? 1 : 0}`, 512, 1024, (g, r0) => {
  const r = rng(v * 131 + 7), W = 512, H = 1024, cols = [["#6f9fc4", "#3d6a99"], ["#7fb7b3", "#3f7d80"], ["#8a9cc8", "#4a5a8e"], ["#a4b7c9", "#5f7487"]][v % 4];
  if (lit) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
  else { const gl = g.createLinearGradient(0, 0, W, H); gl.addColorStop(0, cols[0]); gl.addColorStop(1, cols[1]); g.fillStyle = gl; g.fillRect(0, 0, W, H); }
  const pw = 64, ph = 115;
  for (let y = 0; y < H; y += ph) for (let x = 0; x < W; x += pw) {
    if (lit) { if (r() < 0.3) { g.fillStyle = pick(r, ["#e8f2ff", "#fff1d2", "#cfe3ff"]); g.fillRect(x + 5, y + 14, pw - 10, ph - 22); } continue; }
    g.fillStyle = `rgba(255,255,255,${U(r, 0.02, 0.12)})`; g.fillRect(x + 4, y + 12, pw - 8, ph - 20);
  }
  if (!lit) {
    g.fillStyle = "rgba(255,255,255,0.18)"; for (let i = 0; i < 4; i++) { g.save(); g.translate(U(r, 0, W), H / 2); g.rotate(0.5); g.fillRect(-10, -H, U(r, 8, 30), H * 2); g.restore(); }
    g.fillStyle = "#d8dce2"; for (let y = 0; y < H; y += ph) g.fillRect(0, y, W, 10);
    g.fillStyle = "#c4c9d0"; for (let x = 0; x < W; x += pw) g.fillRect(x, 0, 4, H);
  }
});
/** apartment block: balconies with railings + laundry, 32 px/m, 3 m floors */
export const aptTex = (v: number, lit: boolean) => ctex(`apt${v}_${lit ? 1 : 0}`, 512, 1024, (g, r0) => {
  const r = rng(v * 977 + 3), W = 512, H = 1024, wall = ["#e9e2d2", "#d8e2e8", "#efd9c4", "#dcd7ea"][v % 4];
  if (lit) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); } else { g.fillStyle = wall; g.fillRect(0, 0, W, H); }
  const fh = 96, bw = 128;
  for (let y = 0; y < H; y += fh) for (let x = 0; x < W; x += bw) {
    const on = r() < 0.4;
    if (lit) { if (on) { g.fillStyle = pick(r, ["#ffd38a", "#ffe9c2", "#d6e6ff"]); g.fillRect(x + 22, y + 18, bw - 44, 50); } continue; }
    g.fillStyle = "#6c7ea8"; g.fillRect(x + 22, y + 18, bw - 44, 50);
    g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 26, y + 22, 10, 42);
    g.fillStyle = "#cfcac0"; g.fillRect(x + 8, y + 64, bw - 16, 26);
    g.strokeStyle = "#7a776f"; g.lineWidth = 2; for (let k = x + 12; k < x + bw - 10; k += 10) { g.beginPath(); g.moveTo(k, y + 64); g.lineTo(k, y + 90); g.stroke(); }
    if (r() < 0.35) for (let k = 0; k < 3; k++) { g.fillStyle = pick(r, ["#e2453c", "#3f7fc2", "#f3c22c", "#ffffff", "#5aa04a"]); g.fillRect(x + 20 + k * 26, y + 52, 16, 22); }
  }
  if (!lit) { g.fillStyle = "rgba(70,60,60,0.25)"; for (let y = 0; y < H; y += fh) g.fillRect(0, y + 90, W, 6); }
});
export const roofTopTex = () => concreteTex("roofTop", "#a8a39b");
export const asTex = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.repeat.set(rx, ry); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
