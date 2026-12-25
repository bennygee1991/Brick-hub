import { CURIO_LINES } from '../src/homework/museum/curioLines';
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { DESIGNS } from '../src/discovery/designs';
import { checkExhibit, EXHIBITS, exhibitFor, orderSteps, sortItems, STAGES } from '../src/discovery/exhibits';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { PHOTO_LIST, photosFor } from '../src/discovery/photos';
import { LAB_NEED, LABS } from '../src/homework/museum/labs';

const words = (t: string) => t.trim().split(/\s+/).length;

describe('Discovery Museum exhibits', () => {
  it('every pack has an exhibit, and each exhibit has a pack', () => {
    expect(DISCOVERY_PACKS.every((p) => exhibitFor(p.id))).toBe(true);
    expect(EXHIBITS.every((e) => DISCOVERY_PACKS.some((p) => p.id === e.pack))).toBe(true);
  });
  for (const e of EXHIBITS) {
    it(`${e.pack}: passes the exhibit checker (parts on the picture, evidence on the cards, short sentences for Ezra)`, () => {
      expect(checkExhibit(e, DISCOVERY_PACKS)).toEqual([]);
    });
  }
  it('has six stages in the right order', () => {
    expect(STAGES).toEqual(['meet', 'explore', 'investigate', 'experiment', 'create', 'discover']);
  });
  it('order tasks give every step a picture and a label for both children', () => {
    for (const e of EXHIBITS) if (e.create.kind === 'order') for (const y of [true, false]) {
      const st = orderSteps(e.create, y);
      expect(st.length).toBeGreaterThanOrEqual(3);
      expect(st.every((s) => s.label && s.pic.startsWith('<svg'))).toBe(true);
    }
  });
  it('sort tasks put things in both bins', () => {
    for (const e of EXHIBITS) if (e.create.kind === 'sort') {
      for (const y of [true, false]) { const items = sortItems(e.create, y);
      expect(new Set(items.map((i) => i.bin)).size).toBe(2); }
    }
  });
});

describe('Designs', () => {
  for (const [id, d] of Object.entries(DESIGNS)) {
    it(`${id}: draws a safe picture for every choice`, () => {
      for (let p = 0; p < d.parts.length; p++) for (let o = 0; o < d.parts[p].options.length; o++) {
        const picks = d.parts.map((_, k) => (k === p ? o : 0));
        const svg = d.draw(picks);
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).not.toMatch(/<script|on\w+=|href|<image|url\(/i);
        expect(d.label(picks).length).toBeGreaterThan(0);
      }
    });
  }
});

describe('Labs', () => {
  for (const [id, lab] of Object.entries(LABS)) {
    it(`${id}: renders, and trying the choices counts enough different tries`, () => {
      const seen = new Set<string>();
      const el = lab({ young: false, say: () => {}, seen: (k) => seen.add(k) });
      document.body.replaceChildren(el);
      const btns = [...el.querySelectorAll('button')];
      expect(btns.length).toBeGreaterThan(1);
      // Try each choice, then press the action buttons (Wait a week, Let go...) a few times
      const actions = () => [...el.querySelectorAll<HTMLButtonElement>('button:not(.mu-opt)')];
      for (const pass of [0, 1]) for (const b of [...el.querySelectorAll<HTMLButtonElement>('button.mu-opt')]) {
        if (pass) [...el.querySelectorAll<HTMLButtonElement>('button.mu-opt')][0].click();
        b.click();
        for (const a of actions()) for (let k = 0; k < 3; k++) a.click();
      }
      // A lab with two rows (a toy, then when it is from): every pair of choices
      const rows = [...el.querySelectorAll('.mu-lab-row')].map((r) => [...r.querySelectorAll<HTMLButtonElement>('.mu-opt')]);
      if (rows.length === 2) for (const a of rows[0]) for (const b of rows[1]) { a.click(); b.click(); }
      expect(seen.size).toBeGreaterThanOrEqual(LAB_NEED[id as keyof typeof LAB_NEED]);
      expect(el.innerHTML).not.toMatch(/<script|href=|<image/i);
    });
  }
});

describe('Real photos', () => {
  it('every photo is public domain or CC0, with a credit and short captions', () => {
    for (const [pack, list] of Object.entries(PHOTO_LIST)) {
      expect(DISCOVERY_PACKS.some((p) => p.id === pack)).toBe(true);
      for (const ph of list) {
        expect(['Public domain', 'CC0 public domain dedication']).toContain(ph.licence);
        expect(ph.credit.length).toBeGreaterThan(2);
        expect(ph.alt.length).toBeGreaterThan(5);
        expect(words(ph.young)).toBeLessThanOrEqual(12);
        expect(`${ph.caption} ${ph.credit} ${ph.young}`).not.toMatch(/https?:|www\.|\.com|\.org/);
      }
    }
  });
  it('photo files are small, local and listed', () => {
    const dir = 'src/discovery/photos/';
    for (const list of Object.values(PHOTO_LIST)) for (const ph of list) {
      if (!existsSync(dir + ph.file)) continue;
      const buf = readFileSync(dir + ph.file);
      expect(buf.length).toBeLessThan(200_000);
      expect(buf[0] === 0xff && buf[1] === 0xd8).toBe(true); // a real JPEG
    }
  });
  it('at least the first photos are in the app', () => {
    expect(photosFor('tigers').length).toBeGreaterThan(0);
    expect(photosFor('planets').length).toBeGreaterThan(0);
    expect(photosFor('nope')).toEqual([]);
  });
});

import { afterEach, beforeEach, vi } from 'vitest';
import { checkMiniGame, MINI_GAMES } from '../src/discovery/minigames';
import { checkPack } from '../src/discovery/types';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { openDiscovery } from '../src/homework/discovery';
import { setLevel, type Level } from '../src/homework/learning';
import { findIds, fitPictures, museumLevel, passMark, planFor, quizFor } from '../src/homework/museum/levels';
import { LAB_MAX } from '../src/homework/museum/labs';
import { PLAY } from '../src/homework/museum/minigames';
import * as speech from '../src/homework/speech';

const pack = (id: string) => DISCOVERY_PACKS.find((p) => p.id === id)!;
const kid = (k: 'ezra' | 'ebony') => fam().family.children.find((c) => c.key === k)!;
const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
const $ = (q: string) => document.querySelector<HTMLElement>(q);
const $$ = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const key = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
const settle = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); };
const spoken = vi.fn();
let leave: () => void;
let closed: { ticket: unknown } | null;
function visit(who: 'ezra' | 'ebony') {
  document.body.replaceChildren();
  closed = null;
  leave = openDiscovery(document.body, { child: kid(who), rng: () => 0.4, onClose: (x) => { closed = x; } });
  return (window as any).__disc;
}

describe('Inside the museum', () => {
  beforeEach(() => {
    useFamilyStorage(mem());
    history.replaceState(null, '', '/?test');
    vi.useFakeTimers();
    spoken.mockReset();
    vi.spyOn(speech, 'speak').mockImplementation(async (t: string) => { spoken(t); return undefined as never; });
  });
  afterEach(() => { leave?.(); vi.useRealTimers(); vi.restoreAllMocks(); });

  describe('leaving a screen leaves nothing behind', () => {
    it('Escape right after the last part is found stays on the exhibit', async () => {
      visit('ezra').stage('tigers', 'investigate');
      const names = findIds(exhibitFor('tigers')!, planFor(1, true));
      const { SCENES } = await import('../src/discovery/scenes');
      for (const [n, id] of names.entries()) { $$('.mu-spot')[SCENES.tigers.spots.findIndex((s) => s.id === id)].click(); if (n < names.length - 1) await settle(1000); }
      key('Escape');
      await settle(2000);
      expect($('.mu-exhibit')).not.toBeNull();
      expect($('.mu-predict')).toBeNull();
    });
    it('and it does go on to the prediction for a child who stays', async () => {
      visit('ezra').stage('tigers', 'investigate');
      for (let n = 0; n < 6 && !$('.mu-predict'); n++) { for (const b of $$('.mu-spot:not(.found)')) { if ($('.mu-predict')) break; b.click(); await settle(1000); } await settle(1200); }
      expect($('.mu-predict')).not.toBeNull();
    });
    it('Escape right after the last order tile', async () => {
      visit('ezra').stage('sunflowers', 'create');
      for (let k = 0; k < 3; k++) $(`.mu-tile[data-step="${k}"]`)!.click();
      key('Escape');
      await settle(2000);
      expect($('.mu-exhibit')).not.toBeNull();
      expect($('.mu-made')).toBeNull();
    });
    it('Escape right after the last thing is sorted', async () => {
      visit('ezra').stage('light', 'create');
      const cr = exhibitFor('light')!.create;
      if (cr.kind !== 'sort') throw new Error();
      for (let k = 0; k < sortItems(cr, true).length; k++) { const it = cr.items.find((x) => x.label === $('.mu-sort-card b')!.textContent)!; $$('.mu-bin')[it.bin].click(); }
      key('Escape');
      await settle(2000);
      expect($('.mu-exhibit')).not.toBeNull();
      expect($('.mu-made')).toBeNull();
    });
    it('Escape after the last quiz answer shows no end card', async () => {
      visit('ezra').quiz('tigers');
      for (let k = 0; k < 3; k++) { $('.fr-choice[data-right="true"]')!.click(); await settle(400); }
      $('.fr-choice[data-right="true"]')!.click();
      key('Escape');
      await settle(3000);
      expect($('.hw-end')).toBeNull();
      expect($('.mu-exhibit')).not.toBeNull();
    });
    it('going home in the middle of a quiz: not one more word', async () => {
      visit('ezra').quiz('tigers');
      $('.fr-choice[data-right="true"]')!.click();
      leave();
      const n = spoken.mock.calls.length;
      await settle(4000);
      expect(spoken.mock.calls.length).toBe(n);
      expect(closed).toEqual({ ticket: null });
      expect($('.hw-round')).toBeNull();
    });
  });

  it('a wrong box gets a hint about that very sort, not about tails', () => {
    for (const e of EXHIBITS) if (e.create.kind === 'sort') {
      visit('ebony').stage(e.pack, 'create');
      const it = e.create.items.find((x) => x.label === $('.mu-sort-card b')!.textContent)!;
      $$('.mu-bin')[1 - it.bin].click();
      expect(spoken).toHaveBeenLastCalledWith(e.create.hint.older);
      if (e.pack !== 'monkeys') expect(`${e.create.hint.young} ${e.create.hint.older}`).not.toMatch(/tail/);
      leave();
    }
  });
  it('a prediction is never a wrong answer', async () => {
    visit('ebony').stage('tigers', 'investigate');
    for (let n = 0; n < 8 && !$('.mu-predict'); n++) { for (const b of $$('.mu-spot:not(.found)')) { if ($('.mu-predict')) break; b.click(); await settle(1000); } await settle(1200); }
    const day = Object.values(progressFor('ebony').days)[0], before = { c: day.correct, w: day.wrong };
    $('.mu-predict-opt[data-right="false"]')!.click();
    expect(day.wrong).toBe(before.w);
    expect(day.correct).toBe(before.c + 1);
    const said = $('.mu-result')!.textContent!;
    expect(CURIO_LINES.prediction.some((l) => said.includes(l.older))).toBe(true);
    expect(said).not.toMatch(/wrong|not quite/i);
  });
  it('Again comes back after an earlier ticket, and hides only when the ticket has just been won', async () => {
    const { endCard } = await import('../src/homework/practice');
    const d = visit('ezra');
    const t = { id: 't', earned: '2026-12-25' } as never;
    const s = { box: document.body, main: $('.hw-main')!, head: $('.hw-head')! } as never;
    const shows = (o: object) => { endCard(s, { right: 1, total: 2, ticket: t, onBack() {}, onAgain() {}, ...o }); return $('.hw-end')!.textContent!.includes('Again'); };
    expect(shows({})).toBe(false);
    expect(shows({ ticketJustNow: true })).toBe(false);
    expect(shows({ ticketJustNow: false })).toBe(true);
    void d;
  });
  it('a ticket won by finishing the quiz is cheered', async () => {
    const fams = await import('../src/family/family');
    const d = visit('ezra');
    d.quiz('tigers');
    for (let k = 0; k < 4; k++) {
      if (k === 3) { const real = fams.today('ezra'); vi.spyOn(fams, 'checkTicket').mockImplementation(() => (real.rounds > 0 ? { id: 'x' } as never : null)); }
      $('.fr-choice[data-right="true"]')!.click(); await settle(400);
    }
    expect($('.hw-end')).not.toBeNull();
    expect($('.hw-toast')?.textContent).toMatch(/train ticket/);
  });

  it('a whole visit to the tigers, for each child', async () => {
    for (const who of ['ezra', 'ebony'] as const) {
      const d = visit(who);
      d.open('tigers');
      const step = (st: string) => $(`[data-stage="${st}"]`)!;
      step('meet').click(); $('.mu-meet .btn')!.click();
      step('explore').click();
      for (let k = 0; k < 12 && !$('.mu-exhibit'); k++) $$('.disc-words .row .btn').at(-1)!.click();
      step('investigate').click();
      for (let n = 0; n < 8 && !$('.mu-predict'); n++) { for (const b of $$('.mu-spot:not(.found)')) { if ($('.mu-predict')) break; b.click(); await settle(1000); } await settle(1200); }
      $('.mu-predict-opt')!.click(); $('.mu-result .btn')!.click();
      step('experiment').click();
      $$('.mu-opt').forEach((b) => b.click());
      $('.mu-exp-foot .btn')!.click(); $('.mu-found .btn')!.click();
      step('create').click();
      $('.mu-design-parts .row .btn')!.click(); $('.mu-made .btn')!.click();
      step('discover').click();
      for (let k = 0; k < 8 && !$('.hw-end'); k++) { $('.fr-choice[data-right="true"]')!.click(); await settle(600); }
      expect($('.disc-sticker')).not.toBeNull();
      const rec = progressFor(who).discovery!.tigers;
      expect(Object.keys(rec.stages!)).toHaveLength(6);
      expect(rec.passed).toBeTruthy();
      leave();
    }
  });
});

describe('Learning levels in the museum', () => {
  beforeEach(() => useFamilyStorage(mem()));
  const at = (who: 'ezra' | 'ebony', l: Level) => { setLevel(progressFor(who), settingsFor(who), 'discovery', l); return planFor(museumLevel(kid(who)), who === 'ezra'); };
  it('Ezra starts at Explore and Ebony-Rose at Develop, unless a grown-up has set it', () => {
    expect(museumLevel(kid('ezra'))).toBe(1);
    expect(museumLevel(kid('ebony'))).toBe(3);
    expect(at('ezra', 4).level).toBe(4);
  });
  it('each level has its own number of pictures and its own moment to help', () => {
    const count = (l: Level) => quizFor(pack('rocks'), exhibitFor('rocks'), at('ezra', l), () => 0.3).map((q) => ('kind' in q ? 0 : q.options.length));
    expect(new Set(count(1))).toEqual(new Set([2]));
    expect(new Set(count(2))).toEqual(new Set([3]));
    expect(new Set(count(3))).toEqual(new Set([3]));
    expect([1, 2, 3, 4, 5].map((l) => planFor(l as Level, true).hintAfter)).toEqual([1, 2, 2, 2, 2]);
  });
  it('the extra pictures are never another right answer, and yes or no stays yes or no', () => {
    for (const p of DISCOVERY_PACKS) for (const q of p.youngQuiz) {
      const f = fitPictures(p, q, 4, Math.random), labels = f.options.map((o) => o.label);
      expect(new Set(labels).size).toBe(labels.length);
      expect(labels[f.answer]).toBe(q.options[q.answer].label);
      if (/^(yes|no)\b/i.test(labels[f.answer])) expect(labels.every((x) => /^(yes|no)\b/i.test(x) || q.options.some((o) => o.label === x))).toBe(true);
    }
  });
  it('a child who cannot read keeps the spoken words and pictures at every level', () => {
    for (const l of [1, 2, 3, 4, 5] as Level[]) {
      const plan = planFor(l, true);
      expect(plan.easy).toBe(true);
      expect(quizFor(pack('tigers'), exhibitFor('tigers'), plan, Math.random).every((q) => !('kind' in q))).toBe(true);
    }
  });
  it('Challenge asks why, and Extend adds a step', () => {
    const q = (l: Level) => quizFor(pack('weather'), exhibitFor('weather'), at('ebony', l), () => 0.3);
    expect(q(3)).toHaveLength(5);
    expect(q(4).at(-1)!.q).toBe(exhibitFor('weather')!.why.q);
    const order = (l: Level) => q(l).find((x) => 'kind' in x && x.kind === 'order') as { steps: string[] };
    expect(order(4).steps).toHaveLength(4);
    expect(order(5).steps).toEqual(['The Sun turns sea water into vapour', 'The vapour rises into the sky', 'It cools and makes clouds', 'Rain falls', 'Rivers carry it back to the sea']);
  });
  it('more parts to find as the level goes up', () => {
    const e = exhibitFor('tigers')!;
    expect(findIds(e, planFor(1, true))).toHaveLength(3);
    expect(findIds(e, planFor(2, true))).toHaveLength(4);
    expect(findIds(e, planFor(3, false))).toEqual(e.find.older);
  });
  it('two-picture quizzes need every one right, so gold is never a lucky guess', () => {
    expect(passMark(4, true)).toBe(4);
    expect(passMark(4)).toBe(3);
  });
  it('no experiment ever asks for more tries than it has', () => {
    for (const e of EXHIBITS) expect(LAB_MAX[e.experiment.lab]).toBeGreaterThanOrEqual(LAB_NEED[e.experiment.lab]);
  });
  it('the Extend steps are still checked with the rest of the pack', () => {
    for (const p of DISCOVERY_PACKS) expect(checkPack(p)).toEqual([]);
    expect(DISCOVERY_PACKS.flatMap((p) => p.olderQuiz).filter((q) => q.kind === 'order').every((q) => q.kind === 'order' && q.extra)).toBe(true);
  });
});

describe('Mini games', () => {
  for (const g of MINI_GAMES) it(`${g.id}: passes the checker, and there is a game to play`, () => {
    expect(checkMiniGame(g, pack(g.pack))).toEqual([]);
    expect(PLAY[g.id]).toBeTypeOf('function');
    expect(exhibitFor(g.pack)!.miniGames).toContain(g.id);
  });
  it('the checker notices a fact that is not on the card, and a long line for Ezra', () => {
    const g = MINI_GAMES[0];
    expect(checkMiniGame({ ...g, facts: [{ card: 0, evidence: 'there are nine planets' }] }, pack(g.pack)).join()).toMatch(/isn't on card/);
    expect(checkMiniGame({ ...g, lines: { x: { young: 'one two three four five six seven eight nine ten eleven twelve thirteen', older: 'x' } } }, pack(g.pack)).join()).toMatch(/too long/);
  });
});

import * as G from '../src/homework/museum/growGarden';

describe('My Garden (seeds that grow in real time)', () => {
  const T = 1_800_000_000_000;
  const sec = (n: number) => T + n * 1000;
  it('a seed does nothing until it is watered', () => {
    const s = G.plant('daisy', T);
    expect(G.isDry(s, sec(60))).toBe(true);
    expect(G.stage(s, sec(600))).toBe(0);
  });
  it('grows through every stage in about four and a half minutes with two waterings', () => {
    const s = G.plant('sunflower', T);
    G.water(s, T);
    expect(G.stage(s, sec(29))).toBe(0);
    expect(G.stage(s, sec(31))).toBe(1);
    expect(G.stage(s, sec(76))).toBe(2);
    expect(G.stage(s, sec(149))).toBe(3);
    // dries out at 150 s and waits
    expect(G.isDry(s, sec(151))).toBe(true);
    expect(G.stage(s, sec(1000))).toBe(3);
    expect(G.msToNext(s, sec(1000))).toBeNull();
    G.water(s, sec(1000));
    expect(G.stage(s, sec(1000 + 51))).toBe(4);
    expect(G.done(s, sec(1000 + 119))).toBe(false);
    expect(G.done(s, sec(1000 + 120))).toBe(true);
    expect(G.isDry(s, sec(99999))).toBe(false); // fully grown plants never get thirsty
  });
  it('tells you how long until the next stage', () => {
    const s = G.plant('poppy', T); G.water(s, T);
    expect(G.msToNext(s, sec(10))).toBe(20_000);
    expect(G.aboutTime(20_000)).toBe('about 20 seconds');
    expect(G.aboutTime(95_000)).toBe('about 2 minutes');
  });
  it('unlocks trees after three flowers, and the bigger garden once all six bloom', () => {
    const g = G.emptyGarden();
    expect(G.treesOpen(g)).toBe(false);
    g.spots = g.spots.map((_, i) => { const s = G.plant(i < 3 ? 'daisy' : 'poppy', T); G.water(s, T); G.water(s, sec(150)); return s; });
    expect(G.tallyBlooms(g, sec(100))).toEqual([]);
    expect(G.tallyBlooms(g, sec(300))).toHaveLength(6);
    expect(G.tallyBlooms(g, sec(400))).toHaveLength(0);
    expect(g.bloomed).toBe(6);
    expect(G.treesOpen(g)).toBe(true);
    expect(G.canGrowGarden(g, sec(300))).toBe(true);
    G.growGarden(g);
    expect(g.spots).toHaveLength(12);
    expect(G.canGrowGarden(g, sec(300))).toBe(false);
  });
  it('builds every seed at every stage, wet or thirsty, as a 3D plant', async () => {
    const { buildPlant, disposePlant } = await import('../src/homework/museum/plants3d');
    for (const sd of G.SEEDS) {
      let lastH = -1;
      for (let k = 0; k <= G.LAST; k++) for (const dry of [false, true]) {
        const s = G.plant(sd.id, T);
        s.grownMs = G.STAGE_AT[k]; s.wetUntil = dry ? T : T + 1e6;
        const m = buildPlant(s, 0, T);
        let bad = 0, meshes = 0;
        m.group.traverse((o) => {
          const me = o as import('three').Mesh;
          if (!me.isMesh) return;
          meshes++;
          const p = me.geometry.attributes.position.array as Float32Array;
          for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) bad++;
          if (!Number.isFinite(o.position.x + o.position.y + o.position.z)) bad++;
        });
        expect(bad).toBe(0);
        expect(meshes).toBeGreaterThan(0);
        if (!dry) { expect(m.height).toBeGreaterThanOrEqual(lastH); lastH = m.height; }
        expect(G.stageFact(s, k, true).length).toBeGreaterThan(5);
        disposePlant(m);
      }
    }
  });
  it('draws a safe seed packet for every seed', async () => {
    const { seedPacket } = await import('../src/homework/museum/gardenRoomArt');
    for (const sd of G.SEEDS) {
      const svg = seedPacket(sd.id, sd.name);
      expect(svg).not.toMatch(/NaN|undefined|<script|href|<image|<text/);
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
    }
  });
  it('lays the planters out apart, with room to walk between them', async () => {
    const { bedPos } = await import('../src/homework/museum/garden3d');
    const ps = Array.from({ length: 12 }, (_, i) => bedPos(i));
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
      const gapX = Math.abs(ps[i].x - ps[j].x) - 2.0, gapZ = Math.abs(ps[i].z - ps[j].z) - 1.1;
      expect(Math.max(gapX, gapZ)).toBeGreaterThan(1.5);
    }
  });
});
