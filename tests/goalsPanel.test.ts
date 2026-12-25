// @vitest-environment jsdom
/** The grown-ups' page: every planet, machine and place says what it teaches and how far the child has got. */
import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, useFamilyStorage } from '../src/family/family';
import { GOAL_WORLDS, goalsFor, goalsPanel } from '../src/family/goalsPanel';
import { award } from '../src/homework/stickers';
import { stationsFor, trackOf } from '../src/homework/worlds/world';

beforeEach(() => { useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage); });
const kids = () => fam().family.children;

describe('what they are learning', () => {
  it('has goals for every station, for each child, in plain short words with no grades', () => {
    for (const c of kids()) {
      const el = goalsPanel(c);
      for (const cfg of GOAL_WORLDS) {
        const st = stationsFor(cfg, trackOf(c.yearGroup)), rows = el.querySelectorAll(`[data-world="${cfg.id}"] .goals-station`);
        expect(rows.length, cfg.id).toBe(st.length);
        for (const s of goalsFor(c, cfg)) {
          expect(s.goals.length, `${cfg.id} ${s.id}`).toBeGreaterThan(0);
          expect(s.links.length, `${cfg.id} ${s.id}`).toBeGreaterThan(0);
          for (const g of s.goals) { expect(g.length).toBeLessThan(90); expect(g).not.toMatch(/\b(grade|falling behind|below|level|fail|poor)/i); }
        }
      }
      expect(el.querySelectorAll('a, [href]').length).toBe(0);
    }
  });
  it('the two children have their own goals', () => {
    const [a, b] = kids(), of = (c: typeof a) => goalsFor(c, GOAL_WORLDS[0]).flatMap((s) => s.goals);
    expect(of(a)[0]).not.toBe(of(b)[0]);
  });
  it('shows stars, what was won, and stickers', () => {
    const c = kids()[0], t = trackOf(c.yearGroup);
    progressFor(c.key).rocket = { [`${t}:add`]: { watched: true, stars: { together: 3, own: 2 }, part: '2026-05-01' } };
    award(c, 'rocket:add:watch', null); award(c, 'rocket:add:mission', null);
    const add = goalsFor(c, GOAL_WORLDS[0]).find((s) => s.id === 'add')!;
    expect(add).toMatchObject({ watched: true, won: 'the window', stickers: 2 });
    expect(add.missions.map((m) => m.stars)).toEqual([3, 2, 0]);
    const el = goalsPanel(c).querySelector('[data-world="rocket"]')!;
    expect(el.querySelector('summary')!.textContent).toMatch(/1 of 8 finished/);
    expect(el.querySelector('[data-station="add"]')!.querySelectorAll('svg.on')).toHaveLength(5);
  });
});
