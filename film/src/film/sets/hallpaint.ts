// Painted textures for the museum: marble floor, wainscot, wall plaster with mouldings, coffered ceiling, paintings,
// window views (stormy city / empty plain), the countdown display and the blueprint. Cached Canvas2D.
import { ctex } from "../../engine/paint";
type G = CanvasRenderingContext2D;
const blot = (g: G, x: number, y: number, rad: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};
/** marble checker, 1024 px = 4 x 4 tiles of 1 m */
export const marbleTex = () => ctex("marble", 1024, 1024, (g, r) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const dark = (x + y) % 2 === 1, base = dark ? "#5b4f57" : "#e9dfcf";
    g.fillStyle = base; g.fillRect(x * 256, y * 256, 256, 256);
    for (let k = 0; k < 7; k++) { // veins
      g.strokeStyle = dark ? "rgba(200,185,190,0.18)" : "rgba(150,130,120,0.22)"; g.lineWidth = 1 + r() * 2;
      let px = x * 256 + r() * 256, py = y * 256 + r() * 256; g.beginPath(); g.moveTo(px, py);
      for (let s = 0; s < 6; s++) { px += (r() - 0.5) * 80; py += (r() - 0.3) * 60; g.lineTo(px, py); } g.stroke();
    }
    blot(g, x * 256 + 128, y * 256 + 128, 180, dark ? "255,255,255" : "255,250,240", 0.06);
    g.strokeStyle = "rgba(40,30,35,0.55)"; g.lineWidth = 3; g.strokeRect(x * 256 + 1.5, y * 256 + 1.5, 253, 253);
  }
});
export const woodPanelTex = () => ctex("wainscot", 512, 256, (g, r) => {
  g.fillStyle = "#5a3424"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "30,15,8" : "140,90,60"},0.25)`; g.lineWidth = 1; const y = r() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 10, 340, y + (r() - 0.5) * 10, 512, y); g.stroke(); }
  for (const x0 of [16, 272]) {
    g.fillStyle = "rgba(255,210,170,0.10)"; g.fillRect(x0, 28, 224, 6); g.fillStyle = "rgba(20,8,4,0.35)"; g.fillRect(x0, 222, 224, 6);
    g.strokeStyle = "rgba(20,8,4,0.6)"; g.lineWidth = 3; g.strokeRect(x0, 28, 224, 200);
  }
  g.fillStyle = "#7a4a30"; g.fillRect(0, 0, 512, 14);
});
export const plasterTex = (col = "#2f5f5c") => ctex("plaster" + col, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) blot(g, r() * 512, r() * 512, 40 + r() * 100, r() < 0.5 ? "255,255,255" : "0,0,0", 0.05);
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  // damask-ish stencil dots
  g.fillStyle = "rgba(255,235,200,0.06)"; for (let y = 32; y < 512; y += 64) for (let x = (y / 64) % 2 ? 0 : 32; x < 512; x += 64) { g.beginPath(); g.ellipse(x, y, 10, 16, 0, 0, 7); g.fill(); }
});
export const ceilingTex = () => ctex("coffer", 512, 512, (g) => {
  g.fillStyle = "#c9bfa8"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#a89e88"; g.fillRect(48, 48, 416, 416);
  g.fillStyle = "#8a8070"; g.fillRect(80, 80, 352, 352);
  g.strokeStyle = "rgba(60,50,40,0.6)"; g.lineWidth = 4; g.strokeRect(48, 48, 416, 416); g.strokeRect(80, 80, 352, 352);
  g.fillStyle = "#d8b25a"; g.beginPath(); g.arc(256, 256, 34, 0, 7); g.fill();
});
/** framed painting (no text): kind 0 landscape, 1 city at dusk, 2 portrait of a man in a lab coat with glasses, 3 ship */
export const paintingTex = (kind: number) => ctex("painting" + kind, 512, 384, (g, r) => {
  g.fillStyle = "#b8893a"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#7a5520"; g.fillRect(14, 14, 484, 356);
  g.save(); g.beginPath(); g.rect(30, 30, 452, 324); g.clip();
  if (kind === 2) {
    const gr = g.createLinearGradient(0, 30, 0, 354); gr.addColorStop(0, "#5d6a5a"); gr.addColorStop(1, "#2e352e"); g.fillStyle = gr; g.fillRect(30, 30, 452, 324);
    g.fillStyle = "#ece6d6"; g.beginPath(); g.ellipse(256, 340, 120, 110, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#a8b8cc"; g.fillRect(236, 240, 40, 80); g.fillStyle = "#7a3b2e"; g.fillRect(250, 250, 12, 70);
    g.fillStyle = "#fbf6ee"; g.beginPath(); g.ellipse(256, 170, 70, 68, 0, 0, 7); g.fill(); g.strokeStyle = "#241726"; g.lineWidth = 6; g.stroke();
    g.fillStyle = "#2a2522"; g.beginPath(); g.ellipse(256, 128, 74, 34, 0, Math.PI, 0); g.fill();
    g.strokeStyle = "#241726"; g.lineWidth = 4; for (const x of [230, 282]) { g.beginPath(); g.arc(x, 170, 14, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(244, 168); g.lineTo(268, 168); g.stroke();
    g.fillStyle = "#241726"; g.beginPath(); g.arc(230, 172, 4, 0, 7); g.arc(282, 172, 4, 0, 7); g.fill(); g.fillRect(238, 198, 36, 7);
  } else if (kind === 1) {
    const gr = g.createLinearGradient(0, 30, 0, 354); gr.addColorStop(0, "#f2a15a"); gr.addColorStop(0.6, "#c45a6a"); gr.addColorStop(1, "#3a2a4a"); g.fillStyle = gr; g.fillRect(30, 30, 452, 324);
    for (let i = 0; i < 18; i++) { const w = 18 + r() * 30, h = 60 + r() * 170, x = 30 + i * 26; g.fillStyle = "#2a1f3a"; g.fillRect(x, 354 - h, w, h); g.fillStyle = "#ffd38a"; for (let k = 0; k < 6; k++) if (r() < 0.5) g.fillRect(x + 4 + r() * (w - 10), 354 - h + 10 + r() * (h - 20), 4, 6); }
  } else if (kind === 3) {
    g.fillStyle = "#6f9fc4"; g.fillRect(30, 30, 452, 200); g.fillStyle = "#2f5f8a"; g.fillRect(30, 230, 452, 124);
    g.fillStyle = "#6e4a30"; g.beginPath(); g.moveTo(140, 250); g.lineTo(380, 250); g.lineTo(350, 290); g.lineTo(170, 290); g.fill(); g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(256, 90); g.lineTo(256, 245); g.lineTo(330, 245); g.fill();
  } else {
    const gr = g.createLinearGradient(0, 30, 0, 354); gr.addColorStop(0, "#9cc4e8"); gr.addColorStop(1, "#e8e0c8"); g.fillStyle = gr; g.fillRect(30, 30, 452, 324);
    g.fillStyle = "#6a9a5a"; g.beginPath(); g.moveTo(30, 260); g.quadraticCurveTo(200, 170, 482, 250); g.lineTo(482, 354); g.lineTo(30, 354); g.fill();
    g.fillStyle = "#4f7f45"; g.beginPath(); g.moveTo(30, 300); g.quadraticCurveTo(300, 230, 482, 310); g.lineTo(482, 354); g.lineTo(30, 354); g.fill();
  }
  g.restore();
  g.strokeStyle = "rgba(40,25,10,0.7)"; g.lineWidth = 4; g.strokeRect(28, 28, 456, 328);
});
/** what the tall windows show: 0 = stormy city skyline, 1 = empty plain in the rain, 2 = city lights back on (calm night) */
export const windowView = (kind: number) => ctex("winView" + kind, 512, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, "#0a1028"); gr.addColorStop(0.7, kind === 2 ? "#2a3a70" : "#1c2650"); gr.addColorStop(1, kind === 2 ? "#3a4a80" : "#141c3a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  if (kind !== 1) for (let i = 0; i < 26; i++) {
    const w = 20 + r() * 50, h = 80 + r() * 380, x = r() * 512; g.fillStyle = "#0b1022"; g.fillRect(x, 1024 - 260 - h, w, h + 260);
    for (let k = 0; k < 10; k++) if (r() < (kind === 2 ? 0.7 : 0.45)) { g.fillStyle = r() < 0.7 ? "#ffd38a" : "#cfe4ff"; g.fillRect(x + 4 + r() * (w - 10), 1024 - 260 - h + 10 + r() * (h + 200), 5, 7); }
  }
  if (kind === 1) { g.fillStyle = "#1a1e2e"; g.fillRect(0, 760, 512, 264); for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(120,140,200,0.18)"; g.beginPath(); g.ellipse(r() * 512, 780 + r() * 240, 30 + r() * 60, 4 + r() * 6, 0, 0, 7); g.fill(); } }
  if (kind !== 2) { g.strokeStyle = "rgba(170,190,240,0.25)"; g.lineWidth = 1.5; for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 34); g.stroke(); } }
});
/** blueprint sheet of the machine + the city map with the gate at the east end (no lettering) */
export const blueprintTex = (redMark = false) => ctex("blueprint" + (redMark ? 1 : 0), 1024, 768, (g) => {
  g.fillStyle = "#1f4f8f"; g.fillRect(0, 0, 1024, 768);
  g.strokeStyle = "rgba(200,225,255,0.18)"; g.lineWidth = 1; for (let x = 0; x < 1024; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 768); g.stroke(); } for (let y = 0; y < 768; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = "#e8f2ff"; g.lineWidth = 3;
  g.strokeRect(80, 120, 640, 420); // the city (box outline)
  for (const x of [200, 320, 440, 560]) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x, 540); g.stroke(); }
  for (const y of [230, 330, 430]) { g.beginPath(); g.moveTo(80, y); g.lineTo(720, y); g.stroke(); }
  g.setLineDash([10, 8]); g.beginPath(); g.moveTo(740, 330); g.lineTo(860, 330); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.arc(900, 330, 46, 0, 7); g.stroke(); g.beginPath(); g.arc(900, 330, 30, 0, 7); g.stroke(); // the gate
  g.beginPath(); g.moveTo(780, 300); g.lineTo(840, 330); g.lineTo(780, 360); g.stroke();
  g.fillStyle = "rgba(232,242,255,0.85)"; for (let i = 0; i < 9; i++) g.fillRect(90 + i * 70, 600 + (i % 3) * 22, 48, 6); // unreadable "notes" as dashes
  g.beginPath(); g.arc(140, 470, 22, 0, 7); g.stroke(); // old district corner
  if (redMark) { g.strokeStyle = "#ff4a3a"; g.lineWidth = 7; g.beginPath(); g.arc(140, 470, 40, 0, 7); g.stroke(); g.beginPath(); g.moveTo(160, 440); g.lineTo(260, 380); g.stroke();
    g.beginPath(); g.moveTo(240, 360); g.lineTo(280, 400); g.moveTo(280, 360); g.lineTo(240, 400); g.stroke(); }
});
/** 7-segment countdown on a dark screen: mm:ss */
const SEG: Record<string, number[]> = { "0": [1, 1, 1, 1, 1, 1, 0], "1": [0, 1, 1, 0, 0, 0, 0], "2": [1, 1, 0, 1, 1, 0, 1], "3": [1, 1, 1, 1, 0, 0, 1], "4": [0, 1, 1, 0, 0, 1, 1],
  "5": [1, 0, 1, 1, 0, 1, 1], "6": [1, 0, 1, 1, 1, 1, 1], "7": [1, 1, 1, 0, 0, 0, 0], "8": [1, 1, 1, 1, 1, 1, 1], "9": [1, 1, 1, 1, 0, 1, 1] };
export const drawCountdown = (g: G, secs: number, col = "#ff5a3a", W = 512, H = 256) => {
  g.fillStyle = "#0d0e12"; g.fillRect(0, 0, W, H);
  const s = Math.max(0, Math.floor(secs)), txt = `${String(Math.floor(s / 60)).padStart(2, "0")}${String(s % 60).padStart(2, "0")}`;
  const dw = W * 0.17, dh = H * 0.62, y0 = H * 0.19, th = dw * 0.16;
  [0, 1, 2, 3].forEach((i) => {
    const x0 = W * 0.08 + i * dw * 1.25 + (i > 1 ? dw * 0.45 : 0), on = SEG[txt[i]];
    const segs: [number, number, number, number][] = [[x0 + th, y0, dw - 2 * th, th], [x0 + dw - th, y0 + th, th, dh / 2 - 1.5 * th], [x0 + dw - th, y0 + dh / 2 + th / 2, th, dh / 2 - 1.5 * th],
      [x0 + th, y0 + dh - th, dw - 2 * th, th], [x0, y0 + dh / 2 + th / 2, th, dh / 2 - 1.5 * th], [x0, y0 + th, th, dh / 2 - 1.5 * th], [x0 + th, y0 + dh / 2 - th / 2, dw - 2 * th, th]];
    segs.forEach(([x, y, w, h], k) => { g.fillStyle = on[k] ? col : "rgba(255,90,58,0.08)"; g.fillRect(x, y, w, h); });
  });
  g.fillStyle = col; const cx = W * 0.08 + 2 * dw * 1.25 + dw * 0.05; g.fillRect(cx, y0 + dh * 0.3, th, th); g.fillRect(cx, y0 + dh * 0.62, th, th);
};
