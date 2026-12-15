// Character sheet / look-test composition (not part of the film)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeFilm } from "./film/Film";
import { keys, Shot, ActorSpec } from "./film/core";
import { ARM } from "./film/toon";
const row = (t: number): ActorSpec[] => [
  { who: "rian", x: -4.2, y: 0, z: 0, expr: "neutral", arms: [null, ARM.phone(1)] },
  { who: "lila", x: -2.6, y: 0, z: 0, expr: "fear", arms: [ARM.cover(-1), ARM.cover(1)] },
  { who: "darto", x: -1.0, y: 0, z: 0, expr: "stern", arms: [null, ARM.hold(1, "flashlight")] },
  { who: "bima", x: 0.5, y: 0, z: 0, expr: "warm", arms: [null, ARM.hold(1, "toycar")] },
  { who: "wiratma", x: 2.0, y: 0, z: 0, expr: "curious", arms: [ARM.point(-1)] as never },
  { who: "dartoYoung", x: 3.5, y: 0, z: 0, expr: "smile" },
  { who: "rian", x: 5.0, y: 0, z: 0, view: "back", mode: "stand", heading: Math.PI },
  { who: "lila", x: 6.2, y: 0, z: 0, view: "back", heading: Math.PI },
  { who: "rian", x: -3.5, y: 0, z: 2.6, view: "side", heading: Math.PI / 2, mode: "run", phase: (t * 1.6) % 1 },
  { who: "lila", x: -1.6, y: 0, z: 2.6, view: "side", heading: Math.PI / 2, mode: "walk", phase: (t * 1.2) % 1, expr: "talk", talk: 1 },
  { who: "darto", x: 0.4, y: 0, z: 2.6, view: "side", heading: -Math.PI / 2, mode: "stand", expr: "sad" },
  { who: "bima", x: 2.0, y: 0, z: 2.6, view: "front", mode: "kneel", expr: "cry" },
  { who: "npc0", x: 3.4, y: 0, z: 2.6, expr: "scream", arms: [ARM.up(-1), ARM.up(1)] },
  { who: "npc6", x: 4.8, y: 0, z: 2.6, expr: "determined", arms: [null, ARM.pull(1, 0.3)] },
  { who: "npc3", x: 6.0, y: 0, z: 2.6, expr: "awe" },
];
const SH: Shot[] = [{ id: 1, t0: 0, t1: 10, set: "blank", light: "day", note: "sheet", cam: keys([[0, { pos: [1, 1.7, 12], look: [1, 1.0, 1], fov: 38 }]], 0), cast: row }];
const Sheet = makeFilm(SH);
registerRoot(() => <Composition id="Sheet" component={Sheet} durationInFrames={300} fps={30} width={1920} height={1080} />);
