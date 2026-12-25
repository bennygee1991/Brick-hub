/** Comet Couriers uses its Blender toys when they are in, and its code-made ones when they are not. */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GAME_ART } from '../src/core/gameArt';
import { addModel, useModels } from '../src/core/models';
import { LATER_ART, rockShape, SHIP_ART, toy } from '../src/games/comet/art';
import { crateModel } from '../src/games/comet/cargo';
import { CARGO, type CargoKind } from '../src/games/comet/economy/rules';
import { JOBS } from '../src/games/comet/jobs';
import { alienRacer, granGalaxy, magpie, owl, parcel, penguin, spaceBus, whale } from '../src/games/comet/models';
import { makeGate } from '../src/games/comet/regions';
import { buildShip, HULLS } from '../src/games/comet/ship';

const FIRST = GAME_ART.comet!.some![0].slice(1);
const ALL = [...FIRST, ...LATER_ART, ...SHIP_ART, 'nova', 'token', 'stamp'];
const list = JSON.parse(fs.readFileSync('public/models/comet/models.json', 'utf8')) as Record<string, { tris: { lod0: number } }>;
const box = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
const size = (o: THREE.Object3D) => box(o).getSize(new THREE.Vector3());
const ship = (id = 'dipper', colour = '#3BA7E8', trim = '#FFD84D') => buildShip({ colour, trim, sticker: 'star' }, { animal: 'fox', colour: '#F5A524' }, undefined, id);

beforeAll(async () => {
  const brush: unknown = new Proxy(() => brush, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register((parser) => { parser.loadTextureImage = async () => new THREE.Texture(); return { name: 'blank-pictures' }; });
  for (const n of new Set(ALL)) addModel('comet', n, await loader.parseAsync(new Uint8Array(fs.readFileSync(`public/models/comet/${n}.glb`)).buffer, ''));
});
afterEach(() => useModels(true));

describe('Comet Couriers toys', () => {
  it('has a file for everything it asks for, and everything made is asked for', () => {
    for (const n of ALL) expect(list[n], n).toBeTruthy();
    expect(Object.keys(list).sort()).toEqual([...new Set(ALL)].sort());
    expect(SHIP_ART.map((s) => s.slice(5)).sort()).toEqual(Object.keys(HULLS).sort());
  });

  it('is about the same size either way, so nothing in the game has to move', () => {
    const makers: Record<string, () => THREE.Object3D> = { penguin, whale, owl: () => owl(), gran: granGalaxy, bus: spaceBus, magpie: () => magpie(), zip: () => alienRacer('zip'), crate: () => crateModel('food'), cake: () => parcel('cake') };
    for (const [n, make] of Object.entries(makers)) {
      const a = size(make()); useModels(false); const b = size(make()); useModels(true);
      for (const k of ['x', 'y', 'z'] as const) expect(a[k] / b[k], `${n} ${k}`).toBeGreaterThan(0.6), expect(a[k] / b[k], `${n} ${k}`).toBeLessThan(1.7);
    }
  });

  it('flaps, wags and turns the parts the game moves', () => {
    for (const on of [true, false]) {
      useModels(on);
      const m = magpie(), pose = () => { const out: number[] = []; m.updateMatrixWorld(true); m.traverse((o) => out.push(...o.matrixWorld.elements)); return out; }, before = pose();
      (m.userData.flap as (t: number) => void)(0.4);
      expect(pose()).not.toEqual(before);
      expect((whale().userData.tail as THREE.Object3D).children.length || (whale().userData.tail as THREE.Mesh).isMesh, String(on)).toBeTruthy();
      const lock = makeGate('central', 0, 0, 0).group.userData.lock as THREE.Object3D;
      expect(lock.visible).toBe(false); expect(lock.children.length).toBeGreaterThan(0);
    }
  });

  it('paints a ship in the child’s own colours, with a seat for their animal and a hook for the rope', () => {
    for (const id of Object.keys(HULLS)) {
      const s = ship(id), paints = new Set<string>();
      s.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m?.name?.startsWith('accent')) paints.add(`${m.name}#${m.color.getHexString()}`); });
      expect([...paints].sort(), id).toEqual(['accent#3ba7e8', 'accent2#ffd84d']);
      expect(s.group.getObjectByName('pilot_seat')!.position.y, id).toBeGreaterThan(0.5);
      s.update(0.1, 1, 0, true, 1);
      expect(size(s.body).z, id).toBeGreaterThan(3);
    }
    // Two ships, two paints: painting one never paints the other
    const a = ship('dipper', '#E5484D'), b = ship('dipper', '#7BC74D');
    const paint = (x: THREE.Object3D) => { let c = ''; x.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m?.name === 'accent') c = m.color.getHexString(); }); return c; };
    expect([paint(a.group), paint(b.group)]).toEqual(['e5484d', '7bc74d']);
  });

  it('has a toy for every parcel in a job and every kind of cargo', () => {
    for (const j of JOBS) if (j.parcel) expect(toy(`parcel_${j.parcel}`), j.id).toBeTruthy();
    for (const k of Object.keys(CARGO) as CargoKind[]) expect(toy(`crate_${k}`), k).toBeTruthy();
  });

  it('has five round friendly rocks, each one plain shape that can be drawn in hundreds', () => {
    for (let i = 1; i <= 5; i++) {
      const g = rockShape(i)!;
      g.computeBoundingSphere();
      expect(g.boundingSphere!.radius, String(i)).toBeGreaterThan(0.8); expect(g.boundingSphere!.radius, String(i)).toBeLessThan(1.45);
      expect(list[`rock_${i}`].tris.lod0).toBeLessThan(900);
    }
    useModels(false);
    expect(rockShape(1)).toBeNull();
  });
});
