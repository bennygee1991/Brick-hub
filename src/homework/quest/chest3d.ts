/**
 * The treasure chest in 3D for the classroom shelf (art/blender/homework/quest_chest.py). Its lid is the part called
 * `lid`. Null until the model is in: the shelf then uses its own simple shapes.
 */
import type * as THREE from 'three';
import { cloneModel, loadSome } from '../../core/models';

export const loadChest3d = (): Promise<void> => loadSome('homework', ['quest_chest'], 60_000);
/** How far back the lid goes (about x). */
export const CHEST_OPEN = -1.5;
/** The model is 1.2 wide; its place on the shelf is about 0.78. */
const SIZE = 0.65;

export function chest3d(): THREE.Object3D | null {
  const model = cloneModel('homework', 'quest_chest', { lod: false });
  model?.scale.setScalar(SIZE);
  return model;
}
