import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { CURRICULUM } from '../src/homework/curriculum';
import { skillById } from '../src/homework/questions';
import type { Question } from '../src/homework/questions';
import { ROCKET as JOURNEY } from '../src/homework/questions';
import { catchUp, pagesFor } from '../src/homework/stickerBook';
import { REGIONS } from '../src/homework/quest/regions';
import { PASS, PLANETS, trackOf } from '../src/homework/rocket/planets';
import { PART_ORDER, rocketSvg } from '../src/homework/rocket/art';
import { NOVA_3, NOVA_R } from '../src/homework/rocket/skills';
import { missionPicker } from '../src/homework/worlds/world';
import { partsMended, planetOpen, recordFor } from '../src/homework/rocket/world';
import { visualSvg } from '../src/homework/visuals';
import { seeded } from '../src/homework/questions';
import { tablesFor } from '../src/homework/activities';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const kid = (k: string) => fam().family.children.find((c) => c.key === k)!;

describe('Number Rocket planets', () => {
  it('has eight planets, each with a Year R and a Year 3 side whose skills all exist and are tagged', () => {
    expect(PLANETS).toHaveLength(8);
    expect(new Set(PLANETS.map((p) => p.part.id)).size).toBe(8);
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
    // One more within 20 (Moon Base) and two-step puzzles (Story Comet) are the design's own small stretch
    for (const p of PLANETS) {
      for (const id of p.R.skills) if (id !== 'r-onemore') expect(CURRICULUM[id].year, id).toBe('EYFS');
      for (const id of p['3'].skills) if (id !== 'r-steps2') expect(CURRICULUM[id].year, id).toBe('Y3');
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

  it('gives clues that never give the answer away, and keeps Year R choices within 10 (20 on Moon Base)', () => {
    const r = seeded(11);
    for (const s of [...NOVA_R, ...NOVA_3]) for (let i = 0; i < 300; i++) {
      const q = s.gen(r);
      expect(q.clue, s.id).toBeTruthy();
      const words = q.clue!.toLowerCase();
      // The answer never appears in the clue (as a whole number or word)
      expect(new RegExp(`(^|[^\\d/])${q.answer.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\d/])`).test(words), `${s.id}: "${q.clue}" gives away ${q.answer}`).toBe(false);
      if (s.id.startsWith('nr-')) for (const c of q.choices ?? []) if (/^\d+$/.test(c)) expect(+c, s.id).toBeLessThanOrEqual(['nr-teens', 'nr-to20'].includes(s.id) ? 20 : 10);
    }
  });

  it('asks right questions at every level: the answer is there, and matches the numbers and the picture', () => {
    const r = seeded(77), made = new Set<string>();
    const run = (id: string, level: number, check: (q: Question) => void) => { for (let i = 0; i < 400; i++) { const q = skillById(id)!.gen(r, level); expect(q.skill).toBe(id); if (q.choices) { expect(q.choices).toContain(q.answer); expect(new Set(q.choices).size).toBe(q.choices.length); } check(q); } };
    let twins = 0;
    for (const level of [1, 3, 5]) {
      run('nr-teens', level, (q) => { expect(q.visual).toEqual({ kind: 'tenframe', n: +q.answer, of: 20 }); expect(+q.answer).toBeGreaterThan(10); expect(+q.answer).toBeLessThan(20); expect(q.choices).toHaveLength(3); const twin = q.choices!.some((c) => +c > 19); if (level < 4) expect(twin).toBe(false); else if (twin) twins++; });
      run('nr-to20', level, (q) => { const m = q.say.match(/comes (after|before) (\d+)/)!; expect(+q.answer).toBe(+m[2] + (m[1] === 'after' ? 1 : -1)); expect(q.visual).toMatchObject({ gap: +q.answer, arrow: +m[2] }); expect((q.visual as any).labels).not.toContain(+q.answer); });
      run('n3-mental', level, (q) => {
        const [a, op, b] = q.text.split(' '), want = op === '+' ? +a + +b : +a - +b, v = q.visual as any;
        expect(q.answer).toBe(String(want)); expect(v.hundreds * 100 + v.tens * 10 + v.ones).toBe(+a); expect(q.hint).toContain(q.answer);
        const changed = [...a].filter((d, i) => d !== q.answer[i]).length;
        expect(q.answer).toHaveLength(3);
        if (level < 4) expect(changed, q.text).toBe(1);
      });
      run('n3-bonds100', level, (q) => { const [, a, t] = q.text.match(/^\? \+ (\d+) = (\d+)$/)!; expect(+q.answer + +a).toBe(+t); expect([100, 1000]).toContain(+t); const j = (q.visual as any).jumps; expect(j[0]).toBe(+a); expect(j.at(-1)).toBe(+t); expect(j[1] % (+t / 10)).toBe(0); expect(q.choices!.every((c) => +c > 0 && +c < +t)).toBe(true); });
      run('nr-story', level, (q) => { const n = [...q.say.matchAll(/\d+/g)].map((m) => +m[0]), v = q.visual as any; expect(n).toHaveLength(2); expect(+q.answer).toBe(v.kind === 'groups' ? n[0] + n[1] : n[0] - n[1]); expect(v.kind === 'groups' ? [v.a, v.b] : [v.n, v.gone]).toEqual(n); made.add(q.say.replace(/\d+/g, '#')); });
      run('n3-twostep', level, (q) => {
        const n = [...q.say.matchAll(/\d+/g)].map((m) => +m[0]), h = q.hint!.match(/First (\d+) (.) (\d+) = (\d+)\. Then (\d+) (.) (\d+) = (\d+)/)!;
        const go = (x: number, op: string, y: number) => (op === '+' ? x + y : x - y);
        expect([+h[1], +h[3], +h[7]]).toEqual(n); expect(go(n[0], h[2], n[1])).toBe(+h[4]); expect(go(+h[4], h[6], n[2])).toBe(+q.answer);
        expect(+q.answer).toBeGreaterThan(0); expect(+q.answer).toBeLessThan(1000); expect(+h[4]).toBeLessThan(1000);
        made.add(q.say.replace(/\d+/g, '#'));
      });
    }
    expect(twins).toBeGreaterThan(100);
    expect(made.size).toBe(12 + 15);
  });

  it('every newer skill always has a clue, a hint and a sensible answer', () => {
    for (const id of ['nr-teens', 'nr-to20', 'nr-story', 'n3-mental', 'n3-bonds100', 'n3-twostep']) {
      const r = seeded(77);
      for (let i = 0; i < 200; i++) {
        const q = skillById(id)!.gen(r);
        expect(q.clue, id).toBeTruthy(); expect(q.hint, id).toBeTruthy();
        expect(+q.answer, id).toBeGreaterThanOrEqual(0); expect(+q.answer, id).toBeLessThanOrEqual(1000);
        if (q.choices) { expect(q.choices, id).toContain(q.answer); expect(new Set(q.choices).size, id).toBe(q.choices.length); }
      }
    }
  });

  it('a rocket with all six old parts keeps them, and flies on to Bond Belt', () => {
    const ezra = kid('ezra');
    for (const id of ['number', 'add', 'sub', 'pattern', 'fraction', 'measure']) recordFor(ezra, 'R', id).part = '2026-10-01';
    expect([...partsMended(ezra, 'R')]).toHaveLength(6);
    expect(partsMended(ezra, 'R')).toContain('flag');
    expect(PLANETS[5].name).toBe('Moon Base');
    expect([6, 7].map((i) => planetOpen(ezra, 'R', i))).toEqual([true, false]);
    expect(rocketSvg(partsMended(ezra, 'R'))).toContain('6 of 8 parts mended');
  });

  it('each topic has one home: Number Rocket and Maths Quest', () => {
    const used = (list: { R?: { skills: string[] }; '3'?: { skills: string[] } }[], t: 'R' | '3') => new Set(list.flatMap((x) => x[t]?.skills ?? []));
    // Only word problems are in both, because MQ-05 asks for them in Puzzle Woods
    const toMove = { R: [], '3': ['y3-word'] };
    for (const t of ['R', '3'] as const) {
      const quest = used(REGIONS, t);
      expect([...used(PLANETS, t)].filter((id) => quest.has(id)).sort()).toEqual(toMove[t]);
    }
    // Measuring has left Number Rocket altogether, and is still taught in Maths Quest
    const all = PLANETS.flatMap((p) => [...p.R.skills, ...p.R.extra, ...p['3'].skills, ...p['3'].extra]);
    for (const id of ['nr-size', 'nr-heavy', 'nr-shape', 'n3-ruler', 'y3-measure', 'y3-perimeter', 'y3-time']) {
      expect(all).not.toContain(id);
      expect([...used(REGIONS, 'R'), ...used(REGIONS, '3')]).toContain(id);
    }
  });

  it('has a sticker of its own for everything, and one for each stop on the long journey', () => {
    const ids = (k: string) => pagesFor(kid(k)).filter((p) => p.id === 'rocket').flatMap((p) => p.stickers);
    for (const k of ['ezra', 'ebony']) {
      const all = ids(k);
      expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
      expect(new Set(all.map((s) => s.art)).size, k).toBe(all.length);
      for (const s of all) expect(s.how, s.id).toMatch(/^[A-Z].*\.$/);
      expect(all.filter((s) => s.id.includes(':voyage:'))).toHaveLength(k === 'ezra' ? 8 : 0);
    }
    expect(ids('ezra').find((s) => s.id === 'rocket:bonds:watch')!.how).toBe('Finish Watch Beep at Bond Belt.');
    // A stop is reached when every skill on the way has been learnt
    const p = progressFor('ezra'), learn = (stage: number, leave = 0) => JOURNEY.filter((s) => s.stage === stage).slice(leave).forEach((s) => { p.skills[s.id] = { recent: [], times: [], seen: 9, mastered: true, box: 0, due: null }; });
    learn(1); learn(2, 1);
    catchUp(kid('ezra'));
    expect(Object.keys(p.stickers ?? {})).toEqual(['rocket:voyage:1']);
    learn(2);
    catchUp(kid('ezra'));
    expect(Object.keys(p.stickers ?? {})).toEqual(['rocket:voyage:1', 'rocket:voyage:2']);
  });

  it('mends a part for two thirds right on "On my own"', () => {
    expect(PASS(6)).toBe(4);
    expect(PASS(8)).toBe(6);
    expect(PASS(5)).toBe(4);
  });
});

describe('the order of a mission', () => {
  it('comes from the round\'s own dice: the same dice give the same questions, and every skill gets its turn', () => {
    const c = fam().family.children[0], skills = JOURNEY.slice(0, 5);
    const play = (seed: number, kind: 'together' | 'own' | 'extra') => { const next = missionPicker(c, 'rocket', kind, skills), r = seeded(seed); return Array.from({ length: 10 }, (_, i) => next(i, r)); };
    for (const kind of ['together', 'own', 'extra'] as const) expect(play(42, kind)).toEqual(play(42, kind));
    expect(new Set(play(42, 'together').slice(0, 5).map((q) => q.skill)).size).toBe(5);
    // Fair: over many rounds every skill comes first about as often
    const first: Record<string, number> = {};
    for (let s = 1; s <= 400; s++) { const k = play(s, 'together')[0].skill; first[k] = (first[k] ?? 0) + 1; }
    for (const s of skills) expect(first[s.id], s.id).toBeGreaterThan(45);
  });
});
