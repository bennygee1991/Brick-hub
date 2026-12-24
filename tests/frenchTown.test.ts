import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultFamily, progressFor, settingsFor, today, useFamilyStorage } from '../src/family/family';
import { agesFor, deal, openPlace, stampsOf, wordsIn, wordsOf } from '../src/homework/french/place';
import { OLDER_ROUTES, YOUNG_ROUTES, ahead, onScreen, turned, walkOf } from '../src/homework/french/route';
import { satnav } from '../src/homework/french/satnav';
import { ANIMALS, FAMILY, FOOD, FRUIT, FRUIT_PLURAL, LIKES, PLACES, sentenceText, setItems, setsFor } from '../src/homework/french/words';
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
      (root.querySelector('[data-act$="-job"]') as HTMLElement).click();
      expect(root.querySelector('.ft-job, .ft-idcard')).toBeTruthy();
      close();
      expect(closed).toBe(true);
      expect(root.querySelector('.ft-place')).toBeNull();
      root.remove();
    });
  }
  it('stamps live in the child\'s progress', () => {
    const c = defaultFamily().children[1];
    expect(stampsOf(c)).toEqual([]);
    stampsOf(c).push('gare');
    expect(progressFor(c.key).frenchTown?.stamps).toEqual(['gare']);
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
    (root.querySelector('[data-act$="-job"]') as HTMLElement).click();
    for (let k = 0; k < 3; k++) { (root.querySelector('.ft-job [data-right="true"]') as HTMLElement).click(); await vi.advanceTimersByTimeAsync(8000); }
    expect(root.querySelector('.ft-stamp')).toBeTruthy();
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
    return { c, root, go: (key: string) => (root.querySelector(`[data-act="${key}"]`) as HTMLElement).click(), end: () => { close(); root.remove(); } };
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
