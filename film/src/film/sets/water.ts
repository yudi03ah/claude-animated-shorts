// Stylised water (canal, flood, wave wall): depth-tinted blue with drifting foam marks and crest highlights.
import * as THREE from "three";
import { untone } from "../../engine/shade";
const cache = new Map<string, THREE.ShaderMaterial>();
export const waterMat = (key: string, near: string, deep: string, foam = false, wall = false) => {
  let m = cache.get(key);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, cN: { value: untone(near) }, cD: { value: untone(deep) }, foam: { value: foam ? 1 : 0 }, wall: { value: wall ? 1 : 0 } },
    vertexShader: `varying vec3 vW; varying vec2 vU; varying vec3 vN; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time; uniform vec3 cN; uniform vec3 cD; uniform float foam; uniform float wall; varying vec3 vW; varying vec2 vU; varying vec3 vN;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 p = (wall > 0.5) ? vec2(atan(vW.z, vW.x) * 40.0, vW.y * 2.0) : vW.xz * 0.25;
        float a = n(p + vec2(time * 0.6, time * 0.2)) * 0.6 + n(p * 2.7 - time * 0.4) * 0.4;
        vec3 c = mix(cD, cN, smoothstep(0.25, 0.85, a));
        float crest = smoothstep(0.72, 0.8, a) * (0.5 + 0.5 * foam);
        c = mix(c, vec3(0.92, 0.97, 1.0), crest * 0.8);
        if (wall > 0.5) { float top = smoothstep(0.6, 1.0, vU.y); c = mix(c, vec3(0.95, 0.98, 1.0), top * 0.85); }
        vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - abs(dot(normalize(vN), V)), 3.0);
        c += fr * vec3(0.12, 0.16, 0.22);
        gl_FragColor = vec4(c, wall > 0.5 ? 0.92 : 0.96); }`,
    transparent: true, side: THREE.DoubleSide,
  });
  cache.set(key, m);
  return m;
};
