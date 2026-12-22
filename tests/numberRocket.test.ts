import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { CURRICULUM } from '../src/homework/curriculum';
import { skillById } from '../src/homework/questions';
import { PASS, PLANETS, trackOf } from '../src/homework/rocket/planets';
import { PART_ORDER, rocketSvg } from '../src/homework/rocket/art';
import { NOVA_3, NOVA_R } from '../src/homework/rocket/skills';
import { partsMended, planetOpen, recordFor } from '../src/homework/rocket/world';
import { visualSvg } from '../src/homework/visuals';
import { seeded } from '../src/homework/questions';
import { tablesFor } from '../src/homework/activities';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const kid = (k: string) => fam().family.children.find((c) => c.key === k)!;

describe('Number Rocket planets', () => {
  it('has six planets, each with a Year R and a Year 3 side whose skills all exist and are tagged', () => {
    expect(PLANETS).toHaveLength(6);
    expect(new Set(PLANETS.map((p) => p.part.id)).size).toBe(6);
    for (const p of PLANETS) for (const t of ['R', '3'] as const) {
      const side = p[t];
      expect(side.skills.length, `${p.id} ${t}`).toBeGreaterThanOrEqual(2);
      for (const id of [...side.skills, ...side.extra]) {
        expect(skillById(id), `${p.id} ${t} ${id}`).toBeTruthy();
        expect(CURRICULUM[id], `${id} tag`).toBeTruthy();
      }
      expect(side.example.steps.length).toBeGreaterThanOrEqual(3);
      expect(side.story.length).toBeGreaterThan(20);
    }
  });

  it('never repeats a mission in its own Extra', () => {
    for (const p of PLANETS) for (const t of ['R', '3'] as const) {
      expect(p[t].extra.filter((id) => p[t].skills.includes(id)), `${p.id} ${t}`).toEqual([]);
      expect(p[t].extra.length).toBeGreaterThan(0);
      expect(new Set(p[t].extra).size).toBe(p[t].extra.length);
    }
  });

  it('draws a rocket with any number of parts, mended or not', () => {
    const eight = [...PART_ORDER, 'radio', 'seats'].filter((id, i, a) => a.indexOf(id) === i);
    const parts = (svg: string) => [...svg.matchAll(/data-part="(\w+)"/g)].map((m) => m[1]);
    const full = rocketSvg(new Set(eight), undefined, eight);
    expect(full).toContain(`aria-label="The rocket: 8 of 8 parts mended"`);
    expect(parts(full).sort()).toEqual([...eight].sort());
    // A part still to win is a paper template with a question mark
    const some = rocketSvg(new Set(['nose']), 'nose');
    expect(some).toContain(`1 of ${PLANETS.length} parts mended`);
    expect(parts(some)).toHaveLength(PLANETS.length);
    expect(some.match(/class="nr-ask"/g)).toHaveLength(PLANETS.length - 1);
    expect(some.match(/nr-glow/g)).toHaveLength(1);
  });

  it('keeps Year R on Reception skills and Year 3 on Year 3 skills for the main missions', () => {
    for (const p of PLANETS) {
      for (const id of p.R.skills) expect(CURRICULUM[id].year, id).toBe('EYFS');
      for (const id of p['3'].skills) expect(CURRICULUM[id].year, id).toBe('Y3');
    }
  });

  it('draws every picture, including every worked example step', () => {
    const r = seeded(5);
    for (const s of [...NOVA_R, ...NOVA_3]) for (let i = 0; i < 40; i++) {
      const q = s.gen(r);
      if (q.visual) expect(visualSvg(q.visual), s.id).toMatch(/^<svg/);
      for (const v of q.choiceVisuals ?? []) expect(visualSvg(v), s.id).toMatch(/^<svg/);
    }
    for (const p of PLANETS) for (const t of ['R', '3'] as const) {
      expect(visualSvg(p[t].example.visual)).toMatch(/^<svg/);
      for (const st of p[t].example.steps) if (st.visual) expect(visualSvg(st.visual)).toMatch(/^<svg/);
    }
  });

  it('gives Ezra the Year R side and Ebony-Rose the Year 3 side, with a Number Rocket table each', () => {
    expect(trackOf(kid('ezra').yearGroup)).toBe('R');
    expect(trackOf(kid('ebony').yearGroup)).toBe('3');
    expect(tablesFor(kid('ezra'))[0]).toBe('rocket');
    expect(tablesFor(kid('ebony'))[0]).toBe('rocket');
  });

  it('opens planets one after another as rocket parts are mended, separately for each child', () => {
    const ezra = kid('ezra'), ebony = kid('ebony');
    expect(planetOpen(ezra, 'R', 0)).toBe(true);
    expect(planetOpen(ezra, 'R', 1)).toBe(false);
    recordFor(ezra, 'R', 'number').part = '2026-12-10';
    expect(planetOpen(ezra, 'R', 1)).toBe(true);
    expect(planetOpen(ezra, 'R', 2)).toBe(false);
    expect(partsMended(ezra, 'R')).toEqual(new Set(['nose']));
    expect(planetOpen(ebony, '3', 1)).toBe(false);
    expect(progressFor('ebony').rocket ?? {}).toEqual({});
    // A grown-up can open every planet
    settingsFor('ebony').rocketOpen = true;
    expect(planetOpen(ebony, '3', 5)).toBe(true);
  });

  it('gives clues that never give the answer away, and keeps Year R choices within 10', () => {
    const r = seeded(11);
    for (const s of [...NOVA_R, ...NOVA_3]) for (let i = 0; i < 300; i++) {
      const q = s.gen(r);
      expect(q.clue, s.id).toBeTruthy();
      const words = q.clue!.toLowerCase();
      // The answer never appears in the clue (as a whole number or word)
      expect(new RegExp(`(^|[^\\d/])${q.answer.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\d/])`).test(words), `${s.id}: "${q.clue}" gives away ${q.answer}`).toBe(false);
      if (s.id.startsWith('nr-')) for (const c of q.choices ?? []) if (/^\d+$/.test(c)) expect(+c, s.id).toBeLessThanOrEqual(10);
    }
  });

  it('mends a part for two thirds right on "On my own"', () => {
    expect(PASS(6)).toBe(4);
    expect(PASS(8)).toBe(6);
    expect(PASS(5)).toBe(4);
  });
});
