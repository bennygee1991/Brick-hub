/**
 * Keeps the child's train in sight: anything tall that stands between the camera
 * and the train thins out into dots, like a painted net, and comes back once the
 * train has gone by. It is done in the scenery's own paint, so it adds nothing to draw.
 */
import * as THREE from 'three';

export interface Veil {
  /** Where the camera is (null: nothing needs to thin out) and where the train is. */
  set(camera: THREE.Vector3 | null, train: THREE.Vector3, dt: number): void;
  dispose(): void;
}

export function seeThrough(root: THREE.Object3D): Veil {
  const u = { cjCam: { value: new THREE.Vector3() }, cjTrain: { value: new THREE.Vector3() }, cjOn: { value: 0 } };
  const made = new Map<THREE.Material, THREE.Material>();
  // A copy of each paint, because the paints themselves are shared with the rest of the town.
  const veiled = (m: THREE.Material) => {
    let c = made.get(m);
    if (!c) {
      // Lamps and windows that glow at night belong to the valley and must stay the ones it changes.
      c = m.userData.glows ? m : m.clone();
      c.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, u);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCjAt;')
          .replace('#include <project_vertex>', `#include <project_vertex>
vec4 cjAt = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
cjAt = instanceMatrix * cjAt;
#endif
vCjAt = (modelMatrix * cjAt).xyz;`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCjAt; uniform vec3 cjCam; uniform vec3 cjTrain; uniform float cjOn;')
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (cjOn > 0.0) {
  vec3 cjWay = cjTrain - cjCam;
  float cjK = dot(vCjAt - cjCam, cjWay) / dot(cjWay, cjWay);
  // Clear of the ground, in front of the train, and near the line of sight
  if (cjK > 0.0 && cjK < 0.98 && vCjAt.y > cjTrain.y + 0.4) {
    float cjFar = distance(vCjAt, cjCam + cjWay * cjK);
    float cjSee = cjOn * (1.0 - smoothstep(0.55, 1.05, cjFar));
    float cjDot = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (cjDot < cjSee * 0.9) discard;
  }
}`);
      };
      c.customProgramCacheKey = () => 'cj-see-through';
      made.set(m, c);
    }
    return c;
  };
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material) && (m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) m.material = veiled(m.material);
  });
  return {
    set(camera, train, dt) {
      const want = camera ? 1 : 0;
      u.cjOn.value += Math.sign(want - u.cjOn.value) * Math.min(Math.abs(want - u.cjOn.value), dt / 0.3);
      if (camera) u.cjCam.value.copy(camera);
      u.cjTrain.value.copy(train);
    },
    dispose() { made.forEach((m) => m.dispose()); made.clear(); },
  };
}
