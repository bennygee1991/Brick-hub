import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { CURRICULUM } from '../src/homework/curriculum';
import { seeded, skillById } from '../src/homework/questions';
import { MACHINES } from '../src/homework/workshop/machines';
import { WORKSHOP_3, WORKSHOP_R } from '../src/homework/workshop/skills';
import { factState, machineOpen, machineRecord, partsBuilt, suggestTable, tableMood, tableTrend } from '../src/homework/workshop/world';
import { partsMended, recordFor } from '../src/homework/rocket/world';
import { factPicture } from '../src/homework/timesTables';
import { visualSvg } from '../src/homework/visuals';
import { robotSvg } from '../src/homework/workshop/art';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const kid = (k: string) => fam().family.children.find((c) => c.key === k)!;

describe('Times Tables workshop machines', () => {
  it('has six machines, each giving a different robot part, with skills that exist and are tagged', () => {
    expect(MACHINES).toHaveLength(6);
    expect(new Set(MACHINES.map((m) => m.part.id)).size).toBe(6);
    for (const m of MACHINES) for (const t of ['R', '3'] as const) {
      const side = m[t];
      expect(side.skills.length, `${m.id} ${t}`).toBeGreaterThanOrEqual(2);
      for (const id of [...side.skills, ...side.extra]) {
        expect(skillById(id), `${m.id} ${t} ${id}`).toBeTruthy();
        expect(CURRICULUM[id], `${id} tag`).toBeTruthy();
      }
      expect(side.example.steps.length).toBeGreaterThanOrEqual(3);
      expect(side.story.length).toBeGreaterThan(20);
    }
  });

  it('keeps Year R on Reception foundations, and Year 3 on Year 2 and 3 tables work', () => {
    for (const m of MACHINES) {
      for (const id of [...m.R.skills, ...m.R.extra]) expect(CURRICULUM[id].year, id).toBe('EYFS');
      for (const id of m['3'].skills) expect(['Y2', 'Y3'], id).toContain(CURRICULUM[id].year);
    }
  });

  it('draws every picture, including every worked example step and the robot', () => {
    const r = seeded(3);
    for (const s of [...WORKSHOP_R, ...WORKSHOP_3]) for (let i = 0; i < 40; i++) {
      const q = s.gen(r);
      if (q.visual) expect(visualSvg(q.visual), s.id).toMatch(/^<svg/);
    }
    for (const m of MACHINES) for (const t of ['R', '3'] as const) {
      expect(visualSvg(m[t].example.visual)).toMatch(/^<svg/);
      for (const st of m[t].example.steps) if (st.visual) expect(visualSvg(st.visual)).toMatch(/^<svg/);
    }
    expect(visualSvg({ kind: 'boxes', counts: [3, 6], item: 'cog', hide: 1 })).toContain('?');
    expect(robotSvg(new Set(['body', 'head']))).toContain('2 of 6 parts built');
  });

  it('gives clues that never give the answer away, and keeps Year R choices small', () => {
    const r = seeded(17);
    for (const s of [...WORKSHOP_R, ...WORKSHOP_3]) for (let i = 0; i < 300; i++) {
      const q = s.gen(r);
      expect(q.clue, s.id).toBeTruthy();
      const words = q.clue!.toLowerCase();
      expect(new RegExp(`(^|[^\\d/])${q.answer.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\d/])`).test(words), `${s.id}: "${q.clue}" gives away ${q.answer}`).toBe(false);
      // Year R: picture answers to tap (no typing); counting-in-steps can go past 10, everything else stays within 10
      if (s.id.startsWith('twr-')) {
        expect(q.input, s.id).toBe('choice');
        if (s.id !== 'twr-count') for (const c of q.choices ?? []) if (/^\d+$/.test(c)) expect(+c, s.id).toBeLessThanOrEqual(10);
      }
    }
  });

  it('opens machines one after another, kept apart from Number Rocket', () => {
    const ebony = kid('ebony');
    expect(machineOpen(ebony, '3', 0)).toBe(true);
    expect(machineOpen(ebony, '3', 1)).toBe(false);
    machineRecord(ebony, '3', 'packer').part = '2026-12-10';
    expect(machineOpen(ebony, '3', 1)).toBe(true);
    expect(partsBuilt(ebony, '3')).toEqual(new Set(['body']));
    expect(partsMended(ebony, '3').size).toBe(0);
    recordFor(ebony, '3', 'number').part = '2026-12-10';
    expect(partsBuilt(ebony, '3').size).toBe(1);
    settingsFor('ebony').workshopOpen = true;
    expect(machineOpen(ebony, '3', 5)).toBe(true);
  });
});

describe('My workshop board', () => {
  it('knows a fact after two right first time (either way round), and practises it after a miss', () => {
    const p = progressFor('ebony');
    expect(factState(p, 3, 4)).toBe('new');
    p.factLog = { '3x4': { r: 1, w: 0, ok: true, last: '2026-12-01' } };
    expect(factState(p, 3, 4)).toBe('practising');
    p.factLog['4x3'] = { r: 1, w: 0, ok: true, last: '2026-12-02' };
    expect(factState(p, 3, 4)).toBe('known');
    expect(factState(p, 4, 3)).toBe('known');
    p.factLog['4x3'] = { r: 1, w: 1, ok: false, last: '2026-12-03' };
    expect(factState(p, 3, 4)).toBe('practising');
  });

  it('shows the change from the ten answers before', () => {
    const p = progressFor('ebony');
    p.skills['tt-8'] = { seen: 20, right: 12, recent: [...Array(10).fill(false).map((_, i) => i < 4), ...Array(10).fill(true).map((_, i) => i < 8)] } as never;
    expect(tableTrend(p, 8)).toEqual({ acc: 80, change: 40 });
    expect(tableTrend(p, 3)).toEqual({ acc: null, change: null });
  });

  it('says how a table is going in a kind word, even when it dropped', () => {
    const p = progressFor('ebony');
    const last = (before: number, now: number) => { p.skills['tt-8'] = { seen: 20, right: 12, recent: [before, now].flatMap((n) => Array.from({ length: 10 }, (_, i) => i < n)) } as never; return tableMood(p, 8); };
    expect(tableMood(p, 3)).toBeNull();
    expect([last(4, 6), last(10, 8), last(6, 6), last(7, 6), last(9, 4)]).toEqual(['growing', 'growing', 'steady', 'steady', 'practise']);
  });

  it('suggests the focus table with the most still to learn', () => {
    const ebony = kid('ebony');
    const p = progressFor('ebony');
    p.factLog = {};
    // Every fact known except the 8s
    for (const t of [2, 3, 4, 5, 10]) for (let b = 1; b <= 12; b++) p.factLog[`${t}x${b}`] = { r: 3, w: 0, ok: true, last: '2026-12-01' };
    expect(suggestTable(ebony)).toBe(8);
  });
});

describe('Playing with the sound off', () => {
  it('writes every Number Rocket and workshop question on screen, for both children', async () => {
    const { writtenFor } = await import('../src/homework/round');
    const { ROCKET, TABLE_SKILLS } = await import('../src/homework/questions');
    const { NOVA_R, NOVA_3 } = await import('../src/homework/rocket/skills');
    const r = seeded(9);
    for (const s of [...ROCKET, ...TABLE_SKILLS, ...NOVA_R, ...NOVA_3, ...WORKSHOP_R, ...WORKSHOP_3]) for (let i = 0; i < 60; i++) {
      const q = s.gen(r);
      for (const young of [true, false]) {
        const w = writtenFor(q, true, young);
        // Either the question is written out, or the sum on screen is the whole question
        expect(w || /^What is /.test(q.say) && q.text, `${s.id}: ${q.say}`).toBeTruthy();
      }
    }
  });
});

describe('Fact practice', () => {
  it('has a picture for every fact up to 12 × 12, with the right number of things in it', () => {
    for (let t = 1; t <= 12; t++) for (let k = 1; k <= 12; k++) {
      const v = factPicture(k, t);
      expect(visualSvg(v), `${k} × ${t}`).toMatch(/^<svg/);
      expect(v.kind === 'array' ? v.rows * v.cols : v.kind === 'boxes' ? v.counts.reduce((a, b) => a + b, 0) : 0).toBe(k * t);
    }
  });
});
