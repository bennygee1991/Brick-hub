import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { activeLists, addList, addSchoolLists } from '../src/family/wordLists';
import { tablesFor } from '../src/homework/activities';
import { word3, YEAR_3_WORDS } from '../src/homework/detective/bank';
import { ALL_SOUNDS, CAPTIONS, CAPTION_TRICKY, captionSet, KEY_ONLY, mixUps, PWORDS, pword, rime, SETS, setByDate, soundsUpTo, split, startOf, VOWELS, wordsUpTo } from '../src/homework/spell/phonics';
import { PICS } from '../src/homework/spell/pics';
import { openWordWorkshop, SCHOOL_SPELL, STATIONS, starsFor } from '../src/homework/spell/workshop';
import { mergeProgress } from '../src/family/merge';
import { morphs } from '../src/homework/spell/games/morph';
import { fillJar, upgrade, workshopOf } from '../src/homework/spell/save';
import { COSMETICS, partyDue, throwParty } from '../src/homework/spell/cosmetics';
import { newShelf, shines } from '../src/homework/spell/cupboard';
import { jarPic } from '../src/homework/spell/jar';
import { isGhost, isSolid, makeToy, pickWords, toyWords } from '../src/homework/spell/toys';
import { shuffled } from '../src/homework/practice';
import { LETTER_PATHS, samples, Tracer } from '../src/homework/spell/letterPaths';
import { byRule, noteRule, ruleOf, RULES, RULE_TABS, tierOf } from '../src/homework/spell/rules';
import { EPISODE, episodePlan, episodes, sleepLine, sleeps } from '../src/homework/spell/show';
import { HOMOPHONES } from '../src/homework/detective/bank';
import { deal, STATION_GAMES } from '../src/homework/spell/stations';
import { seeded } from '../src/homework/questions';
import type { WordWorkshopSave } from '../src/family/family';
import { APOSTROPHES, MISTAKES, MORPH, SOUND_ITEMS } from '../src/homework/spell/year3';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const BANNED = /\b(christmas|easter|halloween|santa|witch)\b/i;

describe('Phonics (Ezra)', () => {
  it('sounds follow the Little Wandle order, starting s a t p', () => {
    expect(SETS[0].sounds.map((s) => s.g)).toEqual(['s', 'a', 't', 'p']);
    expect(SETS[8].sounds.map((s) => s.g)).toEqual(['sh', 'th', 'ng', 'nk']);
    expect(new Set(ALL_SOUNDS.map((s) => s.id)).size).toBe(ALL_SOUNDS.length);
  });
  it('every word splits back into itself and has a picture; every sound has a key picture', () => {
    for (const p of PWORDS) {
      expect(p.parts.join(''), p.w).toBe(p.w);
      expect(PICS[p.w], p.w).toBeTruthy();
      expect(split(p.w)).toEqual(p.parts);
    }
    for (const s of ALL_SOUNDS) {
      expect(PICS[s.key], s.key).toBeTruthy();
      expect(s.key.includes(s.g), `${s.g} in ${s.key}`).toBe(true);
    }
    for (const k of KEY_ONLY) expect(PICS[k], k).toBeTruthy();
  });
  it('a word only uses sounds taught by its set', () => {
    for (const p of PWORDS) {
      const taught = new Set(soundsUpTo(p.set).map((s) => s.g));
      for (const g of p.parts) expect(taught.has(g), `${p.w}: ${g}`).toBe(true);
    }
    expect(pword('frog')!.set).toBe(13); // two consonants together: Phase 4
    expect(pword('ship')!.set).toBe(8);
  });
  it('there are always enough words, and rhymes to find from the third set on', () => {
    for (let i = 0; i < SETS.length; i++) {
      const pool = wordsUpTo(i);
      expect(pool.length, `set ${i}`).toBeGreaterThanOrEqual(6);
      if (i >= 2) expect(pool.some((p) => pool.some((q) => q !== p && rime(q) === rime(p))), `set ${i}`).toBe(true);
    }
  });
  it('sentences use taught words and booklet tricky words, with pictures', () => {
    for (const cap of CAPTIONS) {
      for (const w of cap.text.split(' ')) if (!CAPTION_TRICKY.has(w)) expect(() => split(w), w).not.toThrow();
      for (const p of cap.pics) expect(PICS[p], p).toBeTruthy();
      expect(BANNED.test(cap.text)).toBe(false);
    }
    expect(CAPTIONS.filter((c) => captionSet(c.text) <= 2).length).toBeGreaterThan(0);
  });
  it('goes by the date until a grown-up says: never backwards through the year', () => {
    let last = 0;
    for (let d = new Date('2026-09-01'); d < new Date('2027-07-20'); d = new Date(d.getTime() + 7 * 864e5)) {
      const s = setByDate(d);
      expect(s).toBeGreaterThanOrEqual(last);
      expect(s).toBeLessThan(SETS.length);
      last = s;
    }
    expect(setByDate(new Date('2026-12-10'))).toBe(8);
  });
});

describe('Year 3 (Ebony-Rose)', () => {
  it('spelling choices: one right, wrong ones differ and are not real list words', () => {
    for (const it of SOUND_ITEMS) {
      expect(it.wrong).not.toContain(it.right);
      expect(new Set(it.wrong).size).toBe(it.wrong.length);
      expect(it.tip.length).toBeGreaterThan(10);
    }
    expect(SOUND_ITEMS.length).toBeGreaterThanOrEqual(30);
  });
  it('prefixes and suffixes: each has a reason, and the answer is not a wrong option', () => {
    for (const m of MORPH) {
      expect(m.wrong).not.toContain(m.right);
      expect(m.why.length).toBeGreaterThan(10);
    }
    expect(MORPH.filter((m) => m.kind === 'join').length).toBeGreaterThanOrEqual(30);
    expect(MORPH.filter((m) => m.kind === 'family').length).toBeGreaterThanOrEqual(8);
  });
  it('apostrophes: one gap each', () => {
    for (const a of APOSTROPHES) { expect(a.gap.split('___').length - 1).toBe(1); expect(a.wrong).not.toContain(a.right); }
  });
  it('proofreading mistakes are not the word itself, nor another Year 3 and 4 word', () => {
    const list = new Set(YEAR_3_WORDS.map((w) => w.toLowerCase()));
    for (const [w, bad] of Object.entries(MISTAKES)) {
      expect(word3(w), w).toBeTruthy();
      for (const b of bad) { expect(b.toLowerCase()).not.toBe(w.toLowerCase()); expect(list.has(b.toLowerCase()), b).toBe(false); }
    }
    expect(Object.keys(MISTAKES).length).toBeGreaterThanOrEqual(60);
  });
  it('no holiday themes anywhere', () => {
    expect(BANNED.test(JSON.stringify([SOUND_ITEMS, MORPH, APOSTROPHES, MISTAKES]))).toBe(false);
  });
});

describe('The Word Workshop', () => {
  it('both children have the table; star rules', () => {
    const [ezra, ebony] = fam().family.children;
    expect(tablesFor(ezra)).toContain('spell');
    expect(tablesFor(ebony)).toContain('spell');
    expect(starsFor(6, 6)).toBe(3);
    expect(starsFor(4, 6)).toBe(2);
    expect(starsFor(1, 6)).toBe(1);
  });
  it("Ebony-Rose gets the Year 3 and 4 words as a spelling list, once", () => {
    addSchoolLists(SCHOOL_SPELL);
    addSchoolLists(SCHOOL_SPELL);
    const ebony = fam().family.children[1];
    const lists = activeLists(ebony.key, 'spelling').filter((l) => l.name.includes('Year 3 and 4'));
    expect(lists.length).toBe(1);
    expect(lists[0].words.length).toBeGreaterThanOrEqual(100);
  });
  it('Ebony-Rose gets her focus words (the red ones), once, each with a sentence', () => {
    addSchoolLists(SCHOOL_SPELL);
    addSchoolLists(SCHOOL_SPELL);
    const ebony = fam().family.children[1];
    const focus = activeLists(ebony.key, 'spelling').filter((l) => l.id === 'school-ebony-focus-spell');
    expect(focus.length).toBe(1);
    expect(focus[0].words).toEqual(expect.arrayContaining(['because', 'two', 'their', 'whose', 'often']));
    expect(focus[0].words.length).toBe(27);
    for (const w of focus[0].words) expect(focus[0].sentences?.[w]?.toLowerCase()).toContain(w);
    expect(activeLists(fam().family.children[0].key, 'spelling').some((l) => l.id === 'school-ebony-focus-spell')).toBe(false);
  });
  for (const kid of [0, 1]) {
    it(`opens for ${kid ? 'Ebony-Rose' : 'Ezra'}: five stations, and each one starts with something to choose`, () => {
      const c = fam().family.children[kid];
      const young = kid === 0;
      if (young) settingsFor(c.key).phonicsUpTo = 8;
      const root = document.createElement('div');
      document.body.append(root);
      let closed = false;
      const close = openWordWorkshop(root, { child: c, rng: () => 0.3, onClose: () => { closed = true; } });
      expect(root.querySelectorAll('.ww-station').length).toBe(5);
      if (young) {
        // The sounds he knows are in the Sound Cupboard
        (root.querySelector('[data-act="cupboard"]') as HTMLElement).click();
        expect(root.querySelectorAll('.ww-sound').length).toBe(soundsUpTo(8).length);
        (root.querySelector('.hw-head .btn') as HTMLElement).click();
      } else expect(root.querySelector('[data-act="cupboard"]')).toBeNull();
      for (const st of STATIONS) {
        if (!young && st.id === 'builder') continue; // her spelling lists
        (root.querySelector(`.ww-home [data-station="${st.id}"]`) as HTMLElement).click();
        const step = root.querySelector('.ww-step');
        expect(step, st.id).toBeTruthy();
        const choices = step!.querySelectorAll('[data-right], .ww-tile, .ww-card, .hw-letter');
        expect(choices.length, st.id).toBeGreaterThanOrEqual(2);
        if (step!.querySelector('[data-right]')) expect(step!.querySelectorAll('[data-right="true"]').length, st.id).toBe(1);
        (root.querySelector('.hw-head .btn') as HTMLElement).click(); // back to the workshop
        expect(root.querySelector('.ww-home'), st.id).toBeTruthy();
      }
      // Looking around stores nothing in the word records
      expect(Object.keys(progressFor(c.key).words).length).toBe(0);
      close();
      expect(closed).toBe(true);
    });
  }
});

describe('What the Workshop remembers', () => {
  const v1 = () => ({ stars: { studio: 2 }, rounds: 5, jar: ['cat'], sounds: { s: { right: 3, wrong: 1 } } }) as unknown as WordWorkshopSave;
  it('brings an old save up to version 2 with nothing lost', () => {
    const c = fam().family.children[0];
    progressFor(c.key).wordWorkshop = v1();
    const w = workshopOf(c);
    expect(w).toMatchObject({ ...v1(), v: 2, jarTotal: 1, seen: ['cat'], toys: {}, rules: {}, shows: {}, shelves: [], cosmetics: { owned: [] } });
    expect(workshopOf(c)).toBe(w);
    expect(JSON.parse(JSON.stringify(upgrade(JSON.parse(JSON.stringify(w)))))).toEqual(JSON.parse(JSON.stringify(w)));
  });
  it('counts every word there has ever been, though the jar shows 120', () => {
    const jar = Array.from({ length: 120 }, (_, i) => `w${i}`);
    const w = upgrade({ jar: [...jar], seen: [...jar], jarTotal: 300 } as Partial<WordWorkshopSave>);
    expect(fillJar(w, ['w5', 'sun', 'sun'])).toEqual(['sun']);
    expect([w.jarTotal, w.jar.length, w.jar.at(-1)]).toEqual([301, 120, 'sun']);
    // "w0" has dropped out of the jar, and is still not new
    expect([w.jar.includes('w0'), fillJar(w, ['w0'])]).toEqual([false, []]);
  });
  it('keeps the words, toys and cards from two tablets, whichever is newer', () => {
    const doc = (at: string, w: Partial<WordWorkshopSave>) => ({ updatedAt: at, days: {}, wordWorkshop: upgrade(w) });
    const a = doc('2026-12-01', { stars: { desk: 3 }, jar: ['cat', 'dog'], seen: ['cat', 'dog'], jarTotal: 202, toys: { cat: { made: 1, days: ['2026-12-01'] } }, shows: { l1: { best: 9, trophy: true } }, shelves: [0, 1], cosmetics: { owned: ['hat-1'], pipkinHat: 'hat-1' } });
    const b = doc('2026-12-02', { stars: { desk: 1, studio: 2 }, jar: ['sun'], seen: ['sun'], jarTotal: 1, toys: { cat: { made: 1, days: ['2026-12-02'] } }, shows: { l1: { best: 10, trophy: false } }, shelves: [2] });
    const m = mergeProgress(a, b)!.wordWorkshop;
    expect(m).toMatchObject({ stars: { desk: 3, studio: 2 }, jarTotal: 203, toys: { cat: { days: ['2026-12-01', '2026-12-02'] } }, shows: { l1: { best: 10, trophy: true } }, shelves: [0, 1, 2], cosmetics: { owned: ['hat-1'], pipkinHat: 'hat-1' } });
    expect(new Set(m.jar)).toEqual(new Set(['cat', 'dog', 'sun']));
    expect(mergeProgress(b, a)!.wordWorkshop).toEqual(m);
    // Joining again adds nothing
    expect(mergeProgress({ ...a, wordWorkshop: m }, b)!.wordWorkshop.jarTotal).toBe(203);
    // One tablet still has the old app
    const old = { updatedAt: '2026-12-03', days: {}, wordWorkshop: { stars: {}, rounds: 9, jar: ['moon'], sounds: {} } as unknown as WordWorkshopSave };
    expect(mergeProgress(a, old)!.wordWorkshop).toMatchObject({ v: 2, rounds: 9, jarTotal: 203, shelves: [0, 1] });
  });
});

describe('Dealing out a round', () => {
  it('mixes the games, never one more than twice running', () => {
    const r = seeded(5), games = STATION_GAMES.factory.old;
    for (let i = 0; i < 200; i++) {
      const ids = deal(games, 8, r).map((g) => g.id);
      expect(ids).toHaveLength(8);
      for (let k = 2; k < 8; k++) expect(ids[k] === ids[k - 1] && ids[k] === ids[k - 2], ids.join()).toBe(false);
    }
    expect(deal(STATION_GAMES.factory.young, 8, r)).toHaveLength(4);   // at most four sentences
  });
  it('has enough joins and families for a round of any size', () => {
    for (const n of [12, 200]) { const m = morphs(n, (xs) => shuffled(xs, seeded(3))); expect(m.every(Boolean)).toBe(true); expect(m.filter((x) => x.kind === 'family')).toHaveLength(n / 3 | 0); }
  });
  it("Pipkin's mistakes are ones he could really make: a vowel sound for a vowel sound", () => {
    for (let set = 0; set < SETS.length; set++) for (const p of PWORDS.filter((x) => x.set <= set)) for (const g of p.parts) for (const bad of mixUps(g, soundsUpTo(set))) {
      expect(bad).not.toBe(g);
      expect(VOWELS.has(bad), `${p.w}: ${g} to ${bad}`).toBe(VOWELS.has(g));
    }
    expect(mixUps('ee', soundsUpTo(12))).toContain('ai');
    expect(mixUps('ee', soundsUpTo(12)).every((g) => g.length === 2)).toBe(true);
  });
});

describe('Playing a round', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); });
  const open = (kid: 0 | 1, level?: 1) => {
    const c = fam().family.children[kid], root = document.createElement('div'); document.body.append(root);
    if (!kid) settingsFor(c.key).phonicsUpTo = 8;
    if (level) settingsFor(c.key).subjects = { spelling: { level, auto: false } };
    const close = openWordWorkshop(root, { child: c, rng: seeded(11), onClose() { /* */ } });
    return { c, root, close, $: <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!, all: (q: string) => [...root.querySelectorAll<HTMLElement>(q)], station: (id: string) => root.querySelector<HTMLElement>(`[data-station="${id}"]`)!.click(), back: () => root.querySelector<HTMLElement>('.hw-head .btn')!.click(), wait: (ms = 9000) => vi.advanceTimersByTimeAsync(ms) };
  };

  it('leaving and coming straight back starts again, with nothing left over from before', async () => {
    const g = open(0);
    g.station('machine'); g.$('[data-right="true"]').click();
    await vi.advanceTimersByTimeAsync(50);
    g.back(); g.station('machine');
    const first = g.$('.ww-read').textContent;
    await g.wait();
    expect(g.$('.ww-read').textContent).toBe(first);
    expect(g.all('.ww-pips .star, .ww-pips .was')).toHaveLength(0);
    g.close();
  });

  it('one slip in a sentence is not right first time', async () => {
    const g = open(0);
    g.station('factory');
    const press = (w: string) => g.all('.ww-card').find((x) => x.dataset.word === w && !(x as HTMLButtonElement).disabled)!.click();
    const next = () => g.$('.ww-sent').dataset.next!;
    g.all('.ww-card').find((x) => x.dataset.word !== next())!.click();
    while (next()) press(next());
    await g.wait();
    expect([g.all('.ww-pips .was').length, g.all('.ww-pips .star').length]).toEqual([1, 0]);
    g.close();
  });

  it('a word family has two to choose from at the first level', async () => {
    const g = open(1, 1);
    g.station('machine');
    for (let i = 0; i < 6 && !g.$('.ww-step.family'); i++) { g.$('[data-right="true"]').click(); await g.wait(); }
    expect(g.all('.ww-step.family .ww-card')).toHaveLength(2);
    expect(g.all('.ww-step.family [data-right="true"]')).toHaveLength(1);
    g.close();
  });
});

describe('Word Toys', () => {
  it('see-through on the first day, solid on the second; twice in a day is still one day', () => {
    const w = upgrade({});
    expect(makeToy(w, 'fox', '2026-12-01')).toBe('new');
    expect(makeToy(w, 'Fox', '2026-12-01')).toBeNull();
    expect([isGhost(w.toys.fox), isSolid(w.toys.fox), w.toys.fox.made]).toEqual([true, false, 2]);
    expect(makeToy(w, 'fox', '2026-12-02')).toBe('solid');
    expect(makeToy(w, 'fox', '2026-12-03')).toBeNull();
    expect([isGhost(w.toys.fox), isSolid(w.toys.fox)]).toEqual([false, true]);
  });
  it('a see-through toy from three days ago comes up more than a word not made yet', () => {
    const r = seeded(9), pool = wordsUpTo(8), n = { ghost: 0, fresh: 0, today: 0 };
    const [ghost, fresh, today] = pool.filter((p) => p.set === 2).map((p) => p.w);
    const toys = { [ghost]: { made: 1, days: ['2026-12-01'] }, [today]: { made: 1, days: ['2026-12-04'] } };
    for (let i = 0; i < 200; i++) {
      const got = pickWords(pool, 6, { set: 8, toys, day: '2026-12-04' }, r).map((p) => p.w);
      expect(new Set(got).size).toBe(6);
      if (got.includes(ghost)) n.ghost++; if (got.includes(fresh)) n.fresh++; if (got.includes(today)) n.today++;
    }
    expect(n.ghost).toBeGreaterThan(n.fresh * 1.7);
    expect(n.ghost).toBeGreaterThan(n.today * 1.7);
  });
  it('Ezra has a toy for each picture word, Ebony-Rose one for each word on her lists', () => {
    addSchoolLists(SCHOOL_SPELL);
    const [ezra, ebony] = fam().family.children;
    expect(toyWords(ezra).size).toBe(PWORDS.length);
    expect(toyWords(ebony).has('because')).toBe(true);
    expect(toyWords(ebony).has('fox')).toBe(false);
  });
});

describe("Pipkin's jar and the Sound Cupboard", () => {
  it('a party every 25 words, each once, with something new each time until all are won', () => {
    const w = upgrade({ jarTotal: 24, parties: 0 } as Partial<WordWorkshopSave>);
    expect(partyDue(w)).toBe(false);
    fillJar(w, ['fox']);
    expect(partyDue(w)).toBe(true);
    expect(throwParty(w)?.kind).toBe('hat');
    expect(partyDue(w)).toBe(false);
    for (let i = 1; i < COSMETICS.length; i++) expect(throwParty(w)).toBeTruthy();
    expect(new Set(w.cosmetics.owned).size).toBe(COSMETICS.length);
    expect(throwParty(w)).toBeNull();
    expect(['hat', 'glasses', 'paint'].map((k) => COSMETICS.filter((x) => x.kind === k).length)).toEqual([8, 4, 6]);
    expect(jarPic(Array.from({ length: 90 }, () => 'ship')).match(/ww-m digraph/g)).toHaveLength(60);
  });
  it('any word has a first sound, with an apostrophe or a capital too', () => {
    expect(["class's", "They'll", 'enough', 'xylophone', ''].map(startOf)).toEqual(['c', 'th', 'e', 'x', '']);
    expect(APOSTROPHES.every((a) => startOf(a.right))).toBe(true);
  });
  it('a shelf shines once he knows all its sounds', () => {
    const w = upgrade({ sounds: { s: { right: 3, wrong: 1 }, a: { right: 5, wrong: 0 }, t: { right: 3, wrong: 0 } } });
    expect(shines(w, 0)).toBe(false);
    w.sounds.p = { right: 4, wrong: 2 }; expect(shines(w, 0)).toBe(false);
    w.sounds.p = { right: 5, wrong: 2 }; expect(shines(w, 0)).toBe(true);
    expect(shines(w, 13)).toBe(false);
  });
  it('a shelf party when school gets to a new set, but not on the very first visit', () => {
    const w = upgrade({});
    expect(newShelf(w, 8)).toBeNull();
    expect(w.shelves).toHaveLength(9);
    w.rounds = 1;
    expect(newShelf(w, 8)).toBeNull();
    expect(newShelf(w, 9)).toBe(9);
    expect(newShelf(upgrade({ rounds: 5 }), 8)).toBe(8);
  });
  it('on the screen: the new shelf opens once, the party comes once, and the hat goes on', () => {
    const c = fam().family.children[0], root = document.createElement('div');
    document.body.append(root);
    settingsFor(c.key).phonicsUpTo = 9;
    progressFor(c.key).wordWorkshop = upgrade({ rounds: 4, shelves: [0, 1, 2, 3, 4, 5, 6, 7, 8], jarTotal: 25, jar: ['fox'], seen: ['fox'] });
    const start = () => openWordWorkshop(root, { child: c, rng: seeded(2), onClose() { /* */ } });
    let close = start();
    expect(root.querySelectorAll('.ww-shelfrow:not(.shut)')).toHaveLength(10);
    expect(root.querySelector('.opening [data-sound="ai"]')).toBeTruthy();
    root.querySelector<HTMLElement>('[data-act="meet"]')!.click();
    expect(root.querySelectorAll('.ww-pips i')).toHaveLength(3);
    root.querySelector<HTMLElement>('.hw-head .btn')!.click();
    expect(root.querySelector('.ww-party')).toBeTruthy();
    root.querySelector<HTMLElement>('[data-act="wear"]')!.click();
    expect(root.querySelector('.ww-party')).toBeNull();
    expect(workshopOf(c)).toMatchObject({ parties: 1, cosmetics: { pipkinHat: 'hat-bobble' } });
    close(); close = start();
    expect(root.querySelector('.ww-cab')).toBeTruthy();
    expect(root.querySelector('.ww-party')).toBeNull();
    close();
  });
});

describe('Trace it', () => {
  it('has all 26 letters, inside the box, each starting at its start', () => {
    expect(Object.keys(LETTER_PATHS).sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz');
    for (const [k, L] of Object.entries(LETTER_PATHS)) {
      expect(L.start, k).toEqual(L.strokes[0][0]);
      for (const p of L.strokes.flatMap((s) => samples(s))) { expect(p[0] >= 0 && p[0] <= 100 && p[1] >= 0 && p[1] <= 140, `${k} ${p}`).toBe(true); }
    }
  });
  it('every letter can be followed to its end, even by a quick finger at the hardest level', () => {
    for (const [k, L] of Object.entries(LETTER_PATHS)) for (const line of L.strokes) {
      const t = new Tracer(line, 12), pts = t.pts;
      expect(t.down(pts[0]), k).toBe(true);
      for (let i = 0; i < pts.length; i += 2) t.move([pts[i][0] + 3, pts[i][1] - 3]);
      t.move(pts.at(-1)!);
      expect(t.part, k).toBeGreaterThanOrEqual(0.95);
    }
  });
  it('off the path the ink waits, a lifted finger keeps its place, and starting elsewhere does nothing', () => {
    const t = new Tracer(LETTER_PATHS.l.strokes[0], 12);
    expect(t.down([50, 95])).toBe(false);
    t.move([50, 100]); expect(t.part).toBe(0);
    expect(t.down([50, 10])).toBe(true);
    t.move([50, 40]); const kept = t.part; expect(kept).toBeGreaterThan(0.25);
    t.move([95, 60]); t.move([95, 100]); expect(t.part).toBeLessThan(0.45);
    t.up(); const at = t.part; t.move([50, 100]); expect(t.part).toBe(at);
  });
  it('is in the Letter Builder mix', () => { expect(STATION_GAMES.builder.young.map((g) => g.id)).toContain('trace'); });
});

describe("Quill's Rulebook", () => {
  it('every question that has a rule says which, and every rule has at least two questions', () => {
    const keys = [...SOUND_ITEMS.map((x) => `s:${x.right}`), ...MORPH.map((m) => (m.kind === 'join' ? `j:${m.right}` : `f:${m.a}`)), ...APOSTROPHES.map((a) => `a:${a.right}`), ...HOMOPHONES.flat().map(([w]) => `h:${w}`)];
    for (const k of keys) expect(ruleOf(k), k).toBeTruthy();
    const all = new Set(keys);
    for (const r of RULES) { for (const k of r.of) expect(all.has(k), k).toBe(true); expect(new Set(r.of).size, r.id).toBeGreaterThanOrEqual(2); }
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
    expect(RULES.length).toBeGreaterThanOrEqual(38);
    for (const t of RULE_TABS) expect(RULES.some((r) => r.tab === t.id)).toBe(true);
  });
  it('titles of eight words at most, and no more than 25 to listen to', () => {
    for (const r of RULES) {
      expect(r.title.split(' ').length, r.title).toBeLessThanOrEqual(8);
      expect(r.say.split(' ').filter((x) => /[a-z]{2}/i.test(x)).length, r.say).toBeLessThanOrEqual(25);
      expect(BANNED.test(JSON.stringify(r))).toBe(false);
    }
  });
  it('outline, bronze, silver, gold', () => {
    const w = upgrade({}), t = () => tierOf(w.rules.oa);
    expect(t()).toBe(0);
    noteRule(w, 'oa', false, '2026-12-01'); expect(t()).toBe(1);
    noteRule(w, 'oa', true, '2026-12-01'); noteRule(w, 'oa', true, '2026-12-01'); expect(t()).toBe(1);
    noteRule(w, 'oa', true, '2026-12-02'); expect(t()).toBe(2);
    noteRule(w, 'oa', true, '2026-12-03'); noteRule(w, 'oa', true, '2026-12-04'); expect([w.rules.oa.right, t()]).toEqual([5, 2]);
    noteRule(w, 'oa', true, '2026-12-04'); expect(t()).toBe(3);
  });
  it('rules on their way to gold come up more', () => {
    const r = seeded(4), rules = { oa: { right: 1, days: ['2026-12-01'] } };
    let early = 0;
    for (let i = 0; i < 300; i++) early += byRule(SOUND_ITEMS, (x) => `s:${x.right}`, rules, r).slice(0, 6).filter((x) => ruleOf(`s:${x.right}`) === 'oa').length;
    expect(early / 300).toBeGreaterThan((3 * 6) / SOUND_ITEMS.length * 1.6);
  });
});

describe('The Friday Spelling Show', () => {
  it('shares a list out: five to warm up, the rest, then all of them; a long list gives ten', () => {
    const ten = Array.from({ length: 10 }, (_, i) => `w${i}`), p = episodePlan(ten, (w) => w, seeded(1));
    expect([p.warm.length, p.main.length, p.final.length]).toEqual([5, 5, 10]);
    expect(new Set([...p.warm, ...p.main])).toEqual(new Set(ten));
    expect(episodePlan(Array.from({ length: 60 }, (_, i) => `x${i}`), (w) => w, seeded(1)).final).toHaveLength(10);
    const one = episodePlan(['cat'], (w) => w, seeded(1)); expect([one.warm, one.main, one.final]).toEqual([['cat'], ['cat'], ['cat']]);
    expect(EPISODE).toBeGreaterThanOrEqual(10);
  });
  it('counts the sleeps, and the tricky pile is an episode once it has three', () => {
    expect([sleeps('2026-12-25', '2026-12-22'), sleepLine(3), sleepLine(1), sleepLine(0)]).toEqual([3, '3 sleeps to your test', '1 sleep to your test', 'Your test is today!']);
    expect(episodes('ebony', ['a', 'b']).some((e) => e.id === 'pile')).toBe(false);
    expect(episodes('ebony', ['a', 'b', 'c'])[0].id).toBe('pile');
  });
  it('a whole episode in the Workshop: three rounds, a perfect final, the trophy and one round counted', async () => {
    vi.useFakeTimers(); vi.stubGlobal('location', new URL('http://x/?test'));
    try {
      const c = fam().family.children[1], root = document.createElement('div'); document.body.append(root);
      const words = ['because', 'their', 'often', 'again', 'double', 'whose', 'enough', 'little', 'answer', 'listen'];
      const l = addList({ child: c.key, kind: 'spelling', name: 'Week 5', words });
      progressFor(c.key).wordWorkshop = upgrade({ rounds: 2 });
      const close = openWordWorkshop(root, { child: c, rng: seeded(3), onClose() { /* */ } });
      const press = (q: string) => root.querySelector<HTMLElement>(q)!.click();
      press('[data-station="builder"]');
      expect(document.querySelectorAll('.hw-round')).toHaveLength(1);
      press(`[data-list="${l.id}"]`);
      const seen: string[] = [];
      for (let i = 0; i < 60 && !root.querySelector('.ww-show-end'); i++) {
        await vi.advanceTimersByTimeAsync(1500);
        const sign = root.querySelector('.ww-show-sign')!.textContent!, R = (window as any).__spellRound;
        if (seen.at(-1) !== sign) seen.push(sign);
        if (!root.querySelector('.hw-letters')) continue;
        const w: string | undefined = R.word();
        if (!w) continue; // between rounds
        const type = R.mode === 'missing' ? R.hidden().map((k: number) => w[k]).join('') : w;
        for (const ch of type) [...root.querySelectorAll<HTMLElement>('.hw-letter')].find((x) => x.textContent === ch)!.click();
        if (R.mode !== 'missing') press('.hw-letter.ok');
      }
      expect(seen).toEqual(['Warm-up', 'Main round', 'The final']);
      const w = workshopOf(c);
      expect(w.shows[l.id]).toEqual({ best: 10, trophy: true });
      expect([w.rounds, Object.keys(w.toys).length, w.jarTotal]).toEqual([3, 10, 10]);
      press('.hw-head .btn'); expect(root.querySelector('.ww-ep .ww-trophy')).toBeTruthy();
      press('.hw-head .btn'); expect(root.querySelector('.ww-cab')).toBeTruthy();
      close();
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
});
