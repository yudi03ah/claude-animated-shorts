// Remotion entry: the film composition (1920x1080, 30 fps, length = narration master)
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeFilm } from "./film/Film";
import { SHOTS, TOTAL_S } from "./film/shots";
const Film = makeFilm(SHOTS);
export const FRAMES = Math.ceil(TOTAL_S * 30);
registerRoot(() => <Composition id="Film" component={Film} durationInFrames={FRAMES} fps={30} width={1920} height={1080} />);
