/** Bolt uses the Blender toys when they are in, and the code-made ones when they are not. */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { addModel, useModels } from '../src/core/models';
import { hasModel, shape } from '../src/games/platformer/art';
import { bubbleBlower } from '../src/games/platformer/bosses/blowerModel';
import { bigBuzz } from '../src/games/platformer/bosses/buzzModel';
import * as hub from '../src/games/platformer/hubModels';
import * as kit from '../src/games/platformer/kitModels';
import * as models from '../src/games/platformer/models';
import { fuse } from '../src/games/platformer/robots';
import { riding, trims } from '../src/games/platformer/trim';
import { daisy } from '../src/games/platformer/woodsModels';

const DIR = 'public/models/bolt';
const list = Object.keys(JSON.parse(fs.readFileSync(`${DIR}/models.json`, 'utf8')) as Record<string, unknown>);
const code = (dir: string): string => fs.readdirSync(dir, { withFileTypes: true }).map((f) => (f.isDirectory() ? code(`${dir}/${f.name}`) : fs.readFileSync(`${dir}/${f.name}`, 'utf8'))).join('\n');
const size = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); };
const pad = (open: boolean, big = false) => hub.levelPad({ pic: '1', colour: '#3BA7E8', open, done: false, stars: 2, big });

/** Everything the game builds that has a Blender version. */
const MAKERS: Record<string, () => THREE.Object3D> = {
  bolt: () => models.robot('#3BA7E8', 1, { kind: 'bolt' }).group, tinkerbot: () => models.robot('#F2729B').group, granny: () => models.robot('#C9A7FF', 1, { kind: 'granny' }).group,
  pip: () => models.pip().group, stuck: () => models.stuckTinkerbot('#F2729B', 'brush').group,
  gloopy: () => models.gloopy().group, sticky: () => models.gloopy('#F5A524', true).group, buzzbee: () => models.buzzbee().group, grumble: () => models.grumbleGear().group, baron: () => models.baronGloop().group,
  blower: () => bubbleBlower([[6, 0, 0]]).group, buzz: () => bigBuzz([new THREE.Vector3(0, 3.8, 0)]).group,
  gear: models.goldenGear, checkpoint: () => models.checkpoint().group, flag: () => models.finishFlag().group, mushroom: () => models.mushroom(), windmill: () => models.windmill().group, flower: () => models.flower('#F2729B'), fence: () => models.fence(4),
  spring: () => kit.spring(), flowerSpring: () => kit.spring('flower'), step: () => kit.button('step').group, bonk: () => kit.button('bonk').group, silly: () => kit.button('silly').group, practice: () => kit.button('bonk', true).group,
  cloudberry: kit.cloudberry, puff: () => kit.cloudPuff(3), honey: () => kit.honey(3, 2), bubble: kit.bubble, kite: kit.kite, sheep: () => kit.animal('sheep'), duck: () => kit.animal('duck'), daisy: () => daisy(3, 0),
  workshop: () => models.workshop().group, pad: () => pad(true).group, bigPad: () => pad(false, true).group, door: () => hub.gearDoor(3, false), bench: () => hub.stall('bench'), paint: () => hub.stall('paint'), book: () => hub.stall('book'),
};

beforeAll(async () => {
  const brush: unknown = new Proxy(() => brush, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register((parser) => { parser.loadTextureImage = async () => new THREE.Texture(); return { name: 'blank-pictures' }; });
  for (const n of list) addModel('bolt', n, await loader.parseAsync(new Uint8Array(fs.readFileSync(`${DIR}/${n}.glb`)).buffer, ''));
});
afterEach(() => useModels(true));

describe("Bolt's toys", () => {
  it('uses everything that was made', () => {
    const src = code('src/games/platformer');
    // The buttons are asked for by their kind
    expect(list.filter((n) => !src.includes(`'${n}'`) && !n.startsWith('button_'))).toEqual([]);
    expect(list.every(hasModel)).toBe(true);
  });

  it('can build everything with the models and without them', () => {
    const off: string[] = [];
    for (const [name, make] of Object.entries(MAKERS)) {
      const made = size(make());
      useModels(false);
      expect(list.some(hasModel)).toBe(false);
      const plain = size(make());
      useModels(true);
      // About the same height and spread either way, so nothing Bolt stands on or bumps into has moved
      for (const k of ['x', 'y', 'z'] as const) if (!(Math.abs(made[k] - plain[k]) < Math.max(0.45, plain[k] * 0.35))) off.push(`${name} ${k}: ${made[k].toFixed(2)} for ${plain[k].toFixed(2)}`);
    }
    expect(off).toEqual([]);
  });

  it('turns a cross baddie into a happy one', () => {
    const g = models.gloopy(), happy = g.group.getObjectByName('happy')!, cross = g.group.getObjectByName('cross')!;
    expect([cross.visible, happy.visible]).toEqual([true, false]);
    g.cheer!('#F2729B');
    expect([cross.visible, happy.visible]).toEqual([false, true]);
    // Its friends keep their own colour
    const paints = (o: THREE.Object3D) => { const c = new Set<string>(); o.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.name === 'jelly_paint') c.add(m.color.getHexString()); }); return [...c]; };
    expect(paints(g.group)).toEqual(['f2729b']);
    expect(paints(models.gloopy().group)).toEqual(['8b5cf6']);
    const b = models.baronGloop(); b.cheer();
    expect(b.group.getObjectByName('happy')!.visible).toBe(true);
  });

  it('keeps the parts that move', () => {
    for (const make of [() => models.mushroom(), kit.cloudberry, () => kit.spring(), () => kit.spring('flower'), () => kit.animal('duck'), () => kit.animal('sheep')]) expect(make().getObjectByName('cap')).toBeTruthy();
    expect(kit.filmOf(kit.bubble()).transparent).toBe(true);
    const a = kit.button('bonk'), b = kit.button('bonk');
    expect(a.top.material).not.toBe(b.top.material);
  });

  it('trims the still platforms with turf and the moving ones with teeth', () => {
    const grass = { at: [0, 0, 0] as [number, number, number], w: 6, d: 4 }, round = { at: [0, 0, -9] as [number, number, number], w: 5, round: true }, lift = { at: [0, 0, 0] as [number, number, number], w: 3, look: 'wood' as const, move: { to: [0, 3, 0] as [number, number, number], period: 4 } };
    expect(trims([grass, round, lift], '#86CC63', '#D9A066').length).toBe(2);
    expect(riding(lift).length).toBe(2);
    useModels(false);
    expect(trims([grass], '#86CC63', '#D9A066').length).toBe(0);
  });

  it('joins bricks and planks without losing their shading', () => {
    const house = models.workshop().group;
    fuse(house, [house]);
    house.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).vertexColors) expect(m.geometry.attributes.color, (m.material as THREE.Material).name).toBeTruthy(); });
  });

  it('draws a bolt as one light shape', () => {
    expect(shape('bolt_pickup')!.index!.count / 3).toBeLessThan(500);
  });
});
