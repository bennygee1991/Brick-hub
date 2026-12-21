import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fullyCovered } from '../src/core/engine';
import { gamePause, setGamePaused } from '../src/core/pause';
import { sceneTimers } from '../src/core/timers';

let away = false;
Object.defineProperty(document, 'hidden', { configurable: true, get: () => away });
const setAway = (v: boolean) => { away = v; document.dispatchEvent(new Event('visibilitychange')); };

beforeEach(() => { vi.useFakeTimers(); away = false; setGamePaused(false); });
afterEach(() => { vi.useRealTimers(); });

describe('timers that belong to a screen', () => {
  it('fire once after their time, or again and again', () => {
    const t = sceneTimers(), once = vi.fn(), often = vi.fn();
    t.after(1, once);
    t.every(0.5, often);
    vi.advanceTimersByTime(400);
    expect(often).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1650);
    expect(once).toHaveBeenCalledOnce();
    expect(often).toHaveBeenCalledTimes(4);
    t.close();
  });

  it('fire in the order they are due, whatever order they were set in', () => {
    const t = sceneTimers(), seen: string[] = [];
    t.after(3, () => seen.push('c'));
    t.after(1, () => seen.push('a'));
    t.after(2, () => seen.push('b'));
    vi.advanceTimersByTime(5000);
    expect(seen).toEqual(['a', 'b', 'c']);
    t.close();
  });

  it('do not fire while paused, and keep the time they had left', () => {
    const t = sceneTimers(), fn = vi.fn();
    t.after(2, fn);
    vi.advanceTimersByTime(1500);
    setGamePaused(true);
    vi.advanceTimersByTime(60_000);
    expect(fn).not.toHaveBeenCalled();
    setGamePaused(false);
    vi.advanceTimersByTime(450);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
    t.close();
  });

  it('do not fire while the app is hidden, and one set while waiting starts afterwards', () => {
    const t = sceneTimers(), early = vi.fn(), late = vi.fn();
    t.after(1, early);
    setAway(true);
    t.after(1, late);
    vi.advanceTimersByTime(60_000);
    // Coming back to a paused game is still a pause
    setGamePaused(true);
    setAway(false);
    vi.advanceTimersByTime(60_000);
    expect(early).not.toHaveBeenCalled();
    setGamePaused(false);
    vi.advanceTimersByTime(1050);
    expect(early).toHaveBeenCalledOnce();
    expect(late).toHaveBeenCalledOnce();
    t.close();
  });

  it('one that pauses the game holds back the others due with it', () => {
    const t = sceneTimers(), fn = vi.fn();
    t.after(1, () => setGamePaused(true));
    t.after(1, fn);
    vi.advanceTimersByTime(5000);
    expect(fn).not.toHaveBeenCalled();
    setGamePaused(false);
    vi.advanceTimersByTime(10);
    expect(fn).toHaveBeenCalledOnce();
    t.close();
  });

  it('never fire after closing, even if added late or closed by another', () => {
    const t = sceneTimers(), fn = vi.fn();
    t.after(1, () => t.close());
    t.after(1, fn);
    t.every(0.6, fn);
    vi.advanceTimersByTime(700);
    expect(fn).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(5000);
    t.after(0, fn);
    setGamePaused(true); setGamePaused(false);
    vi.advanceTimersByTime(5000);
    expect(fn).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('can be cancelled one at a time, or cleared for a new level', () => {
    const t = sceneTimers(), a = vi.fn(), b = vi.fn(), c = vi.fn();
    t.after(1, a)();
    t.after(1, b);
    t.clear();
    t.after(1, c);
    vi.advanceTimersByTime(2000);
    expect([a, b, c].map((f) => f.mock.calls.length)).toEqual([0, 0, 1]);
    t.close();
  });

  it('carry on after one goes wrong', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const t = sceneTimers(), fn = vi.fn();
    t.after(1, () => { throw new Error('oops'); });
    t.after(2, fn);
    vi.advanceTimersByTime(3000);
    expect(fn).toHaveBeenCalledOnce();
    expect(err).toHaveBeenCalledOnce();
    t.close();
    err.mockRestore();
  });
});

describe('the runner', () => {
  it('gives a game timers that die with it', async () => {
    vi.useRealTimers();
    const { GAMES } = await import('../src/core/game');
    const { runGame } = await import('../src/core/runner');
    const { getSave, initState } = await import('../src/core/state');
    const { newProfile } = await import('../src/core/save');
    initState(null);
    const p = newProfile('Tester', 'fox');
    getSave().players = [p];
    getSave().activePlayerId = p.id;
    const fn = vi.fn();
    let exit = () => {};
    const entry = GAMES.find((g) => g.id === 'demo')!;
    vi.spyOn(entry, 'load').mockResolvedValue({ start: (_c, _p, ctx) => { ctx.timers.after(0.05, fn); exit = () => ctx.exit(); }, stop: () => {} });
    const root = document.createElement('div');
    document.body.append(root);
    await runGame('demo', { root, onExit: () => {} });
    exit();
    await new Promise((r) => setTimeout(r, 120));
    expect(fn).not.toHaveBeenCalled();
    expect(gamePause.on).toBe(false);
  });
});

describe('a scene that cannot be seen', () => {
  it('counts as covered by a homework round, but not by the round it is in', () => {
    document.body.innerHTML = '<div id="town"></div><div class="hw-round"><div id="garden"></div></div>';
    expect(fullyCovered(document.getElementById('town')!)).toBe(true);
    expect(fullyCovered(document.getElementById('garden')!)).toBe(false);
    document.querySelector('.hw-round')!.remove();
    expect(fullyCovered(document.getElementById('town')!)).toBe(false);
  });
});
