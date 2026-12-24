/** The Clickety valley stands on the table with the Blender toys when they are in, and with the code-made ones when they are not. */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { addModel, useModels } from '../src/core/models';
import { Sim } from '../src/games/clickety-junction/core/sim';
import { MEADOWMERE } from '../src/games/clickety-junction/data/schema';
import { buildDiorama } from '../src/games/clickety-junction/scenes/diorama';
import { shapeOf } from '../src/games/clickety-junction/scenes/sceneryArt';

const LIST = JSON.parse(fs.readFileSync('public/models/clickety-valley/models.json', 'utf8')) as Record<string, { script: string; tris: { lod0: number } }>;
const FILES = Object.keys(LIST);

beforeAll(async () => {
  const brush: unknown = new Proxy(() => brush, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register((parser) => { parser.loadTextureImage = async () => new THREE.Texture(); return { name: 'blank-pictures' }; });
  for (const n of FILES) addModel('clickety-valley', n, await loader.parseAsync(new Uint8Array(fs.readFileSync(`public/models/clickety-valley/${n}.glb`)).buffer, ''));
});
afterEach(() => useModels(true));

const valley = () => { const sim = new Sim(MEADOWMERE, { seed: 1, trains: [] }); return { d: buildDiorama(sim.world, MEADOWMERE), sim }; };
const count = (o: THREE.Object3D) => { let n = 0; o.traverse(() => n++); return n; };

describe('the Clickety valley', () => {
  it('has the parts that move', () => {
    const parts: Record<string, string[]> = { junction_station: ['clock_hour', 'clock_minute'], windmill: ['sails'], mill_house: ['water_wheel'], quarry_hut: ['crane_arm'], farm_barn: ['vane'], signal: ['arm', 'lamp_red', 'lamp_green'], level_crossing: ['gate_L', 'gate_R', 'lamp_L', 'lamp_R'], platform_kit: ['mid', 'ramp'], track_straight: ['sleeper'], goal_cottages: ['part_1', 'part_2', 'part_3'] };
    for (const [file, names] of Object.entries(parts)) for (const p of names) expect(shapeOf(file)?.has(p), `${file} ${p}`).toBe(true);
  });

  it('trees are light, because there are hundreds', () => {
    expect(LIST.tree_round.tris.lod0).toBeLessThanOrEqual(260);
    expect(LIST.tree_pine.tris.lod0).toBeLessThanOrEqual(200);
  });

  it('stands with the toys and without them, and runs', () => {
    for (const on of [true, false]) {
      useModels(on);
      const { d, sim } = valley();
      expect(d.art).toBe(on);
      expect(count(d.group)).toBeGreaterThan(30);
      for (let i = 0; i < 40; i++) d.update(0.05, i * 0.05, sim);
      d.setNight(1);
    }
  });

  it('what the village builds is hidden until it is built, then springs up to its full size', () => {
    for (const on of [true, false]) {
      useModels(on);
      const { d, sim } = valley();
      for (const id of ['cottages', 'bakery', 'bridge', 'waiting_room', 'st_flowers']) {
        const seen = () => { let n = 0; d.group.traverseVisible(() => n++); return n; };
        const before = seen();
        d.showGoal(id, true, true);
        expect(seen(), id).toBeGreaterThan(before);
        for (let i = 0; i < 60; i++) d.update(0.05, i * 0.05, sim);
      }
      d.group.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) expect(o.getWorldScale(new THREE.Vector3()).length()).toBeGreaterThan(0.5); });
    }
  });
});
