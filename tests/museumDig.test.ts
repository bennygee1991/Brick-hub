import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { FOSSILS } from '../src/discovery/pics4';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { mergeMuseum } from '../src/family/merge';
import { openDiscovery } from '../src/homework/discovery';
import { CURIO_LINES, curioVoice, JOKE_GAP, JOKES } from '../src/homework/museum/curioLines';
import { FOSSIL_QS } from '../src/homework/museum/minigames/fossilDig';
import { digPicks, digSpots, ENOUGH, Sand, SAND_H, SAND_W } from '../src/homework/museum/minigames/sand';
import { canWalk } from '../src/homework/museum/world3d';
import * as speech from '../src/homework/speech';

/** The same numbers every time, from a seed. */
const rng = (seed: number) => { let s = seed * 7919; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const kid = (k: 'ezra' | 'ebony') => fam().family.children.find((c) => c.key === k)!;
const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
const $ = (q: string) => document.querySelector<HTMLElement>(q);
const $$ = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const settle = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); };
let leave: (() => void) | undefined;
const visit = (who: 'ezra' | 'ebony') => {
  leave?.();
  document.body.replaceChildren();
  leave = openDiscovery(document.body, { child: kid(who), rng: rng(7), onClose: () => {} });
  return (window as any).__disc;
};
beforeEach(() => { useFamilyStorage(mem()); history.replaceState(null, '', '/?test'); vi.useFakeTimers(); vi.spyOn(speech, 'speak').mockResolvedValue(undefined as never); });
afterEach(() => { leave?.(); leave = undefined; vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Curio's lines", () => {
  const words = (s: string) => s.replace(/\{\w+\}/g, 'x').split(/\s+/).length;
  it("every set has both ages, and Ezra's are 12 words at most", () => {
    for (const [k, set] of [...Object.entries(CURIO_LINES), ['joke', JOKES] as const]) {
      expect(set.length, k).toBeGreaterThan(0);
      for (const l of set) { expect(l.young && l.older, k).toBeTruthy(); expect(words(l.young), l.young).toBeLessThanOrEqual(12); }
    }
    expect(JOKES).toHaveLength(30);
    expect(new Set(JOKES.map((j) => j.older)).size).toBe(30);
    expect(JSON.stringify(CURIO_LINES.prediction)).not.toMatch(/wrong|not quite/i);
  });
  it('never says the same one twice until the set has run out', () => {
    const v = curioVoice(true, rng(3));
    const said = CURIO_LINES.rightAnswer.map(() => v.line('rightAnswer'));
    expect(new Set(said).size).toBe(CURIO_LINES.rightAnswer.length);
    expect(v.line('sticker', { pack: 'Tigers' })).toContain('Tigers');
  });
  it('a joke at most once every three minutes', () => {
    let t = 0;
    const v = curioVoice(false, () => 0, () => t);
    expect(v.joke()).toBeTruthy();
    t = JOKE_GAP - 1; expect(v.joke()).toBeNull();
    t = JOKE_GAP; expect(v.joke()).toBeTruthy();
  });
});

describe('the museum map', () => {
  it('reaches every exhibit, the Passport, My Museum and the crates', () => {
    progressFor('ezra').discovery = { tigers: { best: 3, passed: '2020-01-01', opened: '2020-01-01', reviewStep: 0, nextReview: '2020-01-04' } };
    visit('ezra');
    $('.mu-rank .btn')?.click();
    expect($('.mu-atrium')).not.toBeNull();
    expect($('.mu-crate-btn')).not.toBeNull();
    const seen = new Set<string>();
    const rooms = $$('.mu-room-btn').map((b) => b.dataset.room!);
    expect(rooms.length).toBeGreaterThanOrEqual(6);
    for (const r of rooms) {
      $(`.mu-room-btn[data-room="${r}"]`)!.click();
      expect($('.mu-room')!.dataset.room).toBe(r);
      $$('.mu-case').forEach((b) => seen.add(b.dataset.pack!));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect($('.mu-room')).toBeNull();
      expect(document.activeElement).toBe($(`.mu-room-btn[data-room="${r}"]`));
    }
    expect([...seen].sort()).toEqual(DISCOVERY_PACKS.map((p) => p.id).sort());
    $('.mu-stairs')!.click();
    expect($('.mu-mine')).not.toBeNull();
    (window as any).__disc.hall();
    $('.mu-mine-btn.pass')!.click();
    expect($('.mu-passport')).not.toBeNull();
  });
  it('a grown-up can choose it for one child', () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as any);
    settingsFor('ezra').simpleMuseum = true;
    expect(canWalk(kid('ezra'))).toBe(false);
    expect(canWalk(kid('ebony'))).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe('Fossil Dig', () => {
  it('brushing clears the sand, a swipe leaves no gaps, and enough is 80%', () => {
    const s = new Sand();
    expect(s.shown(60, 80, 20)).toBe(0);
    for (let y = 60; y <= 100; y += 10) s.sweep(30, y, 90, y);
    expect(s.shown(60, 80, 20)).toBeGreaterThanOrEqual(ENOUGH);
    expect(s.shown(200, 80, 20)).toBe(0);
    expect(s.brush(60, 80)).toBe(false);
  });
  it('three fossils that never touch and are never off the tray', () => {
    for (let n = 1; n < 60; n++) {
      const p = digSpots(rng(n));
      p.forEach((a, k) => {
        expect(a.x).toBeGreaterThan(25); expect(a.x).toBeLessThan(SAND_W - 25);
        expect(a.y).toBeGreaterThan(25); expect(a.y).toBeLessThan(SAND_H - 25);
        if (k) expect(Math.hypot(a.x - p[k - 1].x, a.y - p[k - 1].y)).toBeGreaterThan(50);
      });
    }
  });
  it('buries the ones not found yet, so two digs find all five', () => {
    const all = FOSSILS.map((f) => f.id), a = digPicks(all, [], rng(2)), b = digPicks(all, a, rng(5));
    expect(new Set([...a, ...b]).size).toBe(5);
  });
  it('its questions are answered by the rocks cards', () => {
    const card = DISCOVERY_PACKS.find((p) => p.id === 'rocks')!.cards[3].older.text.join(' ').replace(/\*\*/g, '').toLowerCase();
    for (const q of FOSSIL_QS) expect(card).toContain(q.evidence);
  });
  it('can be dug from start to finish with the arrow keys, by both children', async () => {
    for (const who of ['ezra', 'ebony'] as const) {
      const d = visit(who);
      d.game('rocks', 'fossil-dig');
      const tray = $('.fd-tray')!;
      const press = (key: string, n: number) => { for (let k = 0; k < n; k++) tray.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); };
      const answer = async () => {
        const card = $('.fd-card');
        if (!card || card.hidden) return;
        (who === 'ezra' ? $('.fd-card .btn') : $('.fd-card [data-right="true"]'))!.click();
        await settle(1000);
      };
      press('ArrowUp', 10); press('ArrowLeft', 16);
      for (let row = 0; row < 14 && !$('.hw-end'); row++) {
        for (let k = 0; k < 30; k++) { press(row % 2 ? 'ArrowLeft' : 'ArrowRight', 1); if (k % 5 === 4) { await settle(220); await answer(); } }
        press('ArrowDown', 1); await settle(220); await answer();
      }
      for (let k = 0; k < 4; k++) { await settle(400); await answer(); }
      await settle(4000);
      expect($('.hw-end'), who).not.toBeNull();
      expect(progressFor(who).museum!.fossils).toHaveLength(3);
      expect(progressFor(who).discovery!.rocks.play!['fossil-dig']).toBe(3);
      d.mine();
      expect($$('.mu-fossils .on')).toHaveLength(3);
      d.passport();
      expect($('.mu-badge-stamp')).toBeNull();
      progressFor(who).museum!.fossils = FOSSILS.map((f) => f.id);
      d.passport();
      expect($('.mu-badge-stamp')).not.toBeNull();
    }
  });
  it('fossils from two tablets are joined', () => {
    expect(mergeMuseum({ fossils: ['shell'] }, { rank: 1, fossils: ['fern', 'shell'] })).toEqual({ rank: 1, fossils: ['fern', 'shell'] });
  });
});
