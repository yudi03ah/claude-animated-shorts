// "Kota di Dalam Kotak Kaca": 1920x1080 landscape film in the bridge short's look (three.js world + flat cards,
// ink pass, thin-lens DOF, emissive bloom, neutral tone map, grade). One world per canvas, posed per frame from
// the shot list; crossfades stack a second canvas; white / black overlays for flashes and fades.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback } from "../engine/ink";
import { LensBlur } from "../engine/lensblur";
import { GradeEffect } from "../engine/grade";
import { FilmWorld } from "./world";
import { FPS, Shot } from "./core";
import { gradeOf } from "./grades";

type Post = { ink: boolean; lens: boolean; bloom: boolean; grade: boolean; msaa: number; shadow: number; shadows: boolean };
const post = (): Post => ({ ink: true, lens: true, bloom: true, grade: true, msaa: 2, shadow: 2048, shadows: true, ...((getInputProps() as { post?: Partial<Post> }).post ?? {}) });
const W = 1920, H = 1080;
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.62 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1080 * w) / Math.max(h, 1)), 1080);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{ shot: Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const on = useMemo(post, []);
  const world = useMemo(() => new FilmWorld(on.shadow), [on]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 22, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(gradeOf("day")),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const composer = useMemo(() => (
    <EffectComposer multisampling={on.msaa}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const outH = gl.domElement.height;
  const target = world.update(shot, f, cam, scene, outH);
  noInkFallback(world.root);
  const t = f / FPS, d = shot.dof?.(t) ?? { c: 0 };
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus); else fpt.copy(target);
  fx.lens.focus = Math.max(0.02, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.c; // template units (px at 1920 tall): the lens scales by height/1920, so the blur keeps its size relative to the frame height
  const s = world.inkScale;
  fx.ink.set({ distNear: 6 * s, distFar: 90 * s, fadeNear: 150 * s, fadeFar: 450 * s });
  const tag = fx.grade as unknown as { _g?: string };
  if (tag._g !== shot.light) { fx.grade.set(gradeOf(shot.light)); tag._g = shot.light; }
  return (<><primitive object={world.root} dispose={null} />{composer}</>);
};

const ShotView: React.FC<{ shot: Shot; alpha: number }> = ({ shot, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={W} height={H} shadows={post().shadows} gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.1, far: 6000 }}>
      <Inner shot={shot} />
    </ThreeCanvas>
  </AbsoluteFill>
);

/** layers at frame f: the current shot, plus the next one fading in over its xf frames (centred on the cut) */
export const layersAt = (shots: Shot[], f: number): { shot: Shot; alpha: number }[] => {
  for (let i = 1; i < shots.length; i++) {
    const s = shots[i], x = s.xf ?? 0, a = Math.round(s.t0 * FPS);
    if (x && f >= a - x / 2 && f < a + x / 2) return [{ shot: shots[i - 1], alpha: 1 }, { shot: s, alpha: (f - (a - x / 2) + 1) / (x + 1) }];
  }
  const t = f / FPS;
  let cur = shots[0];
  for (const s of shots) if (t >= s.t0 - 1e-6) cur = s;
  return [{ shot: cur, alpha: 1 }];
};

export const makeFilm = (shots: Shot[]): React.FC => () => {
  const f = useCurrentFrame(), t = f / FPS;
  const layers = layersAt(shots, f);
  const top = layers[layers.length - 1].shot;
  const white = Math.max(...layers.map((l) => l.shot.white?.(t) ?? 0)), black = Math.max(...layers.map((l) => l.shot.black?.(t) ?? 0));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {layers.map((l, i) => <ShotView key={i ? "over" : "base"} shot={l.shot} alpha={l.alpha} />)}
      {top.frame && <AbsoluteFill style={{ boxShadow: "inset 0 0 0 46px #f3ecdc, inset 0 0 0 50px rgba(60,40,30,0.5)", background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(80,50,20,0.35) 100%)" }} />}
      {white > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, white) }} />}
      {black > 0 && <AbsoluteFill style={{ background: "#000000", opacity: Math.min(1, black) }} />}
    </AbsoluteFill>
  );
};
