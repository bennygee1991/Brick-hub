import { describe, expect, it } from 'vitest';
import { dueWords, meet, pickWords, plusDays, record, wordId, type FrenchWords } from '../src/homework/french/memory';

const D = '2026-12-20';
const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;

describe('French word memory', () => {
  it('goes up only on different days: heard, known, then a star after a gap', () => {
    const w: FrenchWords = {}, id = wordId('parc', 'le chat');
    expect(record(w, id, true, D).level).toBe(1);
    expect(w[id].due).toBe('2026-12-23');
    record(w, id, true, D); record(w, id, true, D);
    expect(w[id].level).toBe(1);
    expect(record(w, id, true, plusDays(D, 1)).level).toBe(2);
    expect(w[id].due).toBe(plusDays(D, 8));
    expect(record(w, id, true, plusDays(D, 2)).level).toBe(2);
    expect(record(w, id, true, plusDays(D, 5)).level).toBe(3);
    expect(w[id].due).toBe(plusDays(D, 19));
  });
  it('a miss drops one step, never below heard, and brings it back tomorrow', () => {
    const w: FrenchWords = { a: { seen: 5, right: 5, wrong: 0, level: 3, due: '2027-01-10', last: D } };
    expect(record(w, 'a', false, D)).toMatchObject({ level: 2, due: '2026-12-21', wrong: 1 });
    record(w, 'a', false, D); record(w, 'a', false, D); record(w, 'a', false, D);
    expect(w.a.level).toBe(1);
    record(w, 'b', false, D);
    expect(w.b).toMatchObject({ level: 0, due: '2026-12-21' });
  });
  it('a card seen is met, no more', () => {
    const w: FrenchWords = {};
    meet(w, 'a'); meet(w, 'a');
    expect(w.a).toEqual({ seen: 2, right: 0, wrong: 0, level: 0 });
  });
  it('lists what is due, longest waiting first', () => {
    const at = (due: string) => ({ seen: 1, right: 1, wrong: 0, level: 1 as const, due });
    expect(dueWords({ a: at('2026-12-20'), b: at('2026-12-10'), c: at('2026-12-21') }, D, ['a', 'b', 'c', 'd'])).toEqual(['b', 'a']);
  });
  it('mixes due, recent and new words with none twice, and one new in five for Ezra', () => {
    const w: FrenchWords = {};
    const pool = Array.from({ length: 24 }, (_, k) => `w${k}`);
    for (let k = 0; k < 16; k++) w[pool[k]] = { seen: 1, right: 1, wrong: 0, level: 1, due: k < 8 ? '2026-12-19' : '2026-12-30' };
    for (let s = 1; s < 40; s++) {
      const got = pickWords(w, D, pool, 10, seeded(s));
      expect(got).toHaveLength(10);
      expect(new Set(got).size).toBe(10);
      expect(got.filter((id) => w[id]?.due === '2026-12-19')).toHaveLength(6);
      expect(got.filter((id) => !w[id])).toHaveLength(1);
      expect(pickWords(w, D, pool, 5, seeded(s), { young: true }).filter((id) => !w[id])).toHaveLength(1);
    }
    expect(pickWords({}, D, pool, 5, seeded(2), { young: true })).toHaveLength(5);
    expect(pickWords({}, D, ['a', 'b'], 5, seeded(2))).toHaveLength(2);
  });
});
