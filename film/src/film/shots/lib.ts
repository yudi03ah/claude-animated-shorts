// Shot-writing helpers: compact shot / camera / actor constructors and the giant-view effect cards.
import { Shot, CK, CamPose, keys, ActorSpec, FxSpec, V3, Expr, hash, q } from "../core";
import { headCard, fxEye, fxHand, fxGlow, fxSpark, Outfit, FrontOpts } from "../toon";
import { OUTFITS } from "../cast";
import type { LightId } from "../lights";
export const S = (id: number, t0: number, t1: number, set: Shot["set"], light: LightId, note: string, o: Partial<Shot> & { cam: Shot["cam"] }): Shot => ({ id, t0, t1, set, light, note, ...o });
/** camera keys: [t, pos, look, fov?, roll?, ease?] */
export const K = (...ks: [number, V3, V3, number?, number?, CK[2]?][]) => keys(ks.map(([t, pos, look, fov, roll, e]) => [t, { pos, look, fov: fov ?? 40, roll: roll ?? 0 } as CamPose, e] as CK));
export const Kc = (creep: number, ...ks: [number, V3, V3, number?, number?, CK[2]?][]) => keys(ks.map(([t, pos, look, fov, roll, e]) => [t, { pos, look, fov: fov ?? 40, roll: roll ?? 0 } as CamPose, e] as CK), creep);
/** camera keys in a moving frame: local poses interpolated, then offset by org(t) (e.g. inside the driving bus) */
export const KM = (org: (t: number) => V3, ...ks: [number, V3, V3, number?, number?, CK[2]?][]) => {
  const c = keys(ks.map(([t, pos, look, fov, roll, e]) => [t, { pos, look, fov: fov ?? 40, roll: roll ?? 0 } as CamPose, e] as CK), 0.03);
  return (t: number) => { const k = c(t), o = org(t); return { ...k, pos: [k.pos[0] + o[0], k.pos[1] + o[1], k.pos[2] + o[2]] as V3, look: [k.look[0] + o[0], k.look[1] + o[1], k.look[2] + o[2]] as V3 }; };
};
export const A = (who: string, x: number, z: number, o: Partial<ActorSpec> = {}): ActorSpec => ({ who, x, y: o.y ?? 0, z, ...o });
export const dof = (c: number, focus?: V3) => () => ({ c, focus });
export const dofK = (...ks: [number, number, V3?][]) => (t: number) => {
  let i = 0; while (i + 1 < ks.length && t >= ks[i + 1][0]) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)], k = b === a ? 0 : Math.min(1, Math.max(0, (t - a[0]) / Math.max(0.01, b[0] - a[0])));
  const s = k * k * (3 - 2 * k);
  const fa = a[2], fb = b[2];
  return { c: a[1] + (b[1] - a[1]) * s, focus: fa && fb ? ([fa[0] + (fb[0] - fa[0]) * s, fa[1] + (fb[1] - fa[1]) * s, fa[2] + (fb[2] - fa[2]) * s] as V3) : fa };
};
/** expression / talk timelines */
export const ex = (t: number, ...tl: [number, Expr][]): Expr => { let e = tl[0][1]; for (const [ti, x] of tl) if (t >= ti - 0.07) e = x; return e; };
export const talk = (t: number, ...segs: [number, number][]) => { for (const [a, b] of segs) if (t >= a && t < b) return (Math.sin((t - a) * 23) + Math.sin((t - a) * 13.7)) > 0.15 ? 1 : 0; return undefined; };
/** giant head card (the miniature's sky): who's head at world pos, height h metres */
export const giantHead = (who: string, x: number, y: number, z: number, h: number, fo: FrontOpts, o: Partial<FxSpec> = {}): FxSpec => {
  const out: Outfit = OUTFITS[who];
  return { key: `head|${who}|${JSON.stringify(fo, (_k, v) => (typeof v === "number" ? q(v, 20) : v))}`, cw: 900, ch: 1000, draw: (p) => headCard(p, out, fo), x, y, z, w: h * 0.9, h, color: [0.9, 0.9, 1.0], ...o };
};
export const giantEye = (x: number, y: number, z: number, h: number, open: number, look: number, o: Partial<FxSpec> = {}): FxSpec =>
  ({ key: `eye|${q(open, 20)}|${q(look, 20)}`, cw: 900, ch: 600, draw: (p) => fxEye(p, open, look), x, y, z, w: h * 1.5, h, color: [0.85, 0.85, 0.95], ...o });
export const giantHand = (x: number, y: number, z: number, h: number, spread: number, o: Partial<FxSpec> = {}): FxSpec =>
  ({ key: `hand|${q(spread, 20)}`, cw: 800, ch: 1000, draw: (p) => fxHand(p, spread), x, y, z, w: h * 0.8, h, color: [0.86, 0.86, 0.95], ...o });
export const glowAt = (x: number, y: number, z: number, s: number, c: [number, number, number], op = 1, space?: string): FxSpec =>
  ({ key: "glowdisc", cw: 256, ch: 256, draw: fxGlow, x, y, z, w: s, h: s, kind: "add", color: c, opacity: op, space });
export const sparks = (t: number, t0: number, x: number, y: number, z: number, s: number, n = 3, space?: string): FxSpec[] => {
  const out: FxSpec[] = [];
  for (let i = 0; i < n; i++) {
    const u = ((t - t0) * 2.2 + hash(i, 3)) % 1, k = q(u, 20);
    out.push({ key: `spark${k}`, cw: 256, ch: 256, draw: (p) => fxSpark(p, k), x: x + (hash(i, 1) - 0.5) * s, y: y + (hash(i, 2) - 0.5) * s * 0.6, z, w: s * 0.6, h: s * 0.6, kind: "add", color: [2.2, 1.8, 1.0], space });
  }
  return out;
};
export type { Shot };
