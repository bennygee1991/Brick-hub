/**
 * Everything the game says, in one line, so a busy stop doesn't talk for ages
 * after the train has gone. It decides what is worth saying next and gives it
 * to the app's one voice (core/speak.ts) a line at a time.
 *
 *  1 help:     slow down, red light, press Stop. Cuts off anything lower.
 *  2 counting: people and loads, and the pay. A newer number takes the place of one still waiting.
 *  3 news:     where the train is going and where it has got to. Dropped if 4 seconds late.
 *  4 chatter:  extras. Dropped if 4 seconds late.
 */
import { gamePause, onGamePause } from '../../../core/pause';
import { hush, speak } from '../../../homework/speech';

export type Level = 1 | 2 | 3 | 4;
export const HELP = 1, COUNT = 2, NEWS = 3, CHAT = 4;
/** Lines of news and chatter older than this (ms) are not worth saying. */
export const STALE = 4000;

export interface SayOptions {
  level?: Level;
  rate?: number;
  /** A number in a count: may be skipped to catch up. */
  number?: boolean;
  /** Called as the line starts: the words on the screen change with the voice. */
  onStart?: () => void;
}
interface Line extends SayOptions { text: string; level: Level; at: number }

export interface Voice {
  say(text: string, o?: SayOptions): void;
  /** Stops the line being said and forgets the rest. */
  clear(): void;
  close(): void;
  readonly waiting: number;
}

export function makeVoice(now: () => number = () => performance.now()): Voice {
  let queue: Line[] = [];
  let current: Line | null = null;
  let closed = false;

  const pump = () => {
    if (current || closed || gamePause.on) return;
    const t = now();
    queue = queue.filter((l) => l.level < NEWS || t - l.at <= STALE);
    if (!queue.length) return;
    // The most important first; within a level, in the order they came.
    let next = queue[0];
    for (const l of queue) if (l.level < next.level) next = l;
    queue.splice(queue.indexOf(next), 1);
    const line = next;
    current = line;
    line.onStart?.();
    void speak(line.text, { rate: line.rate }).then(() => { if (current === line) { current = null; pump(); } });
  };

  const offPause = onGamePause(() => {
    if (gamePause.on) {
      // A line cut short by the pause card is said again when play goes on, unless it was only news
      if (current && current.level <= COUNT && !current.number) queue.unshift({ ...current, onStart: undefined });
      if (current) { current = null; hush(); }
    } else pump();
  });

  return {
    say(text, o = {}) {
      if (closed || !text) return;
      const line: Line = { ...o, text, level: o.level ?? NEWS, at: now() };
      // Never the same line twice over
      if (current?.text === text || queue.some((l) => l.text === text && !l.number)) return;
      if (line.level === HELP) {
        queue = queue.filter((l) => l.level !== HELP);
        if (current) {
          // speak() stops what is being said. A total that was cut off is still worth hearing.
          if (current.level === COUNT && !current.number) queue.unshift({ ...current, onStart: undefined });
          current = null;
        }
      }
      // A number, or the total after the numbers, takes the place of numbers still waiting
      if (line.level === COUNT) queue = queue.filter((l) => !l.number);
      queue.push(line);
      pump();
    },
    clear() { queue = []; if (current) { current = null; hush(); } },
    close() { closed = true; queue = []; offPause(); if (current) { current = null; hush(); } },
    get waiting() { return queue.length; },
  };
}
