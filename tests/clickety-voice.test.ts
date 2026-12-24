import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const log = vi.hoisted(() => ({ said: [] as string[], end: [] as (() => void)[] }));
vi.mock('../src/homework/speech', () => ({
  speak: (t: string) => { log.said.push(t); return new Promise<void>((ok) => log.end.push(ok)); },
  hush: () => { log.end.splice(0).forEach((f) => f()); },
}));
import { COUNT, HELP, NEWS, makeVoice, type Voice } from '../src/games/clickety-junction/ui/voice';
import { setGamePaused } from '../src/core/engine';

/** The line being said finishes. */
const finish = async () => { log.end.splice(0).forEach((f) => f()); await Promise.resolve(); await Promise.resolve(); };
let clock = 0, v: Voice;
beforeEach(() => { log.said.length = 0; log.end.length = 0; clock = 0; v = makeVoice(() => clock); });
afterEach(() => { v.close(); setGamePaused(false); });

describe('Clickety: one voice at a time', () => {
  it('a busy stop: help first, numbers skipped to catch up, the total always said, old news dropped', async () => {
    v.say('Appleby Farm! Everybody off, please!', { level: NEWS });
    v.say('The train is going to the mill.', { level: NEWS });
    for (let i = 1; i <= 7; i++) v.say(String(i), { level: COUNT, number: true });
    v.say('7 on!', { level: COUNT });
    v.say('Slow down!', { level: HELP });
    expect(log.said).toEqual(['Appleby Farm! Everybody off, please!', 'Slow down!']);
    await finish();
    expect(log.said.at(-1)).toBe('7 on!');
    clock = 4500;
    await finish();
    expect(log.said).toHaveLength(3);
    expect(v.waiting).toBe(0);
  });

  it('a total cut off by help is said again', async () => {
    v.say('7 on!', { level: COUNT });
    v.say('Red light. Wait for green!', { level: HELP });
    await finish();
    expect(log.said).toEqual(['7 on!', 'Red light. Wait for green!', '7 on!']);
  });

  it('is quiet while paused, and the words on the screen change with the voice', async () => {
    const shown: string[] = [];
    v.say('Off we go!', { level: NEWS, onStart: () => shown.push('off') });
    v.say('Good stop!', { level: NEWS, onStart: () => shown.push('good') });
    expect(shown).toEqual(['off']);
    setGamePaused(true);
    await finish();
    expect(log.said).toHaveLength(1);
    setGamePaused(false);
    expect(shown).toEqual(['off', 'good']);
  });
});
