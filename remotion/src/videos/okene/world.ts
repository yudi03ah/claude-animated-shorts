// The Okene short as one three.js scene: storm sea (swell heightfield, rogue wave) with its underside, the seabed at
// 30 m, the tug Jascon-4 (modular walls: the near side lifts off for the cutaway, inside: decks, flooded volume and
// the glowing air pocket), the dive support vessel with its decompression chamber, and the flooded corridor + the
// upside-down cabin with its 1 m air pocket. Underwater look (fog, light) switches with the camera depth.
// update(id, f, camera) poses everything for shot `id` at frame f.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, rep, stoneHD, cloudHD, waterNear, waterFar, planksHD, beamHD } from "./paint";
import { Pen } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, ShotDef, camAt, V3, swell, shipPose, SEABED, ROOM, WL, DSV, clamp01 } from "./story";

export const loadKit = () => Promise.resolve({} as Kit); // no Kenney props in this short

// ---------------- textures (saved for later stories: steel panels, portholes, sand, rays) ----------------
export const panelTex = (key: string, base: string, seam: string, rivet = 22) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 256) for (let x = (y / 256) % 2 ? 128 : 0; x < 1024 + 256; x += 256) {
    g.fillStyle = `rgba(255,255,255,${0.02 + 0.05 * r()})`; g.fillRect(x - 256, y, 256, 128);
    g.fillStyle = seam; g.fillRect(x - 3, y, 6, 256);
    for (let yy = y + 14; yy < y + 256; yy += rivet) { g.beginPath(); g.arc(x - 12, yy, 4, 0, 7); g.fill(); }
  }
  g.fillStyle = seam; for (let y = 0; y < 1024; y += 256) g.fillRect(0, y - 3, 1024, 6);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,60,40,${0.1 + 0.15 * r()})`; const x = r() * 1024, y = r() * 1024; g.fillRect(x, y, 6 + r() * 10, 30 + r() * 120); } // rust runs
});
const houseTex = () => ctex("dsvHouse", 1024, 512, (g) => {
  g.fillStyle = "#eeeae2"; g.fillRect(0, 0, 1024, 512);
  for (let x = 60; x < 1024; x += 120) { g.fillStyle = "#26323e"; g.beginPath(); g.arc(x, 200, 30, 0, 7); g.fill(); g.strokeStyle = "#8a9098"; g.lineWidth = 8; g.stroke(); }
  g.fillStyle = "#c8c2b6"; g.fillRect(0, 480, 1024, 32);
});
const bridgeTex = () => ctex("bridgeWin", 1024, 256, (g) => {
  g.fillStyle = "#eeeae2"; g.fillRect(0, 0, 1024, 256);
  for (let x = 20; x < 1000; x += 165) { g.fillStyle = "#1f2b36"; g.fillRect(x, 60, 140, 120); g.fillStyle = "rgba(160,200,220,0.35)"; g.fillRect(x + 10, 70, 40, 100); }
});
const sandTex = () => ctex("seabedSand", 1024, 1024, (g, r) => {
  g.fillStyle = "#b8a98a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,104,80,0.35)" : "rgba(230,220,196,0.35)"; g.beginPath(); g.arc(r() * 1024, r() * 1024, 1 + r() * 4, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(150,132,104,0.35)"; g.lineWidth = 5; g.beginPath(); const y = r() * 1024; for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + 14 * Math.sin(x / 60 + i)); g.stroke(); }
});
const rayTex = () => ctex("godRay", 128, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(200,245,255,0.22)"); gr.addColorStop(1, "rgba(200,245,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
  const h = g.createLinearGradient(0, 0, 128, 0); h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(0.5, "rgba(0,0,0,0)"); h.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = h; g.fillRect(0, 0, 128, 512);
});
const beamTex = () => ctex("torchBeam", 64, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(255,250,220,0.3)"); gr.addColorStop(0.5, "rgba(220,240,235,0.1)"); gr.addColorStop(1, "rgba(160,230,240,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
});
const discTex = () => ctex("sunDisc", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

// ---------------- the tug (and, scaled, the dive support vessel) ----------------
type ShipMats = { hull: THREE.Material; bottom: THREE.Material; deck: THREE.Material; house: THREE.Material; bridge: THREE.Material; funnel: THREE.Material; iron: THREE.Material };
export const buildShip = (m: ShipMats, cutaway: boolean) => {
  const g = new THREE.Group(), near = new THREE.Group(), inside = new THREE.Group(), b = new Batch(), bn = new Batch();
  const th = 0.14;
  // hull: keel -3, deck 1.5, x -16..16, beam 9, bow taper from x 10
  b.add(boxGeo(V(-16, -3, -4.3), V(10, -2.8, 4.3)), m.bottom);
  b.add(boxGeo(V(-16, -3, -4.5), V(10, -1, -4.5 + th)), m.bottom); bn.add(boxGeo(V(-16, -3, 4.5 - th), V(10, -1, 4.5)), m.bottom);
  b.add(boxGeo(V(-16, -1, -4.5), V(10, 1.5, -4.5 + th), 2), m.hull); bn.add(boxGeo(V(-16, -1, 4.5 - th), V(10, 1.5, 4.5), 2), m.hull);
  b.add(boxGeo(V(-16.2, -3, -4.5), V(-16, 1.5, 4.5), 2), m.hull);
  for (const s of [-1, 1]) {
    const bow = new THREE.BoxGeometry(Math.hypot(6, 4.5), 4.5, th); bow.rotateY(s * Math.atan2(4.5, 6)); bow.translate(13, -0.75, s * 2.25);
    (s < 0 ? b : bn).add(bow, m.hull);
  }
  b.add(boxGeo(V(-16, 1.5, -4.5), V(10, 1.65, 4.5)), m.deck);
  const prow = new THREE.BufferGeometry(); prow.setAttribute("position", new THREE.Float32BufferAttribute([10, 1.65, -4.5, 16, 1.65, 0, 10, 1.65, 4.5], 3)); prow.computeVertexNormals(); b.add(prow, m.deck);
  // deckhouse + wheelhouse, funnel, mast, rails, towing bitts
  b.add(boxGeo(V(-6, 1.65, -3.5), V(8, 4.5, -3.5 + th)), m.house); bn.add(boxGeo(V(-6, 1.65, 3.5 - th), V(8, 4.5, 3.5)), m.house);
  b.add(boxGeo(V(-6, 1.65, -3.5), V(-6 + th, 4.5, 3.5)), m.house); b.add(boxGeo(V(8 - th, 1.65, -3.5), V(8, 4.5, 3.5)), m.house);
  b.add(boxGeo(V(-6.2, 4.5, -3.7), V(8.2, 4.7, 3.7)), m.deck);
  b.add(boxGeo(V(2, 4.7, -3), V(8, 7, -3 + th)), m.bridge); bn.add(boxGeo(V(2, 4.7, 3 - th), V(8, 7, 3)), m.bridge);
  b.add(boxGeo(V(8 - th, 4.7, -3), V(8, 7, 3)), m.bridge); b.add(boxGeo(V(2, 4.7, -3), V(2 + th, 7, 3)), m.bridge);
  b.add(boxGeo(V(1.8, 7, -3.3), V(8.4, 7.25, 3.3)), m.deck);
  b.add(boxGeo(V(-3.2, 4.7, -1), V(-1.2, 8.4, 1), 1), m.funnel); b.add(boxGeo(V(-3.25, 8.4, -1.05), V(-1.15, 9, 1.05)), m.iron);
  b.add(new THREE.CylinderGeometry(0.12, 0.14, 5, 8), m.iron, new THREE.Matrix4().makeTranslation(5, 9.7, 0));
  b.add(boxGeo(V(4.95, 11, -1.4), V(5.05, 11.1, 1.4)), m.iron);
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.03, 0.03, 26, 5).rotateZ(Math.PI / 2), m.iron, new THREE.Matrix4().makeTranslation(-3, 2.6, s * 4.4));
  for (const x of [-14, -11.5]) b.add(new THREE.CylinderGeometry(0.35, 0.4, 0.9, 12), m.iron, new THREE.Matrix4().makeTranslation(x, 2.1, 0));
  b.add(boxGeo(V(-15.8, 1.65, -3.8), V(-15.4, 4.2, -3.4)), m.iron); b.add(boxGeo(V(-15.8, 1.65, 3.4), V(-15.4, 4.2, 3.8)), m.iron); b.add(boxGeo(V(-15.8, 4.0, -3.8), V(-15.4, 4.3, 3.8)), m.iron);
  b.build(g); bn.build(near); g.add(near);
  if (cutaway) { // inside: engine-room deck, bulkheads, the flooded volume and the air pocket under the deckhouse floor
    const bi = new Batch();
    bi.add(boxGeo(V(-15.8, -1.2, -4.3), V(9.8, -1.05, 4.3)), m.deck);
    for (const x of [-6, 2]) bi.add(boxGeo(V(x, -2.8, -4.3), V(x + 0.12, 1.5, 4.3)), m.hull);
    bi.add(boxGeo(V(0.5, 1.65, -3.4), V(0.62, 4.5, 3.4)), m.house);
    bi.build(inside);
    const water = new THREE.Mesh(new THREE.BoxGeometry(23.6, 7.2, 8.4), new THREE.MeshBasicMaterial({ color: "#1d6f86", transparent: true, opacity: 0.32, depthWrite: false }));
    water.position.set(-3, 1.0, -0.1); water.layers.set(NOINK); inside.add(water);
    const pocket = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.8, 2.05), transparent: true, opacity: 0.7 }));
    pocket.scale.set(2.3, 0.55, 1.7); pocket.position.set(4.6, 1.95, 1.6); inside.add(pocket);
    g.add(inside);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, near, inside };
};
/** local position of the air pocket inside the tug (world: apply the ship's matrix) */
export const POCKET_LOCAL = new THREE.Vector3(4.6, 1.85, 1.6);

const SEA_N = 110, SEA_W = 260;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<string, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sea: THREE.Mesh; private seaUnder: THREE.Mesh; private seaGeo: THREE.BufferGeometry;
  private tug: ReturnType<typeof buildShip>; private dsv: ReturnType<typeof buildShip>;
  private room = new THREE.Group(); private cabinTop: THREE.Mesh; private cabinBot: THREE.Mesh;
  private rays: THREE.Mesh[] = []; private beams: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = {};
    for (const k of ["day", "golden", "storm", "deep", "dark"]) this.cloudMaps[k] = [0, 1, 2, 3].map((i) => cloudHD(i, LOOK[k].cloud));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60, w = 160 + (i % 4) * 40;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 90 + (i % 4) * 30, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    // ---- sea (moving heightfield, follows the camera) + its underside seen from below ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = { wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() }, wCrest: { value: new THREE.Color() },
      wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() }, wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 } };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL).replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), 0.55 + 0.45 * sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "sea1";
    this.seaGeo = new THREE.PlaneGeometry(SEA_W, SEA_W, SEA_N, SEA_N).rotateX(-Math.PI / 2);
    this.sea = new THREE.Mesh(this.seaGeo, waterM); this.sea.receiveShadow = true; this.sea.frustumCulled = false; R.add(this.sea);
    this.seaUnder = new THREE.Mesh(this.seaGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 1.15, 1.25), side: THREE.BackSide, fog: false }));
    this.seaUnder.frustumCulled = false; this.seaUnder.layers.set(NOINK); R.add(this.seaUnder);
    // ---- seabed, rocks ----
    const b = new Batch();
    const sand = lam("seabed", () => ({ map: rep(sandTex(), 30, 30) })), rock = lam("rock", () => ({ map: stoneHD("rockHD", ["#6f7a78", "#66706e", "#7a8582", "#5e6866"], "#4a5452") }));
    const bed = new THREE.PlaneGeometry(900, 900, 1, 1).rotateX(-Math.PI / 2); b.add(bed, sand, new THREE.Matrix4().makeTranslation(0, SEABED, 0));
    const rr = (k: number) => { const s = Math.sin(k * 91.3) * 43758.5; return s - Math.floor(s); };
    for (let i = 0; i < 60; i++) {
      const x = (rr(i) - 0.5) * 140, z = (rr(i + 7) - 0.5) * 140; if (Math.abs(x) < 18 && Math.abs(z) < 8) continue;
      const s = 0.6 + 2.4 * rr(i + 3) ** 2;
      b.add(new THREE.IcosahedronGeometry(1, 1), rock, new THREE.Matrix4().compose(V(x, SEABED - 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(i) * 3, rr(i + 1) * 3, 0)), V(s * 1.4, s * 0.7, s)));
    }
    // dive support vessel's decompression chamber (on its deck, placed with the ship below)
    b.build(R);
    // ---- the tug and the DSV ----
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3a3f48", specular: "#8a8a8a", shininess: 50 }), 0.15);
    const tugM: ShipMats = {
      hull: lam("tugHull", () => ({ map: rep(panelTex("tugHullP", "#2d4a6e", "#1d3048"), 6, 1) })), bottom: lam("tugBottom", () => ({ map: rep(panelTex("tugBotP", "#9a3a32", "#6a2620"), 6, 1) })),
      deck: lam("tugDeck", () => ({ map: rep(planksHD(), 4, 2) })), house: lam("tugHouse", () => ({ map: rep(houseTex(), 2, 1) })), bridge: lam("tugBridge", () => ({ map: rep(bridgeTex(), 1, 1) })),
      funnel: lam("tugFunnel", () => ({ color: "#e8662a" })), iron,
    };
    this.tug = buildShip(tugM, true); R.add(this.tug.g);
    const dsvM: ShipMats = { ...tugM, hull: lam("dsvHull", () => ({ map: rep(panelTex("dsvHullP", "#e9e4da", "#b8b2a6"), 6, 1) })), funnel: lam("dsvFunnel", () => ({ color: "#2f5f9a" })) };
    this.dsv = buildShip(dsvM, false); this.dsv.g.scale.setScalar(1.6); this.dsv.g.position.set(...DSV); this.dsv.inside.visible = false; R.add(this.dsv.g);
    const chamber = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.2, 24).rotateZ(Math.PI / 2), twoTone(new THREE.MeshPhongMaterial({ color: "#eeeae2", specular: "#ffffff", shininess: 40 }), 0.15));
    chamber.position.set(-11, 1.65 + 1.15, -2.2); chamber.castShadow = true; this.dsv.g.add(chamber);
    const port = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: "#ffe6a8" })); port.position.set(-11, 2.95, -1.09); this.dsv.g.add(port);
    // ---- the flooded corridor + the upside-down cabin (old floor = ceiling) ----
    const wallM = lam("cabinWall", () => ({ map: rep(panelTex("cabinWallP", "#7f8f88", "#4a5651", 18), 1, 1) }));
    const floorM = lam("cabinFloor", () => ({ map: rep(panelTex("cabinFloorP", "#5a5f62", "#2e3236", 14), 2, 2) }));
    const woodM = lam("cabinWood", () => ({ map: beamHD() })), matM = lam("mattress", () => ({ color: "#4a6a9a" })), pipeM = iron;
    const rb = new Batch(), [x0, y0] = [ROOM[0], ROOM[1]];
    rb.add(boxGeo(V(x0, y0 - 0.1, -0.8), V(x0 + 14, y0, 0.8)), wallM); // corridor bottom (old ceiling)
    rb.add(boxGeo(V(x0, y0 + 2.3, -0.8), V(x0 + 14, y0 + 2.4, 0.8)), floorM); // old floor, now overhead
    for (const s of [-1, 1]) rb.add(boxGeo(V(x0, y0, s * 0.8 - (s > 0 ? 0 : 0.1)), V(x0 + 14, y0 + 2.3, s * 0.8 + (s > 0 ? 0.1 : 0))), wallM);
    rb.add(boxGeo(V(x0 - 0.1, y0 - 0.1, -0.9), V(x0, y0 + 2.4, 0.9)), wallM); // corridor end closed: no sun inside
    for (let x = x0 + 1.5; x < x0 + 13; x += 3.2) for (const s of [-1, 1]) { rb.add(boxGeo(V(x, y0 + 0.4, s * 0.79 - 0.03), V(x + 0.85, y0 + 2.2, s * 0.79 + 0.03)), woodM); rb.add(boxGeo(V(x + 0.1, y0 + 0.75, s * 0.75 - 0.04), V(x + 0.2, y0 + 0.85, s * 0.75 + 0.04)), pipeM); }
    for (const z of [-0.55, 0.45]) rb.add(new THREE.CylinderGeometry(0.07, 0.07, 14, 8).rotateZ(Math.PI / 2), pipeM, new THREE.Matrix4().makeTranslation(x0 + 7, y0 + 0.18, z));
    const cx0 = x0 + 14, cx1 = x0 + 18.4, top = y0 + 3.6;
    rb.add(boxGeo(V(cx0, y0 - 0.1, -2), V(cx1, y0, 2)), wallM); rb.add(boxGeo(V(cx0, top, -2), V(cx1, top + 0.1, 2)), floorM);
    for (const s of [-1, 1]) rb.add(boxGeo(V(cx0, y0, s * 2 - (s > 0 ? 0 : 0.1)), V(cx1, top, s * 2 + (s > 0 ? 0.1 : 0))), wallM);
    rb.add(boxGeo(V(cx1, y0, -2), V(cx1 + 0.1, top, 2)), wallM);
    rb.add(boxGeo(V(cx0 - 0.1, y0 + 2.3, -2), V(cx0, top, 2)), wallM);
    for (const s of [-1, 1]) rb.add(boxGeo(V(cx0 - 0.1, y0, s * 0.8), V(cx0, y0 + 2.3, s * 2)), wallM);
    rb.add(boxGeo(V(cx1 - 1.0, top - 0.75, -1.9), V(cx1 - 0.05, top - 0.55, 0.2)), woodM); // upside-down bunk frame
    rb.add(boxGeo(V(cx1 - 0.95, top - 0.55, -1.85), V(cx1 - 0.1, top - 0.38, 0.15)), matM);
    for (const [x, z] of [[cx1 - 0.95, -1.85], [cx1 - 0.15, -1.85], [cx1 - 0.95, 0.15], [cx1 - 0.15, 0.15]]) rb.add(boxGeo(V(x, top - 0.55, z), V(x + 0.07, top, z + 0.07)), woodM);
    rb.add(boxGeo(V(cx0 + 0.3, top - 0.05 - 0.75, 1.2), V(cx0 + 1.5, top - 0.05, 1.9)), woodM); // desk, legs up
    rb.add(boxGeo(V(cx1 - 1.0, WL - 0.65, 0.0), V(cx1 - 0.05, WL - 0.05, 1.9)), woodM); // the ledge Harrison sat on
    rb.add(new THREE.CylinderGeometry(0.05, 0.05, 3.5, 8), pipeM, new THREE.Matrix4().makeTranslation(cx0 + 0.4, y0 + 1.8, -1.85));
    rb.build(this.room); R.add(this.room);
    // cabin water surface: dark glossy from above, pale from below
    const wg = new THREE.PlaneGeometry(4.4, 4.0, 24, 24).rotateX(-Math.PI / 2);
    this.cabinTop = new THREE.Mesh(wg, twoTone(new THREE.MeshPhongMaterial({ color: "#123a48", specular: "#9fd8e8", shininess: 80 }), 0.15));
    this.cabinBot = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.62, 0.7), side: THREE.BackSide }));
    for (const m of [this.cabinTop, this.cabinBot]) { m.position.set((cx0 + cx1) / 2, WL, 0); m.frustumCulled = false; R.add(m); }
    this.cabinBot.layers.set(NOINK);
    // ---- god rays + torch beams ----
    const rayM = new THREE.MeshBasicMaterial({ map: rayTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rayM); m.layers.set(NOINK); m.frustumCulled = false; this.rays.push(m); R.add(m); }
    const beamM = new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.ConeGeometry(1, 1, 24, 1, true).rotateX(Math.PI).translate(0, -0.5, 0).rotateX(-Math.PI / 2); // apex at origin, opening along +z
      const m = new THREE.Mesh(g, beamM); m.layers.set(NOINK); m.frustumCulled = false; m.visible = false; this.beams.push(m); R.add(m);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id); if (v) return v;
    if (s.sunDir) { v = new THREE.Vector3(...s.sunDir).normalize(); this.sunCache.set(id, v); return v; }
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    v = new THREE.Vector3((fx * Math.cos(az) - fz * Math.sin(az)) * Math.cos(el), Math.sin(el), (fz * Math.cos(az) + fx * Math.sin(az)) * Math.cos(el)).normalize();
    this.sunCache.set(id, v); return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- look by place: storm shots dive under with the camera ----
    const seaY = s.sea ? swell(cam.position.x, cam.position.z, t, s.sea === "calm" ? 1 : 0) : 0;
    const lname = s.light === "storm" && cam.position.y < seaY - 0.2 ? "deep" : s.light;
    const L = LIGHTS[lname], K = LOOK[lname], sunDir = this.shotSun(id, s, LIGHTS[s.light]);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 6, 8, 70);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    const above = lname === "storm" || lname === "golden" || lname === "day";
    this.sunDisc.visible = lname === "golden";
    if (this.sunDisc.visible) { this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900); this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.8))); }
    for (let i = 0; i < this.clouds.length; i++) { const m = this.clouds[i]; m.visible = above; m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[lname][i % 4]; }
    const W = this.WU, wc = LOOK[s.light === "deep" ? "day" : s.light === "dark" ? "day" : s.light].water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value); untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    // ---- sea surface ----
    const seaOn = !!s.sea || id === 3 || id === 8;
    this.sea.visible = this.seaUnder.visible = seaOn && s.light !== "dark";
    if (this.sea.visible) {
      const ox = Math.round(cam.position.x / 4) * 4, oz = Math.round(cam.position.z / 4) * 4, calm = s.sea === "calm" || !s.sea ? 1 : 0;
      const p = this.seaGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const gx = (i % (SEA_N + 1)) / SEA_N - 0.5, gz = Math.floor(i / (SEA_N + 1)) / SEA_N - 0.5, x = ox + gx * SEA_W, z = oz + gz * SEA_W;
        p.setXYZ(i, x, swell(x, z, t, calm), z);
      }
      p.needsUpdate = true; this.seaGeo.computeVertexNormals();
    }
    // ---- ships ----
    const sp = shipPose(id, t);
    this.tug.g.position.set(...sp.pos); this.tug.g.rotation.set(...sp.rot);
    this.tug.near.visible = s.cut !== "near"; this.tug.inside.visible = s.cut === "near";
    const dsvOn = id === 11 || id === 14 || id === 15 || id === 16;
    this.dsv.g.visible = dsvOn;
    if (dsvOn) this.dsv.g.position.y = swell(DSV[0], DSV[2], t, 1) * 0.6 - 1.2;
    const roomOn = s.light === "dark";
    this.room.visible = this.cabinTop.visible = this.cabinBot.visible = roomOn;
    if (roomOn) {
      const p = this.cabinTop.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.025 * Math.sin(x * 5 + t * 2.1) * Math.cos(z * 4 - t * 1.7)); }
      p.needsUpdate = true; this.cabinTop.geometry.computeVertexNormals();
    }
    // god rays: deep shots, slanted shafts from the surface around the focus
    const raysOn = lname === "deep";
    this.rays.forEach((m, i) => {
      m.visible = raysOn; if (!raysOn) return;
      const a = i * 2.4, r = 6 + (i % 5) * 7, x = focus.x + r * Math.sin(a), z = focus.z + r * Math.cos(a), hgt = 40;
      m.position.set(x, -hgt / 2 + 1, z); m.scale.set(1.5 + (i % 3) * 1.5, hgt, 1);
      m.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0.18 + 0.05 * Math.sin(t * 0.5 + i));
      (m.material as THREE.MeshBasicMaterial).opacity = 0.7 + 0.3 * Math.sin(t * 0.8 + i * 1.7);
    });
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    this.tug.g.updateMatrixWorld(true);
    const pocket = POCKET_LOCAL.clone().applyMatrix4(this.tug.g.matrixWorld);
    const st = stage(id, t, { pos: cam.position, right }, { pocket: [pocket.x, pocket.y, pocket.z], ship: sp, light: lname });
    this.beams.forEach((m, i) => {
      const b2 = st.torches[i]; m.visible = !!b2; if (!b2) return;
      m.position.set(...b2.p); m.lookAt(b2.p[0] + b2.d[0], b2.p[1] + b2.d[1], b2.p[2] + b2.d[2]);
      m.scale.set(b2.len * 0.15, b2.len * 0.15, b2.len);
    });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++), [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw); a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2); a.mesh.castShadow = L.actorShadow; used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0; const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); ef.use(!!p.soft); ef.mesh.visible = true; ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) ef.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1); fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
export { clamp01 };
const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition; float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0)); float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.6 * wTime, 0.3 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6); wc = mix(wc, wCrest, mk.r * 0.8); wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
