import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_LEVELS, parseLevel, WORLD1, WORLD2, WORLD3, WORLD4 } from '../src/games/bobbin/levels';
import { LANTERNS_IN } from '../src/games/bobbin/worlds';
import { validateLevel } from '../src/games/bobbin/reach';

const load = (id: string) => parseLevel(id, readFileSync(`${process.cwd()}/src/games/bobbin/levels/${id}.tmj`, 'utf8'));

describe('Bobbin levels', () => {
  for (const info of ALL_LEVELS.filter((x) => !x.scene)) {
    it(`${info.id} ${info.name} can be finished, with nothing out of reach`, () => {
      const d = load(info.id);
      const problems = validateLevel(d);
      expect(problems.map((p) => `${p.what}${p.at ? ` at ${p.at.x},${p.at.y}` : ''}`)).toEqual([]);
    });
  }

  it('has 15 Dragon Coins and 6 Story Pages in World 1', () => {
    const all = WORLD1.map((l) => load(l.id));
    expect(all.reduce((n, d) => n + d.coins.length, 0)).toBe(15);
    expect(all.filter((d) => d.page).length).toBe(6);
  });

  it('World 2 has 9 Dragon Coins and 3 Story Pages, with leaves and gusts', () => {
    const all = WORLD2.map((l) => load(l.id));
    expect(all.reduce((n, d) => n + d.coins.length, 0)).toBe(9);
    expect(all.filter((d) => d.page).length).toBe(3);
    expect(all.some((d) => d.platforms.some((p) => p.kind === 'leaf'))).toBe(true);
    expect(all.some((d) => d.gusts.length > 0)).toBe(true);
  });

  it('World 3 has 15 Dragon Coins, 6 Story Pages and lanterns to light, with lines, puffs, vanes and clock hands', () => {
    const all = WORLD3.map((l) => load(l.id));
    expect(all.reduce((n, d) => n + d.coins.length, 0)).toBe(15);
    expect(all.filter((d) => d.page).length).toBe(6);
    expect(all.map((d) => d.lanterns.length)).toEqual([5, 5, 5, 0, 5, 8]);
    for (const d of all) expect(LANTERNS_IN[d.id] ?? 0, d.id).toBe(d.lanterns.length);
    expect(load('3-2').rides.length).toBeGreaterThanOrEqual(6);
    expect(load('3-3').gusts.filter((q) => q.period).length).toBe(3);
    expect(new Set(load('3-3').platforms.map((p) => p.look))).toEqual(new Set(['fish', 'teapot', 'boot']));
    expect(load('3-4').platforms.filter((p) => p.kind === 'hand').length).toBe(2);
    expect(load('3-g').baddies.length).toBe(0);
    expect(load('3-g').buttons.length).toBeGreaterThanOrEqual(90);
    for (const d of all.filter((x) => !['3-g', '3-f'].includes(x.id))) expect(d.buttons.length, d.id).toBeGreaterThanOrEqual(40);
  });

  it('World 4 has 9 Dragon Coins and 3 Story Pages, with bouncy clouds, stairs, rainbows and every gosling', () => {
    expect(WORLD4.map((l) => [l.id, !!l.scene])).toEqual([['4-1', false], ['4-2', false], ['4-3', false], ['4-f', true]]);
    const all = ['4-1', '4-2', '4-3'].map(load);
    expect(all.map((d) => [d.coins.length, !!d.page, d.secrets.length])).toEqual([[3, true, 2], [3, true, 2], [3, true, 2]]);
    expect(all[0].stairs.length).toBe(2);
    expect(all[1].rides.filter((r) => r.kind === 'rainbow').length).toBeGreaterThanOrEqual(5);
    expect(all[1].baddies.every((b) => b.kind === 'skygosling')).toBe(true);
    expect(new Set(all[2].baddies.map((b) => b.kind))).not.toContain('roly');
    for (const k of ['gosling', 'nightgosling', 'skygosling'] as const) expect(all[2].baddies.map((b) => b.kind)).toContain(k);
    expect(all[2].npcs.map((n) => n.who)).toEqual(['countess']);
    for (const d of all) expect(d.buttons.length, d.id).toBeGreaterThanOrEqual(40);
  });

  it('gives every ordinary level 3 coins and at least two secrets, each with a clue', () => {
    for (const l of ALL_LEVELS.filter((x) => !x.hidden && !x.finale && !x.scene)) {
      const d = load(l.id);
      expect(d.coins.length, l.id).toBe(3);
      expect(d.secrets.length, l.id).toBeGreaterThanOrEqual(2);
      for (const s of d.secrets) expect(s.clues.length, `${l.id} ${s.id}`).toBeGreaterThan(0);
    }
  });

  it('turns down a broken map with a clear message', () => {
    expect(() => parseLevel('x', JSON.stringify({ type: 'map' }))).toThrow();
    const d = JSON.parse(readFileSync(`${process.cwd()}/src/games/bobbin/levels/1-1.tmj`, 'utf8'));
    d.layers[2].objects.push({ id: 999, name: '', type: 'dragon', x: 0, y: 0, width: 0, height: 0, properties: [] });
    expect(() => parseLevel('1-1', JSON.stringify(d))).toThrow(/unknown object/);
  });
});
