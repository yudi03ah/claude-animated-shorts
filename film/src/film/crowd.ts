// Crowd / cast helpers for shots: deterministic NPC walkers, panicked runners, seated passengers.
import { ActorSpec, hash, walkPath, Expr } from "./core";
import type { ArmPose } from "./toon";
import { ARM } from "./toon";
export const npcId = (i: number) => "npc" + (i % 64);
/** walkers along straight lines in a rectangle: dir = heading angle; loops through the box */
export const walkers = (n: number, x0: number, x1: number, z0: number, z1: number, t: number, o: { v?: number; dir?: number; mode?: "walk" | "run"; expr?: Expr | ((i: number) => Expr); y?: number; seed?: number; scale?: number; space?: string; arms?: (i: number) => [ArmPose | null, ArmPose | null] | undefined } = {}): ActorSpec[] => {
  const out: ActorSpec[] = [], seed = o.seed ?? 0, run = o.mode === "run";
  for (let i = 0; i < n; i++) {
    const k = i + seed * 100, v = (o.v ?? (run ? 3.2 : 1.25)) * (0.8 + 0.4 * hash(k, 1));
    const dir = (o.dir ?? 0) + (hash(k, 2) - 0.5) * (run ? 0.6 : 0.2) + (o.dir === undefined && hash(k, 3) < 0.5 ? Math.PI : 0);
    const L = Math.abs(Math.sin(dir)) > 0.7 ? x1 - x0 : z1 - z0;
    const s = (hash(k, 4) * L + v * t) % L;
    const sx = Math.sin(dir), sz = Math.cos(dir);
    const bx = x0 + hash(k, 5) * (x1 - x0), bz = z0 + hash(k, 6) * (z1 - z0);
    let x = bx + sx * s, z = bz + sz * s;
    x = x0 + ((((x - x0) % (x1 - x0)) + (x1 - x0)) % (x1 - x0)); z = z0 + ((((z - z0) % (z1 - z0)) + (z1 - z0)) % (z1 - z0));
    const expr = typeof o.expr === "function" ? o.expr(i) : o.expr ?? "neutral";
    out.push({ who: npcId(k), x, y: o.y ?? 0, z, heading: dir, mode: o.mode ?? "walk", phase: (s / (run ? 2.2 : 1.4) + hash(k, 7)) % 1, expr, id: 300 + k, scale: o.scale, space: o.space, arms: o.arms?.(i) });
  }
  return out;
};
/** panicked residents: running in mixed directions, screaming, some with arms up */
export const panic = (n: number, cx: number, cz: number, r: number, t: number, seed = 0, space?: string, scale?: number): ActorSpec[] =>
  walkers(n, cx - r, cx + r, cz - r * 0.6, cz + r * 0.6, t, { mode: "run", v: 3.4, seed, space, scale, dir: undefined, expr: (i) => (["scream", "fear", "shock", "fear"] as Expr[])[i % 4],
    arms: (i) => (i % 3 === 0 ? [ARM.up(-1), ARM.up(1)] : i % 5 === 1 ? [ARM.cover(-1), ARM.cover(1)] : undefined) });
/** a person walking a path (helper around walkPath) */
export const pathActor = (who: string, pts: [number, number][], t0: number, v: number, t: number, extra: Partial<ActorSpec> = {}): ActorSpec => {
  const w = walkPath(pts, t0, v, t);
  return { who, x: w.x, y: extra.y ?? 0, z: w.z, heading: w.heading, mode: w.moving ? (v > 2.2 ? "run" : "walk") : "stand", phase: w.phase, ...extra };
};
