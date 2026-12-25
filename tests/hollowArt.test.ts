import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_ART } from '../src/core/gameArt';
import { buildingModel, dockModel, frontDoor, glowStone, gobblegrub, hazel, itemModel, lumenModel, oldGranite, pebblingModel, plantModel, storeRack, toasty, warmPipe } from '../src/games/hollow/models';
import { createHerd } from '../src/games/hollow/herd';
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

describe('the Hollow\'s people and hill, made in Blender', () => {
  const PEOPLE = ['pebbling', 'hat_0', 'hat_1', 'hat_2', 'hat_3', 'hat_4', 'hat_5', 'granite', 'hazel', 'gobblegrub', 'crumb_ball', 'toasty', 'lumen'];
  const HILL = ['block_soil', 'block_grass', 'block_rock', 'block_bedrock', 'block_cap', 'block_warm', 'block_vein', ...[0, 1, 2, 3, 4, 5].map((i) => `wall_${i}`), 'ladder', 'shards'];

  it('has a light file for each', () => {
    for (const n of [...PEOPLE, ...HILL, 'front_door', 'dock', 'glow_stone', 'dais', 'lanterns', 'pipe_hub', 'pipe_arm']) {
      expect(fs.existsSync(`public/models/hollow/${n}.glb`), n).toBe(true);
      // There are hundreds of blocks in view at once
      expect(list[n].tris.lod0, n).toBeLessThan(HILL.includes(n) ? 210 : 3000);
    }
    const faces = JSON.parse(fs.readFileSync('public/assets/sprites/hollow/faces.json', 'utf8')) as { frames: Record<string, unknown> };
    expect(Object.keys(faces.frames).sort()).toEqual(['granite', 'grub', 'hazel', 'lumen', 'toasty'].map((f) => `face_${f}`));
  });

  it('keeps the drawn people, moving, when no file has loaded', () => {
    const o = { walking: true, working: false, asleep: false, feeling: 'happy' as const, face: 1 as const };
    const p = pebblingModel('#7BAE4E');
    p.update(0.1, 1, o); p.update(0.1, 1.1, { ...o, feeling: 'hungry' });
    expect(p.mouth.rotation.z).toBe(0);
    p.update(0.1, 1.2, o);
    expect(p.mouth.rotation.z).toBeCloseTo(Math.PI);
    for (const m of [oldGranite(), hazel(), gobblegrub().group, toasty(), lumenModel(), glowStone(), dockModel(), warmPipe(3, true)]) expect(meshes(m)).toBeGreaterThan(0);
    expect(frontDoor()).toBeNull();
    expect(lumenModel().userData.shut.length).toBeGreaterThan(0);
  });

  it('draws things that share a shape together, and leaves out what is off the screen', () => {
    const scene = new THREE.Scene(), home = new THREE.Group(), geo = new THREE.BoxGeometry(), paint = new THREE.MeshBasicMaterial(), other = new THREE.MeshBasicMaterial();
    scene.add(home);
    for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(geo, paint); m.position.y = -i; home.add(m); }
    const alone = new THREE.Mesh(geo, other); home.add(alone);
    const herd = createHerd(scene, [home], (m) => m === paint);
    herd.gather(-100, 100);
    const all = () => scene.children.filter((c) => (c as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh[];
    expect(all().map((m) => m.count)).toEqual([20]);
    const at = new THREE.Matrix4(); all()[0].getMatrixAt(3, at);
    expect(at.elements[13]).toBe(-3); // still there after making room for more
    expect(home.children[0].layers.mask).toBe(0);
    expect(alone.layers.mask).not.toBe(0);
    herd.gather(-5, 0);
    expect(all()[0].count).toBe(7);
    home.children[0].visible = false;
    herd.gather(-5, 0);
    expect(all()[0].count).toBe(6);
    herd.drop();
    expect(all().length).toBe(0);
  });
});
