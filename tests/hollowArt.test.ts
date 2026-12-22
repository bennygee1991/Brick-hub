import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_ART } from '../src/core/gameArt';
import { buildingModel, itemModel, plantModel, storeRack } from '../src/games/hollow/models';
import { BUILDINGS } from '../src/games/hollow/sim';
import * as THREE from 'three';

const list = JSON.parse(fs.readFileSync('public/models/hollow/models.json', 'utf8')) as Record<string, { tris: Record<string, number> }>;
const meshes = (o: THREE.Object3D) => { let n = 0; o.traverse((q) => { if ((q as THREE.Mesh).isMesh) n++; }); return n; };

describe('the Hollow\'s Blender models', () => {
  it('has a file for each piece the game asks for, and each is light', () => {
    const want = ['bed', 'lamp', 'table', 'rug', 'door', 'kitchen', 'stove', 'toybox', 'broom', 'store', 'shroomlamp', 'crystallamp', 'findshelf',
      ...['berries', 'mushrooms'].flatMap((k) => [0, 1, 2, 3].map((n) => `${k}_${n}`)), 'tree_1', 'tree_2', 'tree_3', ...['food', 'wood', 'stone', 'gem', 'mess'].map((k) => `item_${k}`),
      'bunting', 'feast', 'cap_stem', 'cap_top', 'giant_0', 'pool', 'raft', 'bridge'];
    for (const n of want) {
      expect(list[n], n).toBeTruthy();
      expect(fs.existsSync(`public/models/hollow/${n}.glb`), n).toBe(true);
      expect(list[n].tris.lod0, n).toBeLessThan(n === 'kitchen' ? 1900 : 1500);
    }
    expect(GAME_ART.hollow?.models).toEqual(['hollow']);
  });

  it('still draws everything in code when no file has loaded', () => {
    for (const b of BUILDINGS) expect(meshes(buildingModel(b.id)), b.id).toBeGreaterThan(0);
    for (const k of ['food', 'wood', 'stone', 'gem', 'mess'] as const) expect(meshes(itemModel(k))).toBeGreaterThan(0);
    for (const k of ['berries', 'mushrooms', 'tree', 'giant'] as const) for (const st of [0, 1, 2] as const) expect(meshes(plantModel(k, st, 0.5))).toBeGreaterThan(0);
    expect(meshes(storeRack())).toBeGreaterThan(0);
  });
});
