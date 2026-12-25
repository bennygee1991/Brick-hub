// @vitest-environment jsdom
/** Captain Nova and Beep as moving pictures, and their drawings when the pictures do not come. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { calmFrom } from '../src/core/calm';
import { BEEP_ACTS, crew, crewPicture, mapBeep } from '../src/homework/rocket/actors';

type Sheet = { frames: Record<string, object>; anims: Record<string, { frames: string[]; loop: boolean }> };
const sheet = (g: string) => JSON.parse(readFileSync(`public/assets/sprites/rocket/${g}.json`, 'utf8')) as Sheet;
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Captain Nova and Beep', () => {
  it('have a picture for everything they are asked to do', () => {
    const all = ['nova', 'nova_more', 'beep', 'beep_more'].map(sheet);
    const anims = Object.assign({}, ...all.map((s) => s.anims)) as Sheet['anims'], frames = Object.assign({}, ...all.map((s) => s.frames)) as Sheet['frames'];
    const wants = { nova: ['idle', 'talk', 'point', 'cheer', 'wave', 'think', 'oops', 'salute'], beep: ['idle', 'talk', 'hop', 'count_point', 'oops', 'cheer', ...BEEP_ACTS] };
    for (const [who, acts] of Object.entries(wants)) for (const a of acts) {
      const an = anims[`${who}_${a}`];
      expect(an, `${who}_${a}`).toBeTruthy();
      expect(an.frames.every((f) => frames[f])).toBe(true);
      expect(an.loop).toBe(a === 'idle' || a === 'talk');
    }
    // Waiting and talking are on the first sheet, so they are there soonest
    for (const g of ['nova', 'beep']) expect(Object.keys(sheet(g).anims)).toEqual(expect.arrayContaining([`${g}_idle`, `${g}_talk`]));
  });
  it('are their drawings if the pictures do not load, and can still be asked to do things', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline'))); vi.spyOn(console, 'warn').mockImplementation(() => {}); calmFrom(() => false);
    const n = crew('nova', { voice: true }), b = mapBeep({}, true);
    n.act('salute');
    await vi.waitFor(() => { expect(n.el.querySelector('svg.nr-nova')).toBeTruthy(); expect(b.el.querySelector('svg.nr-beep')).toBeTruthy(); });
    n.act('cheer'); b.act('count_point'); (b.el as HTMLElement).click();
    expect(await crewPicture('nova', 'nova_idle_00')).toBeNull();
  });
});
