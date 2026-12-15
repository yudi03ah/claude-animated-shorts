// Set registry: each builder returns a group (built once per world, lazily) plus optional per-shot arrangement
// (transforms between the full-size city and the miniature in the glass box) and per-frame animation.
import type * as THREE from "three";
import type { Shot } from "../core";
import type { FilmWorld } from "../world";
export interface FilmSet {
  group: THREE.Group;
  inkScale?: number; shadowScale?: number;
  arrange?(shot: Shot, t: number, st: Record<string, number>): void;
  update?(shot: Shot, t: number, st: Record<string, number>, cam: THREE.PerspectiveCamera): void;
}
export const SETS: Record<string, (w: FilmWorld) => FilmSet> = {};
