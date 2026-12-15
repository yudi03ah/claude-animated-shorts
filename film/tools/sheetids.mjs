// usage: node tools/sheetids.mjs "3,4,14" out.jpg [scale] [k]  -> contact sheet of the listed shot ids (one still each)
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const [ids, out, scale = "0.3", kk = "0.6"] = process.argv.slice(2);
const want = ids.split(",").map(Number);
const shots = JSON.parse(fs.readFileSync("out/shots.json", "utf8")).filter((s) => want.includes(s.id));
const frames = shots.map((s) => Math.round((s.t0 + (s.t1 - s.t0) * Number(kk)) * 30));
const dir = path.resolve("out/sheets/tmp"); fs.mkdirSync(dir, { recursive: true });
execFileSync("node", ["tools/stills.mjs", "src/index.tsx", "Film", `${dir}/f_`, frames.join(","), scale], { stdio: "ignore" });
const py = `
from PIL import Image, ImageDraw
shots=${JSON.stringify(shots.map((s, i) => ({ id: s.id, f: frames[i], note: s.note.slice(0, 70) })))}
ims=[(s,Image.open('${dir}/f_%d.jpg'%s['f'])) for s in shots]
w,h=ims[0][1].size; cols=min(4,len(ims)); rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(w*cols,(h+16)*rows),'black'); d=ImageDraw.Draw(S)
for i,(s,im) in enumerate(ims):
  x,y=(i%cols)*w,(i//cols)*(h+16); S.paste(im,(x,y+16)); d.text((x+3,y+2),'%d f%d %s'%(s['id'],s['f'],s['note']),fill='yellow')
S.save('${out}',quality=82)
`;
execFileSync("python3", ["-c", py], { stdio: "inherit" });
console.log("sheet", out);
