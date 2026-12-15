// Contact sheet of shots: one still per shot (at its middle, or t = start + k * dur) for shots with id in [a, b].
// usage: node tools/shotsheet.mjs <idFrom> <idTo> <out.jpg> [scale=0.3] [k=0.5]
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const [a, b, out, scale = "0.3", kk = "0.5"] = process.argv.slice(2);
const src = fs.readFileSync("out/shots.json", "utf8");
const shots = JSON.parse(src).filter((s) => s.id >= Number(a) && s.id <= Number(b));
const frames = shots.map((s) => Math.round((s.t0 + (s.t1 - s.t0) * Number(kk)) * 30));
const dir = path.resolve("out/sheets/tmp"); fs.mkdirSync(dir, { recursive: true });
execFileSync("node", ["tools/stills.mjs", "src/index.tsx", "Film", `${dir}/f_`, frames.join(","), scale], { stdio: "inherit" });
const py = `
from PIL import Image, ImageDraw
import json,sys
shots=${JSON.stringify(shots.map((s, i) => ({ id: s.id, f: frames[i], note: s.note.slice(0, 60) })))}
ims=[(s,Image.open('${dir}/f_%d.jpg'%s['f'])) for s in shots]
w,h=ims[0][1].size; cols=4; rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(w*cols,(h+16)*rows),'black'); d=ImageDraw.Draw(S)
for i,(s,im) in enumerate(ims):
  x,y=(i%cols)*w,(i//cols)*(h+16); S.paste(im,(x,y+16)); d.text((x+3,y+2),'%d f%d %s'%(s['id'],s['f'],s['note']),fill='yellow')
S.save('${out}',quality=82)
`;
execFileSync("python3", ["-c", py], { stdio: "inherit" });
