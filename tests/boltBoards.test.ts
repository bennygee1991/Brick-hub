import { beforeEach, describe, expect, it } from 'vitest';
import { newProfile } from '../src/core/save';
import { getSave, initState } from '../src/core/state';
import { BOARDS, TROPHIES, trophiesOf } from '../src/core/leaderboards';
import { town } from '../src/core/town';
import type { Profile } from '../src/core/types';
import { createHud } from '../src/games/platformer/hud';
import { WORLDS } from '../src/games/platformer/levels';
import { WORLD_NAMES } from '../src/games/platformer/levels/names';
import { bossOf } from '../src/games/platformer/bosses';
import { levelProgress } from '../src/games/platformer/progress';
import { SPOTS } from '../src/town/buildings';
import { UNLOCKS } from '../src/town/unlocks';
import { unlockModel } from '../src/hub/decor3d';

let sam: Profile;
beforeEach(() => { localStorage.clear(); initState(); sam = newProfile('Sam', 'fox'); getSave().players.push(sam); });
const has = (id: string) => trophiesOf(sam).some((t) => t.id === id);

describe("Bolt's boards and trophies", () => {
  it('the names list is every world, level and boss there is', () => {
    expect(WORLD_NAMES.map((w) => [w.id, w.name, w.levels, w.boss?.[0] ?? null])).toEqual(WORLDS.map((w) => [w.id, w.name, w.levels.map((l) => [l.id, l.name]), w.boss?.id ?? null]));
    for (const w of WORLDS) if (w.boss) expect(bossOf(w.boss)!.name).toContain(WORLD_NAMES.find((x) => x.id === w.id)!.boss![1]);
  });
  it('every level has a star board and a time board, and every boss a time board', () => {
    const mine = BOARDS.filter((b) => b.game === 'bolt').map((b) => b.board);
    for (const w of WORLDS) {
      for (const l of w.levels) expect(mine).toEqual(expect.arrayContaining([`${l.id}-stars`, `${l.id}-time`]));
      if (w.boss) expect(mine).toContain(`${w.boss.id}-time`);
    }
    expect(new Set(mine).size).toBe(mine.length);
    expect(BOARDS.find((b) => b.board === 'w1-boss-time')!.name).toBe('Baron Gloop time');
  });
  it('three gears, every gear, and one for each world saved', () => {
    expect(TROPHIES.find((t) => t.id === 'bolt_gears')!.name).toBe('3 Golden Gears');
    sam.town.stats.bolt = { golden_gear: 3 };
    expect([has('bolt_gears'), has('bolt_gears_all')]).toEqual([true, false]);
    // The three in each world: the bonus ones are extra, and don't stand in for one still to find
    const all = WORLDS.flatMap((w) => w.levels.filter((l) => l.gear));
    for (const l of all.slice(1)) levelProgress(sam, l.id).gear = true;
    sam.town.stats.bolt.golden_gear = all.length;
    levelProgress(sam, 'w1-bonus').gear = true;
    expect(has('bolt_gears_all')).toBe(false);
    levelProgress(sam, all[0].id).gear = true;
    expect(has('bolt_gears_all')).toBe(true);
    expect(has('bolt_world_2')).toBe(false);
    levelProgress(sam, 'w2-boss').done = true;
    expect([has('bolt_world_1'), has('bolt_world_2')]).toEqual([false, true]);
    expect(new Set(TROPHIES.map((t) => t.id)).size).toBe(TROPHIES.length);
  });
});

describe('Bolt in the town', () => {
  it('finishing any world brings something new, and nothing earned is ever taken back', () => {
    sam.town.unlocked = ['bolt_bouncy_castle'];
    WORLDS.forEach((_, i) => {
      town.report({ game: 'bolt', event: 'world_finished', data: { world: i + 1 } }, sam);
      expect(town.checkUnlocks(sam).length, `world ${i + 1}`).toBeGreaterThan(0);
      town.markRevealed([...sam.town.pending], sam);
    });
    expect(sam.town.unlocked).toContain('bolt_bouncy_castle');
    for (const u of UNLOCKS.filter((u) => u.game === 'bolt')) expect(SPOTS[u.spot], u.id).toBeDefined();
  });
  it('the kites have a model that flies', () => {
    const d = unlockModel('park_kites', sam)!, k = d.obj.children[2], x = k.position.x;
    d.anim!(0.1, 1.5);
    expect(k.position.x).not.toBe(x);
  });
});

describe('the bolt counter', () => {
  const hud = (o: Partial<Parameters<typeof createHud>[1]>) => { document.body.innerHTML = ''; return createHud(document.body, { mode: 'level', bots: [], gear: false, hearts: false, onHome() {}, homeLabel: '', ...o }); };
  const text = () => document.querySelector('.topbar .pill')!.textContent;
  it('shows your coins on the island, and this go in a level', () => {
    const a = hud({ mode: 'hub' }); a.setBolts(240); expect(text()).toBe('240');
    expect(document.querySelector('.topbar .pill')!.getAttribute('aria-label')).toBe('your coins');
    const b = hud({ outOf: 3 }); expect(text()).toBe('+03 left');
    b.setBolts(1, 1); expect(text()).toBe('+12 left');
    // One that popped out of a grumpy thing counts for you, but isn't one of the level's
    b.setBolts(2, 1); expect(text()).toBe('+22 left');
    b.setBolts(4, 3); expect(text()).toBe('+4');
    expect(document.querySelector('.topbar svg[aria-label="all found"]')).toBeTruthy();
  });
});
