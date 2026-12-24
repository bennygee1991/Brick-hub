import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const said = vi.hoisted(() => ({ lines: [] as [string, Record<string, unknown>][], again: 0, hushed: 0 }));
vi.mock('../src/core/speak', async (real) => ({
  ...(await real<typeof import('../src/core/speak')>()),
  speak: (t: string, o: Record<string, unknown>) => { said.lines.push([t, o]); return Promise.resolve(); },
  sayAgain: () => { said.again++; return Promise.resolve(); }, hush: () => { said.hushed++; },
}));
import { bubbleMs, createTowerHud, worthSaying, type TowerHud } from '../src/games/tower/hud';
import { PAL } from '../src/core/palette';

describe('the tower talks', () => {
  let hud: TowerHud, root: HTMLElement;
  beforeEach(() => {
    vi.useFakeTimers();
    said.lines = []; said.again = 0; said.hushed = 0;
    HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => undefined, set: () => true })) as never;
    root = document.createElement('div'); document.body.append(root);
    hud = createTowerHud(root, { onHome: () => undefined });
  });
  afterEach(() => { hud.dispose(); root.remove(); vi.useRealTimers(); });

  it('says every line once, cutting off the one before, in that character\'s voice', () => {
    hud.say('shuffle', 'Ready to climb, little flame? Walk through the top door!');
    hud.say('mop', 'Who is making a MESS in my tower? Out, out!');
    expect(said.lines.map(([t]) => t)).toEqual(['Ready to climb, little flame? Walk through the top door!', 'Who is making a MESS in my tower? Out, out!']);
    expect(said.lines.map(([, o]) => [o.priority, o.voice])).toEqual([['now', 'small'], ['now', 'big']]);
  });

  it('does not say tiny lines', () => {
    expect([worthSaying('Puff!'), worthSaying('Ding! Hello'), worthSaying('Shh... night night!')]).toEqual([false, false, true]);
    hud.say('wick', 'Puff!');
    expect(said.lines).toEqual([]);
  });

  it('keeps the bubble up long enough to be said, and the ear for eight seconds more', () => {
    const line = 'Hello, Wick! The Great Lantern went out. Climb up and relight it!';
    hud.say('shuffle', line, 1000);
    const bubble = root.querySelector('.tower-bubble')!, ear = root.querySelector('.tower-ear')!;
    vi.advanceTimersByTime(bubbleMs(line, 1000) - 50);
    expect([bubble.classList.contains('on'), ear.classList.contains('on')]).toEqual([true, true]);
    vi.advanceTimersByTime(100);
    expect([bubble.classList.contains('on'), ear.classList.contains('on')]).toEqual([false, true]);
    (ear.querySelector('button') as HTMLElement).click();
    expect([said.again, bubble.classList.contains('on')]).toEqual([1, true]);
    vi.advanceTimersByTime(20000);
    expect(ear.classList.contains('on')).toBe(false);
  });

  it('stops talking when the game closes', () => { hud.dispose(); expect(said.hushed).toBeGreaterThan(0); });
});

describe('the tower\'s colours', () => {
  it('are all from the shared palette', () => {
    const dir = path.resolve('src/games/tower'), pal = new Set<string>(Object.values(PAL));
    const files = fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(8);
    const off = files.flatMap((f) => [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/#[0-9A-Fa-f]{6}\b/g)].map((m) => m[0].toUpperCase()).filter((c) => !pal.has(c)).map((c) => `${f} ${c}`));
    expect(off).toEqual([]);
  });
});
