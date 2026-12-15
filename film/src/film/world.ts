// The film's one three.js world: sky / stars / moon, the camera-relative key light frozen per shot, fog, rain,
// lightning, and the sets (built lazily, posed per shot), plus the cast and effect cards of the current shot.
import * as THREE from "three";
import { LIGHTS, LOOK, LightPreset, LightId } from "./lights";
import { TONE, CHAR, untone } from "../engine/shade";
import { NOINK } from "../engine/ink";
import { ctex, cloudHD } from "../engine/paint";
import { Pool, Actor, Fx, SU } from "./actors";
import { Pen, bodyFront, bodySide, fxContact, mix as mixHex, Outfit } from "./toon";
import { FPS, Shot, ActorSpec, FxSpec, V3, hash, clamp01 } from "./core";
import { OUTFITS } from "./cast";
import { SETS, FilmSet } from "./sets";
import "./sets/all";

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hash(i, 9));
  for (let n = 0; s <= f && n < 2000; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(15 + 54 * hash(i * 31 + n, 13)); }
  return 0;
};
const qz = (v: number, n = 120) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? qz(v) : v));
const KS = [0.2, 0.3, 0.45, 0.65, 0.9, 1.25, 1.7, 2.3, 3.2];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number]) => "#" + c.map((v) => Math.round(255 * toSrgb(v)).toString(16).padStart(2, "0")).join("");

/** lightning envelope for flashes at the given times: two quick pulses, then a flicker */
export const flashAt = (times: number[] | undefined, t: number) => {
  let a = 0;
  for (const t0 of times ?? []) {
    const u = t - t0;
    if (u < 0 || u > 0.5) continue;
    a = Math.max(a, u < 0.07 ? 1 : u < 0.13 ? 0.25 : u < 0.2 ? 0.85 : Math.max(0, 0.5 * (1 - (u - 0.2) / 0.3)));
  }
  return a;
};

export class FilmWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private stars: THREE.Points; private starMat: THREE.PointsMaterial;
  private moon: THREE.Sprite;
  private clouds: THREE.Mesh[] = []; private cloudMaps = new Map<string, THREE.Texture[]>();
  private fog = new THREE.Fog("#000000", 25, 400);
  private rain: THREE.Mesh; private rainMat: THREE.MeshBasicMaterial; private rainPos!: Float32Array; private rainCol!: Float32Array; private rainSeed!: number[][];
  private bolt: THREE.Sprite;
  private sets = new Map<string, FilmSet>();
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere();
  inkScale = 1;
  constructor(public shadowSize = 2048) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() },
        e: { value: new THREE.Vector4() }, flash: { value: 0 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; uniform float flash; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          c += flash * vec3(0.55, 0.6, 0.85) * (0.6 + 0.4 * smoothstep(-0.1, 0.4, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    // stars: fixed directions; brightness (twinkle, put out one by one at the end) written to vertex colours on the CPU
    const N = 2400, pos = new Float32Array(N * 3), scol = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const u = hash(i, 1), v = hash(i, 2), th = u * Math.PI * 2, y = 0.04 + 0.96 * v, r = Math.sqrt(1 - y * y); pos.set([Math.cos(th) * r * 3500, y * 3500, Math.sin(th) * r * 3500], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("color", new THREE.BufferAttribute(scol, 3));
    this.starMat = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, map: ctex("starDot", 32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }) });
    this.stars = new THREE.Points(sg, this.starMat); this.stars.frustumCulled = false; this.stars.layers.set(NOINK); this.stars.renderOrder = -0.9; R.add(this.stars);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("moonDisc", 256, 256, (g) => {
      const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.42, "rgba(255,255,255,1)"); gr.addColorStop(0.47, "rgba(220,230,255,0.35)"); gr.addColorStop(1, "rgba(200,215,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.fillStyle = "rgba(170,180,215,0.5)"; for (const [x, y, r] of [[105, 110, 14], [150, 140, 10], [120, 155, 7], [148, 98, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    }), color: new THREE.Color(2.2, 2.25, 2.4), fog: false, depthWrite: false, transparent: true }));
    this.moon.layers.set(NOINK); this.moon.frustumCulled = false; this.moon.renderOrder = -0.8; R.add(this.moon);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.0);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    R.add(this.hemi, this.sun, this.sun.target);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 1500 + (i % 3) * 140;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }));
      const w = 330 + (i % 4) * 70;
      m.position.set(Math.cos(a) * d, 260 + (i % 4) * 80, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); m.renderOrder = -0.7;
      this.clouds.push(m); R.add(m);
    }
    // rain: camera-relative streak cloud (36 m box wrapped round the lens, falling ~12 m/s, slanted by wind), positions
    // computed on the CPU every frame (a custom ShaderMaterial for this drew nothing under SwiftShader)
    const RN = 3000, rg = new THREE.BufferGeometry();
    this.rainPos = new Float32Array(RN * 18); this.rainCol = new Float32Array(RN * 18);
    rg.setAttribute("position", new THREE.BufferAttribute(this.rainPos, 3)); rg.setAttribute("color", new THREE.BufferAttribute(this.rainCol, 3));
    this.rainSeed = Array.from({ length: RN }, (_, i) => [hash(i, 4), hash(i, 5), hash(i, 6), hash(i, 7)]);
    this.rainMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    this.rain = new THREE.Mesh(rg, this.rainMat); this.rain.frustumCulled = false; this.rain.layers.set(NOINK); this.rain.renderOrder = 3; R.add(this.rain);
    this.bolt = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("bolt", 256, 1024, (g, r) => {
      g.strokeStyle = "rgba(200,220,255,0.35)"; g.lineWidth = 22; g.lineJoin = "miter";
      const pts: [number, number][] = [[128, 0]]; let x = 128;
      for (let y = 60; y <= 1024; y += 60) { x += (r() - 0.5) * 90; x = Math.max(40, Math.min(216, x)); pts.push([x, y]); }
      for (const [w, c] of [[22, "rgba(170,200,255,0.3)"], [9, "rgba(230,240,255,0.9)"], [4, "#ffffff"]] as const) {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke();
      }
    }), color: new THREE.Color(3, 3, 3.3), fog: false, depthWrite: false, transparent: true }));
    this.bolt.layers.set(NOINK); this.bolt.frustumCulled = false; this.bolt.visible = false; R.add(this.bolt);
  }

  set(id: string): FilmSet {
    let s = this.sets.get(id);
    if (!s) { s = SETS[id](this); this.sets.set(id, s); this.root.add(s.group); }
    return s;
  }

  private shotSun(shot: Shot, L: LightPreset) {
    let v = this.sunCache.get(shot.id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let t = shot.t0; t < shot.t1; t += 0.2) { const c = shot.cam(t), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(shot.sun?.az ?? L.az), el = THREE.MathUtils.degToRad(shot.sun?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(shot.id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(shot: Shot, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, outH: number) {
    const t = f / FPS, L = LIGHTS[shot.light], K = LOOK[shot.light];
    const st: Record<string, number> = {};
    for (const [k, v] of Object.entries(shot.st ?? {})) st[k] = typeof v === "function" ? v(t) : v;
    // ---- sets: only the shot's set (and what it arranges) is visible ----
    for (const s of this.sets.values()) s.group.visible = false;
    const S = this.set(shot.set);
    S.group.visible = true;
    S.arrange?.(shot, t, st);
    this.root.updateMatrixWorld(true);
    // ---- camera ----
    const c = shot.cam(t);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = shot.near ?? 0.1; cam.far = 6000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = new THREE.Vector3(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light ----
    const sunDir = this.shotSun(shot, L), fl = flashAt(shot.flashes, t);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.3 + 8, 10, 140) * (S.shadowScale ?? 1);
    this.sun.position.copy(focus).addScaledVector(sunDir, 400); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 50; sc.far = 900; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    const boost = 1 + 1.6 * fl;
    TONE.uLitCol.value.set(L.lit[0] * boost, L.lit[1] * boost, L.lit[2] * (boost + 0.25 * fl)); TONE.uShadeCol.value.set(L.shade[0] * (1 + 2 * fl), L.shade[1] * (1 + 2 * fl), L.shade[2] * (1 + 2.4 * fl));
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, stars, moon, clouds, fog ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]); su.flash.value = fl;
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    this.starStep(t, (K.stars ?? 0) * (st.stars ?? 1), st.starsOut, outH);
    this.moon.visible = !!K.moon && !(st.noMoon > 0);
    if (this.moon.visible) { this.moon.position.copy(cam.position).add(tmp.set(-0.45, 0.42, -0.79).normalize().multiplyScalar(3000)); this.moon.scale.setScalar(160); }
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear * (st.fogK ?? 1); this.fog.far = L.fogFar * (st.fogK ?? 1);
    scene.fog = this.fog; scene.background = null;
    const ck = shot.light + (shot.light === "golden" || shot.light === "sepia" || shot.light === "nostalgia" || shot.light === "day" || shot.light === "dawn" ? "" : "N");
    let maps = this.cloudMaps.get(ck);
    if (!maps) { maps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud)); this.cloudMaps.set(ck, maps); }
    const showClouds = (st.clouds ?? (shot.light === "storm" || shot.light === "night" || shot.light === "day" || shot.light === "dawn" || shot.light === "nostalgia" ? 1 : 0)) > 0;
    this.clouds.forEach((m, i) => {
      m.visible = showClouds;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map = maps![i % 4]; mat.color.setScalar(shot.light === "storm" ? 0.55 + fl : shot.light === "night" ? 0.5 : 1.05); mat.opacity = shot.light === "storm" ? 0.9 : 0.85;
      m.position.x += 0; m.lookAt(cam.position.x, m.position.y, cam.position.z);
    });
    // ---- rain + lightning bolt ----
    this.rain.visible = (shot.rain ?? 0) > 0;
    if (this.rain.visible) this.rainStep(t, shot.rain! * (1 + 0.8 * fl), cam, fl);
    this.bolt.visible = fl > 0.5;
    if (this.bolt.visible) {
      cam.getWorldDirection(tmp); const ft = (shot.flashes ?? []).find((x) => t >= x && t < x + 0.5) ?? 0;
      tmp2.set(0, 1, 0).cross(tmp).normalize();
      this.bolt.position.copy(cam.position).addScaledVector(tmp, 1800).addScaledVector(tmp2, (hash(ft * 7, 1) - 0.5) * 1400).add(new THREE.Vector3(0, 650, 0));
      this.bolt.scale.set(260, 1050, 1);
    }
    this.inkScale = shot.ink ?? S.inkScale ?? 1;
    // ---- set animation ----
    S.update?.(shot, t, st, cam);
    // ---- cast + effects ----
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const right = tmp2.setFromMatrixColumn(cam.matrixWorld, 0).clone();
    const sx = sunDir.dot(right), sy = -sunDir.y;
    const light2D = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
    const places = shot.cast?.(t) ?? [], fxl: FxSpec[] = shot.fx?.(t) ?? [];
    let ai = 0;
    const used: Actor[] = [];
    const contact = hexOf(L.blob.map((v) => v * 0.45) as [number, number, number]);
    const tanF = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    for (const p of places) {
      const g = p.space ? this.set(p.space).group : null;
      const wp = g ? g.localToWorld(tmp.set(p.x, p.y, p.z)).clone() : new THREE.Vector3(p.x, p.y, p.z);
      const sc2 = (p.scale ?? 1) * (g ? g.getWorldScale(tmp).x : 1);
      if (!this.frustum.intersectsSphere(this.sph.set(tmp.copy(wp).add(new THREE.Vector3(0, 1.1 * sc2, 0)), 1.8 * sc2))) continue;
      const o: Outfit = typeof p.who === "string" ? OUTFITS[p.who] : p.who;
      const d = Math.max(0.05, cam.position.distanceTo(tmp.copy(wp).add(new THREE.Vector3(0, 1.1 * sc2, 0))));
      const px = (2.16 * sc2) / (2 * d * tanF) * outH * (p.lie ? 0.8 : 1);
      const kk = KS.find((k) => k >= (px / 1000) * 1.15) ?? KS[KS.length - 1];
      // view: front / side / back from the heading relative to the lens
      const hd = p.heading ?? Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z);
      const hx = Math.sin(hd), hz = Math.cos(hd), tx = cam.position.x - wp.x, tz = cam.position.z - wp.z, tl = Math.hypot(tx, tz) || 1;
      const cc = (hx * tx + hz * tz) / tl, rr = hx * right.x + hz * right.z;
      let view = p.view && p.view !== "auto" ? p.view : cc > 0.5 ? "front" : cc < -0.55 ? "back" : "side";
      const mirror = p.mirror ?? (view === "side" && rr < 0);
      const facing = p.facing ?? (view === "front" && cc < 0.88 ? (rr > 0 ? 1 : -1) : 0);
      const id = p.id ?? (typeof p.who === "string" ? p.who.length * 17 + p.who.charCodeAt(0) : 5);
      const blink = p.blink ?? (p.expr === "laugh" || p.expr === "cry" || p.expr === "smile_closed" || p.expr === "warm" ? 0 : lidAt(t, id));
      const ll = mirror ? Math.PI - light2D : light2D;
      const sideMode = p.mode === "walk" || p.mode === "run" || p.mode === "kneel" || p.mode === "push" || p.mode === "stand" || p.mode === "march" ? p.mode : p.mode === "stroll" ? "walk" : "stand";
      const fo = { phase: p.phase ?? 0, expr: p.expr ?? "neutral", mode: (p.mode === "walk" ? "stroll" : p.mode ?? "stand") as never, look: p.look ?? 0, blink, arms: p.arms, talk: p.talk,
        tilt: p.tilt ?? 0, headTilt: p.headTilt ?? 0, light: ll, facing: facing as -1 | 0 | 1, seed: (id % 7) + 1, back: view === "back" };
      const so = { phase: p.phase ?? 0, expr: p.expr ?? "neutral", mode: sideMode as never, blink, light: ll, seed: (id % 7) + 1, arm: p.arm, farArm: p.farArm, talk: p.talk, stride: 1, headTilt: p.headTilt };
      const okey = typeof p.who === "string" ? p.who : fkey(p.who);
      const key = view === "side" ? `S|${okey}|${fkey(so)}` : `F|${okey}|${fkey(fo)}`;
      const a = this.actor(ai++);
      a.r = this.pool.req(key, Math.round(600 * kk), Math.round(1000 * kk), kk, (pen: Pen) => (view === "side" ? bodySide(pen, o, so) : bodyFront(pen, o, fo)));
      a.mesh.visible = true;
      a.mesh.position.copy(wp);
      if (p.lie) a.mesh.rotation.set(-Math.PI / 2, p.yaw ?? 0, 0);
      else a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z), p.roll ?? 0);
      a.mesh.scale.set(mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      (a.mat.color as THREE.Color).setScalar(p.dim ?? 1);
      used.push(a);
      if (!p.noBlob && !p.lie && p.mode !== "sit") fxl.push({ key: `blob|contact|${contact}`, cw: 128, ch: 128, draw: (pp) => fxContact(pp, contact),
        x: wp.x, y: wp.y + 0.02 * sc2, z: wp.z, w: 0.56 * sc2, h: 0.42 * sc2, flat: true, rot: Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z) });
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of fxl) {
      const g = p.space ? this.set(p.space).group : null;
      const wp = g ? g.localToWorld(tmp.set(p.x, p.y, p.z)).clone() : new THREE.Vector3(p.x, p.y, p.z);
      const sc2 = g ? g.getWorldScale(tmp).x : 1;
      if (!this.frustum.intersectsSphere(this.sph.set(wp, Math.max(p.w, p.h) * sc2))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(p.kind ?? "hard", p.color ? new THREE.Color(...p.color) : null, p.opacity ?? 1);
      e.mesh.visible = true; e.mesh.position.copy(wp);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) { e.mesh.rotation.set(0, p.yaw, p.rot ?? 0); }
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w * sc2, p.h * sc2, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
  private rainStep(t: number, amt: number, cam: THREE.PerspectiveCamera, fl: number) {
    const box = 36, P = this.rainPos, C = this.rainCol, cp = cam.position, bx = cp.x - box / 2, by = cp.y - box * 0.45, bz = cp.z - box / 2;
    const dx = -0.177, dy = -0.984; // fall direction (normalised (-0.18, -1, 0))
    const cr = 0.6 + 0.4 * fl, cg = 0.68 + 0.4 * fl, cb = 0.95 + 0.3 * fl;
    const m = (v: number) => ((v % box) + box) % box;
    for (let i = 0; i < this.rainSeed.length; i++) {
      const [a, b2, c, w] = this.rainSeed[i], fall = t * (10 + 4 * w);
      const x = bx + m(a * box - 0.18 * fall - bx), y = by + m(b2 * box - fall - by), z = bz + m(c * box - bz);
      const tx = cp.x - x, ty = cp.y - y, tz = cp.z - z, d = Math.hypot(tx, ty, tz) || 1;
      // side = normalize(cross(dir, toCam))
      let sx = dy * tz, sy = -dx * tz, sz = dx * ty - dy * tx; const sl = Math.hypot(sx, sy, sz) || 1;
      const hw = 0.008 * (1 + 0.05 * d); sx = (sx / sl) * hw; sy = (sy / sl) * hw; sz = (sz / sl) * hw;
      const len = 0.55 + 0.4 * w, ex = -dx * len, ey = -dy * len;
      const k = Math.max(0, 1 - Math.max(0, d - 5) / 13) * (0.35 + 0.5 * c) * amt;
      const o = i * 18;
      const v = [x - sx, y - sy, z - sz, x + sx, y + sy, z + sz, x + sx + ex, y + sy + ey, z + sz, x - sx, y - sy, z - sz, x + sx + ex, y + sy + ey, z + sz, x - sx + ex, y - sy + ey, z - sz];
      for (let j = 0; j < 18; j++) P[o + j] = v[j];
      for (let j = 0; j < 6; j++) { const tip = j === 2 || j === 4 || j === 5 ? 1 : 0.3; C[o + j * 3] = cr * k * tip; C[o + j * 3 + 1] = cg * k * tip; C[o + j * 3 + 2] = cb * k * tip; }
    }
    this.rain.geometry.attributes.position.needsUpdate = true; this.rain.geometry.attributes.color.needsUpdate = true;
  }
  /** star brightness: twinkle; from starsOut (s) they go out one after another (a few near the frame centre first) */
  private starStep(t: number, amt: number, outT: number | undefined, outH: number) {
    this.stars.visible = amt > 0;
    if (!this.stars.visible) return;
    this.starMat.size = 2.4 * (outH / 1080);
    const c = this.stars.geometry.getAttribute("color") as THREE.BufferAttribute, a = c.array as Float32Array;
    for (let i = 0; i < c.count; i++) {
      const sd = hash(i, 3), big = sd > 0.93 ? 1.8 : 1, tw = 0.75 + 0.25 * Math.sin(t * (2 + 5 * sd) + sd * 40);
      const off = outT === undefined ? 1e9 : outT + 0.6 + hash(i, 11) * 6 + (i % 97 === 0 ? -0.55 : 0);
      const k = amt * (0.35 + 0.65 * sd) * tw * big * (t < off ? 1 : Math.max(0, 1 - (t - off) / 0.25));
      a[i * 3] = 1.5 * k; a[i * 3 + 1] = 1.45 * k; a[i * 3 + 2] = 1.35 * k;
    }
    c.needsUpdate = true;
  }
}
export type { FilmSet };
export const _unused = mixHex;
