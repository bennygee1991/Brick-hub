/** Clickety Junction uses its Blender trains when they are in, and its code-made ones when they are not. */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { addModel, useModels } from '../src/core/models';
import { YARD_CARS, YARD_TRAINS } from '../src/games/clickety-junction/core/yard';
import { carSpec, trainSpec } from '../src/games/clickety-junction/data/schema';
import { CAR_FILE, ENGINE_FILE, LOAD_FILE, artReady, loadGeo } from '../src/games/clickety-junction/scenes/trainArt';
import { carModel, engineModel } from '../src/games/clickety-junction/scenes/trainModels';

const FILES = [...Object.values(ENGINE_FILE), ...Object.values(CAR_FILE), ...Object.values(LOAD_FILE)];
const box = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
const meshes = (o: THREE.Object3D) => { let n = 0; o.traverse((m) => { if ((m as THREE.Mesh).isMesh) n++; }); return n; };

beforeAll(async () => {
  const brush: unknown = new Proxy(() => brush, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register((parser) => { parser.loadTextureImage = async () => new THREE.Texture(); return { name: 'blank-pictures' }; });
  for (const n of FILES) addModel('clickety', n, await loader.parseAsync(new Uint8Array(fs.readFileSync(`public/models/clickety/${n}.glb`)).buffer, ''));
});
afterEach(() => useModels(true));

describe('Clickety Junction trains', () => {
  it('has a file for every engine and car the Yard sells', () => {
    for (const t of YARD_TRAINS) expect(ENGINE_FILE[t], t).toBeTruthy();
    for (const c of YARD_CARS) expect(CAR_FILE[c], c).toBeTruthy();
    expect(artReady()).toBe(true);
  });

  it('every engine is the length the railway thinks it is, stands on the rails, and has wheels and a cab', () => {
    for (const t of YARD_TRAINS) {
      const m = engineModel(trainSpec(t), { number: 7 });
      const b = box(m.root), size = b.getSize(new THREE.Vector3());
      expect(m.art, t).toBe(true);
      expect(Math.abs(size.x - trainSpec(t).length), t).toBeLessThan(0.16);
      expect(b.min.y, t).toBeGreaterThan(-0.02); expect(b.min.y, t).toBeLessThan(0.02);
      expect(m.wheels.length, t).toBeGreaterThanOrEqual(2);
      expect(m.cab, t).toBeTruthy();
      // Steam and smoke come from a chimney; the big diesel has fans on its roof instead
      expect(!!m.chimney || !!m.fans?.length, t).toBe(true);
      expect(m.plates!.length, t).toBe(2);
      // Few enough pieces for a phone
      expect(meshes(m.root), t).toBeLessThanOrEqual(18);
    }
  });

  it('every car is the right length, and goods wagons show nought to five loads', () => {
    for (const c of Object.keys(CAR_FILE)) {
      const m = carModel(carSpec(c));
      expect(m.art, c).toBe(true);
      expect(Math.abs(box(m.root).getSize(new THREE.Vector3()).x - carSpec(c).length), c).toBeLessThan(0.14);
      expect(m.wheels.length, c).toBeGreaterThanOrEqual(2);
      expect(meshes(m.root), c).toBeLessThanOrEqual(9);
      if (['open', 'hopper', 'milk', 'logs'].includes(c)) expect(m.load!.count, c).toBe(0);
    }
    for (const k of Object.keys(LOAD_FILE)) expect(loadGeo(k)!.attributes.position.count, k).toBeGreaterThan(0);
  });

  it('paints the engine in the child\'s own colour, and leaves another child\'s alone', () => {
    const tone = (hex: string) => {
      const m = engineModel({ ...trainSpec('tank'), colour: hex });
      const c = new THREE.Color(hex);
      let n = 0;
      m.root.traverse((o) => { const a = (o as THREE.Mesh).geometry?.attributes.color; if (a) for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) / (c.r || 1) - a.getZ(i) / (c.b || 1)) < 0.02 && a.getX(i) > 0.5 * c.r && a.getY(i) <= c.g * 1.02) n++; });
      return n;
    };
    expect(tone('#3BA7E8')).toBeGreaterThan(200);
    expect(tone('#E5484D')).toBeGreaterThan(200);
  });

  it('still has every train when the files are missing', () => {
    useModels(false);
    for (const t of YARD_TRAINS) expect(meshes(engineModel(trainSpec(t)).root), t).toBeGreaterThan(3);
    for (const c of YARD_CARS) expect(meshes(carModel(carSpec(c)).root), c).toBeGreaterThan(2);
  });
});
