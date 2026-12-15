// The underpass tunnel (tunnel coordinates): a vaulted concrete tube along -z from z = 0 to -90 (radius 3.4, floor at
// y = 0), ribs every 4 m, wall lamps every 8 m with warm pools, puddles, cables; the far mouth (z = -90) is a bright
// warm opening onto the old district.
import * as THREE from "three";
import { Batch, lam, boxGeo, V } from "../../engine/build";
import { NOINK } from "../../engine/ink";
import { SETS, FilmSet } from "./index";
import { concreteTex, asTex } from "./citypaint";
import { col, glow } from "./kit";
import { softDisc } from "./hall";
SETS.tunnel = (): FilmSet => {
  const group = new THREE.Group(); group.name = "tunnel";
  const b = new Batch(), conc = lam("tunConc", () => ({ map: asTex(concreteTex("tunC", "#a8a296"), 1, 1), side: THREE.BackSide }));
  const tube = new THREE.CylinderGeometry(3.4, 3.4, 90, 28, 1, true, -Math.PI / 2, Math.PI); tube.rotateX(Math.PI / 2); tube.rotateZ(0); tube.translate(0, 0.6, -45);
  const uv = tube.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 22);
  b.add(tube, conc);
  b.add(boxGeo(V(-3.4, -0.2, -90), V(3.4, 0, 0), 3), lam("tunFloor", () => ({ map: asTex(concreteTex("tunF", "#6f6a62"), 1, 1) })));
  for (let z = -2; z > -90; z -= 4) { const r = new THREE.TorusGeometry(3.38, 0.12, 6, 20, Math.PI); r.translate(0, 0.6, z); b.add(r, col("#8a8478")); }
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 90, 6).rotateX(Math.PI / 2).translate(s * 3.0, 2.4, -45), col("#2a2d36"));
  const lampM = glow("tunLamp", "#ffd08a", 2.6), poolM = new THREE.MeshBasicMaterial({ map: softDisc(), color: new THREE.Color(0.5, 0.36, 0.18), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (let z = -4; z > -88; z -= 8) for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.24), lampM); l.position.set(s * 3.05, 2.6, z); group.add(l);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2), poolM); p.position.set(s * 1.8, 0.02, z); p.layers.set(NOINK); group.add(p);
  }
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.6, 1.9), fog: false })); mouth.position.set(0, 0.6, -89.9); group.add(mouth);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 0.6), mouth.material); sq.position.set(0, 0.3, -89.9); group.add(sq);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: new THREE.Color(1.6, 1.3, 0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.position.set(0, 2, -88); halo.scale.set(18, 12, 1); halo.layers.set(NOINK); group.add(halo);
  b.build(group);
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = true; o.receiveShadow = true; } });
  return { group };
};
