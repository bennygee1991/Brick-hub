/** The tables that have a model of their own in the classroom: the workbench, the board game, Dot's kiosk and Penny's cabinet (art/blender/homework/*_table_set.py). */
import type * as THREE from 'three';
import { cloneModel, loadSome } from '../../core/models';
import type { ActivityId } from '../activities';

const SETS: Partial<Record<ActivityId, string>> = { tables: 'workshop_table_set', maths3: 'quest_table_set', tricky: 'dt_table_set', arcade: 'arcade_table_set' };
export const hasTable3d = (id: ActivityId): boolean => id in SETS;

/** In the background, so it may come late on a slow connection. */
export const loadTable3d = (id: ActivityId): Promise<void> => loadSome('homework', [SETS[id]!], 60_000);
export const table3d = (id: ActivityId): THREE.Object3D | null => cloneModel('homework', SETS[id]!, { lod: false });

/** The toy robot waves while a child stands at its bench. `on` is false to put its arm down. */
export function waveTable(bench: THREE.Object3D, on: boolean, t: number): void {
  const arm = bench.getObjectByName('mini_arm');
  if (arm) arm.rotation.z = on ? 2.4 + 0.35 * Math.sin(t * 9) : 0;
}
