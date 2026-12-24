import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultFamily, progressFor, today, useFamilyStorage } from '../src/family/family';
import { agesFor, deal, openPlace, stampsOf } from '../src/homework/french/place';
import { OLDER_ROUTES, YOUNG_ROUTES, ahead, onScreen, turned, walkOf } from '../src/homework/french/route';
import { satnav } from '../src/homework/french/satnav';
import { ANIMALS, FAMILY, FOOD, FRUIT, FRUIT_PLURAL, LIKES, PLACES, sentenceText, setItems, setsFor } from '../src/homework/french/words';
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
