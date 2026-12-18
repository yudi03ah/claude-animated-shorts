import { chromium } from "playwright-core";
import { build } from "esbuild";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const bundle = await build({
  entryPoints: ["../templates/bridge/toon.ts"],
  bundle: true,
  write: false,
  globalName: "cast",
});
await page.addScriptTag({ content: bundle.outputFiles[0].text });
fs.mkdirSync("build/art", { recursive: true });
const { images, hands } = await page.evaluate(
  (poses) => {
    const hands = {};
    const images = {};
    function draw(id, w, h, paint) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d");
      paint(g);
      images[id] = c.toDataURL().split(",")[1];
    }
    const people = {
      hero: ["#ed6727", "nervous", 1],
      recruit: ["#ed6727", "grin", 1],
      read: ["#ed6727", "shock", 1],
      agent: ["#14646b", "smile", -1],
      cashier: ["#a14353", "neutral", -1],
      guard: ["#31517d", "stern", -1, "#142846"],
      cook: ["#28a9a0", "smile", 1, "#fffafa"],
      guest: ["#944385", "neutral", 1],
      guest2: ["#e0ab32", "smile", 1],
      inside: ["#5f7cd7", "smirk", -1],
    };
    for (const [id, [jacket, expr, facing, cap]] of Object.entries(people)) {
      draw(id, 900, 1500, (g) => {
        g.scale(1.5, 1.5);
        hands[id] = {};
        const pose = poses[id] ?? {};
        cast.bodyFront(
          new cast.Pen(g),
          {
            skin: "#ffffff",
            jacket,
            pants: "#223653",
            boots: "#181625",
            hat: cap ? "cap" : null,
            cap,
            buttons: "#f0dec8",
          },
          {
            mode: "stand",
            expr: expr === "smirk" ? "smile" : expr,
            facing,
            look: facing,
            ...pose,
            rig: {
              round: true,
              ...pose.rig,
              onHand: (side, xy) => {
                hands[id][side] = xy;
              },
            },
          },
        );
      });
    }
    function label(g, str, x, y, size, color, align = "left") {
      g.textAlign = align;
      g.fillStyle = color;
      g.font = "bold " + size + "px DejaVu Sans";
      g.fillText(str, x, y, 1440);
    }
    const white = "#f4f5eb",
      orange = "#ffae43",
      blue = "#0c2631";
    const boards = {
      rules: [
        "01    /    PENDAFTARAN",
        "Rp10.000.000",
        "SETIAP 24 JAM    •    TANPA JAM & JENDELA",
      ],
      result: [
        "07    /    HASIL SIMULASI",
        "45 JAM",
        "90 MAKANAN    ×    30 MENIT",
      ],
      watch: [
        "05    /    RUANG KONTROL",
        "45:00:00",
        "90 KALI PENGIRIMAN    /    SEL 07",
      ],
      food: ["06    /    DISTRIBUSI", "30 MENIT", "INTERVAL ANTAR MAKANAN"],
      offer: [
        "01    /    KONTRAK PENJAGA",
        "Rp1.000.000.000",
        "7 HARI    •    JANGAN BUKA PINTU",
      ],
      deal: [
        "02    /    KONTRAK RAHASIA",
        "Rp2.000.000.000",
        "BUAT PENJAGA MEMBUKA PINTU",
      ],
      warning: [
        "07    /    AKSES TERBATAS",
        "DILARANG MASUK",
        "JANGAN BUKA PINTU",
      ],
      lab: ["KOMPLEKS   /   07", "NUSA LAB", "PUSAT PENELITIAN PERILAKU"],
      timer: [
        "HARI 07    /    SISA WAKTU",
        "00:05:00",
        "STATUS    •    TERKUNCI",
      ],
      access: ["SEKTOR   /   B", "BLOK 07", "AKSES PETUGAS"],
    };
    for (let i = 1; i <= 12; i++)
      boards["id" + i] = [
        "B   /   UNIT",
        String(i).padStart(2, "0"),
        "AKSES TERBATAS",
      ];
    for (const [id, [a, b, c]] of Object.entries(boards))
      draw(id, 1600, 900, (g) => {
        g.fillStyle = blue;
        g.fillRect(0, 0, 1600, 900);
        g.fillStyle = orange;
        g.fillRect(0, 0, 22, 900);
        g.fillRect(90, 270, 1410, 6);
        label(g, a, 90, 180, 65, orange);
        label(g, b, 80, 570, b.length < 7 ? 265 : 185, white);
        label(g, c, 90, 770, 54, orange);
      });
    for (const [id, lines] of Object.entries({
      note: [
        "Bro, kamu dibayar berapa?",
        "Soalnya, aku dibayar",
        "2 miliar buat bikin kamu",
        "membuka pintu ini.",
      ],
      contract: [
        "PERJANJIAN SIMULASI",
        "Rp10.000.000 / 24 JAM",
        "Peserta    •    07",
        "Tanda tangan _______________",
      ],
      pact: [
        "KONTRAK    /    7 HARI",
        "Rp1.000.000.000",
        "Jangan pernah buka pintu.",
        "Tanda tangan _______________",
      ],
    }))
      draw(id, 1600, 1000, (g) => {
        g.fillStyle = "#fff3da";
        g.fillRect(0, 0, 1600, 1000);
        for (let y = 220; y < 940; y += 200) {
          g.fillStyle = "#c4b9a0";
          g.fillRect(80, y, 1440, 3);
        }
        lines.forEach((l, i) => label(g, l, 90, 200 + i * 200, 88, blue));
      });
    draw("rupiah", 1200, 550, (g) => {
      g.fillStyle = "#d96773";
      g.fillRect(0, 0, 1200, 550);
      for (let x = 0; x < 1150; x += 10) {
        g.strokeStyle = "#f69892";
        g.beginPath();
        g.ellipse(x, 275, 140, 220, 0.45, 0, 7);
        g.stroke();
      }
      label(g, "RUPIAH   /   PROPERTI", 60, 100, 58, white);
      label(g, "100000", 60, 360, 216, "#701831");
      label(g, "UANG SIMULASI", 60, 480, 54, white);
    });
    draw("tally", 1300, 800, (g) => {
      g.strokeStyle = "#321e16";
      g.lineWidth = 13;
      g.lineCap = "round";
      for (let i = 0; i < 90; i++) {
        let x = 35 + (Math.floor(i / 5) % 6) * 210,
          y = 65 + Math.floor(i / 30) * 240,
          j = i % 5;
        g.beginPath();
        if (j === 4) {
          g.moveTo(x, y + 139);
          g.lineTo(x + 145, y + 19);
        } else {
          g.moveTo(x + j * 37 + Math.sin(i) * 8, y);
          g.lineTo(x + j * 37 + 9, y + 160 + Math.cos(i) * 10);
        }
        g.stroke();
      }
    });
    return { images, hands };
  },
  JSON.parse(fs.readFileSync("poses.json", "utf8")),
);
fs.writeFileSync("build/art/hands.json", JSON.stringify(hands));
for (const [name, data] of Object.entries(images))
  fs.writeFileSync("build/art/" + name + ".png", Buffer.from(data, "base64"));
await browser.close();
