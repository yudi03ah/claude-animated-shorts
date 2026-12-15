// Character cards + effect cards for the film (from the bridge cast.ts): yaw billboards lit by cardShade, unlit fx
// cards, multiply contact blobs. Changes for a 21k-frame CPU render: drawings are cached across frames (LRU with a
// pixel budget, so walk cycles and blinks re-use textures instead of redrawing + re-uploading), and the canvas
// resolution follows the card's projected size on screen instead of its distance.
import * as THREE from "three";
import { Pen } from "./toon";
import { NOINK } from "../engine/ink";
import { cardShade, blobMaterial, CARD_K } from "../engine/cardshade";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number; used: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
let tick = 0;
export class Pool {
  private live = new Map<string, Entry>();
  private reqs: Req[] = [];
  private px = 0;
  constructor(private budget = 90e6) {}
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    tick++;
    for (const r of this.reqs) {
      let e = this.live.get(r.key);
      if (!e) {
        const cv = document.createElement("canvas");
        cv.width = r.w; cv.height = r.h;
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
        e = { cv, tex, w: r.w, h: r.h, used: tick };
        const g = cv.getContext("2d")!;
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        tex.needsUpdate = true;
        this.live.set(r.key, e); this.px += r.w * r.h;
      }
      e.used = tick; r.tex = e.tex;
    }
    this.reqs = [];
    if (this.px > this.budget) { // evict least recently used (never the ones of this frame)
      const old = [...this.live.entries()].filter(([, e]) => e.used < tick).sort((a, b) => a[1].used - b[1].used);
      for (const [key, e] of old) { if (this.px <= this.budget * 0.7) break; e.tex.dispose(); this.live.delete(key); this.px -= e.w * e.h; }
    }
  }
}

const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m (adult card)
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; add: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.add = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: true });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK); this.mesh.frustumCulled = false;
    parent.add(this.mesh);
  }
  use(kind: "hard" | "soft" | "add", color: THREE.Color | null, opacity: number) {
    const m = kind === "soft" ? this.soft : kind === "add" ? this.add : this.mat;
    this.mesh.material = m;
    m.color.set(1, 1, 1); if (color) m.color.copy(color);
    m.opacity = opacity;
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { const m = this.mesh.material as THREE.MeshBasicMaterial; m.map = t; this.mesh.renderOrder = (this.mesh.material === this.mat) ? 0 : 2; }
  }
}
