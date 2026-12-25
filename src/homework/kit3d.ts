/**
 * The Blender classroom (art/blender/classroom/). The room is built
 * from simple shapes first, and each piece is swapped for its model when it arrives. With no models,
 * or no connection, the simple room stays and everything still works.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { plain } from '../core/bake';
import { cloneModel, loadSome, recolour } from '../core/models';
import type { ActivityId } from './activities';
import { hasTable3d } from './workshop/table3d';

/** What goes on a plain table, for the ones without a set of their own. */
const TOPS: Partial<Record<ActivityId, string>> = { rocket: 'top_rocket', spell: 'top_spell', discover: 'top_discover', french: 'top_french' };
export const FLOWERS = 6;
export const KIT = [
  'classroom_shell', 'station_door', 'whiteboard', 'trophy_shelf', 'sticker_cupboard', 'activity_table', 'stools', 'rug_main', 'rug_maths', 'rug_words', 'rug_world', 'rug_arcade',
  'biscuit', 'carrot', 'ticket_printer', 'hutch', 'window_box', 'butterfly', ...Array.from({ length: FLOWERS }, (_, i) => `flower_${i}`),
  'frame_house', 'frame_rainbow', 'frame_biscuit', 'book_stack', 'paint_pots', 'crayon_pot', ...Object.values(TOPS),
];
export const loadKit = (): Promise<void> => loadSome('classroom', KIT, 60_000);

/** One piece of the kit, in this child's colours, or null if it isn't here. */
export function kitPiece(name: string, colours: { accent?: string; accent2?: string } = {}): THREE.Object3D | null {
  const m = cloneModel('classroom', name, { lod: false });
  if (!m) return null;
  for (const [k, c] of Object.entries(colours)) if (c) recolour(m, k, c);
  // The game says what moves; nothing here has movements of its own
  m.traverse((o) => { o.castShadow = o.castShadow && !/^(classroom_shell|rug_|whiteboard|frame_)/.test(name); });
  return m;
}
/**
 * Join everything in a group that never moves on its own, so a shelf of tiny pieces is quick to draw.
 * `keep` says which parts to leave alone. Labels and moving the whole group still work.
 */
export function gather(root: THREE.Object3D, keep: (o: THREE.Object3D) => boolean = () => false): THREE.Object3D {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), kinds = new Map<string, THREE.Mesh[]>();
  const look = (o: THREE.Object3D) => {
    if (keep(o)) return;
    const m = o as THREE.Mesh, a = m.material as THREE.MeshStandardMaterial;
    if (m.isMesh && o.visible && !Array.isArray(a) && m.geometry.attributes.normal && m.matrixWorld.determinant() > 0) {
      // Plain paints can share: each piece's colour goes on its corners
      const plainPaint = a.type === 'MeshStandardMaterial' && !a.map && !a.normalMap && !a.transparent && !a.emissive.getHex() && a.metalness < 0.1;
      const key = `${plainPaint ? 'paint' : a.uuid + (m.geometry.attributes.color ? 'c' : '')}|${m.castShadow}`;
      kinds.set(key, [...(kinds.get(key) ?? []), m]);
    }
    if (o.visible) o.children.forEach(look);
  };
  look(root);
  for (const [key, list] of kinds) {
    if (list.length < 2) continue;
    const paint = key.startsWith('paint'), first = list[0].material as THREE.MeshStandardMaterial;
    const geos = list.map((m) => {
      const from = m.geometry, a = m.material as THREE.MeshStandardMaterial, g = new THREE.BufferGeometry(), had = a.vertexColors ? from.attributes.color as THREE.BufferAttribute : undefined, count = from.attributes.position.count;
      g.setAttribute('position', plain(from.attributes.position as THREE.BufferAttribute));
      g.setAttribute('normal', plain(from.attributes.normal as THREE.BufferAttribute));
      if (first.map && !paint) g.setAttribute('uv', from.attributes.uv ? plain(from.attributes.uv as THREE.BufferAttribute) : new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      if (paint || had) {
        const col = new Float32Array(count * 3), c = paint ? a.color : new THREE.Color(1, 1, 1);
        for (let i = 0; i < count; i++) { col[i * 3] = c.r * (had?.getX(i) ?? 1); col[i * 3 + 1] = c.g * (had?.getY(i) ?? 1); col[i * 3 + 2] = c.b * (had?.getZ(i) ?? 1); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      }
      g.setIndex(from.index ? Array.from(from.index.array) : Array.from({ length: count }, (_, i) => i));
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    });
    const all = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!all) continue;
    const one = new THREE.Mesh(all, paint ? (paints ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })) : first);
    one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow;
    list.forEach((m) => m.removeFromParent());
    root.add(one);
  }
  return root;
}
let paints: THREE.Material | null = null;
/** Swap what a group holds for its model. Says whether it did. */
export function dress(group: THREE.Object3D, name: string, colours?: { accent?: string; accent2?: string }): THREE.Object3D | null {
  const m = kitPiece(name, colours);
  if (m) { group.clear(); group.add(m); }
  return m;
}
/** A round oak table in an area's colour, with its things on top. */
export function kitTable(id: ActivityId, colour: string): THREE.Object3D | null {
  const top = !hasTable3d(id) && TOPS[id] ? kitPiece(TOPS[id]!) : null, table = top && kitPiece('activity_table', { accent: colour });
  if (!top || !table) return null;
  const g = new THREE.Group();
  top.position.y = 0.91;
  g.add(table, top);
  return g;
}
/** Three seats in an area's colour. */
export const kitStools = (colour: string): THREE.Object3D | null => kitPiece('stools', { accent: colour });
