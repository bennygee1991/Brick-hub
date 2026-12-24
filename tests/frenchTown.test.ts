import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultFamily, progressFor, settingsFor, today, useFamilyStorage } from '../src/family/family';
import { agesFor, deal, openPlace, wordsIn } from '../src/homework/french/place';
import { errandPic, errandsAt, errandsFor, makeErrands, tickErrand, type Errand } from '../src/homework/french/errands';
import { postcard } from '../src/homework/french/liste';
import { placeLines } from '../src/homework/french/lines';
import { lineKey } from '../src/core/frenchClips';
import { openCarnet } from '../src/homework/french/carnet';
import { wordId } from '../src/homework/french/memory';
import { openPassport } from '../src/homework/french/passport';
import { STAMPS_IN_ALL, frenchOf, giveStamp, hasStamp, migrateFrenchTown, placeWords, stampCount, wordsKnown, wordsOf } from '../src/homework/french/save';
import { mergeFrench } from '../src/family/frenchMerge';
import { OLDER_ROUTES, YOUNG_ROUTES, ahead, onScreen, turned, walkOf } from '../src/homework/french/route';
import { satnav } from '../src/homework/french/satnav';
import { ANIMALS, FAMILY, FOOD, FRUIT, FRUIT_PLURAL, LIKES, PLACES, sentenceText, setItems, setsFor } from '../src/homework/french/words';
import { mergeProgress } from '../src/family/merge';
import { LIVE_SUBJECTS, setLevel } from '../src/homework/learning';
import * as A from '../src/homework/french/art';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
beforeEach(() => useFamilyStorage(mem() as any));

const safeSvg = (s: string) => s.startsWith('<svg') && !/<script|on\w+=|href=|<image|<foreignObject/i.test(s);

describe('French Town words', () => {
  it('has six places, each with a sign, a hello and a job for both children', () => {
    expect(PLACES.map((p) => p.id).sort()).toEqual(['boulangerie', 'ecole', 'gare', 'maison', 'marche', 'parc']);
    for (const p of PLACES) {
      expect(safeSvg(p.sign)).toBe(true);
      expect(p.hello.young.length).toBeGreaterThan(5);
      expect(p.hello.older.length).toBeGreaterThan(5);
      expect(p.job.young && p.job.older).toBeTruthy();
    }
  });
  it('every place has words for Ezra and for Ebony-Rose, each with a safe picture', () => {
    for (const p of PLACES) for (const young of [true, false]) {
      const sets = setsFor(p, young);
      expect(sets.length, `${p.id} ${young}`).toBeGreaterThan(0);
      for (const s of sets) {
        const items = setItems(s, young, 'Ezra');
        expect(items.length).toBeGreaterThanOrEqual(3);
        for (const it of items) { expect(safeSvg(it.pic), `${p.id} ${it.fr}`).toBe(true); expect(it.fr && it.en).toBeTruthy(); }
        // No two cards in a set share a picture, so a picture quiz is fair
        expect(new Set(items.map((i) => i.pic)).size).toBe(items.length);
      }
    }
  });
  it('Ezra gets short sets', () => {
    for (const p of PLACES) for (const s of setsFor(p, true)) expect(setItems(s, true, 'Ezra').length).toBeLessThanOrEqual(6);
  });
  it('sentences are made of tiles and read as French', () => {
    for (const p of PLACES) {
      const list = p.sentences('Ebony-Rose');
      expect(list.length).toBeGreaterThanOrEqual(3);
      for (const s of list) {
        expect(s.tiles.length).toBeGreaterThanOrEqual(2);
        expect(s.tiles.every((t) => t.trim() === t && t.length > 0)).toBe(true);
        expect(safeSvg(s.pic)).toBe(true);
        expect(sentenceText(s.tiles)).not.toMatch(/\s,|\s\s/);
      }
    }
    expect(sentenceText(['Je voudrais', 'un croissant', "s'il vous plaît"])).toBe("Je voudrais un croissant, s'il vous plaît");
  });
  it('every fruit has a plural for the market', () => {
    for (const f of FRUIT) expect(FRUIT_PLURAL[f.fr], f.fr).toBeTruthy();
  });
  it('word lists are big enough for the jobs', () => {
    expect(FOOD.length).toBeGreaterThanOrEqual(6);
    expect(FRUIT.length).toBeGreaterThanOrEqual(6);
    expect(ANIMALS.length).toBe(6);
    expect(FAMILY.length).toBeGreaterThanOrEqual(7);
    expect(LIKES.length).toBeGreaterThanOrEqual(6);
  });
  it('the art is safe, and the train has no face', () => {
    for (const s of [A.LUCIE, A.TRAIN, A.GARE, A.BILLET, A.LEFT, A.RIGHT, A.STRAIGHT, A.stampSvg(A.SIGN.gare, '#3B5BDB'), A.animalPic('chat', '#22232B')]) expect(safeSvg(s)).toBe(true);
    expect(A.TRAIN).not.toMatch(/<circle[^>]*r="[1-3](\.\d)?"/);
  });
});

describe('French Town places', () => {
  for (const kid of [0, 1]) for (const p of PLACES) {
    it(`${p.id} opens for ${kid ? 'Ebony-Rose' : 'Ezra'}, and its job starts`, () => {
      const c = defaultFamily().children[kid];
      const root = document.createElement('div');
      document.body.append(root);
      let closed = false;
      const close = openPlace({ root, child: c, young: c.track === 'rocket', rng: () => 0.3, onTicket: () => {}, onClose: () => { closed = true; } }, p);
      const acts = root.querySelectorAll('.ft-act');
      expect(acts.length).toBeGreaterThanOrEqual(kid ? 4 : 2);
      expect(root.querySelector('[data-act$="-job"]')).toBeTruthy();
      const jobTile = root.querySelector('[data-act$="-job"]') as HTMLElement;
      jobTile.click(); if (!kid) jobTile.click();   // Ezra hears it first
      expect(root.querySelector('.ft-job, .ft-idcard')).toBeTruthy();
      close();
      expect(closed).toBe(true);
      expect(root.querySelector('.ft-place')).toBeNull();
      root.remove();
    });
  }
  it('stamps live in the child\'s progress', () => {
    const c = defaultFamily().children[1];
    expect(stampCount(c)).toBe(0);
    expect(giveStamp(c, 'gare', 'bronze')).toBe(true);
    expect(giveStamp(c, 'gare', 'bronze')).toBe(false);
    expect(Object.keys(progressFor(c.key).frenchTown!.stamps)).toEqual(['gare']);
    expect(stampCount(c)).toBe(1); expect(STAMPS_IN_ALL).toBe(18);
  });
});

describe('French Town: put right', () => {
  afterEach(() => vi.useRealTimers());

  it('deals every word before any comes back, and never the same one twice running', () => {
    for (let seed = 1; seed < 60; seed++) {
      let n = seed; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
      const got = deal(['a', 'b', 'c', 'd'], 6, r);
      expect(got).toHaveLength(6);
      expect(new Set(got).size).toBe(4);
      got.forEach((w, i) => expect(w).not.toBe(got[i - 1]));
    }
  });
  it('puts a comma before merci', () => {
    expect(sentenceText(['Ça', 'va', 'bien', 'merci'])).toBe('Ça va bien, merci');
  });
  it('offers ages round the child\'s own', () => {
    expect(agesFor('3')).toEqual([6, 7, 8, 9]);
    expect(agesFor('5')).toEqual([8, 9, 10, 11]);
  });
  it('how you feel is not marked: Ezra\'s school job counts two answers', async () => {
    vi.useFakeTimers();
    const c = defaultFamily().children[0], root = document.createElement('div');
    document.body.append(root);
    const close = openPlace({ root, child: c, young: true, rng: () => 0.3, onTicket: () => {}, onClose: () => {} }, PLACES.find((p) => p.id === 'ecole')!);
    (root.querySelector('[data-act$="-job"]') as HTMLElement).click(); await vi.advanceTimersByTimeAsync(1300);
    for (let k = 0; k < 3; k++) { (root.querySelector('.ft-job [data-right="true"]') as HTMLElement).click(); await vi.advanceTimersByTimeAsync(8000); }
    expect(root.querySelector('.ft-circle.bronze.new')).toBeTruthy();
    expect(today(c.key).correct + today(c.key).wrong).toBe(2);
    close(); root.remove();
  });
});

describe('the station map', () => {
  it('has six routes each: three turns for Ezra, five with straight on for Ebony-Rose', () => {
    expect(new Set(YOUNG_ROUTES.map(String)).size).toBe(6);
    expect(new Set(OLDER_ROUTES.map(String)).size).toBe(6);
    for (const r of YOUNG_ROUTES) { expect(r).toHaveLength(3); expect(r).not.toContain('droit'); }
    for (const r of OLDER_ROUTES) { expect(r).toHaveLength(5); expect(r).toContain('droit'); }
  });
  it('the road for each word is on that side of the map once it has turned', () => {
    const side = { gauche: [-1, 0], droit: [0, -1], droite: [1, 0] } as const;
    for (const route of [...YOUNG_ROUTES, ...OLDER_ROUTES]) {
      const { pts, heading } = walkOf(route);
      expect(new Set(pts.map(String)).size, String(route)).toBe(pts.length);
      route.forEach((t, k) => {
        const here = pts[k + 1];
        expect(onScreen(pts[k + 2], here, heading[k]).map((v) => v + 0)).toEqual([...side[t]]);
        expect(onScreen(pts[k], here, heading[k]).map((v) => v + 0)).toEqual([0, 1]);
        const [dx, dy] = ahead(turned(heading[k], t));
        expect([here[0] + dx, here[1] + dy]).toEqual(pts[k + 2]);
      });
    }
  });
  it('shows neither the way ahead nor the station before the last turn', async () => {
    const roads = (a: string) => a.match(/stroke="#D9C9A8"/g)?.length;
    const first = YOUNG_ROUTES.map((r) => { const m = satnav(r, { straight: false }); return m.el.innerHTML; });
    expect(new Set(first).size).toBe(1);
    expect(roads(first[0])).toBe(3);
    expect(first[0]).not.toContain('scale(.62)');
  });
});

describe('French Town and the learning level', () => {
  const open = (kid: number, level: 1 | 2 | 3 | 4 | 5, id: string) => {
    const c = defaultFamily().children[kid], root = document.createElement('div');
    document.body.append(root);
    setLevel(progressFor(c.key), settingsFor(c.key), 'french', level);
    const close = openPlace({ root, child: c, young: c.track === 'rocket', rng: () => 0.3, onTicket: () => {}, onClose: () => {} }, PLACES.find((p) => p.id === id)!);
    return { c, root, go: (key: string) => { const b = root.querySelector(`[data-act="${key}"]`) as HTMLElement; b.click(); if (!kid) b.click(); }, end: () => { close(); root.remove(); } };
  };
  it('is a subject the grown-ups can set', () => { expect(LIVE_SUBJECTS).toContain('french'); });
  it('gives two choices at the first level and four at the usual one', () => {
    const a = open(1, 1, 'marche'); a.go('marche-listen');
    expect(a.root.querySelectorAll('.ft-choices button')).toHaveLength(2); a.end();
    const b = open(1, 3, 'marche'); b.go('marche-listen');
    expect(b.root.querySelectorAll('.ft-choices button')).toHaveLength(4); b.end();
  });
  it('never gives Ezra more than four, whatever the job', () => {
    for (const p of PLACES) for (const level of [3, 5] as const) {
      const a = open(0, level, p.id); a.go(`${p.id}-job`);
      const n = a.root.querySelectorAll('.ft-job-opts button, .ft-stall button').length;
      expect(n, p.id).toBeGreaterThanOrEqual(2); expect(n, p.id).toBeLessThanOrEqual(4); a.end();
    }
  });
  it('hides the English on cards at the top levels until it is asked for', () => {
    const a = open(1, 5, 'marche'); a.go('marche-fruit-learn');
    const b = a.root.querySelector('.ft-peek') as HTMLElement;
    expect(b.textContent).not.toContain('apple'); b.click(); expect(b.textContent).toBe('an apple'); a.end();
    const c = open(1, 3, 'marche'); c.go('marche-fruit-learn');
    expect(c.root.querySelector('.ft-peek')).toBeNull(); c.end();
  });
  it('notes each counted answer once, for the level and for the word', () => {
    const a = open(1, 3, 'marche'); a.go('marche-listen');
    (a.root.querySelector('[data-right="true"]') as HTMLElement).click();
    expect(progressFor(a.c.key).levels!.french!.recent).toEqual([true]);
    const w = Object.entries(wordsOf(a.c));
    expect(w).toHaveLength(1);
    expect(w[0][1]).toMatchObject({ level: 1, right: 1 });
    a.end();
  });
  it('knows which words a sentence uses', () => {
    expect(wordsIn("Je voudrais trois pommes, s'il vous plaît", FRUIT)).toEqual(['une pomme']);
    expect(wordsIn('Le chat est noir', ANIMALS)).toEqual(['le chat']);
  });
});

describe('the passport, version 2', () => {
  it('brings an old save up to date: each old stamp is a bronze', () => {
    expect(migrateFrenchTown({ stamps: ['gare', 'parc'] }, '2026-12-24')).toEqual({ v: 2, stamps: { gare: { bronze: '2026-12-24' }, parc: { bronze: '2026-12-24' } }, words: {} });
    for (const old of [undefined, null, {}, { stamps: [] }]) expect(migrateFrenchTown(old, '2026-12-24')).toEqual({ v: 2, stamps: {}, words: {} });
    const words = { 'parc:le chat': { seen: 1, right: 1, wrong: 0, level: 1 as const } };
    expect(migrateFrenchTown({ stamps: ['parc'], words }, '2026-12-24').words).toEqual(words);
    const c = defaultFamily().children[0];
    (progressFor(c.key) as any).frenchTown = { stamps: ['gare', 'parc'] };
    expect(stampCount(c)).toBe(2); expect(hasStamp(c, 'gare', 'bronze')).toBe(true);
    expect(frenchOf(c)).toBe(frenchOf(c));
  });
  it('joins two tablets: every stamp from both, old and new shapes together', () => {
    const w = (seen: number) => ({ seen, right: 1, wrong: 0, level: 1 as const });
    const a = { v: 2, stamps: { gare: { bronze: '2026-12-22', silver: '2026-12-23' } }, words: { x: w(2), y: w(1) }, souvenirs: ['a'] };
    const b = { v: 2, stamps: { gare: { bronze: '2026-12-20' }, parc: { gold: '2026-12-21' } }, words: { x: w(5) }, souvenirs: ['b'] };
    const m = mergeFrench(a, b, '2026-12-24')!;
    expect(m.stamps).toEqual({ gare: { bronze: '2026-12-20', silver: '2026-12-23' }, parc: { gold: '2026-12-21' } });
    expect(m.words).toEqual({ x: w(5), y: w(1) }); expect(m.souvenirs!.sort()).toEqual(['a', 'b']);
    expect(mergeFrench({ stamps: ['maison'] }, a, '2026-12-24')!.stamps).toEqual({ gare: a.stamps.gare, maison: { bronze: '2026-12-24' } });
    expect(mergeFrench(m, m, '2026-12-24')).toEqual(m);
    const day = { day: '2026-12-24', list: [1, 2, 3] };
    expect(mergeFrench({ ...a, errands: { ...day, done: [true, false, false] } }, { ...b, errands: { ...day, done: [false, true, false] } }, '')!.errands!.done).toEqual([true, true, false]);
  });
  it('goes through the family\'s own join', () => {
    const p = (at: string, frenchTown: unknown) => ({ updatedAt: at, days: {}, frenchTown });
    const m = mergeProgress(p('2026-12-24T10:00:00Z', { v: 2, stamps: {}, words: {} }) as any, p('2026-12-23T10:00:00Z', { stamps: ['parc'] }) as any) as any;
    expect(m.frenchTown.stamps.parc.bronze).toBeTruthy();
  });

  const play = async (kid: number, id: string, act: string, wrong = 0) => {
    const c = defaultFamily().children[kid], root = document.createElement('div');
    document.body.append(root);
    const close = openPlace({ root, child: c, young: c.track === 'rocket', rng: () => 0.3, onTicket: () => {}, onClose: () => {} }, PLACES.find((p) => p.id === id)!);
    (root.querySelector(`[data-act="${id}-${act}"]`) as HTMLElement).click(); await vi.advanceTimersByTimeAsync(1300);
    for (let k = 0; k < 40 && !root.querySelector('.hw-end'); k++) {
      if (wrong-- > 0) { (root.querySelector('.ft-job [data-right="false"]') as HTMLElement).click(); await vi.advanceTimersByTimeAsync(3000); (root.querySelector('.ft-job [data-right="false"]:not([disabled])') as HTMLElement | null)?.click(); await vi.advanceTimersByTimeAsync(3000); }
      (root.querySelector('.ft-job [data-right="true"]') as HTMLElement).click(); await vi.advanceTimersByTimeAsync(8000);
    }
    return { c, root, end: () => { close(); root.remove(); } };
  };
  it('gives silver for the harder job, and Ezra only without the hand', async () => {
    vi.useFakeTimers();
    for (const kid of [0, 1]) {
      const c = defaultFamily().children[kid]; giveStamp(c, 'boulangerie', 'bronze');
      if (!kid) {
        const helped = await play(0, 'boulangerie', 'hard', 1);
        expect(helped.root.querySelector('.hw-end')).toBeTruthy(); expect(hasStamp(c, 'boulangerie', 'silver')).toBe(false); helped.end();
      }
      const a = await play(kid, 'boulangerie', 'hard');
      expect(hasStamp(c, 'boulangerie', 'silver')).toBe(true);
      expect(a.root.querySelector('.ft-circle.silver.new')).toBeTruthy(); a.end();
    }
    vi.useRealTimers();
  });
  it('the harder job is not there until the first is done', () => {
    const c = defaultFamily().children[1], root = document.createElement('div');
    const close = openPlace({ root, child: c, young: false, rng: () => 0.3, onTicket: () => {}, onClose: () => {} }, PLACES[0]);
    expect(root.querySelector('[data-act$="-hard"]')).toBeNull(); close();
  });
  it('gives the gold sticker once every word of a place is known', () => {
    const c = defaultFamily().children[0], parc = PLACES.find((p) => p.id === 'parc')!;
    for (const i of placeWords(parc, c)) wordsOf(c)[wordId('parc', i.fr)] = { seen: 3, right: 3, wrong: 0, level: 2 };
    expect(wordsKnown(c, parc)).toEqual({ known: 9, of: 9 });
    const root = document.createElement('div');
    const close = openPlace({ root, child: c, young: true, rng: () => 0.3, onTicket: () => {}, onClose: () => {} }, parc);
    expect(hasStamp(c, 'parc', 'gold')).toBe(true); expect(root.querySelector('.ft-goldline')).toBeTruthy(); close();
  });
  it('is a book with a page a place', () => {
    const c = defaultFamily().children[1], root = document.createElement('div'); let shut = false;
    giveStamp(c, 'ecole', 'bronze');
    const close = openPassport(root, c, () => { shut = true; });
    expect(root.textContent).toContain('1/18'); expect(root.querySelectorAll('.ft-circle')).toHaveLength(3);
    const first = root.querySelector('.ft-page b')!.textContent;
    (root.querySelector('[aria-label="Next page"]') as HTMLElement).click();
    expect(root.querySelector('.ft-page b')!.textContent).not.toBe(first);
    close(); expect(shut).toBe(true); expect(root.childElementCount).toBe(0);
  });
});

describe('Mon carnet', () => {
  it('has a page for every place and a sticker for every word, showing how each is going', () => {
    for (const kid of [0, 1]) {
      const c = defaultFamily().children[kid], root = document.createElement('div');
      const level = (id: string, l: 0 | 1 | 2 | 3) => { wordsOf(c)[wordId('marche', id)] = { seen: 1, right: 1, wrong: 0, level: l }; };
      level('une pomme', 0); level('une banane', 1); level('une fraise', 2); level('une poire', 3);
      const close = openCarnet(root, c, 'marche', () => {});
      const is = (fr: string) => root.querySelector(`[data-word="${fr}"]`)!.className;
      expect(is('une pomme')).toContain('met'); expect(is('une banane')).toContain('heard'); expect(is('une fraise')).toContain('known'); expect(is('une poire')).toContain('star');
      if (kid) expect(is('une orange')).toContain('none');
      expect(root.querySelector('.ft-known')!.textContent).toContain('2 /');
      for (const p of PLACES) {
        (root.querySelector(`[data-page="${p.id}"]`) as HTMLElement).click();
        const words = [...root.querySelectorAll('.ft-sticker')].map((x) => (x as HTMLElement).dataset.word);
        expect(new Set(words)).toEqual(new Set(placeWords(p, c).map((i) => i.fr)));
      }
      close(); expect(root.childElementCount).toBe(0);
    }
  });
});

describe('Little Explorer: Ezra needs no reading', () => {
  it('has no English to read on his cards, and a big hear-it-again on every job step', () => {
    for (const p of PLACES) {
      const c = defaultFamily().children[0], root = document.createElement('div');
      const close = openPlace({ root, child: c, young: true, rng: () => 0.3, onTicket: () => {}, onClose: () => {} }, p);
      const tiles = [...root.querySelectorAll<HTMLElement>('.ft-act')];
      expect(tiles.map((t) => t.getAttribute('aria-label'))).toEqual(['Look and listen', 'Find it', p.job.young, 'My sticker book']);
      tiles[0].click(); expect(root.querySelector('.ft-card')).toBeNull(); tiles[0].click();
      expect(root.querySelector('.ft-look .fr-en, .ft-look .fr-sound')).toBeNull();
      (root.querySelector('.hw-head .btn') as HTMLElement).click();
      const job = root.querySelector(`[data-act="${p.id}-job"]`) as HTMLElement; job.click(); job.click();
      expect(root.querySelector('.ft-job .ft-hear'), p.id).toBeTruthy();
      close();
    }
  });
});

describe("La liste de Lucie", () => {
  const make = (day: string, young = false, words = {}, before?: Errand[]) => makeErrands({ child: young ? 'ezra' : 'ebony', young, name: 'Sam', words, day, before });
  it('is three errands at three places, the same on every tablet', () => {
    for (const young of [true, false]) for (let d = 1; d <= 28; d++) {
      const day = `2027-01-${String(d).padStart(2, '0')}`, list = make(day, young);
      expect(list).toHaveLength(3); expect(new Set(list.map((e) => e.place)).size).toBe(3);
      expect(make(day, young)).toEqual(list);
      for (const e of list) {
        const words = placeWords(PLACES.find((p) => p.id === e.place)!, defaultFamily().children[young ? 0 : 1]).map((i) => i.fr);
        for (const w of e.words) expect(words).toContain(w);
        if (young) expect(e.words).toHaveLength(1);
        expect(errandPic(e, 'Sam')).toContain('<svg');
      }
      expect(make(`2027-02-${String(d).padStart(2, '0')}`, young, {}, list).map((e) => e.place + e.what)).not.toEqual(list.map((e) => e.place + e.what));
    }
  });
  it('brings back words that are due, and never two new ones in one errand', () => {
    const w = (due: string) => ({ seen: 2, right: 2, wrong: 0, level: 1 as const, due, last: '2027-01-01' });
    const words = { 'parc:le chat': w('2027-01-02'), 'marche:une poire': w('2027-01-03'), 'maison:papa': w('2027-01-04'), 'gare:à gauche': w('2027-03-01') };
    for (let d = 5; d < 25; d++) {
      const list = make(`2027-01-${String(d).padStart(2, '0')}`, false, words);
      expect(list.map((e) => e.place).sort()).toEqual(['maison', 'marche', 'parc']);
      expect(list.flatMap((e) => e.words)).toEqual(expect.arrayContaining(['le chat', 'une poire', 'papa']));
      for (const e of list) expect(e.words.filter((x) => !(`${e.place}:${x}` in words)).length).toBeLessThanOrEqual(1);
    }
  });
  it('is saved for the day, ticks off, and is new tomorrow', () => {
    const c = defaultFamily().children[1], a = errandsFor(c, '2027-01-05');
    expect(errandsFor(c, '2027-01-05')).toBe(a);
    expect(tickErrand(c, 0, '2027-01-05')).toBe(false); expect(tickErrand(c, 0, '2027-01-05')).toBe(false);
    expect(tickErrand(c, 1, '2027-01-05')).toBe(false); expect(tickErrand(c, 2, '2027-01-05')).toBe(true);
    expect(errandsFor(c, '2027-01-06').done).toEqual([false, false, false]);
  });
  it('can be done at every place by both children, straight from the door, and says only what is recorded', async () => {
    vi.useFakeTimers();
    for (const kid of [0, 1]) for (const p of PLACES) {
      const c = defaultFamily().children[kid], young = c.track === 'rocket';
      for (const e of errandsAt(p.id, young, c.displayName)) {
        const root = document.createElement('div'); let done = 0, shut = false;
        openPlace({ root, child: c, young, rng: () => 0.4, onTicket: () => {}, errand: e, onErrand: () => { done++; }, onClose: () => { shut = true; } }, p);
        expect(root.querySelector('.ft-home')).toBeNull(); expect(root.querySelector('.ft-more')).toBeTruthy();
        const n = Number((root.querySelector('.ft-basket') as HTMLElement | null)?.dataset.n ?? 0);
        expect(root.querySelectorAll('.ft-job [data-right="true"]'), `${p.id} ${e.what}`).toHaveLength(1);
        for (let k = 0; k < Math.max(1, n); k++) (root.querySelector('.ft-job [data-right="true"]') as HTMLElement).click();
        if (n) (root.querySelector('.ft-job .btn.green') as HTMLElement).click();
        await vi.advanceTimersByTimeAsync(9000);
        expect(done, `${p.id} ${e.what}`).toBe(1); expect(root.querySelector('.ft-ticked')).toBeTruthy();
        (root.querySelector('.hw-end .btn.blue') as HTMLElement).click(); expect(shut).toBe(true);
        const lines = new Set(placeLines(p.id).map(lineKey));
        expect(lines.has(lineKey(e.say.fr)), e.say.fr).toBe(true);
      }
    }
    vi.useRealTimers();
  }, 30_000);
  it('ends with a postcard', () => {
    const root = document.createElement('div'); let shut = false;
    postcard(root, defaultFamily().children[0], () => { shut = true; });
    expect(root.querySelector('.ft-post')!.textContent).toMatch(/^Merci .+ !À (demain|bientôt) !Lucie$/);
    (root.querySelector('.btn.green') as HTMLElement).click(); expect(shut).toBe(true); expect(root.childElementCount).toBe(0);
  });
});

describe('inside a place', () => {
  it('has somebody behind the counter, who moves while they talk', () => {
    const c = defaultFamily().children[1];
    for (const p of PLACES) {
      const root = document.createElement('div');
      const close = openPlace({ root, child: c, young: false, rng: () => 0.3, onTicket: () => {}, onClose: () => {} }, p);
      expect(root.querySelector(`.ft-keeper.${p.keeper}`)).toBeTruthy(); expect(root.querySelector(`.ft-back.${p.id}`)).toBeTruthy();
      expect(root.querySelector('.ft-keeper')!.classList.contains('talk')).toBe(true);
      close();
    }
  });
});

describe('the town\'s Blender art', () => {
  const dir = 'public/assets/sprites/french';
  it('has a model for each piece, light enough for a tablet', () => {
    const list = JSON.parse(fs.readFileSync('public/models/french/models.json', 'utf8')) as Record<string, { tris: { lod0: number }; bytes: number }>;
    for (const n of [...PLACES.map((p) => (p.id === 'marche' ? 'marche_stalls' : p.id)), 'place_base', 'fontaine', 'lampadaire', 'banc', 'bac_fleurs', 'table_parasol', 'guirlande', 'train']) {
      expect(fs.existsSync(`public/models/french/${n}.glb`), n).toBe(true);
      expect(list[n].tris.lod0, n).toBeLessThan(12500);
    }
    expect(Object.values(list).reduce((n, m) => n + m.bytes, 0)).toBeLessThan(2_600_000);
  });
  it('has a small picture of every room, and everybody who works in one', () => {
    for (const p of PLACES) {
      expect(fs.statSync(`${dir}/interior_${p.id}.webp`).size, p.id).toBeLessThan(180 * 1024);
      for (const x of ['@1x', '@2x']) expect(fs.existsSync(`${dir}/keeper_${p.keeper}${x}.webp`), p.keeper).toBe(true);
      expect(fs.existsSync(`${dir}/face_${p.keeper}.webp`), p.keeper).toBe(true);
    }
  });
  it('knows which picture on the sheet is which', () => {
    expect(fs.existsSync(`${dir}/sheet_items.webp`)).toBe(true);
    const cells = A.ITEMS.map((n) => /--col:(\d);--row:(\d)/.exec((A as unknown as Record<string, string>)[n])!.slice(1).join());
    expect(new Set(cells).size).toBe(12);
    // The same order as the sheet was made in
    const py = fs.readFileSync('art/blender/french/sprites/items.py', 'utf8');
    const order = [...py.slice(py.indexOf('\nITEMS = [')).matchAll(/\((\w+), \(/g)].map((m) => m[1]).slice(0, 12);
    expect(order).toEqual(A.ITEMS.map((i) => i.toLowerCase().replace('_fruit', '')));
  });
});
