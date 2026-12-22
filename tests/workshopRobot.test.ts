import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { calmFrom } from '../src/core/calm';
import { DANCES, robotFigure } from '../src/homework/workshop/robotArt';
import { ROBOT_ORDER } from '../src/homework/workshop/art';

const ALL = new Set(ROBOT_ORDER);
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); calmFrom(() => false); });

describe('the robot as pictures', () => {
  // First: the others leave a request for the pictures open, and a group is only ever asked for once
  it('is the drawing if the pictures do not load, with the new part still flying on', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bot = robotFigure({ parts: new Set(['body', 'head']), face: 0, glow: 'head' });
    await vi.waitFor(() => expect(bot.el.querySelectorAll('svg [data-part]')).toHaveLength(8));
    expect(bot.el.querySelector('.nr-glow')!.getAttribute('data-part')).toBe('head');
    expect(bot.act('wave')).toBe(false);
  });
  it('moves only when it is finished, and never in calm mode', () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    calmFrom(() => false);
    const some = robotFigure({ parts: new Set(['body', 'head']), face: 0 }), whole = robotFigure({ parts: ALL, face: 0 });
    expect([some.whole, whole.whole]).toEqual([false, true]);
    expect([some.act('wave'), whole.act('wave')]).toEqual([false, true]);
    calmFrom(() => true);
    expect(whole.act('dance_1')).toBe(false);
  });
  it('says how much is built, and is only a picture when choosing a name', () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    expect(robotFigure({ parts: new Set(['body', 'head']), face: 0 }).el.getAttribute('aria-label')).toContain('2 of 8 parts built');
    expect(robotFigure({ parts: ALL, face: 3, head: true }).el.getAttribute('aria-hidden')).toBe('true');
  });
  it('has six dances, all with pictures', () => {
    const anims = ['a', 'b'].flatMap((x) => Object.keys((JSON.parse(readFileSync(resolve(__dirname, `../public/assets/sprites/homework/workshop_robot_dance_${x}.json`), 'utf8')) as { anims: object }).anims));
    expect(DANCES.map((d) => `robot_${d}`)).toEqual(anims);
  });
});
