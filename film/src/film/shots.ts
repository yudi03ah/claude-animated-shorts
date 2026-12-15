// The film's shot list. Times are narration seconds (voice/words.json); see manifest/scene_manifest.md.
import type { Shot } from "./core";
import { SEQ1 } from "./shots/seq1";
import { SEQ2 } from "./shots/seq2";
import { SEQ3 } from "./shots/seq3";
import { SEQ4 } from "./shots/seq4";
import { SEQ5 } from "./shots/seq5";
import { SEQ6 } from "./shots/seq6";
import { SEQ7 } from "./shots/seq7";
import { SEQ8 } from "./shots/seq8";
export const SHOTS: Shot[] = [...SEQ1, ...SEQ2, ...SEQ3, ...SEQ4, ...SEQ5, ...SEQ6, ...SEQ7, ...SEQ8];
export const TOTAL_S = 701.6;
