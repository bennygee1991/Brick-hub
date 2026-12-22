import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setGamePaused } from '../src/core/pause';
import { sceneTimers } from '../src/core/timers';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { setGamePaused(false); vi.useRealTimers(); });

it('nothing a scene had planned happens once it has closed', () => {
  const timers = sceneTimers(), results = vi.fn(), pipSays = vi.fn();
  timers.after(1.4, results);
  timers.after(0.7, pipSays);
  timers.close();
  vi.advanceTimersByTime(5000);
  expect(results).not.toHaveBeenCalled();
  expect(pipSays).not.toHaveBeenCalled();
});

it('the results wait behind the pause card, and leaving from it means they never come', () => {
  const timers = sceneTimers(), results = vi.fn();
  timers.after(1.4, results);
  vi.advanceTimersByTime(900);
  setGamePaused(true);
  vi.advanceTimersByTime(60000);
  expect(results).not.toHaveBeenCalled();
  timers.close();
  setGamePaused(false);
  vi.advanceTimersByTime(5000);
  expect(results).not.toHaveBeenCalled();
});

it("Bolt's scenes only use timers that stop with them", () => {
  for (const f of ['world.ts', 'bosses/gloop.ts', 'bosses/bubbleBlower.ts']) expect(readFileSync(resolve(__dirname, '../src/games/platformer', f), 'utf8')).not.toContain('setTimeout');
});
