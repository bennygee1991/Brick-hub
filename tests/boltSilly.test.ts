import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { addPlayer } from '../src/core/profiles';
import { mergePlayer } from '../src/family/merge';
import { initState } from '../src/core/state';
import type { Profile } from '../src/core/types';
import { compose, MOODS } from '../src/core/music';
import { ALL_LEVELS, levelById, themeOf, WORLDS } from '../src/games/platformer/levels';
import { bigIslands, fallCounter, landingSpot, LIFT, nextIsland } from '../src/games/platformer/lift';
import { robot } from '../src/games/platformer/models';
import { openBook } from '../src/games/platformer/botbook';
import { badgesFor, levelProgress, progress } from '../src/games/platformer/progress';
import { anticAt, cloudSheep, createAntics, JOKES, nextJoke, PRANKS } from '../src/games/platformer/silly';
import { box, reach, standsOn } from './boltReach';

let p: Profile;
beforeEach(() => { initState(null); document.body.innerHTML = ''; p = addPlayer('Sam', 'fox'); });
const played = ALL_LEVELS.filter((l) => !l.boss);

describe("Pip's Bubble Lift", () => {
  it('offers after two falls at the same place, not two in different places', () => {
    const c = fallCounter(LIFT.falls);
    expect([c.fell({ x: 0, y: 1, z: -30 }), c.fell({ x: 0, y: 1, z: -50 }), c.fell({ x: 1.5, y: 1, z: -34 })]).toEqual([false, false, true]);
    expect(fallCounter(LIFT.easy).fell({ x: 0, y: 0, z: 0 })).toBe(true);
  });
  it('at the w1-1 stepping stones it goes to the next big island', () => {
    const l = levelById('w1-1')!;
    for (const from of [[0, 1.2, -28.4], [0, 1.2, -32.2], [1.5, 1.2, -35.7], [0, 1.2, -39.2]] as const) expect(nextIsland(l, [...from])!.at).toEqual([0, 1.2, -47]);
  });
  it('from any big island of any level it gets to the flag, and always puts Bolt down on clear ground', () => {
    for (const l of played) {
      let at = l.start, n = 0;
      const seen: string[] = [];
      for (let next = nextIsland(l, at); next; next = nextIsland(l, at)) {
        at = landingSpot(l, next);
        seen.push(next.at.join());
        expect(standsOn(at, box(next)), `${l.id} ${next.at}`).toBe(true);
        for (const e of l.enemies) if ('to' in e && Math.abs(e.at[1] - at[1]) < 1) expect(Math.hypot(e.at[0] - at[0], e.at[2] - at[2]), `${l.id} ${next.at}`).toBeGreaterThan(1);
        if (++n > 20) throw new Error(`${l.id} goes round and round`);
      }
      const last = bigIslands(l).find((q) => q.at.join() === seen[seen.length - 1])!;
      expect(standsOn(l.finish!, box(last)), `${l.id} ends at ${last.at}`).toBe(true);
    }
  });
  it('costs nothing but Speedy', () => {
    const l = levelById('w1-1')!;
    expect(badgesFor(l, { placed: l.bolts.length, time: 20, heartsLost: 0, lifted: true }, false)).toEqual(['bolts', 'nobump']);
  });
});

describe('silly moments', () => {
  it('every level has one Silly Switch Bolt can get to, and a sheep or a duck', () => {
    for (const l of played) {
      const sw = (l.kit ?? []).filter((k) => k.type === 'silly');
      expect(sw, l.id).toHaveLength(1);
      expect([...reach(l).got].some((f) => sw[0].type === 'silly' && standsOn(sw[0].at, f.box)), `${l.id} switch`).toBe(true);
      expect((l.kit ?? []).some((k) => k.type === 'animal'), `${l.id} animal`).toBe(true);
      if (sw[0].type !== 'silly') continue;
      if (sw[0].prank === 'moustaches') expect(l.enemies.some((e) => e.type === 'gloopy'), l.id).toBe(true);
      if (sw[0].prank === 'hats') expect(l.deco.trees!.length, l.id).toBeGreaterThan(3);
    }
    expect(new Set(played.flatMap((l) => (l.kit ?? []).flatMap((k) => (k.type === 'silly' ? [k.prank] : [])))).size).toBe(Object.keys(PRANKS).length);
  });
  it('left alone, Bolt yawns, plays, then sits; and stops at once', () => {
    expect([0, 5.5, 8, 12, 25].map(anticAt)).toEqual(['none', 'yawn', 'none', 'yoyo', 'sit']);
    const scene = new THREE.Scene(), a = createAntics(scene), b = robot('#3BA7E8');
    a.frame(b, 12, 1); expect(scene.children.some((x) => x.visible)).toBe(true);
    a.frame(b, 25, 2); expect(b.body.position.y).toBeLessThan(0);
    a.frame(b, 0, 3); expect(scene.children.some((x) => x.visible)).toBe(false);
    expect(b.legs[0].rotation.z).toBe(0);
    a.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('sheepy clouds keep up with the clouds', () => {
    const scene = new THREE.Scene(), at = [{ x: 0, y: 20, z: 0 }], step = cloudSheep(scene, at), m = new THREE.Matrix4();
    const x = () => { step(); (scene.children[0] as THREE.InstancedMesh).getMatrixAt(0, m); return m.elements[12]; };
    const first = x(); at[0].x = 5;
    expect(x() - first).toBeCloseTo(5);
  });
  it('twenty jokes, and none twice until all are told', () => {
    expect(new Set(JOKES).size).toBe(20);
    const told = JOKES.map(() => nextJoke(p));
    expect(new Set(told).size).toBe(20);
    expect(nextJoke(p)).toBe(told[0]);
  });
  it('switches found and jokes told are kept when two devices meet', () => {
    const a = structuredClone(p), b = structuredClone(p);
    levelProgress(a, 'w1-1').silly = true; progress(a).seen.jokes = 3;
    levelProgress(b, 'w1-1'); progress(b).seen.jokes = 7;
    for (const m of [mergePlayer(structuredClone(a), structuredClone(b)), mergePlayer(structuredClone(b), structuredClone(a))]) expect([levelProgress(m, 'w1-1').silly, progress(m).seen.jokes]).toEqual([true, 7]);
  });
  it('a found switch shows in the Bot Book', () => {
    levelProgress(p, 'w1-1').silly = true;
    openBook(document.body, p, () => {});
    expect(document.querySelectorAll('.bt-silly')).toHaveLength(4);
    expect(document.querySelectorAll('.bt-silly.got')).toHaveLength(1);
  });
});

describe("Bolt's music", () => {
  it('is one tune, and different in each world', () => {
    const songs = WORLDS.map((w) => w.theme.music);
    expect(new Set(songs).size).toBe(WORLDS.length);
    expect(new Set([...songs, 'bolt_hub' as const].map((m) => MOODS[m].seed)).size).toBe(1);
    // Different within five seconds
    const start = songs.map((m) => JSON.stringify(compose(m).filter((n) => (n.step * 15) / MOODS[m].bpm < 5)));
    expect(new Set(start).size).toBe(WORLDS.length);
    for (const l of played) expect(MOODS[themeOf(l).music].volume).toBeLessThanOrEqual(0.8);
  });
});
