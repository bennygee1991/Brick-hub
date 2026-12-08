/**
 * Timers and "beat this time" targets, shared by every timed game.
 *
 * Each timed level, race or job has a board where lower is better (see
 * core/leaderboards.ts). The on-screen stopwatch shows the time so far, this
 * player's best, and the best time by anyone else in the family, so brothers
 * and sisters can race each other's records.
 */
import { DIFFICULTY_NAMES, type Difficulty } from './difficulty';
import { bestScore } from './rewards';
import { getSave } from './state';
import type { GameId, Profile } from './types';

/** 83.4 -> "1:23.4"; 9.25 -> "0:09.3". */
export function fmtClock(sec: number): string {
  const t = Math.max(0, Math.round(sec * 10) / 10);
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export interface TimeToBeat { value: number; player: Profile; difficulty?: Difficulty }

export interface Targets {
  mine: number | null;
  /** The fastest time by anyone else on this device, if faster or there's no own time yet. */
  rival: TimeToBeat | null;
}

/** Best times for a lower-is-better board: mine, and the family record by someone else. */
export function timeTargets(game: GameId, board: string, me: Profile, players: Profile[] = getSave().players): Targets {
  const mine = bestScore(me, game, board)?.value ?? null;
  let rival: TimeToBeat | null = null;
  for (const p of players) {
    if (p.id === me.id) continue;
    const b = bestScore(p, game, board);
    if (b && (!rival || b.value < rival.value)) rival = { value: b.value, player: p, difficulty: b.difficulty };
  }
  return { mine, rival };
}

function targetsEl(mine: number | null, rival: TimeToBeat | null): HTMLElement | null {
  const sub = document.createElement('div');
  sub.className = 'targets';
  if (mine !== null) sub.insertAdjacentHTML('beforeend', `<span class="best">Best <b>${fmtClock(mine)}</b></span>`);
  if (rival && (mine === null || rival.value < mine)) {
    const hard = rival.difficulty === 'hard' || rival.difficulty === 'expert' ? ` (${DIFFICULTY_NAMES[rival.difficulty]})` : '';
    sub.insertAdjacentHTML('beforeend', `<span class="rival" style="--c:${rival.player.colour}">Beat ${escapeHtml(rival.player.name)} <b>${fmtClock(rival.value)}</b>${hard}</span>`);
  }
  return sub.childElementCount ? sub : null;
}

/**
 * Just the "Best 0:41.2 · Beat Mia 0:38.9" line, for games that already show
 * their own clock (Turbo Town, Comet Couriers). Null when there's nothing to beat.
 */
export function timeTargetsEl(game: GameId, board: string, me: Profile): HTMLElement | null {
  const { mine, rival } = timeTargets(game, board, me);
  const el = targetsEl(mine, rival);
  if (el) el.classList.add('time-targets');
  return el;
}

export interface RunTimer {
  el: HTMLElement;
  /** Update the shown time (seconds). */
  set(sec: number): void;
  /** Stop counting, e.g. on the finish line, with a gold flash if it's a record. */
  stop(sec: number): void;
  dispose(): void;
}

const WATCH = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="36" r="22" fill="#fff" stroke="#2F3B52" stroke-width="5"/><rect x="27" y="4" width="10" height="8" rx="3" fill="#2F3B52"/><path d="M32 36V22" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="36" r="3.5" fill="#2F3B52"/></svg>';

/**
 * A stopwatch pill for the top of the screen. Shows the clock, then
 * "Best 0:41.2" and "Beat Mia 0:38.9" underneath when there are times to beat.
 */
export function runTimer(parent: HTMLElement, game: GameId, board: string, me: Profile): RunTimer {
  const { mine, rival } = timeTargets(game, board, me);
  const el = document.createElement('div');
  el.className = 'run-timer';
  el.setAttribute('role', 'timer');
  el.setAttribute('aria-label', 'Time');
  const clock = document.createElement('div');
  clock.className = 'clock';
  clock.innerHTML = `${WATCH}<b>0:00.0</b>`;
  const num = clock.querySelector('b')!;
  el.append(clock);
  const sub = targetsEl(mine, rival);
  if (sub) el.append(sub);
  parent.append(el);
  let shown = '';
  const beat = rival && (mine === null || rival.value < mine) ? rival.value : mine;
  return {
    el,
    set(sec) {
      const s = fmtClock(sec);
      if (s !== shown) { num.textContent = s; shown = s; }
      // Past the time to beat: the clock goes orange so they know to hurry
      el.classList.toggle('over', beat !== null && sec > beat);
    },
    stop(sec) {
      this.set(sec);
      el.classList.add('stopped');
      if (mine === null || sec < mine) el.classList.add('record');
    },
    dispose() { el.remove(); },
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

// ---------------------------------------------------------------- ghosts

/** A recorded run: positions every GHOST_STEP seconds, packed as whole numbers. */
export interface Ghost { t: number; d: number[]; who?: string }
export const GHOST_STEP = 0.1;
/** Positions are stored in 1/20ths of a unit; facing in 1/100ths of a radian. */
const Q = 20;

export class GhostRecorder {
  private d: number[] = [];
  private next = 0;
  /** Call every frame with the run time so far. */
  add(time: number, x: number, y: number, z: number, facing: number): void {
    if (time + 1e-6 < this.next) return;
    // Keep to a steady 0.1 s grid (replay assumes it), catching up after a long frame
    this.next += GHOST_STEP;
    if (this.next <= time) this.next = time + GHOST_STEP;
    this.d.push(Math.round(x * Q), Math.round(y * Q), Math.round(z * Q), Math.round(facing * 100));
  }
  /** Most samples kept: 4 minutes. Longer runs are not worth replaying. */
  done(t: number): Ghost | null { return this.d.length / 4 > 240 / GHOST_STEP ? null : { t, d: this.d.slice() }; }
}

/** Where a ghost is at `time` (smoothly between samples), or null once it has finished. */
export function ghostAt(g: Ghost, time: number): { x: number; y: number; z: number; facing: number } | null {
  const n = g.d.length / 4;
  if (n === 0) return null;
  const f = time / GHOST_STEP;
  const i = Math.floor(f);
  if (i >= n - 1) return null;
  const k = f - i;
  const a = i * 4, b = a + 4;
  const lerp = (u: number, v: number) => u + (v - u) * k;
  let fa = g.d[a + 3] / 100, fb = g.d[b + 3] / 100;
  fb = fa + Math.atan2(Math.sin(fb - fa), Math.cos(fb - fa));
  return { x: lerp(g.d[a], g.d[b]) / Q, y: lerp(g.d[a + 1], g.d[b + 1]) / Q, z: lerp(g.d[a + 2], g.d[b + 2]) / Q, facing: lerp(fa, fb) };
}
