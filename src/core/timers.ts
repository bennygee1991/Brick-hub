/**
 * Timers that belong to a screen. Use these instead of setTimeout in a game or a homework
 * screen: they wait while the game is paused or the app is hidden (keeping the time they had
 * left), and never fire after the screen has closed.
 *
 *   ctx.timers.after(2, () => hud.say('Ready?'));
 *
 * A game gets one as `ctx.timers`, closed for it on exit. Between its own levels it can call
 * `clear()`. A homework screen makes its own and calls `close()` in its close function.
 */
import { gamePause, onGamePause } from './pause';

export interface SceneTimers {
  /** Runs `fn` once, after this many seconds of play. Returns a function that cancels it. */
  after(seconds: number, fn: () => void): () => void;
  /** Runs `fn` again and again, this many seconds apart. Returns a function that stops it. */
  every(seconds: number, fn: () => void): () => void;
  /** Cancels everything. New timers can still be added. */
  clear(): void;
  /** Cancels everything for good: anything added later is ignored. */
  close(): void;
}

interface Task { left: number; again?: number; fn: () => void }

/** A screen's own set of timers. The shared pause and a hidden app stop them all. */
export function sceneTimers(): SceneTimers {
  let tasks: Task[] = [];
  let native: ReturnType<typeof setTimeout> | null = null;
  let since = 0;
  let closed = false;
  const waiting = () => gamePause.on || document.hidden;

  /** Takes the time that has passed off every task, and stops the clock. */
  const settle = () => {
    if (native === null) return;
    clearTimeout(native);
    native = null;
    const gone = performance.now() - since;
    for (const t of tasks) t.left -= gone;
  };
  const run = () => {
    if (native !== null || closed || waiting() || !tasks.length) return;
    since = performance.now();
    native = setTimeout(fire, Math.max(0, Math.min(...tasks.map((t) => t.left))));
  };
  const fire = () => {
    settle();
    // In the order they were due. One may pause the game, or clear the rest.
    for (;;) {
      if (waiting()) break;
      let next: Task | undefined;
      for (const t of tasks) if (t.left <= 0.5 && (!next || t.left < next.left)) next = t;
      if (!next) break;
      if (next.again === undefined) tasks.splice(tasks.indexOf(next), 1);
      // A slow device misses beats rather than catching up all at once
      else next.left = next.left < -next.again ? next.again : next.left + next.again;
      try { next.fn(); } catch (e) { console.error(e); }
    }
    run();
  };
  const change = () => { if (waiting()) settle(); else run(); };
  const offPause = onGamePause(change);
  document.addEventListener('visibilitychange', change);

  const add = (task: Task) => {
    if (closed) return () => {};
    settle();
    tasks.push(task);
    run();
    return () => { const i = tasks.indexOf(task); if (i >= 0) { settle(); tasks.splice(i, 1); run(); } };
  };
  const clear = () => { settle(); tasks = []; };
  return {
    after: (seconds, fn) => add({ left: seconds * 1000, fn }),
    every: (seconds, fn) => { const ms = Math.max(10, seconds * 1000); return add({ left: ms, again: ms, fn }); },
    clear,
    close() { clear(); closed = true; offPause(); document.removeEventListener('visibilitychange', change); },
  };
}
