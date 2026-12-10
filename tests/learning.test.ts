import { beforeEach, describe, expect, it } from 'vitest';
import { progressFor, saveFamily, settingsFor, touchFamily, touchProgress, useFamilyStorage } from '../src/family/family';
import { CURRICULUM } from '../src/homework/curriculum';
import { AUTO, DEFAULT_LEVEL, fitChoices, levelFor, noteAnswer, setAuto, setLevel, signal, teaching, type Level } from '../src/homework/learning';
import '../src/homework/rocket/skills';
import '../src/homework/workshop/skills';
import '../src/homework/quest/skills';
import { ALL_SKILLS, seeded } from '../src/homework/questions';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
let store = mem();
beforeEach(() => { store = mem(); useFamilyStorage(store); });

const day = (n: number) => new Date(2026, 11, n, 16);
const answers = (key: 'ezra' | 'ebony', id: 'number' | 'tables', n: number, right: boolean, when: Date) => {
  for (let i = 0; i < n; i++) noteAnswer(progressFor(key), settingsFor(key), id, right, when);
};

describe('Learning levels', () => {
  it('starts every subject at Develop, which teaches exactly as before levels', () => {
    expect(levelFor(progressFor('ezra'), settingsFor('ezra'), 'number')).toBe(DEFAULT_LEVEL);
    const t = teaching(DEFAULT_LEVEL, true);
    expect(t).toMatchObject({ maxChoices: 0, minChoices: 0, pictures: true, tries: 2, earlyHint: false, typeAnswers: false, roundScale: 1 });
    const choices = ['3', '5', '7'];
    expect(fitChoices(choices, '5', t, seeded(1))).toEqual(choices);
  });

  it('keeps each child and each subject separate', () => {
    answers('ezra', 'number', 20, true, day(1));
    expect(levelFor(progressFor('ezra'), settingsFor('ezra'), 'number')).toBe(4);
    expect(levelFor(progressFor('ezra'), settingsFor('ezra'), 'tables')).toBe(3);
    expect(levelFor(progressFor('ebony'), settingsFor('ebony'), 'number')).toBe(3);
  });

  it('moves gently: only after enough answers, one step, at most once a day', () => {
    answers('ebony', 'tables', AUTO.minAnswers - 1, true, day(1));
    expect(levelFor(progressFor('ebony'), settingsFor('ebony'), 'tables')).toBe(3);
    answers('ebony', 'tables', 30, true, day(1));
    expect(levelFor(progressFor('ebony'), settingsFor('ebony'), 'tables')).toBe(4);
    answers('ebony', 'tables', 30, true, day(2));
    expect(levelFor(progressFor('ebony'), settingsFor('ebony'), 'tables')).toBe(5);
    answers('ebony', 'tables', 30, false, day(3));
    expect(levelFor(progressFor('ebony'), settingsFor('ebony'), 'tables')).toBe(4);
    // Steady but mixed work stays put
    for (let d = 4; d < 8; d++) for (let i = 0; i < 30; i++) noteAnswer(progressFor('ebony'), settingsFor('ebony'), 'number', i % 4 !== 0, day(d));
    expect(levelFor(progressFor('ebony'), settingsFor('ebony'), 'number')).toBe(3);
    expect(progressFor('ebony').levels!.tables!.history!.map((x) => x.level)).toEqual([4, 5, 4]);
  });

  it('never goes below Explore or above Extend', () => {
    for (let d = 1; d <= 8; d++) answers('ezra', 'number', 20, false, day(d));
    expect(levelFor(progressFor('ezra'), settingsFor('ezra'), 'number')).toBe(1);
    for (let d = 10; d <= 20; d++) answers('ezra', 'number', 20, true, day(d));
    expect(levelFor(progressFor('ezra'), settingsFor('ezra'), 'number')).toBe(5);
  });

  it('a grown-up can set the level, and "Stay here" keeps it', () => {
    const p = progressFor('ezra'), s = settingsFor('ezra');
    setLevel(p, s, 'number', 1, day(1));
    expect(levelFor(p, s, 'number')).toBe(1);
    setAuto(s, 'number', false, p);
    answers('ezra', 'number', 40, true, day(2));
    expect(levelFor(p, s, 'number')).toBe(1);
    setAuto(s, 'number', true, p);
    answers('ezra', 'number', 20, true, day(3));
    expect(levelFor(p, s, 'number')).toBe(2);
  });

  it('settings and levels persist after a reload', () => {
    const p = progressFor('ebony'), s = settingsFor('ebony');
    setLevel(p, s, 'tables', 5);
    setAuto(s, 'tables', false, p);
    s.access = { bigText: true, readAloud: true };
    touchFamily(); touchProgress('ebony'); saveFamily();
    useFamilyStorage(store);
    expect(settingsFor('ebony').subjects?.tables).toEqual({ level: 5, auto: false });
    expect(settingsFor('ebony').access).toEqual({ bigText: true, readAloud: true });
    expect(levelFor(progressFor('ebony'), settingsFor('ebony'), 'tables')).toBe(5);
  });

  it('changes the teaching step by step', () => {
    const lv = [1, 2, 3, 4, 5] as Level[];
    const old = lv.map((l) => teaching(l, false));
    expect(old[0].maxChoices).toBe(2);
    expect(old[0].tries).toBe(3);
    expect(old[1].earlyHint).toBe(true);
    expect(old[3].pictures).toBe(false);
    expect(old[4].typeAnswers).toBe(true);
    // Year R keeps pictures and never has to type
    expect(teaching(5, true).pictures).toBe(true);
    expect(teaching(5, true).typeAnswers).toBe(false);
  });

  it('fits choices without ever losing the answer', () => {
    const rng = seeded(7);
    for (let i = 0; i < 200; i++) {
      const ans = String(5 + (i % 10));
      const choices = [ans, String(+ans + 1), String(+ans + 2), String(+ans - 1)];
      const two = fitChoices(choices, ans, teaching(1, true), rng);
      expect(two).toHaveLength(2);
      expect(two).toContain(ans);
      const four = fitChoices(choices.slice(0, 3), ans, teaching(4, false), rng);
      expect(four).toHaveLength(4);
      expect(four).toContain(ans);
      expect(new Set(four).size).toBe(4);
    }
  });

  it('describes progress in plain words, never a grade', () => {
    expect(signal(undefined)).toBe('not started');
    expect(signal({ level: 3, recent: Array(20).fill(true) })).toBe('confident');
    expect(signal({ level: 3, recent: Array(20).fill(false) })).toBe('might like more support');
  });
});

describe('Curriculum tags', () => {
  it('every skill has a tag, and every prerequisite is a real skill', () => {
    const ids = new Set(ALL_SKILLS.map((s) => s.id));
    for (const s of ALL_SKILLS) expect(CURRICULUM[s.id], s.id).toBeTruthy();
    for (const [id, t] of Object.entries(CURRICULUM)) for (const p of t.prereq ?? []) expect(ids.has(p), `${id} needs ${p}`).toBe(true);
  });
});
