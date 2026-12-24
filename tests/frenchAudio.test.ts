/** Everything French Town says out loud has a recording: every activity is played, wrong answers and all, and what it says is checked against the list. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const said = vi.hoisted(() => [] as { text: string; lang?: string }[]);
const list = vi.hoisted(() => ({} as Record<string, string>));
vi.mock('../src/homework/speech', () => ({
  speak: (text: string, o: { lang?: string } = {}) => { said.push({ text, lang: o.lang }); return Promise.resolve(); },
  hush: () => {}, hasFrench: () => true, frenchClipsThere: () => true, readyClips: () => {}, loadFrenchClips: () => Promise.resolve(),
  hasClip: (t: string) => t.replace(/…/g, '').trim().replace(/\.$/, '').toLowerCase() in list,
}));
import { lineKey, slower } from '../src/core/frenchClips';
import { defaultFamily, useFamilyStorage } from '../src/family/family';
import { frenchLines, placeLines } from '../src/homework/french/lines';
import { openPlace } from '../src/homework/french/place';
import { giveStamp } from '../src/homework/french/save';
import { PLACES } from '../src/homework/french/words';

const DIR = 'public/assets/audio/french/';
Object.assign(list, JSON.parse(readFileSync(`${DIR}manifest.json`, 'utf8')));
beforeEach(() => { const m = new Map<string, string>(); useFamilyStorage({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as any); said.length = 0; vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

describe('recorded French', () => {
  it('has a file for every line, and no spare ones', () => {
    const lines = frenchLines();
    expect(lines.length).toBeGreaterThan(200);
    expect(lines.filter((l) => !list[lineKey(l)])).toEqual([]);
    const files = Object.values(list).map((f) => f.split('?')[0]);
    expect(files.filter((f) => !existsSync(DIR + f))).toEqual([]);
    expect(readdirSync(DIR).filter((f) => f.endsWith('.mp3') && !files.includes(f))).toEqual([]);
  });
  it('never has a child\'s name in it', () => {
    for (const k of Object.keys(list)) expect(k).not.toMatch(/ezra|ebony/i);
  });
  for (const kid of [0, 1]) it(`covers everything said to ${kid ? 'Ebony-Rose' : 'Ezra'}`, async () => {
    const c = defaultFamily().children[kid], young = c.track === 'rocket';
    for (const p of PLACES) for (let seed = 1; seed <= 4; seed++) {
      if (seed > 1) giveStamp(c, p.id, 'bronze');   // The harder job too
      const root = document.createElement('div');
      document.body.append(root);
      let n = seed * 7919;
      const close = openPlace({ root, child: c, young, rng: () => (n = (n * 16807) % 2147483647) / 2147483647, onTicket: () => {}, onClose: () => {} }, p);
      const acts = root.querySelectorAll('.ft-act').length;
      for (let a = 0; a < acts; a++) {
        const act = root.querySelectorAll('.ft-act')[a] as HTMLElement;
        act.click(); if (young) act.click();   // Ezra hears what it is first
        const book = root.querySelector('.ft-carnet');
        if (book) { book.querySelectorAll<HTMLElement>('.ft-sticker').forEach((x) => x.click()); (book.querySelector('[aria-label="Close the sticker book"]') as HTMLElement).click(); continue; }
        for (let step = 0; step < 60 && !root.querySelector('.hw-end, .ft-home'); step++) {
          const main = root.querySelector('.hw-main')!;
          const click = (sel: string) => { const b = [...main.querySelectorAll<HTMLButtonElement>(sel)].find((x) => !x.hidden && !x.disabled); b?.click(); return b; };
          if (step % 3 === 0) click('[data-right="false"]');
          await vi.advanceTimersByTimeAsync(1200);
          const basket = main.querySelector('.ft-basket');
          if (basket) { for (let k = Number(basket.getAttribute('data-n')); k > 0; k--) click('.ft-stall [data-right="true"]'); click('.btn.green'); }
          else if (main.querySelector('.ft-tile')) { const t = [...main.querySelectorAll<HTMLButtonElement>('.ft-tile')].filter((x) => !x.hidden).sort((x, y) => Number(x.dataset.pos) - Number(y.dataset.pos))[0]; t?.click(); }
          else if (main.querySelector('.ft-turn')) { click('.ft-turn'); await vi.advanceTimersByTimeAsync(6000); [...main.querySelectorAll<HTMLButtonElement>('.row .btn')].pop()!.click(); }
          else if (!click('[data-right="true"]')) click('.btn.green');
          await vi.advanceTimersByTimeAsync(3000);
        }
        expect(root.querySelector('.hw-end, .ft-home'), `${p.id} activity ${a}`).toBeTruthy();
        (root.querySelector('.hw-end .btn.blue') as HTMLElement | null)?.click();
        await vi.advanceTimersByTimeAsync(100);
      }
      close(); root.remove();
      const here = new Set(placeLines(p.id).map(lineKey));
      const fr = said.filter((s) => s.lang === 'fr').map((s) => s.text);
      expect(fr.length).toBeGreaterThan(20);
      expect([...new Set(fr.filter((t) => !here.has(lineKey(t))))], p.id).toEqual([]);
      said.length = 0;
    }
  }, 60_000);
  it('slows a sound down without making it deeper', () => {
    const sr = 22050, x = Float32Array.from({ length: sr }, (_, i) => Math.sin((2 * Math.PI * 200 * i) / sr));
    const y = slower(x, 0.75, sr);
    expect(y.length).toBeCloseTo(sr / 0.75, -2);
    let ups = 0;
    for (let i = 2000; i < 2000 + sr; i++) if (y[i - 1] < 0 && y[i] >= 0) ups++;
    expect(Math.abs(ups - 200)).toBeLessThan(6);
  });
});
