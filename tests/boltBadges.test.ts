import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addPlayer } from '../src/core/profiles';
import { initState } from '../src/core/state';
import type { Profile } from '../src/core/types';
import { badgeRow } from '../src/games/platformer/badgeRow';
import { conga, DANCE, jobDance, PARTY, partyTime, sprout } from '../src/games/platformer/celebrate';
import { spotLine } from '../src/games/platformer/hub';
import { WORLDS, levelById, LEVELS } from '../src/games/platformer/levels';
import { robot } from '../src/games/platformer/models';
import { allBadges, badgesFor, gearsIn, isUnlocked, levelProgress, totals, winBadges } from '../src/games/platformer/progress';

let p: Profile;
beforeEach(() => { initState(null); document.body.innerHTML = ''; p = addPlayer('Sam', 'fox'); });
const l = levelById('w1-1')!, perfect = { placed: l.bolts.length, time: 30, heartsLost: 0 };

describe('level badges', () => {
  it('a fast, perfect run of Windmill Walk wins all three', () => {
    expect(badgesFor(l, perfect, false)).toEqual(['bolts', 'speedy', 'nobump']);
    expect(badgesFor(l, { placed: l.bolts.length - 1, time: l.pipTime!, heartsLost: 1 }, false)).toEqual([]);
    expect(badgesFor(levelById('w1-boss')!, perfect, false)).toEqual([]);
  });
  it('No Bumps is for Normal and up, since nothing can bump on Easy', () => {
    expect(badgesFor(l, perfect, true)).toEqual(['bolts', 'speedy']);
    const row = badgeRow(l, ['bolts'], ['bolts'], {}, true);
    expect(row.textContent).toContain('Try on Normal');
    expect(row.querySelectorAll('.on.new')).toHaveLength(1);
    // Won before on Normal: it still shows
    expect(badgeRow(l, [], [], { nobump: true }, true).textContent).not.toContain('Try on Normal');
  });
  it('are kept for good, over several goes, and each is new only once', () => {
    expect(winBadges(p, 'w1-1', ['bolts'])).toEqual(['bolts']);
    expect(winBadges(p, 'w1-1', ['bolts', 'speedy'])).toEqual(['speedy']);
    expect(allBadges(p, 'w1-1')).toBe(false);
    winBadges(p, 'w1-1', ['nobump']); winBadges(p, 'w1-1', []);
    expect(allBadges(p, 'w1-1')).toBe(true);
    expect(allBadges(p, 'w1-2')).toBe(false);
  });
});

describe('the Gear Door', () => {
  it('opens for its own world\'s three gears', () => {
    for (const id of ['w1-1', 'w1-2', 'w2-1']) levelProgress(p, id).gear = true;
    expect([gearsIn(p, 'w1'), isUnlocked(p, 'w1-bonus')]).toEqual([2, false]);
    expect(spotLine(p, 'gear:w1')).toContain('1 to go');
    levelProgress(p, 'w1-3').gear = true;
    expect([isUnlocked(p, 'w1-bonus'), isUnlocked(p, 'w2-bonus')]).toEqual([true, false]);
    expect(spotLine(p, 'gear:w1')).toContain('Mushroom Mania');
    levelProgress(p, 'w1-bonus').gear = true;
    expect(gearsIn(p, 'w1')).toBe(3);
  });
  it('its friend and its gear count in the totals', () => {
    const bonuses = WORLDS.filter((w) => w.bonus).length;
    const t = totals(p);
    expect([t.maxStars, t.maxGears]).toEqual([LEVELS.filter((x) => !x.boss).length * 3 + bonuses, LEVELS.filter((x) => x.gear).length + bonuses]);
  });
});

describe('celebrations', () => {
  it('the results card is never more than three seconds after the flag', () => {
    expect(PARTY.full).toBeLessThan(3);
    expect([partyTime(0), partyTime(3)]).toEqual([PARTY.calm, PARTY.full]);
  });
  it('each job has its own dance, the same at any frame rate', () => {
    const throws = (tool: 'brush' | 'whisk' | 'can' | 'hammer', fps: number) => {
      const puff = vi.fn(), bot = robot('#E5484D');
      for (let i = 1; i <= DANCE.first * fps; i++) jobDance(bot, tool, i / fps, DANCE.first, 1 / fps, puff, new THREE.Vector3());
      return puff.mock.calls;
    };
    const looks = (['brush', 'whisk', 'can', 'hammer'] as const).map((t) => throws(t, 60).map((c) => c[1]).join());
    expect(new Set(looks).size).toBe(4);
    expect(new Set(throws('brush', 60).map((c) => c[1])).size).toBe(6);
    expect(Math.abs(throws('brush', 60).length - throws('brush', 30).length)).toBeLessThan(2);
  });
  it('flowers come up and go away again', () => {
    const scene = new THREE.Scene(), step = sprout(scene, new THREE.Vector3());
    expect(scene.children).toHaveLength(1);
    let n = 0; while (step(0.1) && n < 100) n++;
    expect(n).toBeLessThan(45);
    expect(scene.children).toHaveLength(0);
  });
  it('friends drop in one by one behind Bolt, and are down before the card', () => {
    const at = new THREE.Vector3(), bolt = new THREE.Vector3(2, 1, 3);
    for (const i of [0, 1, 2]) {
      conga(i, 0, bolt, at); expect(at.y).toBeGreaterThan(6);
      conga(i, 1, bolt, at); expect(at.y).toBeLessThan(1.4);
      expect(at.distanceTo(bolt)).toBeGreaterThan(0.8);
    }
  });
});
