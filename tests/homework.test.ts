import { beforeEach, describe, expect, it } from 'vitest';
import {
  activeTickets, checkTicket, dayKey, defaultFamily, fam, gamesOpen, goalProgress, goldCarriage, grantTicket, hashPin,
  pinMatches, progressFor, ruleNow, setPin, settingsFor, startTicket, ticketSeconds, today, useFamilyStorage, useTicketTime,
} from '../src/family/family';
import { mergePlayers, mergeProgress, mergeTickets } from '../src/family/merge';
import { currentStage, frontier, pickSkill, record } from '../src/homework/adaptive';
import { ALL_SKILLS, ROCKET, YEAR3, parseSpellings, roman, seeded, tablesQ, timeWords } from '../src/homework/questions';
import { appRoot } from '../src/family/sync';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };

beforeEach(() => useFamilyStorage(mem()));

describe('Question makers', () => {
  it('every skill makes sensible questions', () => {
    const r = seeded(7);
    for (const s of ALL_SKILLS) {
      for (let i = 0; i < 60; i++) {
        const q = s.gen(r);
        expect(q.skill).toBe(s.id);
        expect(q.answer.length).toBeGreaterThan(0);
        expect(q.say.length).toBeGreaterThan(0);
        if (q.input === 'pad') {
          expect(q.answer).toMatch(/^\d+$/);
          expect(Number(q.answer)).toBeGreaterThanOrEqual(0);
        }
        if (q.input === 'choice') {
          expect(q.choices).toContain(q.answer);
          expect(new Set(q.choices).size).toBe(q.choices!.length);
        }
      }
    }
  });

  it('does the maths right', () => {
    const r = seeded(3);
    for (let i = 0; i < 200; i++) {
      for (const s of [...ROCKET, ...YEAR3]) {
        const q = s.gen(r);
        const m = q.text.match(/^(\d+) ([+−×÷]) (\d+)$/);
        if (!m || q.input !== 'pad') continue;
        const [a, op, b] = [Number(m[1]), m[2], Number(m[3])];
        const want = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
        expect(Number(q.answer), `${q.text}`).toBe(want);
      }
    }
  });

  it('times tables come from the chosen tables', () => {
    const r = seeded(11);
    for (let i = 0; i < 100; i++) {
      const q = tablesQ(r, [3, 4]);
      expect(['tt-3', 'tt-4']).toContain(q.skill);
      expect(q.text).toMatch(/\b(3|4)\b/);
    }
  });

  it('Roman numerals, clock words and spelling lists', () => {
    expect([1, 4, 9, 12].map(roman)).toEqual(['I', 'IV', 'IX', 'XII']);
    expect(timeWords(3, 0)).toBe("3 o'clock");
    expect(timeWords(3, 45)).toBe('quarter to 4');
    expect(timeWords(12, 50)).toBe('10 to 1');
    expect(parseSpellings('because\n believe , February;because\n\n12!!')).toEqual(['because', 'believe', 'February']);
  });
});

describe('Adaptive practice', () => {
  it('fast-tracks a child who already knows it, and climbs the rocket', () => {
    const p = progressFor('ezra');
    const r = seeded(1);
    expect(currentStage(p, ROCKET)).toBe(1);
    // Answer everything right and quickly, as a confident child would
    for (let i = 0; i < 400; i++) {
      const s = pickSkill(p, ROCKET, r);
      record(p, s.gen(r), true, 2, { young: true });
    }
    expect(currentStage(p, ROCKET)).toBeGreaterThanOrEqual(5);
  });

  it('is mastered at 90% over the last 20, and slips back below 70%', () => {
    const p = progressFor('ebony');
    const q = { skill: 'y3-add', fact: false };
    for (let i = 0; i < 6; i++) record(p, q, i % 3 !== 0, 6);
    expect(p.skills['y3-add'].mastered).toBe(false);
    for (let i = 0; i < 20; i++) record(p, q, true, 6);
    expect(p.skills['y3-add'].mastered).toBe(true);
    for (let i = 0; i < 10; i++) record(p, q, i < 2, 6);
    expect(p.skills['y3-add'].mastered).toBe(false);
  });

  it('facts must be quick as well as right', () => {
    const p = progressFor('ebony');
    for (let i = 0; i < 20; i++) record(p, { skill: 'tt-8', fact: true }, true, 9);
    expect(p.skills['tt-8'].mastered).toBe(false);
  });

  it('respects the highest stage a grown-up allows', () => {
    const p = progressFor('ezra');
    const r = seeded(5);
    for (let i = 0; i < 600; i++) { const s = pickSkill(p, ROCKET, r, { maxStage: 3 }); expect(s.stage).toBeLessThanOrEqual(3); record(p, s.gen(r), true, 2, { young: true }); }
    expect(frontier(p, ROCKET, 3)).toEqual([]);
  });
});

describe('Train tickets', () => {
  it('the goal earns one ticket a day, and a bonus at twice the goal', () => {
    const now = new Date('2026-12-08T16:00:00');
    const s = settingsFor('ezra');
    s.goal = { kind: 'correct', target: 10 };
    expect(checkTicket('ezra', now)).toBeNull();
    today('ezra', now).correct = 10;
    const t = checkTicket('ezra', now);
    expect(t?.minutes).toBe(s.ticketMinutes);
    expect(checkTicket('ezra', now)).toBeNull();
    today('ezra', now).correct = 19;
    expect(checkTicket('ezra', now)).toBeNull();
    today('ezra', now).correct = 20;
    expect(checkTicket('ezra', now)?.reason).toBe('bonus');
    expect(checkTicket('ezra', now)).toBeNull();
    expect(activeTickets('ezra')).toHaveLength(2);
    expect(goalProgress('ezra', now).frac).toBe(2);
  });

  it('counts minutes or rounds when the grown-ups choose that', () => {
    const now = new Date('2026-12-08T16:00:00');
    settingsFor('ebony').goal = { kind: 'minutes', target: 15 };
    today('ebony', now).seconds = 14 * 60 + 59;
    expect(checkTicket('ebony', now)).toBeNull();
    today('ebony', now).seconds = 15 * 60;
    expect(checkTicket('ebony', now)).not.toBeNull();
    settingsFor('ezra').goal = { kind: 'rounds', target: 2 };
    today('ezra', now).rounds = 2;
    expect(checkTicket('ezra', now)).not.toBeNull();
  });

  it('uses time from the oldest ticket, and never more than 15 seconds at a time', () => {
    grantTicket('ezra', 1);
    grantTicket('ezra', 1);
    startTicket('ezra');
    expect(ticketSeconds('ezra')).toBe(120);
    expect(useTicketTime('ezra', 3600)).toBe(105);
    for (let i = 0; i < 3; i++) useTicketTime('ezra', 15);
    expect(activeTickets('ezra')).toHaveLength(1);
    for (let i = 0; i < 4; i++) useTicketTime('ezra', 15);
    expect(ticketSeconds('ezra')).toBe(0);
  });

  it('On needs a ticket, Gentle is open with a gold carriage, Off and weekend free play are open', () => {
    const tue = new Date('2026-12-08T16:00:00'), sat = new Date('2026-12-12T10:00:00');
    expect(gamesOpen('ezra', tue)).toBe(false);
    expect(gamesOpen(null, tue)).toBe(true); // guests just play
    settingsFor('ezra').weekendFree = true;
    expect(ruleNow('ezra', sat)).toBe('off');
    expect(gamesOpen('ezra', sat)).toBe(true);
    settingsFor('ezra').rule = 'gentle';
    expect(gamesOpen('ezra', tue)).toBe(true);
    expect(goldCarriage('ezra', tue)).toBe(false);
    grantTicket('ezra', 30);
    expect(goldCarriage('ezra', tue)).toBe(true);
    settingsFor('ezra').rule = 'off';
    expect(gamesOpen('ezra', tue)).toBe(true);
  });

  it('the grown-ups PIN', () => {
    expect(fam().family.pin).toBeNull();
    setPin('2468');
    expect(pinMatches('2468')).toBe(true);
    expect(pinMatches('1234')).toBe(false);
    expect(fam().family.pin).toBe(hashPin('2468'));
    expect(fam().family.pin).not.toContain('2468');
  });
});

describe('Joining copies from two tablets and the home server', () => {
  const t = (id: string, used: number, upd: string, ended: string | null = null) => ({ id, child: 'ezra', minutes: 30, reason: 'homework', earnedAt: '2026-12-08T10:00:00Z', usedSeconds: used, startedAt: null, endedAt: ended, updatedAt: upd });

  it('tickets: used time only goes up and ended stays ended', () => {
    const m = mergeTickets([t('a', 100, '2026-12-08T11:00:00Z'), t('b', 0, '2026-12-08T11:00:00Z')], [t('a', 50, '2026-12-08T12:00:00Z', '2026-12-08T12:00:00Z'), t('c', 5, '2026-12-08T12:00:00Z')]);
    expect(m.map((x) => x.id).sort()).toEqual(['a', 'b', 'c']);
    const a = m.find((x) => x.id === 'a')!;
    expect(a.usedSeconds).toBe(100);
    expect(a.endedAt).toBe('2026-12-08T12:00:00Z');
  });

  it('homework progress: newer wins, days keep the higher counts', () => {
    const a: any = { updatedAt: '2026-12-08T10:00:00Z', days: { '2026-12-08': { correct: 12, ticket: true } }, skills: { x: 1 } };
    const b: any = { updatedAt: '2026-12-08T11:00:00Z', days: { '2026-12-08': { correct: 5, ticket: false }, '2026-12-07': { correct: 3 } }, skills: { y: 2 } };
    const m = mergeProgress(a, b)!;
    expect(m.skills).toEqual({ y: 2 });
    expect(m.days['2026-12-08']).toEqual({ correct: 12, ticket: true });
    expect(m.days['2026-12-07']).toEqual({ correct: 3 });
  });

  it('homework progress: nothing won on either tablet is lost, whichever is newer', () => {
    const a: any = {
      updatedAt: '2026-12-08T10:00:00Z', skills: {}, words: {}, tricky: [],
      days: { '2026-12-08': { correct: 4, ticket: false, byActivity: { rocket: 4, tricky: 1 } } },
      bests: { speed: 14, 'play:asteroids': 9 }, stickers: { 'rocket:one:watch': '2026-12-08', 'hub:ticket': '2026-12-02' }, trophies: { rocket: 'celebrated' },
      rocket: { 'R:one': { watched: true, together: 5, own: 6, part: 'nose', stars: { together: 2, own: 3 } }, 'R:two': { together: 2 } },
    };
    const b: any = {
      updatedAt: '2026-12-08T11:00:00Z', skills: {}, words: {}, tricky: [],
      days: { '2026-12-08': { correct: 6, ticket: true, byActivity: { rocket: 2, spell: 4 } }, '2026-12-07': { correct: 1 } },
      bests: { speed: 11, 'play:asteroids': 12 }, stickers: { 'hub:ticket': '2026-12-05' },
      rocket: { 'R:one': { together: 6, extra: 1, stars: { together: 3 } } }, quest: { 'R:hill': { watched: true } },
    };
    const m: any = mergeProgress(a, b)!;
    expect(mergeProgress(b, a)).toEqual(m);
    expect(mergeProgress(m, a)).toEqual(m);
    expect(m.days['2026-12-08']).toEqual({ correct: 6, ticket: true, byActivity: { rocket: 4, tricky: 1, spell: 4 } });
    expect(m.bests).toEqual({ speed: 14, 'play:asteroids': 12 });
    expect(m.stickers).toEqual({ 'rocket:one:watch': '2026-12-08', 'hub:ticket': '2026-12-02' });
    expect(m.trophies).toEqual({ rocket: 'celebrated' });
    expect(m.rocket).toEqual({ 'R:one': { watched: true, together: 6, own: 6, extra: 1, part: 'nose', stars: { together: 3, own: 3 } }, 'R:two': { together: 2 } });
    expect(m.quest).toEqual({ 'R:hill': { watched: true } });
  });

  it('homework progress from before stickers and stars opens and joins just as it was', () => {
    const old: any = { updatedAt: '2026-12-01T10:00:00Z', skills: {}, days: { '2026-12-01': { correct: 3, wrong: 1, seconds: 60, rounds: 1, ticket: false, bonus: false } }, bests: { speed: 7 }, words: {}, tricky: [], discovery: {}, rocket: { 'R:one': { watched: true, own: 5, part: 'nose' } } };
    const was = structuredClone(old);
    expect(mergeProgress(old, structuredClone(old))).toEqual(was);
    const box: Record<string, string> = { learnplay_family_v1: JSON.stringify({ ...structuredClone(fam()), progress: { ezra: old } }) };
    useFamilyStorage({ getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; } });
    expect(progressFor('ezra')).toEqual(was);
    expect(progressFor('ezra').stickers).toBeUndefined();
  });

  it('Brick Town players: scores from both copies are kept; deleted stay deleted', () => {
    const mine = [{ id: 'p1', name: 'A', updatedAt: '2026-12-08T10:00:00Z', coins: 5, scores: [{ board: 'x', value: 10, date: '1' }], log: [] }];
    const theirs = [
      { id: 'p1', name: 'A', updatedAt: '2026-12-08T11:00:00Z', coins: 9, scores: [{ board: 'x', value: 8, date: '2' }], log: [] },
      { id: 'p2', name: 'B', updatedAt: '2026-12-08T11:00:00Z', coins: 1, scores: [], log: [] },
      { id: 'p3', name: 'C', updatedAt: '2026-12-08T11:00:00Z', coins: 1, scores: [], log: [] },
    ];
    const m = mergePlayers(mine, theirs, ['p3']);
    expect(m.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(m[0].coins).toBe(9);
    expect(m[0].scores).toHaveLength(2);
  });

  it('a fresh tablet never overwrites the family settings already on the server', () => {
    expect(defaultFamily().updatedAt < '2026-01-01').toBe(true);
  });
});

describe('Page addresses', () => {
  it('finds the app folder from any page', () => {
    expect(appRoot('https://home.example.ts.net/homework/?child=ezra').toString()).toBe('https://home.example.ts.net/');
    expect(appRoot('https://home.example.ts.net/bricktown/index.html').toString()).toBe('https://home.example.ts.net/');
    expect(appRoot('http://pi.local/learn/bricktown/').toString()).toBe('http://pi.local/learn/');
    expect(appRoot('http://pi.local/learn/').toString()).toBe('http://pi.local/learn/');
  });
});

it('day keys use the tablet clock', () => {
  expect(dayKey(new Date('2026-12-08T23:30:00'))).toBe('2026-12-08');
});
