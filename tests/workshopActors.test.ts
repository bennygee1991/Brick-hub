import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calmFrom } from '../src/core/calm';
import * as speech from '../src/core/speak';
import { actor } from '../src/homework/workshop/actors';
import { forgetSilly, silly, sillyCounter, sillyWhenIdle, tickle } from '../src/homework/workshop/silly';

const cog = () => { const el = document.createElement('div'), did: string[] = []; Object.defineProperty(el, 'offsetParent', { value: document.body }); document.body.append(el); return { el, did, act: (n: string) => { did.push(n); } }; };

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] }); forgetSilly(); calmFrom(() => false); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

describe('Cog being silly', () => {
  it('takes turns, and never twice in ten seconds', () => {
    const c = cog();
    expect([silly(c), silly(c)]).toEqual([true, false]);
    vi.advanceTimersByTime(9900); expect(silly(c)).toBe(false);
    vi.advanceTimersByTime(200); expect(silly(c)).toBe(true);
    vi.advanceTimersByTime(10100); expect(silly(c)).toBe(true);
    expect(c.did).toEqual(['spanner_drop', 'dizzy', 'oil_hiccup']);
  });
  it('never while someone is talking, and never in calm mode', () => {
    const c = cog(), talking = vi.spyOn(speech, 'isSpeaking').mockReturnValue(true);
    expect(silly(c)).toBe(false);
    talking.mockReturnValue(false); calmFrom(() => true);
    expect(silly(c)).toBe(false);
    calmFrom(() => false);
    expect(silly(c)).toBe(true);
  });
  it('comes on every fourth right answer', () => {
    const right = sillyCounter(cog());
    expect([1, 2, 3, 4, 5, 6, 7].map(() => right())).toEqual([false, false, false, true, false, false, false]);
    vi.advanceTimersByTime(11000);
    expect(right()).toBe(true);
  });
  it('comes with a tap, or a hop if it is too soon', () => {
    const c = cog(); tickle(c);
    c.el.click(); c.el.click();
    expect(c.did).toEqual(['spanner_drop', 'hop']);
  });
  it('comes after twenty quiet seconds, and stops when he has gone', () => {
    const c = cog(); sillyWhenIdle(c);
    vi.advanceTimersByTime(15000); window.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(15000); expect(c.did).toEqual([]);
    vi.advanceTimersByTime(6000); expect(c.did).toEqual(['spanner_drop']);
    c.el.remove();
    vi.advanceTimersByTime(60000); expect(c.did).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Tilly and Cog', () => {
  it('are their drawings if the pictures do not load, and can still be asked to do things', async () => {
    vi.useRealTimers();
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const t = actor('tilly', { voice: true }), c = actor('cog');
    t.act('wave');
    await vi.waitFor(() => expect(c.el.querySelector('svg.tw-cog')).toBeTruthy());
    expect(t.el.querySelector('svg.tw-tilly')).toBeTruthy();
    t.act('cheer'); c.act('dizzy');
  });
  it('have a picture for everything they are asked to do', () => {
    const anims = ['workshop_tilly', 'workshop_tilly_more', 'workshop_cog', 'workshop_cog_more'].flatMap((g) => Object.keys((JSON.parse(readFileSync(resolve(__dirname, `../public/assets/sprites/homework/${g}.json`), 'utf8')) as { anims: object }).anims));
    for (const a of ['tilly_wave', 'tilly_think', 'tilly_oops', 'tilly_point', 'tilly_cheer', 'tilly_talk', 'tilly_idle', 'cog_cheer', 'cog_talk', 'cog_idle', 'cog_count_point', 'cog_hammer_tap', 'cog_hop', 'cog_spanner_drop', 'cog_dizzy', 'cog_oil_hiccup']) expect(anims, a).toContain(a);
  });
});
