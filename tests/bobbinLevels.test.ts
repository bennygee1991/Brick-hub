import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_LEVELS, parseLevel, WORLD1, WORLD2 } from '../src/games/bobbin/levels';
import { validateLevel } from '../src/games/bobbin/reach';

const load = (id: string) => parseLevel(id, readFileSync(`${process.cwd()}/src/games/bobbin/levels/${id}.tmj`, 'utf8'));

describe('Bobbin levels', () => {
  for (const info of ALL_LEVELS) {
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

  it('gives every ordinary level 3 coins and at least two secrets, each with a clue', () => {
    for (const l of ALL_LEVELS.filter((x) => !x.hidden && !x.finale)) {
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
