// Grade per light (engine/grade.ts GradeEffect, display-referred, after the Neutral tone map).
import { GRADE_DAY2, GRADE_GOLDEN2, GradeParams } from "../engine/grade";
import type { LightId } from "./lights";
const NIGHT: GradeParams = { ky: [0, 0.075, 0.235, 0.56, 0.82, 0.94, 1], sat: [1.12, 1.1, 1.0], tintS: [0.03, 0.018], tintM: [0.012, 0.004], tintH: [-0.006, 0.006], vig: [0.3, 0.38] };
const SEPIA: GradeParams = { ky: [0.06, 0.15, 0.3, 0.58, 0.8, 0.9, 0.95], sat: [0.42, 0.45, 0.5], tintS: [-0.035, 0.03], tintM: [-0.045, 0.032], tintH: [-0.03, 0.02], vig: [0.42, 0.3] };
const NOST: GradeParams = { ky: [0.035, 0.125, 0.29, 0.59, 0.82, 0.93, 0.985], sat: [0.82, 0.8, 0.78], tintS: [0.006, 0.012], tintM: [-0.016, 0.012], tintH: [-0.012, 0.006], vig: [0.22, 0.4] };
const WARM: GradeParams = { ky: [0, 0.08, 0.255, 0.58, 0.83, 0.94, 1], sat: [1.02, 1.06, 1.0], tintS: [0.012, 0.014], tintM: [-0.018, 0.016], tintH: [-0.012, 0.008], vig: [0.32, 0.36] };
const ALARM: GradeParams = { ky: [0, 0.07, 0.23, 0.56, 0.83, 0.95, 1], sat: [1.1, 1.15, 1.05], tintS: [0.02, 0.02], tintM: [0, 0.01], tintH: [0, 0], vig: [0.36, 0.34] };
const SPACE: GradeParams = { ky: [0, 0.06, 0.22, 0.56, 0.84, 0.95, 1], sat: [1.1, 1.12, 1.05], tintS: [0.03, 0.006], tintM: [0.01, 0], tintH: [0, 0], vig: [0.3, 0.36] };
const ID: GradeParams = { ky: [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1], sat: [1, 1, 1], tintS: [0, 0], tintM: [0, 0], tintH: [0, 0], vig: [0, 0.5] };
const G: Record<LightId, GradeParams> = { day: GRADE_DAY2, dawn: GRADE_DAY2, golden: GRADE_GOLDEN2, storm: NIGHT, night: NIGHT, museum: NIGHT, mini: NIGHT, lab: NIGHT,
  sepia: SEPIA, nostalgia: NOST, warm: WARM, tower: NIGHT, alarm: ALARM, space: SPACE, white: ID };
export const gradeOf = (l: LightId) => G[l];
