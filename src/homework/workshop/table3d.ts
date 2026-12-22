/** The workbench that stands in for the Times Tables table in the classroom (art/blender/homework/workshop_table_set.py). */
import type * as THREE from 'three';
import { cloneModel, loadSome } from '../../core/models';

/** In the background, so it may come late on a slow connection. */
export const loadTable3d = (): Promise<void> => loadSome('homework', ['workshop_table_set'], 60_000);
export const table3d = (): THREE.Object3D | null => cloneModel('homework', 'workshop_table_set', { lod: false });

/** The toy robot waves while a child stands at its bench. `on` is false to put its arm down. */
export function waveTable(bench: THREE.Object3D, on: boolean, t: number): void {
  const arm = bench.getObjectByName('mini_arm');
  if (arm) arm.rotation.z = on ? 2.4 + 0.35 * Math.sin(t * 9) : 0;
}
