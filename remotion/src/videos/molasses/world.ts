// Boston, Commercial Street, 15 January 1919, as one three.js scene: sky, harbour, quay, the street under the
// Atlantic Avenue elevated railway, the brick North End, the molasses tank (16 riveted panels: leaks, brown paint,
// popping rivets, burst, wreck), the firehouse, a ship at the quay and the flood: a radial molasses surface rebuilt
// every frame from story.ts floodH(). update(id, f, camera) poses everything for shot `id` at frame f.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, Ray, kitClone, buildBoston, house } from "./build";
import { ctex, rep, stoneHD, cobbleHD, cloudHD, waterNear, waterFar, planksHD, beamHD } from "./paint";
import { Pen, fxFlag48, fxSnow } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, ShotDef, camAt, V3, smooth, clamp01, TANK, TR, TH, QUAY, WATER_Y, EL_Y, FIREHOUSE, floodH, firehouseK, elBendK, POPS, lin,
} from "./story";

// ---------------- assets ----------------
const KENNEY = ["lantern", "cart", "stall-bench", "plant_bush", "hedge"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

// ---------------- textures ----------------
const GOO = "#5a260b";
/** riveted steel plates: 7 courses, staggered vertical seams, rivet rows on every seam (dense = the rebuilt standard) */
const plateTex = (key: string, base: string, seam: string, dense = false) => ctex(key, 2048, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 2048, 1024);
  const rows = 7, rh = 1024 / rows;
  for (let i = 0; i < rows; i++) {
    g.fillStyle = `rgba(255,255,255,${0.03 + 0.04 * r()})`; g.fillRect(0, i * rh, 2048, rh * 0.5);
    g.fillStyle = seam; g.fillRect(0, i * rh - 3, 2048, 6);
    const off = (i % 2) * 128;
    for (let x = off; x < 2048; x += 256) g.fillRect(x - 3, i * rh, 6, rh);
    const dot = (x: number, y: number) => { g.fillStyle = seam; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2, 0, 7); g.fill(); };
    for (let x = 6; x < 2048; x += dense ? 12 : 26) { dot(x, i * rh + 12); if (dense) dot(x + 6, i * rh + 26); }
    for (let x = off; x < 2048 + 256; x += 256) for (let y = i * rh + 20; y < (i + 1) * rh - 10; y += dense ? 12 : 24) dot(x - 14, y);
  }
});
/** leak streaks running down from the seams (alpha cut-out decal around the tank) */
const leakTex = () => ctex("leaks", 2048, 1024, (g, r) => {
  g.clearRect(0, 0, 2048, 1024);
  for (let i = 0; i < 46; i++) {
    const x = r() * 2048, y0 = Math.floor(r() * 6) * (1024 / 7) + 8, len = 60 + r() * 380, w = 7 + r() * 12;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, "#2a1004"); gr.addColorStop(0.7, "#45200a"); gr.addColorStop(1, "#5a2c0e");
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x - w / 2, y0); g.bezierCurveTo(x - w * 0.6, y0 + len * 0.5, x - w * 0.3, y0 + len * 0.9, x, y0 + len);
    g.bezierCurveTo(x + w * 0.4, y0 + len * 0.9, x + w * 0.6, y0 + len * 0.5, x + w / 2, y0); g.fill();
    g.beginPath(); g.arc(x, y0 + len, w * 0.7, 0, 7); g.fill();
    g.fillStyle = "rgba(200,140,90,0.45)"; g.fillRect(x - w * 0.25, y0 + 6, 2, len * 0.6);
  }
});
const gooTex = () => ctex("gooSwirl", 1024, 1024, (g, r) => {
  g.fillStyle = "#331205"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) { // soft lighter pools and darker eddies (tileable enough at this scale)
    const x = r() * 1024, y = r() * 1024, rad = 40 + r() * 140, lite = i % 3 !== 0;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, lite ? "rgba(110,50,16,0.45)" : "rgba(26,8,2,0.4)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 14; i++) { // a few glossy glints
    const x = r() * 1024, y = r() * 1024;
    g.strokeStyle = "rgba(190,120,64,0.35)"; g.lineWidth = 3 + r() * 4; g.beginPath(); g.ellipse(x, y, 30 + r() * 50, 6 + r() * 8, r() * 3, 0, 4); g.stroke();
  }
});
const trainTex = () => ctex("trainCar", 512, 128, (g) => {
  g.fillStyle = "#3f6b4f"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#e8d9a8"; for (let x = 18; x < 500; x += 44) g.fillRect(x, 26, 30, 38);
  g.fillStyle = "#2a4a36"; g.fillRect(0, 84, 512, 10); g.fillRect(0, 0, 512, 8);
});
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const smokeTex = () => ctex("smoke", 256, 256, (g) => {
  const p = new Pen(g);
  for (const [x, y, r, c] of [[90, 150, 60, "#8f8d96"], [150, 120, 70, "#a3a1aa"], [170, 165, 55, "#8f8d96"], [120, 100, 50, "#b4b2ba"]] as const) p.ell(x, y, r, r * 0.85, c, 0);
});

/** every lens position of the film looking at its subject (houses in the way are left out by build.ts) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};

// flood grid
const NR = 168, NA = 150, RMAX = 135;
const ringR = (k: number) => RMAX * (k / NR) ** 1.08;
const NP = 16; // tank panels
/** per-panel burst pose: [delay s, fall time s, final tip angle, slide m, spin] */
const PANEL = Array.from({ length: NP }, (_, i) => {
  const h = (k: number) => { const v = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return v - Math.floor(v); };
  const th = ((i + 0.5) / NP) * Math.PI * 2, street = Math.max(0, Math.cos(th));
  return { th, d: 0.05 * h(1), T: 0.5 + 0.6 * h(2), tip: 1.35 + 0.2 * h(3) + 0.25 * street, slide: 2 + 9 * street * h(4) + 2 * h(5), spin: (h(6) - 0.5) * 0.9 * street };
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private panels: { g: THREE.Group; m: THREE.Mesh }[] = [];
  private tankMats: Record<string, THREE.Material> = {};
  private roof = new THREE.Group(); private leaks: THREE.Mesh; private paint: THREE.Mesh; private paintKey = "";
  private inner: THREE.Mesh; private pour: THREE.Mesh; private ladders = new THREE.Group(); private base: THREE.Mesh;
  private elBend = new THREE.Group(); private elL = new THREE.Group(); private elR = new THREE.Group();
  private train = new THREE.Group();
  private fireGrp = new THREE.Group(); private flags: THREE.Mesh[] = [];
  private props = new THREE.Group(); // investigation / inspection set pieces (shots 15-16)
  private flood: THREE.Mesh; private floodGeo: THREE.BufferGeometry; private floodMat: THREE.MeshPhongMaterial; private gooMap: THREE.Texture;
  private smoke: { m: THREE.Mesh; mat: THREE.MeshLambertMaterial; top: V3; k: number }[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    // ---- sky + light (template) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: street, sidewalks, tank yard, quay wall, far shore ----
    const b = new Batch();
    const cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    const pave = lam("paveHD", () => ({ map: rep(stoneHD("paveHD", ["#bdb5a8", "#b3ab9e", "#c6beb1", "#aba396"], "#8f877a"), 1, 1) }));
    const walk = lam("walkHD", () => ({ map: stoneHD("walkHD", ["#cfc6b8", "#c6bdae", "#d7cfc2", "#bdb4a5"], "#9d9486") }));
    const quayM = lam("quayHD", () => ({ map: stoneHD("quayHD", ["#a89f92", "#9e9588", "#b2a99c", "#958c80"], "#7a7266") }));
    const farM = lam("farLand", () => ({ color: "#a9a58a" }));
    b.add(quadUp(-500, 500, QUAY, 400, 125, 110.5, 0), cobble);
    b.add(quadUp(-500, 500, 7.2, 9.6, 250, 1.2, 0.012), walk);
    b.add(quadUp(-500, 500, -9.6, -7.2, 250, 1.2, 0.012), walk);
    b.add(quadUp(-30, 30, QUAY, -9.6, 12, 6.5, 0.01), pave);
    const qw = new THREE.BufferGeometry();
    qw.setAttribute("position", new THREE.Float32BufferAttribute([-500, WATER_Y - 2, QUAY, 500, WATER_Y - 2, QUAY, 500, 0, QUAY, -500, WATER_Y - 2, QUAY, 500, 0, QUAY, -500, 0, QUAY], 3));
    qw.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 0, -1]).flat(), 3));
    qw.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 250, 0, 250, 1, 0, 0, 250, 1, 0, 1], 2));
    b.add(qw, quayM);
    b.add(boxGeo(V(-500, -0.05, QUAY - 0.25), V(500, 0.22, QUAY + 0.6), 2), quayM);
    b.add(quadUp(-700, 700, -900, -390, 10, 10, 1.4), farM);
    b.add(boxGeo(V(-700, WATER_Y - 2, -392), V(700, 1.4, -390), 2), quayM);
    // ---- elevated railway (Atlantic Avenue El): columns, cross heads, plate girders, deck, rails ----
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3e4d47", specular: "#7a8a84", shininess: 40 }), 0.15);
    const deckM = lam("elDeck", () => ({ map: rep(beamHD(), 6, 1) }));
    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#8c9198", specular: "#c0c0c0", shininess: 60 }), 0.15);
    const elSeg = (bb: Batch, x0: number, x1: number, cols: boolean) => {
      for (const zz of [-2.4, 2.4]) bb.add(boxGeo(V(x0, EL_Y - 0.9, zz - 0.18), V(x1, EL_Y, zz + 0.18), 2), iron);
      bb.add(boxGeo(V(x0, EL_Y, -3.0), V(x1, EL_Y + 0.16, 3.0), 2), deckM);
      for (const zz of [-1.92, -0.48, 0.48, 1.92]) bb.add(boxGeo(V(x0, EL_Y + 0.16, zz - 0.05), V(x1, EL_Y + 0.3, zz + 0.05)), steel);
      for (const zz of [-3.0, 3.0]) bb.add(boxGeo(V(x0, EL_Y + 0.16, zz - 0.04), V(x1, EL_Y + 0.9, zz + 0.04)), iron);
      if (cols) for (let x = Math.ceil(x0 / 10) * 10; x <= x1; x += 10) {
        for (const zz of [-3.3, 3.3]) bb.add(boxGeo(V(x - 0.25, 0, zz - 0.25), V(x + 0.25, EL_Y - 0.9, zz + 0.25), 2), iron);
        bb.add(boxGeo(V(x - 0.3, EL_Y - 1.5, -3.6), V(x + 0.3, EL_Y - 0.9, 3.6), 2), iron);
        for (const s of [-1, 1]) bb.add(beamBetween(V(x, EL_Y - 3.2, s * 3.3), V(x, EL_Y - 1.4, s * 1.6), 0.18), iron);
      }
    };
    elSeg(b, -400, -15, true); elSeg(b, 15, 400, true);
    for (const [g, x0, x1] of [[this.elL, -15, 0], [this.elR, 0, 15]] as const) {
      const bb = new Batch(); elSeg(bb, x0, x1, false); bb.build(g);
      this.elBend.add(g);
    }
    { const bb = new Batch(); for (const x of [-10, 0, 10]) for (const zz of [-3.3, 3.3]) bb.add(boxGeo(V(x - 0.25, 0, zz - 0.25), V(x + 0.25, EL_Y - 0.9, zz + 0.25), 2), iron);
      for (const x of [-10, 0, 10]) bb.add(boxGeo(V(x - 0.3, EL_Y - 1.5, -3.6), V(x + 0.3, EL_Y - 0.9, 3.6), 2), iron); bb.build(this.elBend); }
    R.add(this.elBend);
    // train: three cars
    const carM = lam("trainCar", () => ({ map: trainTex() })), carRoof = lam("carRoof", () => ({ color: "#4a4448" }));
    for (let i = 0; i < 3; i++) {
      const bb = new Batch(), x = -i * 13.6;
      bb.add(boxGeo(V(x - 6.4, 0.25, -1.35), V(x + 6.4, 3.2, 1.35)), carM);
      bb.add(boxGeo(V(x - 6.5, 3.2, -1.45), V(x + 6.5, 3.5, 1.45)), carRoof);
      bb.add(boxGeo(V(x - 5.5, 0, -1.0), V(x + 5.5, 0.3, 1.0)), iron);
      bb.build(this.train);
    }
    this.train.visible = false; R.add(this.train);
    // ---- ship at the quay ----
    const hull = twoTone(new THREE.MeshPhongMaterial({ color: "#26252b", specular: "#555", shininess: 20 }), 0.12);
    const red = lam("shipRed", () => ({ color: "#9a3a32" })), white = lam("shipWhite", () => ({ color: "#ece6d8" })), ochre = lam("funnel", () => ({ color: "#c9923a" }));
    const sx = -6, sz = -54;
    b.add(boxGeo(V(sx - 26, WATER_Y - 0.4, sz - 5), V(sx + 26, WATER_Y + 0.4, sz + 5)), red);
    b.add(boxGeo(V(sx - 26, WATER_Y + 0.4, sz - 5), V(sx + 26, WATER_Y + 5.2, sz + 5), 2), hull);
    const bow = new THREE.BufferGeometry();
    const bx = sx + 26, by0 = WATER_Y - 0.4, by1 = WATER_Y + 5.6;
    bow.setAttribute("position", new THREE.Float32BufferAttribute([bx, by0, sz - 5, bx + 9, by1, sz, bx, by1, sz - 5, bx, by0, sz + 5, bx, by1, sz + 5, bx + 9, by1, sz, bx, by1, sz - 5, bx + 9, by1, sz, bx, by1, sz + 5], 3));
    bow.computeVertexNormals(); b.add(bow, hull);
    b.add(boxGeo(V(sx - 6, WATER_Y + 5.2, sz - 3.5), V(sx + 8, WATER_Y + 8.6, sz + 3.5), 2), white);
    b.add(boxGeo(V(sx - 3, WATER_Y + 8.6, sz - 2.5), V(sx + 5, WATER_Y + 10.6, sz + 2.5), 2), white);
    b.add(new THREE.CylinderGeometry(1.2, 1.3, 6, 16), ochre, new THREE.Matrix4().makeTranslation(sx + 1, WATER_Y + 13, sz));
    b.add(new THREE.CylinderGeometry(1.25, 1.25, 1.2, 16), hull, new THREE.Matrix4().makeTranslation(sx + 1, WATER_Y + 16.4, sz));
    for (const mx of [sx - 17, sx + 18]) b.add(new THREE.CylinderGeometry(0.18, 0.22, 16, 8), steel, new THREE.Matrix4().makeTranslation(mx, WATER_Y + 13, sz));
    // pipe from the ship over the quay into the tank (molasses unloaded straight into it)
    const pipeM = twoTone(new THREE.MeshPhongMaterial({ color: "#5a5d63", specular: "#999", shininess: 40 }), 0.15);
    b.add(beamBetween(V(sx + 4, WATER_Y + 5.4, sz + 4.6), V(2, 1.2, QUAY + 0.2), 0.5), pipeM);
    b.add(beamBetween(V(2, 1.2, QUAY + 0.2), V(2, 1.2, TANK[2] - TR - 0.6), 0.5), pipeM);
    b.add(beamBetween(V(2, 1.2, TANK[2] - TR - 0.6), V(2, TH + 0.8, TANK[2] - TR - 0.6), 0.5), pipeM);
    b.add(beamBetween(V(2, TH + 0.8, TANK[2] - TR - 0.6), V(2, TH + 0.8, TANK[2] - TR + 2.2), 0.5), pipeM);
    b.build(R);
    // US flag (48 stars) on the ship's stern staff and on the firehouse
    const flagM = lam("flag48", () => ({ map: ctex("flag48", 390, 205, (g) => fxFlag48(new Pen(g))), side: THREE.DoubleSide }));
    for (const [x, y, z] of [[sx - 25.5, WATER_Y + 9.5, sz], [FIREHOUSE[0] + 3.5, 13.2, FIREHOUSE[2] + 3]] as const) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), steel); pole.position.set(x, y - 2, z);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.05, 12, 1), flagM); f.position.set(x, y - 0.6, z); f.castShadow = true;
      if (z === sz) R.add(pole, f); else this.fireGrp.add(pole.translateX(-FIREHOUSE[0]).translateZ(-FIREHOUSE[2]), f.translateX(-FIREHOUSE[0]).translateZ(-FIREHOUSE[2]));
      this.flags.push(f);
    }
    // ---- town ----
    buildBoston(R, kit, sightLines());
    { const bb = new Batch(); house(bb, 0, 0, 0, 10, 12, 9, 2); bb.build(this.fireGrp); this.fireGrp.position.set(...FIREHOUSE); R.add(this.fireGrp); }
    // ---- water ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "harbour1";
    const wm = new THREE.Mesh(quadUp(-900, 900, -900, QUAY, 1, 1, WATER_Y), waterM);
    wm.receiveShadow = true; R.add(wm);

    // ---- the tank: 16 riveted panels hinged at their foot (so they can tip outward), roof, leaks, paint, ladders ----
    this.tankMats.grey = lam("tankGrey", () => ({ map: rep(plateTex("plateGrey", "#a5a097", "#6a655d"), 2, 1) }));
    this.tankMats.brown = lam("tankBrown", () => ({ map: rep(plateTex("plateBrown", "#7a4a2c", "#4a2a18"), 2, 1) }));
    for (const m of Object.values(this.tankMats)) (m as THREE.MeshLambertMaterial).side = THREE.DoubleSide;
    for (let i = 0; i < NP; i++) {
      const th0 = (i / NP) * Math.PI * 2, d = (Math.PI * 2) / NP, mid = th0 + d / 2;
      const geo = new THREE.CylinderGeometry(TR, TR, TH, 8, 1, true, th0, d).translate(0, TH / 2, 0);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / NP);
      const m = new THREE.Mesh(geo, this.tankMats.grey); m.castShadow = true; m.receiveShadow = true;
      const g = new THREE.Group(), bp = V(TR * Math.sin(mid), 0, TR * Math.cos(mid));
      g.position.set(TANK[0] + bp.x, 0, TANK[2] + bp.z); m.position.set(-bp.x, 0, -bp.z);
      g.add(m); R.add(g); this.panels.push({ g, m });
    }
    const roofG = new THREE.ConeGeometry(TR + 0.3, 2.2, 48, 1, true);
    const roofM = this.tankMats.grey;
    const rm = new THREE.Mesh(roofG, roofM); rm.position.y = TH + 1.1; rm.castShadow = true; this.roof.add(rm);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(TR - 0.2, 0.05, 6, 64), steel); rail.rotation.x = Math.PI / 2; rail.position.y = TH + 1.0; this.roof.add(rail);
    this.roof.position.set(TANK[0], 0, TANK[2]); R.add(this.roof);
    this.base = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.5, TR + 0.7, 0.35, 64), lam("tankBase", () => ({ map: stoneHD("copeHD") })));
    this.base.position.set(TANK[0], 0.17, TANK[2]); this.base.receiveShadow = true; R.add(this.base);
    const leakM = new THREE.MeshLambertMaterial({ map: rep(leakTex(), 2, 1), alphaTest: 0.5, side: THREE.DoubleSide });
    this.leaks = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.03, TR + 0.03, TH, 96, 1, true).translate(0, TH / 2, 0), twoTone(leakM, 0.15));
    this.leaks.position.set(TANK[0], 0, TANK[2]); R.add(this.leaks);
    this.paint = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.06, TR + 0.06, TH, PSEG, 1, true, P0, Math.PI * 2).translate(0, TH / 2, 0), this.tankMats.brown);
    this.paint.position.set(TANK[0], 0, TANK[2]); this.paint.frustumCulled = false; this.paint.castShadow = true; this.paint.receiveShadow = true; R.add(this.paint);
    // molasses inside (shot 4: roof off) and the stream from the inlet pipe
    this.gooMap = rep(gooTex(), 3, 3);
    this.floodMat = twoTone(new THREE.MeshPhongMaterial({ color: "#ffffff", map: this.gooMap, specular: "#b88050", shininess: 70 }), 0.15) as THREE.MeshPhongMaterial;
    this.inner = new THREE.Mesh(new THREE.CircleGeometry(TR - 0.05, 64).rotateX(-Math.PI / 2), this.floodMat);
    this.inner.position.set(TANK[0], 11.6, TANK[2]); this.inner.receiveShadow = true; R.add(this.inner);
    this.pour = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 3.6, 16, 6), this.floodMat);
    this.pour.position.set(2, 13.4, TANK[2] - TR + 2.2); R.add(this.pour);
    // painters' ladders (shot 7): three ladders leaning on the wall
    const wood = lam("ladderWood", () => ({ map: beamHD() }));
    for (const a of [0.15, 0.62, 1.1]) {
      const bb = new Batch(), L = 9.5;
      for (const s of [-0.28, 0.28]) bb.add(boxGeo(V(s - 0.05, 0, -0.05), V(s + 0.05, L, 0.05)), wood);
      for (let y = 0.4; y < L; y += 0.42) bb.add(boxGeo(V(-0.28, y, -0.03), V(0.28, y + 0.06, 0.03)), wood);
      const g = new THREE.Group(); bb.build(g);
      g.position.set(TANK[0] + (TR + 2.3) * Math.sin(a), 0, TANK[2] + (TR + 2.3) * Math.cos(a));
      g.rotation.set(0, a, 0); g.rotateX(-0.24);
      this.ladders.add(g);
    }
    R.add(this.ladders);
    // ---- set pieces: torn thin plate, chalkboard, inspection bench with a thick plate ----
    const torn = new THREE.Shape([[-1.3, 0], [1.3, 0], [1.3, 1.2], [0.9, 1.55], [0.5, 1.3], [0.1, 1.75], [-0.4, 1.4], [-0.8, 1.68], [-1.3, 1.3]].map(([x, y]) => new THREE.Vector2(x, y)));
    const tornG = new THREE.ExtrudeGeometry(torn, { depth: 0.04, bevelEnabled: false });
    const tornM = new THREE.Mesh(tornG, this.tankMats.brown); tornM.position.set(PLATEX, 0.02, PLATEZ); tornM.rotation.set(-1.25, 0.5, 0.1); tornM.castShadow = true;
    const bbp = new Batch();
    for (const [x, z] of [[-0.7, -0.15], [0.7, -0.15]]) for (const s of [-1, 1]) bbp.add(beamBetween(V(15.6 + x, 2.1, -27.75 + z), V(15.6 + x + s * 0.12, 0, -27.75 + z - 0.35), 0.07), wood);
    bbp.add(boxGeo(V(15.6 - 0.86, 1.15, -27.75), V(15.6 + 0.86, 2.36, -27.68)), wood);
    // bench: two sawhorses, a thick riveted plate, a small table for the blueprint
    for (const dx of [-0.8, 0.8]) for (const s of [-1, 1]) bbp.add(beamBetween(V(40 + dx, 0.82, -34), V(40 + dx, 0, -34 + s * 0.4), 0.07), wood);
    bbp.add(boxGeo(V(39.0, 0.82, -34.5), V(41.0, 1.0, -33.5)), lam("thickPlate", () => ({ map: rep(plateTex("plateNew", "#8a9098", "#555b63", true), 0.5, 0.2) })));
    bbp.add(boxGeo(V(41.4, 0.85, -34.5), V(42.6, 0.92, -33.5)), wood);
    for (const [x, z] of [[41.5, -34.4], [42.5, -34.4], [41.5, -33.6], [42.5, -33.6]]) bbp.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, 0.85, z + 0.04)), wood);
    bbp.build(this.props); this.props.add(tornM); R.add(this.props);
    // ---- snow patches (flat, unlit, no ink) ----
    const snowR = (k: number) => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 46; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: ctex("snow" + (i % 4), 400, 260, (g) => fxSnow(new Pen(g), i % 4)), alphaTest: 0.5, color: 0xd8dde6 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat);
      const side = i % 3, x = (snowR(i) - 0.5) * 240, z = side === 0 ? 8.6 + snowR(i + 50) * 0.8 : side === 1 ? -8.6 - snowR(i + 50) * 0.8 : QUAY + 1.5 + snowR(i + 70) * 3;
      const w = 1.6 + snowR(i + 9) * 2.8; m.scale.set(w, 1, w * 0.62); m.position.set(x, 0.03, z); m.rotation.y = snowR(i + 3) * 6;
      m.layers.set(NOINK); R.add(m);
    }
    // chimney smoke over the North End (winter)
    const smokeT = smokeTex();
    for (const [top, n] of [[[-40, 17, 40], 6], [[52, 19, 56], 6], [[-1, 21, -50], 5]] as const)
      for (let k = 0; k < n; k++) {
        const mat = new THREE.MeshLambertMaterial({ map: smokeT, transparent: true, depthWrite: false });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        m.layers.set(NOINK);
        this.smoke.push({ m, mat, top: top as unknown as V3, k: k / n }); R.add(m);
      }
    // ---- the flood: polar grid around the tank, heights from story.floodH ----
    this.floodGeo = new THREE.BufferGeometry();
    const pos = new Float32Array((NR + 1) * NA * 3), uvs = new Float32Array((NR + 1) * NA * 2), idx: number[] = [];
    for (let k = 0; k <= NR; k++) for (let j = 0; j < NA; j++) { const i = k * NA + j; uvs[i * 2] = (j / NA) * 18; uvs[i * 2 + 1] = ringR(k) / 6; }
    for (let k = 0; k < NR; k++) for (let j = 0; j < NA; j++) {
      const a = k * NA + j, b2 = k * NA + ((j + 1) % NA), c = (k + 1) * NA + j, d = (k + 1) * NA + ((j + 1) % NA);
      idx.push(a, c, b2, b2, c, d);
    }
    this.floodGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.floodGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.floodGeo.setIndex(idx);
    this.flood = new THREE.Mesh(this.floodGeo, this.floodMat);
    this.flood.receiveShadow = true; this.flood.frustumCulled = false; this.flood.visible = false;
    R.add(this.flood);
  }

  /** camera-relative sun, frozen per shot */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    if (s.sunDir) { v = new THREE.Vector3(...s.sunDir).normalize(); this.sunCache.set(id, v); return v; }
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], sb = s.sb(t), L = LIGHTS[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig (template) ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 110);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    // ---- story state ----
    this.poseTank(id, t, sb, s);
    const bend = elBendK(id, sb);
    this.elL.position.set(-15, EL_Y, 0); this.elL.children.forEach((ch) => ch.position.set(15, -EL_Y, 0));
    this.elR.position.set(15, EL_Y, 0); this.elR.children.forEach((ch) => ch.position.set(-15, -EL_Y, 0));
    this.elL.rotation.set(0.05 * bend, 0, -0.085 * bend); this.elR.rotation.set(0.05 * bend, 0, 0.085 * bend);
    this.train.visible = !!s.train;
    if (s.train) { const tx = id === 3 ? -70 + (t - 9) * 9 : -60 + (t - 27.5) * 8.5; this.train.position.set(tx, EL_Y + 0.3, 1.2); }
    const fk = firehouseK(id, sb), push = V(-0.97, 0, 0.23);
    this.fireGrp.position.set(FIREHOUSE[0] + push.x * 2.6 * fk, -0.6 * fk, FIREHOUSE[2] + push.z * 2.6 * fk);
    this.fireGrp.quaternion.setFromAxisAngle(V(0.23, 0, 0.97), -0.16 * fk);
    this.props.visible = id === 15 || id === 16;
    for (const fl of this.flags) {
      const p = fl.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const u = (i % 13) / 12, y = i < 13 ? 0.52 : -0.52;
        p.setXYZ(i, -u * 2.0, y + 0.05 * u * Math.sin(t * 4 - u * 3), 0.22 * u * Math.sin(t * 5.2 - u * 5 + fl.position.x));
      }
      p.needsUpdate = true;
    }
    for (const sm of this.smoke) {
      const u = (t * 0.09 + sm.k) % 1, sz = 2.5 + u * 8;
      sm.m.position.set(sm.top[0] + u * 14, sm.top[1] + u * 12 + u * u * 4, sm.top[2] - u * 3);
      sm.m.scale.set(sz, sz, 1); sm.m.quaternion.copy(cam.quaternion);
      sm.mat.opacity = 0.75 * (1 - u) ** 1.2;
    }
    this.poseFlood(id, t, sb, s);
    // ---- cast + effects (template loop) ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) ef.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }

  private poseTank(id: number, t: number, sb: number, s: ShotDef) {
    const st = s.tank, brown = st === "brown" || st === "pop" || st === "burst" || st === "wreck";
    for (const p of this.panels) p.m.material = brown ? this.tankMats.brown : this.tankMats.grey;
    (this.roof.children[0] as THREE.Mesh).material = brown ? this.tankMats.brown : this.tankMats.grey;
    this.leaks.visible = st === "grey" || st === "leak" || st === "paint";
    this.ladders.visible = st === "paint";
    this.inner.visible = this.pour.visible = !!s.roofOff;
    this.roof.visible = !s.roofOff;
    if (s.roofOff) { this.pour.scale.set(1 + 0.08 * Math.sin(t * 11), 1, 1 + 0.08 * Math.cos(t * 9)); this.gooMap.offset.set(t * 0.03, -t * 0.05); }
    // paint overlay: covered arc grows (shot 7); the painters stand at its front
    this.paint.visible = st === "paint";
    if (st === "paint") {
      const [a0, a1] = paintArc(id, t), d = (Math.PI * 2) / PSEG;
      const i0 = Math.max(0, Math.floor((a0 - P0) / d)), i1 = Math.min(PSEG, Math.ceil((a1 - P0) / d));
      this.paint.geometry.setDrawRange(i0 * 6, Math.max(0, i1 - i0) * 6);
    }
    // rivets popping: the wall shivers; burst: panels tip outward and slide; wreck: lying on the ground
    const shiver = st === "pop" ? 0.025 * Math.max(0, 1 + sb / 1.2) * Math.sin(t * 90) : 0;
    const q = new THREE.Quaternion(), axis = V(0, 0, 0);
    this.panels.forEach((p, i) => {
      const P = PANEL[i];
      let k = 0;
      if (st === "burst") k = sb <= 0 ? 0 : smooth((sb - P.d) / P.T);
      if (st === "wreck") k = 1;
      const tip = P.tip * k, slide = P.slide * easeOutQ(k);
      axis.set(Math.cos(P.th), 0, -Math.sin(P.th));
      q.setFromAxisAngle(axis, tip);
      p.g.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), P.spin * k));
      p.g.position.set(TANK[0] + (TR + slide) * Math.sin(P.th) + shiver * Math.sin(P.th), 0, TANK[2] + (TR + slide) * Math.cos(P.th) + shiver * Math.cos(P.th));
    });
    const rk = st === "wreck" ? 1 : st === "burst" ? smooth(sb / 0.9) : 0;
    this.roof.position.set(TANK[0] - 3 * rk, -(TH - 1.2) * rk, TANK[2] - 2 * rk);
    this.roof.rotation.set(0.22 * rk, 0, 0.1 * rk);
  }

  private poseFlood(id: number, t: number, sb: number, s: ShotDef) {
    const on = !!s.flood && sb > 0;
    this.flood.visible = on;
    if (!on) return;
    const pos = this.floodGeo.attributes.position.array as Float32Array;
    const cold = s.light === "golden";
    const wob = cold ? 0.01 : 0.06;
    for (let k = 0; k <= NR; k++) {
      const r = ringR(k);
      for (let j = 0; j < NA; j++) {
        const th = (j / NA) * Math.PI * 2, x = TANK[0] + r * Math.sin(th), z = TANK[2] + r * Math.cos(th);
        let h = floodH(x, z, sb);
        if (h > 0.04) h += wob * Math.sin(x * 0.7 + t * 2.3) * Math.cos(z * 0.6 - t * 1.9) * Math.min(1, h);
        let y = h > 0.04 ? Math.max(h, 0.07) : -0.6;
        if (z < QUAY - 0.3) y = h > 0.04 ? WATER_Y + 0.06 + Math.min(0.25, h * 0.2) : WATER_Y - 3;
        const i = (k * NA + j) * 3;
        pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
      }
    }
    this.floodGeo.attributes.position.needsUpdate = true;
    this.floodGeo.computeVertexNormals();
    this.floodGeo.computeBoundingSphere();
    this.floodMat.shininess = cold ? 18 : 55;
    this.floodMat.color.setScalar(cold ? 2.3 : 1.0);
    this.floodMat.specular.set(cold ? "#6a4430" : "#b88050");
    this.gooMap.offset.set(0, -(cold ? 0.02 : 0.25) * Math.min(sb, 40) - (cold ? 0.004 : 0.03) * t);
  }
}

const PSEG = 1536, P0 = -4.9; // paint overlay: full ring from -4.9 rad, drawn partly
const easeOutQ = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const PLATEX = 20.5, PLATEZ = -30.2;
/** painted arc [a0, a1] of the tank wall in shot 7 (radians, 0 = toward the street): sweeps across the wide view,
 *  then creeps over the leaky seam under the close painter */
export const paintArc = (id: number, t: number): [number, number] => {
  const f = t * FPS;
  if (f < 742) { const a1 = lin([[680, -0.15], [742, 1.35]], f); return [a1 - 4.2, a1]; }
  const a1 = lin([[742, -0.66], [825, -0.5]], f);
  return [a1 - 4.6, a1];
};
const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};
const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.2 * wTime, 0.1 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
/** horizontal quad facing up at height dy covering x0..x1, z0..z1 */
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
export { POPS };
