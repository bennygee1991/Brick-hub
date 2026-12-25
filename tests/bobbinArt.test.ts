/** Bobbin uses the Blender toys when they are in, and the code-made ones when they are not. */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GAME_ART } from '../src/core/gameArt';
import { addModel, useModels } from '../src/core/models';
import { crumpetModel, eggModel, marmaladeModel } from '../src/games/bobbin/marmalade';
import { acornModel, baddieModel, bellModel, bobbinModel, cartModel, clueStoneModel, decoModel, dragonCoinModel, gongModel, honkington, itemModel, pageModel, snailModel, spoolModel, wispModel } from '../src/games/bobbin/models';
import { OUTFITS } from '../src/games/bobbin/outfits';
import { boatModel, lanternModel, npcModel, rideModel } from '../src/games/bobbin/rooftops';
import type { Baddie } from '../src/games/bobbin/sim';
import { LATER_ART } from '../src/games/bobbin/toys';

const FIRST = GAME_ART.bobbin!.some![0].slice(1);
const ALL = [...FIRST, ...LATER_ART];
const KINDS: Baddie['kind'][] = ['beetle', 'puffball', 'gosling', 'thistlehog', 'crow', 'nightgosling', 'pigeon', 'roly', 'skygosling'];
const list = JSON.parse(fs.readFileSync('public/models/bobbin/models.json', 'utf8')) as Record<string, unknown>;
const box = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
const size = (o: THREE.Object3D) => box(o).getSize(new THREE.Vector3());
const pose = (o: THREE.Object3D) => { const out: number[] = []; o.updateMatrixWorld(true); o.traverse((x) => out.push(...x.matrixWorld.elements)); return out; };
const baddie = (kind: Baddie['kind'], state: string, t = 1): Baddie => ({ kind, state, t, dir: 1, x: 3, y: 4, h: 0.8, def: { x: 3, y: 4 } }) as unknown as Baddie;
const still = { speed: 0, air: false, vy: 0, glide: false, scamper: false, facing: 1 as const, tumble: 0, flash: false, bubble: false };

beforeAll(async () => {
  const brush: unknown = new Proxy(() => brush, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register((parser) => { parser.loadTextureImage = async () => new THREE.Texture(); return { name: 'blank-pictures' }; });
  for (const n of new Set(ALL)) addModel('bobbin', n, await loader.parseAsync(new Uint8Array(fs.readFileSync(`public/models/bobbin/${n}.glb`)).buffer, ''));
});
afterEach(() => useModels(true));

describe("Bobbin's toys", () => {
  it('has a file for everything it asks for, and everything made is asked for', () => {
    expect(Object.keys(list).sort()).toEqual([...new Set(ALL)].sort());
  });

  it('is about the same size either way, so nothing in the game has to move', () => {
    const makers: Record<string, () => THREE.Object3D> = {
      bobbin: () => bobbinModel(OUTFITS[0]).group, coin: () => dragonCoinModel(), page: pageModel, acorn: acornModel, snail: () => snailModel().group, cart: () => cartModel().group,
      boat: () => boatModel('paper').group, bell: () => bellModel().group, gong: () => gongModel().group, lantern: () => lanternModel().group, countess: () => honkington().group,
      stone: () => clueStoneModel(undefined).group, spool: () => spoolModel().group, balloon: () => decoModel('balloon', 1).group, marmalade: () => marmaladeModel().group, crumpet: () => crumpetModel().group, egg: () => eggModel().group,
      ...Object.fromEntries((['seed', 'berry', 'puff'] as const).map((k) => [k, () => itemModel(k)])),
      ...Object.fromEntries((['thimbleby', 'dozy', 'owl'] as const).map((k) => [k, () => npcModel(k).group])),
      ...Object.fromEntries(KINDS.map((k) => [k, () => baddieModel(k).group])),
    };
    for (const [n, make] of Object.entries(makers)) {
      const a = size(make()); useModels(false); const b = size(make()); useModels(true);
      // Someone who walks along the page may be a bit fatter or thinner front to back: only their height has to match
      expect(a.y / b.y, `${n} height`).toBeGreaterThan(0.6); expect(a.y / b.y, `${n} height`).toBeLessThan(1.6);
      expect(a.x / b.x, `${n} width`).toBeGreaterThan(0.5); expect(a.x / b.x, `${n} width`).toBeLessThan(2);
    }
  });

  it('keeps what Bobbin stands on at the same height', () => {
    // Decks and boards have their top at y = 0; only trimmings may stand taller, at the back or the ends
    for (const make of [() => cartModel().group, () => boatModel('paper').group, () => snailModel().group]) {
      const g = make(); g.updateMatrixWorld(true);
      const hit = new THREE.Raycaster(new THREE.Vector3(1.5, 3, 0.2), new THREE.Vector3(0, -1, 0)).intersectObject(g, true)[0];
      expect(hit.point.y).toBeCloseTo(0, 1);
    }
  });

  it('moves every cheeky one, and lets each fade away, with or without its file', () => {
    for (const on of [true, false]) for (const k of KINDS) {
      useModels(on);
      const m = baddieModel(k);
      m.update(0.05, 0.3, baddie(k, 'walk')); const a = pose(m.group);
      m.update(0.05, 0.37, baddie(k, 'walk')); expect(pose(m.group), `${k} ${on}`).not.toEqual(a);
      m.update(0.05, 0.5, baddie(k, 'dizzy')); m.update(0.05, 0.6, baddie(k, 'leaving'));
      let see = 1; m.group.traverse((o) => { const x = (o as THREE.Mesh).material as THREE.Material | undefined; if (x?.transparent) see = Math.min(see, x.opacity); });
      expect(see, `${k} ${on}`).toBeLessThan(1);
      m.update(0.05, 3, baddie(k, 'gone')); expect(m.group.visible).toBe(false);
      // Nobody else of the same kind fades with it
      const twin = baddieModel(k); let clear = true;
      twin.group.traverse((o) => { const x = (o as THREE.Mesh).material as THREE.Material | undefined; if (on && x?.transparent && x.opacity < 0.5) clear = false; });
      expect(clear).toBe(true);
    }
  });

  it('dresses Bobbin in every outfit, and one Bobbin never changes another', () => {
    const paint = (g: THREE.Object3D) => { const c: string[] = []; g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.name === 'accent') c.push(`#${m.color.getHexString().toUpperCase()}`); }); return c; };
    const a = bobbinModel(OUTFITS[0]), b = bobbinModel(OUTFITS[1]);
    for (const o of OUTFITS) { a.setOutfit(o); expect(paint(a.group).sort()).toEqual([o.thimble, o.dimple, o.scarf[0]].sort()); }
    expect(paint(b.group).sort()).toEqual([OUTFITS[1].thimble, OUTFITS[1].dimple, OUTFITS[1].scarf[0]].sort());
  });

  it('runs, blinks, glides, talks, rings and glows either way', () => {
    for (const on of [true, false]) {
      useModels(on);
      const b = bobbinModel(OUTFITS[6]), w = wispModel(), n = npcModel('dozy'), l = lanternModel(), s = spoolModel(), bell = bellModel(), c = honkington();
      const changes = (g: THREE.Object3D, go: () => void, what: string) => { const was = pose(g); go(); expect(pose(g), `${what} ${on}`).not.toEqual(was); };
      changes(b.group, () => b.update(0.1, 0.2, { ...still, speed: 1 }), 'run');
      changes(b.group, () => b.update(0.1, 0.3, { ...still, air: true, glide: true }), 'glide');
      changes(w.group, () => w.update(0.1, 0.3, 1), 'wisp');
      changes(n.group, () => n.update(1.7, true), 'talk');
      changes(bell.group, () => { bell.ring(); bell.update(0.1); }, 'bell');
      changes(c.group, () => { c.flyAway = 0; c.update(1); }, 'fly');
      let glow = 0;
      for (let i = 0; i < 20; i++) l.update(i, true, 0.2);
      l.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; glow = Math.max(glow, m?.emissiveIntensity !== undefined && m.emissive?.getHex() ? m.emissiveIntensity : 0); });
      expect(glow).toBeGreaterThan(0.9);
      s.set(true); s.update(1); s.set(false);
      const r = rideModel({ kind: 'line', x: 0, y: 2, x2: 8, y2: 3, socks: [0.3, 0.6] } as never, () => 3);
      changes(r.group, () => r.update(2, 1), 'socks');
    }
  });

  it('wakes Marmalade one eye at a time, and pops the egg open', () => {
    for (const on of [true, false]) {
      useModels(on);
      const m = marmaladeModel(), seen = () => { const ids: number[] = []; m.group.traverseVisible((o) => { ids.push(o.id); }); return ids; };
      m.wake = 0; m.update(0); const asleep = pose(m.group), a = seen();
      m.wake = 1; m.update(0); expect(pose(m.group)).not.toEqual(asleep); expect(seen()).not.toEqual(a);
      const e = eggModel(), shut = box(e.group).max.x;
      e.crack(4); for (let i = 0; i < 30; i++) e.update(i, 0);
      expect(box(e.group).max.x).toBeGreaterThan(shut + 0.4);
    }
  });
});
