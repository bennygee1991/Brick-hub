/**
 * Joins a car's hundred-odd parts the moment it is built, so it costs a few draws
 * instead of dozens. Each part's colour, shine, metal, lacquer and glow is painted onto its
 * corners, so one material can wear them all and the car looks the same.
 *
 * Parts that move (wheels, a waving driver: `userData.anchor`) keep their own piece. Glass and
 * stickers are joined with others that look alike. Anything unusual is left as it was.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lighter, lookKey } from '../../../core/bake';

let coat: THREE.MeshPhysicalMaterial | null = null;
/** One material for paint, rubber, chrome and lamps: how shiny each part is comes from its corners. */
function carCoat(): THREE.MeshPhysicalMaterial {
  if (coat) return coat;
  coat = new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.08 });
  // (core/engine.ts gives every toy material its soft edge light: keep that)
  const toy = coat.onBeforeCompile;
  coat.onBeforeCompile = (s, r) => {
    toy.call(coat, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf;\nvarying vec4 vSurf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSurf;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vSurf.w;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = vSurf.z;');
  };
  coat.customProgramCacheKey = () => 'turbo-car-coat';
  return coat;
}

const canPaint = (m: THREE.MeshPhysicalMaterial) => m.isMeshStandardMaterial && !m.transparent && !m.map && !m.emissiveMap && !m.normalMap && !m.roughnessMap && !m.alphaMap && !m.flatShading
  && m.side === THREE.FrontSide && !Object.hasOwn(m, 'onBeforeCompile');

/** One part's shape, moved into place, with a list of corners and only the data asked for. */
function placed(src: THREE.BufferGeometry, at: THREE.Matrix4, keep: string[]): THREE.BufferGeometry {
  const g = src.clone(), n = g.attributes.position.count;
  g.morphAttributes = {}; g.clearGroups();
  for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k);
  const ix = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i);
  // A mirrored part would be inside out
  if (at.determinant() < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  g.setIndex(ix);
  return g.applyMatrix4(at);
}

/** `facets` under 1 gives round parts fewer facets, for cars seen from further away. */
export function joinCar(car: THREE.Group, facets = 1): THREE.Group {
  car.updateMatrixWorld(true);
  const groups = new Map<string, { anchor: THREE.Object3D; mat: THREE.Material; geos: THREE.BufferGeometry[]; cast: boolean; recv: boolean; order: number }>();
  const gone: THREE.Mesh[] = [], one = new THREE.Matrix4();
  car.traverseVisible((o) => {
    const me = o as THREE.Mesh, mat = me.material as THREE.MeshPhysicalMaterial;
    if (!me.isMesh || Array.isArray(mat) || !me.geometry.attributes.normal || (me as THREE.SkinnedMesh).isSkinnedMesh) return;
    let anchor: THREE.Object3D = me;
    while (anchor !== car && !anchor.userData.anchor) anchor = anchor.parent!;
    if (anchor === me) return;
    const painted = canPaint(mat);
    if (!painted && !mat.transparent && !mat.map) return;
    const rel = anchor.matrixWorld.clone().invert().multiply(me.matrixWorld);
    const src = facets < 1 ? lighter(me.geometry, rel.getMaxScaleOnAxis() * (me.geometry.type === 'RoundedBoxGeometry' ? 1 : facets)) : me.geometry;
    const key = `${anchor.uuid}|${painted ? 'coat' : lookKey(mat)}|${painted ? '' : me.renderOrder}`;
    let gr = groups.get(key);
    if (!gr) groups.set(key, gr = { anchor, mat: painted ? carCoat() : mat, geos: [], cast: false, recv: false, order: me.renderOrder });
    gr.cast ||= me.castShadow; gr.recv ||= me.receiveShadow;
    const inst = me as THREE.InstancedMesh, many = inst.isInstancedMesh ? inst.count : 1;
    for (let k = 0; k < many; k++) {
      const at = inst.isInstancedMesh ? (inst.getMatrixAt(k, one), rel.clone().multiply(one)) : rel;
      const g = placed(src, at, painted ? ['position', 'normal', ...(mat.vertexColors ? ['color'] : [])] : ['position', 'normal', ...(mat.map ? ['uv'] : [])]);
      if (painted) {
        const n = g.attributes.position.count, had = g.attributes.color, col = new Float32Array(n * 3), surf = new Float32Array(n * 4);
        // How strongly it glows, against its own colour
        const lum = (c: THREE.Color) => c.r + c.g + c.b, glow = mat.emissiveIntensity * lum(mat.emissive) / Math.max(0.01, lum(mat.color));
        for (let i = 0; i < n; i++) {
          col[i * 3] = mat.color.r * (had ? had.getX(i) : 1); col[i * 3 + 1] = mat.color.g * (had ? had.getY(i) : 1); col[i * 3 + 2] = mat.color.b * (had ? had.getZ(i) : 1);
          surf[i * 4] = mat.roughness; surf[i * 4 + 1] = mat.metalness; surf[i * 4 + 2] = mat.clearcoat ?? 0; surf[i * 4 + 3] = glow;
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('surf', new THREE.BufferAttribute(surf, 4));
      }
      gr.geos.push(g);
    }
    gone.push(me);
  });
  for (const gr of groups.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(gr.geos, false), gr.mat);
    gr.geos.forEach((g) => g.dispose());
    // (a far car's wheels are inside its own shadow)
    mesh.castShadow = gr.cast && (facets >= 0.5 || gr.anchor === car); mesh.receiveShadow = gr.recv; mesh.renderOrder = gr.order;
    mesh.userData.joined = true;
    gr.anchor.add(mesh);
  }
  for (const m of gone) {
    // Keep a holder where something else hangs from this part
    if (m.children.length) { const g = new THREE.Group(); g.position.copy(m.position); g.quaternion.copy(m.quaternion); g.scale.copy(m.scale); g.add(...m.children); m.parent!.add(g); }
    m.removeFromParent();
  }
  return car;
}

/** Frees the joined shapes of a car that is leaving. */
export function dropCar(car: THREE.Object3D): void {
  car.traverse((o) => { if (o.userData.joined) (o as THREE.Mesh).geometry.dispose(); });
}
