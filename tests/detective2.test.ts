import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dayKey, defaultFamily, fam, progressFor, useFamilyStorage, type DetectiveSave } from '../src/family/family';
import { mergeDetective } from '../src/family/merge';
import { activeWords, addSchoolLists, recordWord } from '../src/family/wordLists';
import { openAgency, SCHOOL } from '../src/homework/detective/agency';
import { affixDecoy, chunkDecoy, READ_ALONE, readAlone, YEAR_3, YEAR_3_WORDS, YEAR_R_WORDS } from '../src/homework/detective/bank';
import type { Kit } from '../src/homework/detective/clues/kit';
import { pickSpots } from '../src/homework/detective/clues/magnifier';
import { trail } from '../src/homework/detective/clues/trail';
import * as ART from '../src/homework/detective/art';
import { friendById, friendPic, FRIENDS } from '../src/homework/detective/friends';
import { hasPicture, picture } from '../src/homework/detective/pics';
import { buildPlan } from '../src/homework/detective/plan';
import { badge, rankAt, RANKS } from '../src/homework/detective/ranks';
import { detectiveOf, nextStory, solve, solvedIn, upgrade } from '../src/homework/detective/save';
import { hasThing, sceneSvg } from '../src/homework/detective/scenes';
import { HOODS, storiesIn, STORIES } from '../src/homework/detective/stories';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => { useFamilyStorage(mem()); addSchoolLists(SCHOOL); });
const child = (i: number) => fam().family.children[i];
/** Words that never belong on Puzzle Lane: nobody is naughty here. */
const BANNED = /\b(steal\w*|stole\w*|thie\w+|crimes?|criminals?|guilty|arrest\w*|jails?|prisons?|police\w*|blame\w*|punish\w*|scar(y|ed)|suspects?|robber\w*|christmas|easter|halloween|santa|birthday)\b/i;

describe('Puzzle Lane', () => {
  it('six neighbourhoods of seven mysteries, the seventh a big one', () => {
    expect(HOODS.length).toBe(6);
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(42);
    HOODS.forEach((h, i) => {
      const all = storiesIn(i);
      expect(all.length, h.id).toBe(7);
      expect(all.map((s) => !!s.big)).toEqual([false, false, false, false, false, false, true]);
      // Whoever lives here did it, and everyone gets a turn
      expect(new Set(all.map((s) => s.friend)).size).toBe(6);
      for (const s of all) expect(friendById(s.friend)?.hood, s.id).toBe(h.id);
      expect(h.hotspots.length).toBeGreaterThanOrEqual(8);
      for (const p of h.hotspots) expect(hasThing(p.name), p.name).toBe(true);
    });
  });
  it('kind words only, short enough to hear', () => {
    for (const s of STORIES) { const all = `${s.title} ${s.intro} ${s.reveal}`; expect(BANNED.test(all), all).toBe(false); expect(s.intro.length, s.intro).toBeLessThanOrEqual(70); expect(s.reveal.length, s.reveal).toBeLessThanOrEqual(90); }
    for (const f of FRIENDS) expect(BANNED.test(`${f.name} ${f.likes}`)).toBe(false);
    for (const r of RANKS) expect(BANNED.test(`${r.name} ${r.say}`)).toBe(false);
  });
  it('36 friends, each with two pictures', () => {
    expect(FRIENDS.length).toBe(36);
    expect(new Set(FRIENDS.map((f) => f.id)).size).toBe(36);
    for (const f of FRIENDS) for (const pose of ['idle', 'cheer'] as const) { const pic = friendPic(f.id, pose); expect(pic.startsWith('<svg'), f.id).toBe(true); expect(pic, f.id).not.toMatch(/undefined|NaN/); }
  });
  it('labels in the picture never sit on each other', () => {
    for (const h of HOODS) for (let i = 0; i < 40; i++) {
      let s = i * 7919 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const at = pickSpots(h.hotspots, 5, r);
      expect(at.length, h.id).toBe(5);
      for (const a of at) for (const b of at) if (a !== b) expect(Math.abs(a.y - b.y) > 12 || Math.abs(a.x - b.x) > 25).toBe(true);
    }
  });
});

describe('the words', () => {
  it('every Year 3 word can be built or clapped, with a wrong tile that is not one of its own', () => {
    for (const w of YEAR_3) {
      expect(!!(w.parts || w.chunks || w.syl), w.word).toBe(true);
      if (w.chunks) expect(w.chunks.join(''), w.word).toBe(w.word);
      for (const x of [0, 0.3, 0.6, 0.99]) {
        if (w.parts) expect(w.parts.slice(0, 2)).not.toContain(affixDecoy(w.word, w.parts, () => x));
        else if (w.chunks) expect(w.chunks, w.word).not.toContain(chunkDecoy(w.chunks, () => x));
      }
    }
  });
  it("every one of Ezra's words can be read alone", () => {
    for (const w of YEAR_R_WORDS) {
      const e = readAlone(w)!;
      expect(e, w).toBeTruthy();
      expect(hasPicture(e.pic), e.pic).toBe(true);
      if ('phrase' in e) { expect(e.phrase.split('___').length, w).toBe(2); expect(e.not.map((x) => x.toLowerCase())).not.toContain(w.toLowerCase()); }
    }
    expect(Object.keys(READ_ALONE).length).toBe(YEAR_R_WORDS.length);
  });
});

describe('what is remembered', () => {
  it('an old save comes up to date and loses nothing', () => {
    const old = { cases: 9, culprits: ['chien:#B07A48', 'chat:#111111'] };
    const d = upgrade(old as DetectiveSave);
    expect(d).toMatchObject({ v: 2, cases: 9, culprits: ['chien:#B07A48', 'chat:#111111'], friends: ['puppy-pip', 'cat-marmite'], hood: 1, open: 1, rank: rankAt(9), solved: [] });
    expect(upgrade(d)).toEqual(d);
    // Nothing that was open closes, even with none of the new mysteries solved
    expect(nextStory(d).hood).toBe(HOODS[1].id);
  });
  it('two tablets: everything either has done is kept, both ways round', () => {
    const a = upgrade({ cases: 8, culprits: ['a'], solved: ['x', 'y'], friends: ['f'], open: 1, v: 2, met: { is: 1 }, stickers: { is: '2026-12-20' } });
    const b = upgrade({ cases: 3, culprits: ['b'], solved: ['z'], friends: ['g'], open: 0, v: 2, met: { is: 0, put: 0 }, stickers: { is: '2026-12-10' } });
    for (const m of [mergeDetective(a, b), mergeDetective(b, a)]) {
      expect(m.cases).toBe(8); expect(m.open).toBe(1); expect(m.culprits).toEqual(['a']);
      expect([...m.solved!].sort()).toEqual(['x', 'y', 'z']); expect([...m.friends!].sort()).toEqual(['f', 'g']);
      expect(m.met).toEqual({ is: 0, put: 0 }); expect(m.stickers).toEqual({ is: '2026-12-10' });
    }
    // One tablet still has the old app
    const mixed = mergeDetective({ cases: 12, culprits: ['chien:#B07A48'] }, a);
    expect(mixed.cases).toBe(12); expect(mixed.solved).toEqual(['x', 'y']);
  });
  it('the seventh mystery opens the next neighbourhood, and all 42 can be solved', () => {
    const c = child(0), d = detectiveOf(c);
    for (let i = 0; i < 42; i++) {
      const s = nextStory(d), now = solve(c, s, ['is'], '2026-12-24');
      d.hood = HOODS.findIndex((h) => h.id === s.hood);
      expect(now.opened).toBe((i + 1) % 7 === 0 && i < 41 ? Math.floor(i / 7) + 1 : null);
    }
    expect(d.solved.length).toBe(42); expect(d.friends.length).toBe(36);
    HOODS.forEach((_, i) => expect(solvedIn(d, i)).toBe(7));
    // And round again
    expect(nextStory(d)).toBeTruthy();
  });
  it('badges come at 3, 9, 18, 27 and 42', () => expect(RANKS.map((r) => r.at)).toEqual([0, 3, 9, 18, 27, 42]));
});

describe('the clues', () => {
  it('each word gets the clues it can have', () => {
    const young = child(0), old = child(1);
    expect(buildPlan(young, ['is'], ['the'], 3).map((p) => p.clues)).toEqual([['find'], ['magnifier', 'inSentence']]);
    recordWord(young.key, 'is', false); recordWord(young.key, 'is', true);
    expect(buildPlan(young, ['is'], [], 3)[0].clues).toEqual(['readAlone', 'magnifier', 'inSentence']);
    expect(buildPlan(young, ['is'], [], 1)[0].clues).toEqual(['magnifier', 'inSentence']);
    expect(buildPlan(old, [YEAR_3_WORDS[0]], [], 1)[0].clues).toEqual(['meaning', 'context', 'structure']);
    expect(buildPlan(old, [YEAR_3_WORDS[0]], [], 3)[0].clues).toEqual(['meaning', 'context', 'secretNote', 'structure']);
    // A word a grown-up typed, that no bank knows, still has something
    expect(buildPlan(old, ['zebrafish'], [], 3)[0].clues.length).toBeGreaterThan(0);
    expect(buildPlan(young, ['zebra'], [], 5)[0].clues.length).toBeGreaterThan(0);
  });
});

describe('a whole case, from the first page to the friend', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const play = async (kid: number, level: number, wrongFirst = false) => {
    const c = child(kid), root = document.createElement('div');
    document.body.append(root);
    let s = 11 + level + kid; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    progressFor(c.key).levels = { tricky: { level: level as 1 | 3 | 5, recent: [] } };
    const close = openAgency(root, { child: c, rng, onClose: () => {} });
    const q = <T extends HTMLElement>(x: string) => root.querySelector<T>(x);
    q('[data-act="case"]')!.click(); q('.dt-case.intro .btn')!.click();
    const seen = new Set<string>();
    for (let i = 0; i < 200 && !q('.dt-reveal'); i++) {
      seen.add(q('.dt-body')?.className.replace('dt-body ', '') ?? '');
      const trail = q('.dt-trail'), note = q('.dt-note-word'), parts = [...root.querySelectorAll<HTMLElement>('[data-order]')];
      if (trail) [...trail.querySelectorAll<HTMLElement>('.dt-print')].find((x) => x.dataset.word === trail.dataset.next)?.click();
      else if (note && note.dataset.stage !== 'done' && note.dataset.stage !== 'look') {
        const keys = [...root.querySelectorAll<HTMLElement>('.hw-letter')], type = (w: string) => { for (const ch of w) keys.find((x) => x.textContent === ch)?.click(); keys.find((x) => x.classList.contains('ok'))!.click(); };
        const w = note.dataset.word!;
        if (wrongFirst && note.dataset.stage === 'write') type('z'.repeat(w.length)); else type(w);
      } else if (parts.length) parts.filter((x) => x.dataset.order !== '0').sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order)).forEach((x) => x.click());
      else {
        if (wrongFirst) q('.dt-opts [data-right="false"]:not(.bad)')?.click();
        q('.dt-opts [data-right="true"]:not(.good)')?.click();
      }
      await vi.advanceTimersByTimeAsync(4000);
    }
    expect(q('.dt-reveal'), [...seen].join()).toBeTruthy();
    expect(q('.dt-reveal .btn.green')).toBeTruthy();
    const d = { ...detectiveOf(c) };
    close(); root.remove();
    return { d, seen, words: progressFor(c.key).words };
  };
  for (const kid of [0, 1]) for (const level of [1, 3, 5]) it(`${kid ? 'Year 3' : 'Reception'}, level ${level}`, async () => {
    const { d, words } = await play(kid, level);
    expect(d.cases).toBe(1); expect(d.friends.length).toBe(1); expect(d.solved.length).toBe(1);
    expect(Object.keys(words).length).toBeGreaterThanOrEqual(3);
    // Every word is recorded, and none was in the case twice
    for (const w of Object.values(words)) expect(w.right).toBe(kid ? 1 : 2);
  });
  it('a word spelt wrong goes on her pile', async () => {
    const { seen, words } = await play(1, 3, true);
    expect([...seen]).toContain('note');
    expect(Object.values(words).some((w) => w.pile)).toBe(true);
  });
  it('a word due to be checked again is never also in the case', async () => {
    const c = child(1), all = activeWords(c.key, 'tricky');
    for (const w of all.slice(0, 4)) for (let i = 0; i < 5; i++) recordWord(c.key, w, true);
    for (const w of all.slice(0, 4)) progressFor(c.key).words[w.toLowerCase()].due = dayKey(new Date(Date.now() - 9 * 86400000));
    const before = JSON.parse(JSON.stringify(progressFor(c.key).words));
    const { words, seen } = await play(1, 3);
    expect([...seen].some((x) => x.includes('cold'))).toBe(true);
    for (const [k, w] of Object.entries(words)) expect(w.right - (before[k]?.right ?? 0), k).toBeLessThanOrEqual(1);
  });
  it('a slip on the trail counts only against the word that was being looked for', async () => {
    const root = document.createElement('div'), words = ['the', 'put', 'pull', 'full'], notes: boolean[] = [], records: [string, boolean][] = [];
    let s = 5, ended = false;
    const kit = { c: child(0), young: true, r: () => ((s = (s * 16807) % 2147483647) / 2147483647), s: { main: root, setAgain() {} }, story: STORIES[0], words, live: () => true, later: (fn: () => void, ms: number) => void setTimeout(fn, ms), keys() {}, note: (ok: boolean) => notes.push(ok), record: (w: string, ok: boolean) => records.push([w, ok]), show: (_: string, ...els: HTMLElement[]) => root.replaceChildren(...els) } as unknown as Kit;
    trail(kit, () => { ended = true; });
    const box = root.querySelector<HTMLElement>('.dt-trail')!, prints = [...root.querySelectorAll<HTMLElement>('.dt-print')];
    for (let i = 0; i < 4; i++) {
      if (i === 1) prints.find((x) => x.dataset.word !== box.dataset.next && !x.classList.contains('good'))!.click();
      prints.find((x) => x.dataset.word === box.dataset.next)!.click();
    }
    await vi.advanceTimersByTimeAsync(2000);
    expect(ended).toBe(true); expect(notes).toEqual([true, false, true, true]);
    expect(records.map(([w]) => w).sort()).toEqual([...words].sort()); expect(records.map(([, ok]) => ok)).toEqual([true, false, true, true]);
  });
  it("opens with no words at all, and says what to do", () => {
    useFamilyStorage(mem());
    const root = document.createElement('div');
    const close = openAgency(root, { child: defaultFamily().children[0], onClose: () => {} });
    expect(root.textContent).toContain('No tricky words yet'); close();
  });
});

describe('the Blender pictures', () => {
  it('every one asked for is on its sheet, in both sizes', () => {
    const all = [...FRIENDS.flatMap((f) => [friendPic(f.id), friendPic(f.id, 'cheer')]), ...HOODS.map((h) => sceneSvg(h.id)), ...RANKS.map((_, i) => badge(i)), ...Object.values(READ_ALONE).map((x) => picture(x.pic)), ...Object.values(ART).filter((x) => typeof x === 'string')].join('');
    const marks = [...all.matchAll(/data-ww="([^"]+)"/g)].map((m) => m[1].split('|'));
    expect(marks.length).toBeGreaterThan(100);
    for (const [sheet, layers] of marks) {
      const file = `public/assets/sprites/homework/${sheet}`, { frames } = JSON.parse(readFileSync(`${file}.json`, 'utf8'));
      for (const l of layers.split(' ')) expect(frames, `${sheet} ${l}`).toHaveProperty([l.split(':')[0]]);
      for (const size of ['1x', '2x']) expect(existsSync(`${file}@${size}.webp`)).toBe(true);
    }
  });
});
