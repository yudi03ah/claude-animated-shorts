// Test stage: painted floor + backdrop (character sheets, look checks)
import * as THREE from "three";
import { Batch, lam, boxGeo, V } from "../../engine/build";
import { cobbleHD, stoneHD } from "../../engine/paint";
import { SETS } from "./index";
SETS.blank = () => {
  const group = new THREE.Group(), b = new Batch();
  const floor = lam("blankFloor", () => ({ map: cobbleHD() }));
  if (floor.map) { floor.map.repeat.set(4, 4); }
  b.add(boxGeo(V(-20, -0.2, -20), V(20, 0, 20), 4), floor);
  b.add(boxGeo(V(-20, 0, -8), V(20, 6, -7.5), 3), lam("blankWall", () => ({ map: stoneHD("towerHD") })));
  b.build(group);
  return { group };
};
