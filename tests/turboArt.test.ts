/** Turbo Town uses its Blender models when they are in, and its code-made ones when they are not. */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { addModel, useModels } from '../src/core/models';
import { act, lightFigure, sayHello } from '../src/games/turbo/art/characters';
import { doughnut, patrolCar, stickyVan, turboCup } from '../src/games/turbo/art/stickyVan';
import { grandstand, racer, trafficCone, tyreStack } from '../src/games/turbo/art/kit';
import { onePiece } from '../src/games/turbo/art/onePiece';
import { many, parts, toy } from '../src/games/turbo/art/toys';
import { TRACKS } from '../src/games/turbo/world/tracks';
import { buildTrack } from '../src/games/turbo/art/trackModel';

const have = (n: string) => fs.existsSync(`public/models/turbo/${n}.glb`);
const FILES = ['kit_track', 'kit_trackside', 'prop_startarch_14', 'prop_boostpad', 'prop_stand', 'prop_doughnut', 'prop_turbocup', 'car_police', 'car_doughnutvan', 'char_helmet', 'char_hattie', 'char_raccoon'];
const size = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); };

beforeAll(async () => {
  // Signs are painted on a canvas, which the test browser has not got: this one takes anything and does nothing
  const brush: unknown = new Proxy(() => brush, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    // (there are no pictures in a test, so a blank one stands in)
    .register((parser) => { parser.loadTextureImage = async () => new THREE.Texture(); return { name: 'blank-pictures' }; });
  for (const n of FILES) {
    const b = fs.readFileSync(`public/models/turbo/${n}.glb`);
    addModel('turbo', n, await loader.parseAsync(new Uint8Array(b).buffer, ''));
  }
});
afterEach(() => useModels(true));

describe('Turbo Town art', () => {
  it('has a start arch for every width of road', () => {
    for (const t of TRACKS) expect(have(`prop_startarch_${Math.round(t.width)}`), t.id).toBe(true);
  });

  it('hands out pieces as plain numbers, so they can be merged with shapes made in code', () => {
    const p = parts('kit_trackside', { node: 'cone' })!;
    expect(p.length).toBeGreaterThan(0);
    for (const { geo } of p) for (const [k, a] of Object.entries(geo.attributes)) { expect(a.array).toBeInstanceOf(Float32Array); if (k === 'color') expect(a.itemSize).toBe(3); }
    expect(size(toy('kit_trackside', { node: 'cone' })!).y).toBeCloseTo(0.6, 1);
    // The shapes are shared, not made again
    expect(parts('kit_trackside', { node: 'cone' })).toBe(p);
    expect(parts('kit_trackside', { node: 'no_such_part' })).toBeNull();
    const row = many('kit_track', { node: 'fence_post' }, 5, (i, at) => at.position.set(i, 0, 0))!;
    expect((row.children[0] as THREE.InstancedMesh).count).toBe(5);
  });

  const things: [string, () => THREE.Object3D][] = [
    ['doughnut', () => doughnut(1)], ['van', stickyVan], ['police car', () => patrolCar().group], ['cup', turboCup], ['tyres', tyreStack], ['cone', trafficCone],
  ];
  it.each(things)('the %s is about the same size from Blender and from code', (_, make) => {
    const made = size(make()); useModels(false); const code = size(make());
    for (const k of ['x', 'y', 'z'] as const) { expect(made[k], k).toBeGreaterThan(code[k] * 0.5); expect(made[k], k).toBeLessThan(code[k] * 1.9); }
  });

  it('keeps a model\'s painted colours when it is joined into one piece', () => {
    const o = onePiece(stickyVan()), colours = new Set<string>();
    o.traverse((x) => { const c = (x as THREE.Mesh).geometry?.attributes.color; if (c) for (let i = 0; i < c.count; i++) colours.add([c.getX(i), c.getY(i), c.getZ(i)].map((v) => v.toFixed(2)).join()); });
    expect(colours.size).toBeGreaterThan(4);
  });

  it('gives the police car two lamps, and room for Hattie', () => {
    expect(patrolCar().lights).toHaveLength(2); expect(patrolCar().seat).toBeTruthy();
    useModels(false);
    expect(patrolCar().lights).toHaveLength(2); expect(patrolCar().seat).toBeUndefined();
  });

  it('dresses the raccoons differently, and in overalls only as a pit crew', () => {
    const shows = (g: THREE.Object3D, n: string) => { let on = false; g.traverse((o) => { if (o.name === n && o.visible) on = true; }); return on; };
    expect(shows(lightFigure('sprinkles'), 'glasses')).toBe(true); expect(shows(lightFigure('crumb'), 'glasses')).toBe(false);
    expect(shows(lightFigure('crumb'), 'overalls')).toBe(false); expect(shows(lightFigure('crumb', true), 'overalls')).toBe(true);
  });

  it('lets a friend say hello and sorry, with or without Blender', () => {
    for (const on of [true, false]) {
      useModels(on);
      const g = lightFigure('nibbles');
      expect(!!g.userData.folk).toBe(on);
      sayHello(g, 0, true); sayHello(g, 0.1, true); act(g, 'sorry', 2);
      if (on) { expect(g.userData.folk.busy).toBe(2); sayHello(g, 3, false); expect(g.userData.folk.busy).toBeLessThan(0); }
    }
  });

  it('puts a helmet on every sort of ears', () => {
    for (const a of ['fox', 'frog', 'rabbit', 'panda', 'robot'] as const) for (const on of [true, false]) { useModels(on); expect(size(racer(a, '#E5484D', '#3BA7E8', '#FFFFFF', 1)).y).toBeGreaterThan(1); }
  });

  it.each(TRACKS.map((t) => [t.id, t] as const))('builds %s without a single file', (_, t) => {
    useModels(false);
    const spy = vi.spyOn(console, 'error');
    const b = buildTrack(t, 'standard'); b.lights(2); b.lights(0, true); b.tick(1); expect(b.samples.length).toBeGreaterThan(50);
    expect(spy).not.toHaveBeenCalled(); spy.mockRestore();
  });

  it('lights the lamps on the Blender arch', () => {
    const t = TRACKS.find((x) => Math.round(x.width) === 14)!, b = buildTrack(t, 'standard');
    const glow = () => { const out: number[] = []; b.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m?.name === 'glow') out.push(m.emissiveIntensity); }); return out.filter((x) => x > 0).length; };
    b.lights(0); const none = glow(); b.lights(2);
    expect(glow() - none).toBe(2);
    b.lights(0, true); expect(glow() - none).toBe(3);
  });

  it('fills a stand even before the crowd pictures are in', () => { expect(size(grandstand(40)).x).toBeGreaterThan(35); });
});
