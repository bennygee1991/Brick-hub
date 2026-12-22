/**
 * Turns a toy built from many little shapes into one shape with its colours
 * painted on, so a van or a character costs one draw instead of dozens.
 * Pictures (number plates) are left off, and glass is painted solid.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lighter } from '../../../core/bake';

let skin: THREE.MeshStandardMaterial | null = null;
export function onePiece(o: THREE.Object3D, skip: THREE.Object3D[] = []): THREE.Mesh {
  o.updateMatrixWorld(true);
  const inv = o.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), geos: THREE.BufferGeometry[] = [];
  const visit = (x: THREE.Object3D) => {
    if (skip.includes(x)) return;
    const me = x as THREE.Mesh, m = me.material as THREE.MeshStandardMaterial;
    if (me.isMesh && !m.map && !(me as THREE.SkinnedMesh).isSkinnedMesh) {
      m4.multiplyMatrices(inv, me.matrixWorld);
      const src = lighter(me.geometry, m4.getMaxScaleOnAxis()), g = src.index ? src.toNonIndexed() : src.clone();
      const had = g.attributes.color;
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.applyMatrix4(m4);
      const n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        m.color.toArray(c, i * 3);
        // (a Blender model has its own colours painted on already)
        if (had && m.vertexColors) { c[i * 3] *= had.getX(i); c[i * 3 + 1] *= had.getY(i); c[i * 3 + 2] *= had.getZ(i); }
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      geos.push(g);
    }
    x.children.forEach(visit);
  };
  visit(o);
  skin ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
  const mesh = new THREE.Mesh(mergeGeometries(geos, false), skin);
  geos.forEach((g) => g.dispose());
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
