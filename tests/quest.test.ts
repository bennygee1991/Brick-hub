import { beforeEach, describe, expect, it } from 'vitest';
import { fam, settingsFor, useFamilyStorage } from '../src/family/family';
import { CURRICULUM } from '../src/homework/curriculum';
import { seeded, skillById } from '../src/homework/questions';
import { REGIONS } from '../src/homework/quest/regions';
import { QUEST_3, QUEST_R } from '../src/homework/quest/skills';
import { discoveries, regionOpen, regionRecord } from '../src/homework/quest/world';
import { partsBuilt } from '../src/homework/workshop/world';
import { visualSvg } from '../src/homework/visuals';
import { regionSvg, treasureMapSvg } from '../src/homework/quest/art';
import { PLANETS } from '../src/homework/rocket/planets';
import { MACHINES } from '../src/homework/workshop/machines';
import { repeats, type Station } from '../src/homework/worlds/world';
import { questLine } from '../src/family/learningPanel';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const kid = (k: string) => fam().family.children.find((c) => c.key === k)!;
const side = (t: 'R' | '3') => REGIONS.filter((r) => r[t]);

describe('Maths Quest regions', () => {
  it('gives Year R five regions and Year 3 seven, each with its own discovery and skills that exist and are tagged', () => {
    expect(side('R')).toHaveLength(5);
    expect(side('3')).toHaveLength(7);
    expect(new Set(REGIONS.map((r) => r.part.id)).size).toBe(REGIONS.length);
    for (const t of ['R', '3'] as const) for (const rg of side(t)) {
      const s = rg[t]!;
      expect(s.skills.length, `${rg.id}`).toBeGreaterThanOrEqual(2);
      for (const id of [...s.skills, ...s.extra]) {
        expect(skillById(id), `${rg.id} ${id}`).toBeTruthy();
        expect(CURRICULUM[id], `${id} tag`).toBeTruthy();
      }
      expect(s.example.steps.length).toBeGreaterThanOrEqual(3);
      expect(s.story.length).toBeGreaterThan(20);
    }
  });

  it('never repeats a place\'s own skills in its Quest or Extra mission, in any of the three maths worlds', () => {
    const all: [string, Station[]][] = [['rocket', PLANETS], ['workshop', MACHINES], ['quest', REGIONS]];
    for (const [w, list] of all) for (const st of list) for (const t of ['R', '3'] as const) {
      const d = st[t];
      if (!d) continue;
      expect(d.extra.length, `${w} ${st.id} ${t}`).toBeGreaterThan(0);
      expect(repeats(d), `${w} ${st.id} ${t}`).toEqual([]);
    }
  });

  it('gives each region on a map its own clear name, short enough for the label', () => {
    for (const t of ['R', '3'] as const) expect(new Set(side(t).map((r) => r.short)).size).toBe(side(t).length);
    expect(new Set(REGIONS.map((r) => r.short)).size).toBe(REGIONS.length);
    for (const r of REGIONS) { expect(r.name.length, r.name).toBeLessThanOrEqual(20); expect(r.short.length, r.short).toBeLessThanOrEqual(20); }
    expect(questLine(kid('ezra'))).toMatch(/Ezra.*Reception map/);
  });

  it('keeps Year R on Reception foundations, and Year 3 on Year 2 and 3 work', () => {
    for (const rg of side('R')) for (const id of [...rg.R!.skills, ...rg.R!.extra]) expect(CURRICULUM[id].year, id).toBe('EYFS');
    for (const rg of side('3')) for (const id of rg['3']!.skills) expect(['Y2', 'Y3'], id).toContain(CURRICULUM[id].year);
  });

  it('draws every picture, every worked example step, the regions and the treasure map', () => {
    const r = seeded(5);
    for (const s of [...QUEST_R, ...QUEST_3]) for (let i = 0; i < 60; i++) {
      const q = s.gen(r);
      if (q.visual) expect(visualSvg(q.visual), s.id).toMatch(/^<svg/);
    }
    for (const t of ['R', '3'] as const) for (const rg of side(t)) {
      expect(visualSvg(rg[t]!.example.visual), rg.id).toMatch(/^<svg/);
      for (const st of rg[t]!.example.steps) if (st.visual) expect(visualSvg(st.visual), rg.id).toMatch(/^<svg/);
      expect(regionSvg(rg)).toMatch(/^<svg/);
      expect(regionSvg(rg, true)).toContain('(locked)');
    }
    expect(treasureMapSvg(new Set(['acorn']), undefined, side('R'))).toContain('1 of 5 discoveries found');
  });

  it('gives clues that never give the answer away, and keeps Year R to small picture choices', () => {
    const r = seeded(23);
    for (const s of [...QUEST_R, ...QUEST_3]) for (let i = 0; i < 300; i++) {
      const q = s.gen(r);
      expect(q.clue, s.id).toBeTruthy();
      expect(new RegExp(`(^|[^\\d/])${q.answer.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\d/])`).test(q.clue!.toLowerCase()), `${s.id}: "${q.clue}" gives away ${q.answer}`).toBe(false);
      if (s.id.startsWith('mqr-')) {
        expect(q.input, s.id).toBe('choice');
        for (const c of q.choices ?? []) if (/^\d+$/.test(c)) expect(+c, s.id).toBeLessThanOrEqual(10);
      }
    }
  });

  it('opens regions one after another, kept apart from the workshop, and reports to grown-ups', () => {
    const ebony = kid('ebony');
    expect(regionOpen(ebony, '3', 0)).toBe(true);
    expect(regionOpen(ebony, '3', 1)).toBe(false);
    regionRecord(ebony, '3', 'valley').part = '2026-12-10';
    expect(regionOpen(ebony, '3', 1)).toBe(true);
    expect(discoveries(ebony, '3').size).toBe(1);
    expect(partsBuilt(ebony, '3').size).toBe(0);
    expect(questLine(ebony)).toMatch(/1 of 7 regions explored/);
    expect(questLine(kid('ezra'))).toMatch(/0 of 5 regions explored.*Next: Counting Meadow/);
    settingsFor('ebony').questOpen = true;
    expect(regionOpen(ebony, '3', 6)).toBe(true);
  });

  it('writes every Maths Quest question on screen, for playing with the sound off', async () => {
    const { writtenFor } = await import('../src/homework/round');
    const r = seeded(9);
    for (const s of [...QUEST_R, ...QUEST_3]) for (let i = 0; i < 60; i++) {
      const q = s.gen(r);
      for (const young of [true, false]) expect(writtenFor(q, true, young) || /^What is /.test(q.say) && q.text, `${s.id}: ${q.say}`).toBeTruthy();
    }
  });
});

describe('Questions borrowed from Number Rocket', () => {
  it('are retold with acorns and Fidget, never moon rocks or Beep', async () => {
    const { retell } = await import('../src/homework/quest/world');
    const r = seeded(4);
    for (const rg of side('R')) for (const id of [...rg.R!.skills, ...rg.R!.extra]) for (let i = 0; i < 40; i++) {
      const q = retell(skillById(id)!.gen(r));
      const words = [q.say, q.ask, q.text, q.clue, q.hint, q.answer, ...(q.choices ?? [])].join(' ');
      if (q.choices) expect(q.choices, id).toContain(q.answer);
      expect(words, id).not.toMatch(/moon|rock|Beep|alien|space|float/i);
      for (const v of [q.visual, ...(q.choiceVisuals ?? [])]) if (v) expect(visualSvg(v).match(/aria-label="([^"]*)"/)?.[1], id).not.toMatch(/rock/);
    }
  });
});

describe('Maths Quest wording', () => {
  it('never says "1 acorns", "1 rocks" and the like, and pictograms count what their pictures show', async () => {
    const { retell } = await import('../src/homework/quest/world');
    const { ROCKET } = await import('../src/homework/questions');
    const { NOVA_R } = await import('../src/homework/rocket/skills');
    const r = seeded(31);
    for (const s of [...QUEST_R, ...QUEST_3, ...NOVA_R, ...ROCKET]) for (let i = 0; i < 200; i++) {
      for (const q of [s.gen(r)].flatMap((x) => [x, retell(x)])) expect(`${q.say} ${q.ask ?? ''}`, s.id).not.toMatch(/\b1 (acorns|rocks|fish caught|shells|starfish|things)\b|There are 1\b/);
    }
    for (let i = 0; i < 200; i++) {
      const q = skillById('mq3-picto')!.gen(r);
      const icon = (q.visual as { icon: string }).icon;
      expect(q.say).toMatch({ fish: /fish/, shell: /shells/, star: /starfish/ }[icon]!);
    }
  });
});
