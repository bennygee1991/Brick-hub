/**
 * The Blender block kit (art/blender/blocks/blocks_core.py) as plain shapes the game can draw hundreds of at once.
 * Each block becomes one shape with its colours painted on, plus a see-through or glowing one where it has such a part.
 * If the file did not load, everything here answers null and view.ts draws its own code-made blocks.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { plain, rgb } from '../../core/bake';
import { cloneModel } from '../../core/models';
import { B } from './world';

export const KIT_NAMES: Partial<Record<number, string>> = {
  [B.Grass]: 'grass', [B.Dirt]: 'soil', [B.Stone]: 'stone', [B.Base]: 'base', [B.Wood]: 'wood', [B.Leaves]: 'leaves', [B.Sand]: 'sand', [B.Water]: 'water', [B.Gem]: 'gemstone',
  [B.Brick]: 'bricks', [B.Glass]: 'glass', [B.Plank]: 'planks', [B.Tnt]: 'tnt', [B.Lamp]: 'lamp',
  [B.Red]: 'brick_red', [B.Yellow]: 'brick_yellow', [B.Blue]: 'brick_blue', [B.Green]: 'brick_green', [B.Ladder]: 'ladder', [B.Stairs]: 'stairs', [B.StairsL]: 'stairs',
};

export interface Piece { solid: THREE.BufferGeometry | null; glass: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null }

/** The parts of one node of a model, joined up around the node's own origin. Null if the model or the node is missing. */
export function piece(name: string, model = 'blocks_core', area = 'blocks'): Piece | null {
  const root = cloneModel(area, model, { lod: false });
  const node = name ? root?.getObjectByName(name) : root;
  if (!root || !node) return null;
  root.updateWorldMatrix(true, true);
  const home = node.matrixWorld.clone().invert(), found: Record<keyof Piece, THREE.BufferGeometry[]> = { solid: [], glass: [], glow: [] };
  node.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const from = m.geometry, g = new THREE.BufferGeometry(), look = (m.material as THREE.Material).name;
    g.setAttribute('position', plain(from.attributes.position as THREE.BufferAttribute));
    g.setAttribute('normal', plain(from.attributes.normal as THREE.BufferAttribute));
    g.setAttribute('color', rgb(from.attributes.color as THREE.BufferAttribute));
    if (from.index) g.setIndex(Array.from(from.index.array));
    // The file keeps small numbers and puts the size back in the node: undo that too
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(home, m.matrixWorld));
    found[look === 'glass' || look === 'glow' ? look : 'solid'].push(g);
  });
  const join = (l: THREE.BufferGeometry[]) => (l.length ? mergeGeometries(l) : null);
  return { solid: join(found.solid), glass: join(found.glass), glow: join(found.glow) };
}

/** One kind of block, ready to draw. */
export function block(k: number): Piece | null {
  const p = KIT_NAMES[k] ? piece(`block_${KIT_NAMES[k]}`) : null;
  if (p && k === B.StairsL) p.solid?.rotateY(Math.PI);
  return p;
}
