import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migratePlayers } from '../src/core/migrate';
import { newProfile } from '../src/core/save';
import type { Profile } from '../src/core/types';
import { mergePlayer } from '../src/family/merge';
import { gearsTotal, isUnlocked, levelProgress, progress, totals, worldDone } from '../src/games/platformer/progress';

const saved = () => (JSON.parse(readFileSync(resolve(__dirname, 'fixtures/saves/2026-12.json'), 'utf8')).players as Profile[])[1];
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe("Bolt's save, version 3", () => {
  it('keeps every rescue, gear, time, star and ghost from version 1', () => {
    const p = saved(), was = clone(p.games.bolt) as { levels: object };
    // Cloudberry Hills was laid out afresh, so its old replays go, and nothing else does
    const levels = (p.games.bolt as any).levels;
    for (const id of ['w2-1', 'w2-2', 'w2-3']) { expect(levels[id].done && !levels[id].ghost).toBe(true); levels[id].ghost = clone(levels['w1-1'].ghost); }
    migratePlayers([p], null);
    expect(p.saveV).toEqual({ blocks: 2, bolt: 3, clickety: 2, dragon: 2, dream: 2, tower: 2 });
    expect(progress(p).levels).toEqual(was.levels);
    expect(progress(p).levels['w1-1'].ghost!.d.length).toBeGreaterThan(0);
    expect(progress(p)).toMatchObject({ gadgets: { built: [], on: [] }, looks: { hat: null, owned: [] }, stickers: [], seen: { worldIntro: [], bonkPractice: false } });
    // World 2 has a boss now: its door is open to somebody who finished the levels, and nothing they won has gone
    expect([totals(p).stars, gearsTotal(p), worldDone(p, 'w1'), worldDone(p, 'w2'), worldDone(p, 'w9')]).toEqual([18, 6, true, false, false]);
    expect(isUnlocked(p, 'w2-boss')).toBe(true);
    levelProgress(p, 'w2-boss').done = true;
    expect(worldDone(p, 'w2')).toBe(true);
  });

  it('changes nothing the second time', () => {
    const p = saved();
    migratePlayers([p], null);
    progress(p).gadgets.built.push('magnet');
    const was = clone(p);
    expect(migratePlayers([p], null)).toBe(false);
    expect(clone(p)).toEqual(was);
  });

  it('is one object, not a new one each time', () => {
    const p = newProfile('Sam', 'fox'), a = progress(p);
    levelProgress(p, 'w1-1').done = true;
    expect(progress(p)).toBe(a);
    expect(p.saveV).toEqual({ bolt: 3 });
    expect([isUnlocked(p, 'w1-1'), isUnlocked(p, 'w1-2'), isUnlocked(p, 'w1-3')]).toEqual([true, true, false]);
  });

  it('two tablets: badges, gadgets, paint and stickers from both are kept', () => {
    const a = saved(), b = saved();
    migratePlayers([a, b], null);
    a.updatedAt = '2026-12-22T10:00:00.000Z'; b.updatedAt = '2026-12-22T11:00:00.000Z';
    Object.assign(levelProgress(a, 'w1-1'), { badges: { bolts: true }, bestBolts: 30, bestTime: 33 });
    Object.assign(levelProgress(b, 'w1-1'), { badges: { nobump: true }, bestBolts: 22 });
    progress(a).gadgets = { built: ['magnet'], on: ['magnet'] }; progress(b).gadgets = { built: ['brolly'], on: [] };
    progress(a).looks = { paint: 'red', hat: 'cap', owned: ['red', 'cap'] }; progress(b).looks = { paint: 'mint', hat: null, owned: ['mint'] };
    progress(a).stickers = ['painter']; progress(b).stickers = ['baker'];
    progress(a).seen = { worldIntro: ['w1'], bonkPractice: true };
    const m = clone(mergePlayer(clone(a), clone(b)));
    expect(clone(mergePlayer(clone(b), clone(a))).games).toEqual(m.games);
    const g = progress(m);
    expect(g.levels['w1-1']).toMatchObject({ badges: { bolts: true, nobump: true }, bestBolts: 30, bestTime: 33 });
    expect([g.gadgets.built.sort(), g.gadgets.on]).toEqual([['brolly', 'magnet'], []]);
    expect([g.looks.paint, g.looks.hat, g.looks.owned.sort()]).toEqual(['mint', null, ['cap', 'mint', 'red']]);
    expect([g.stickers.sort(), g.seen]).toEqual([['baker', 'painter'], { worldIntro: ['w1'], bonkPractice: true }]);
  });

  it("a tablet still on yesterday's app loses nothing it did", () => {
    const old = saved(), now = saved();
    migratePlayers([now], null);
    progress(now).gadgets.built.push('magnet');
    (old.games.bolt as any).levels['w1-2'].bestTime = 20;
    for (const [x, y] of [[old, now], [now, old]]) {
      const m = mergePlayer(clone(x), clone(y));
      expect(m.saveV).toEqual({ blocks: 2, bolt: 3, clickety: 2, dragon: 2, dream: 2, tower: 2 });
      expect(progress(m).levels['w1-2'].bestTime).toBe(20);
      expect(progress(m).gadgets.built).toEqual(['magnet']);
    }
  });
});
