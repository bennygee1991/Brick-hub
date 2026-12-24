import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const said = vi.hoisted(() => ({ lines: [] as [string, Record<string, unknown>][], again: 0, hushed: 0 }));
vi.mock('../src/core/speak', async (real) => ({
  ...(await real<typeof import('../src/core/speak')>()),
  speak: (t: string, o: Record<string, unknown>) => { said.lines.push([t, o]); return Promise.resolve(); },
  sayAgain: () => { said.again++; return Promise.resolve(); }, hush: () => { said.hushed++; },
}));
import { bubbleMs, createTowerHud, shufflesPick, worthSaying, type TowerHud } from '../src/games/tower/hud';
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

  it('one tap on a charm only says what it does; a second one, or the tick, takes it', () => {
    const got: string[] = [];
    for (const how of ['card', 'tick'] as const) {
      hud.pick(['magnet', 'jam', 'boots'], true, (id) => got.push(id));
      const slots = [...root.querySelectorAll<HTMLElement>('.tower-pick-slot')], card = slots[2].querySelector<HTMLElement>('.tower-charm-card')!, tick = slots[2].querySelector<HTMLElement>('.tower-tick')!;
      expect(slots.map((s) => !!s.querySelector('.tower-best'))).toEqual([false, true, false]);
      tick.click(); vi.advanceTimersByTime(1000);
      expect(got.length).toBe(how === 'card' ? 0 : 1);
      card.click(); vi.advanceTimersByTime(1000);
      expect(got.length).toBe(how === 'card' ? 0 : 1);
      expect(tick.classList.contains('on')).toBe(true);
      expect(said.lines.at(-1)![0]).toBe('Spark Boots. Walk faster.');
      (how === 'card' ? card : tick).click(); vi.advanceTimersByTime(1000);
    }
    expect(got).toEqual(['boots', 'boots']);
    expect(root.querySelector('.tower-pick')).toBeNull();
  });

  it('stars the simplest useful charm, only for Little Flame', () => {
    expect([shufflesPick(['bigpuff', 'jam', 'moths']), shufflesPick(['firefly', 'tea', 'jam']), shufflesPick(['moths', 'socks', 'boots'])]).toEqual(['jam', 'tea', 'moths']);
    hud.pick(['tea', 'jam', 'boots'], false, () => undefined);
    expect(root.querySelector('.tower-best')).toBeNull();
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
