/**
 * The Weekly Challenge: one board a week for the whole family, Monday
 * morning to Sunday evening (6 pm on the family's own clock). The best
 * score in that window wins a trophy, handed out the first time anyone
 * opens the town after the deadline.
 */
import { BOARDS, type BoardDef } from './leaderboards';
import type { GameId, Profile, SaveData, ScoreEntry } from './types';

export interface WeeklyDef { id: string; game: GameId; board: string; title: string }

export const CHALLENGES: WeeklyDef[] = [
  { id: 'forest-lap', game: 'turbo', board: 'turbo-pinewood-lap', title: 'Fastest lap on Pinewood Rally' },
  { id: 'patrol', game: 'comet', board: 'patrol', title: 'Asteroid Patrol high score' },
  { id: 'tower', game: 'tower', board: 'highest-floor', title: 'Climb highest in Tumbledown Tower' },
  { id: 'build', game: 'blocks', board: 'biggest-build', title: 'Biggest Block Builder build' },
  { id: 'windmill', game: 'bolt', board: 'w1-1-time', title: 'Quickest Windmill Walk' },
  { id: 'dream', game: 'dream', board: 'dream-items', title: 'Most things in your Dream House' },
  { id: 'sunny-lap', game: 'turbo', board: 'turbo-sunny-lap', title: 'Fastest lap on Sunny Speedway' },
  { id: 'hollow', game: 'hollow', board: 'hollow-size', title: 'Biggest Pebble Hollow' },
  { id: 'meadow', game: 'dragon', board: '1-1-time', title: "Quickest Hello, Meadow in Dragon's Secret" },
  { id: 'bobbin-meadow', game: 'bobbin', board: 'bb-1-1-time', title: 'Quickest Hello, Meadow with Bobbin' },
  { id: 'rings', game: 'comet', board: 'jellybean-rings', title: 'Jellybean ring race' },
];

const DAY = 864e5;
/** A Monday, for counting weeks. */
const EPOCH = Date.UTC(2024, 0, 1);

/** Midnight at the start of this week's Monday, local time. */
export function weekStart(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const back = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back);
}

/** Sunday 6 pm of the week that starts on `start`. */
export function deadline(start: Date): Date {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 18, 0, 0);
}

const pad = (n: number) => String(n).padStart(2, '0');
export const weekKey = (start: Date) => `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;

function weekNumber(start: Date): number {
  return Math.round((Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()) - EPOCH) / (7 * DAY));
}

export function challengeFor(now: Date): WeeklyDef {
  const n = weekNumber(weekStart(now));
  return CHALLENGES[((n % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length];
}

export const boardOf = (c: WeeklyDef): BoardDef => BOARDS.find((b) => b.game === c.game && b.board === c.board)!;

export interface WeeklyRow { player: Profile; entry: ScoreEntry }

/** Everyone's best on the challenge's board between Monday and the Sunday deadline, best first. */
export function weeklyLeaders(players: Profile[], c: WeeklyDef, start: Date): WeeklyRow[] {
  const b = boardOf(c);
  const from = start.getTime(), to = deadline(start).getTime();
  const rows: WeeklyRow[] = [];
  for (const p of players) {
    let best: ScoreEntry | null = null;
    for (const s of p.scores) {
      if (s.game !== b.game || s.board !== b.board) continue;
      const t = new Date(s.date).getTime();
      if (t < from || t > to) continue;
      if (!best || (b.lowerIsBetter ? s.value < best.value : s.value > best.value)) best = s;
    }
    if (best) rows.push({ player: p, entry: best });
  }
  return rows.sort((x, y) => x.entry.value === y.entry.value ? x.entry.date.localeCompare(y.entry.date) : (b.lowerIsBetter ? x.entry.value - y.entry.value : y.entry.value - x.entry.value));
}

export interface WeeklyAward { player: Profile; challenge: WeeklyDef; week: string; value: number }

/**
 * Hand out trophies for any finished week (up to 8 back) not yet settled.
 * Safe to call often: each week is settled once.
 */
export function settleWeekly(save: SaveData, now = new Date()): WeeklyAward[] {
  const done = new Set(save.weeklySettled ?? []);
  const out: WeeklyAward[] = [];
  const thisWeek = weekStart(now);
  for (let back = 8; back >= 0; back--) {
    const start = new Date(thisWeek.getFullYear(), thisWeek.getMonth(), thisWeek.getDate() - back * 7);
    const key = weekKey(start);
    if (done.has(key) || now < deadline(start)) continue;
    const c = challengeFor(start);
    const top = weeklyLeaders(save.players, c, start)[0];
    if (top) {
      (top.player.weeklyWins ??= []).push({ week: key, challenge: c.id, value: top.entry.value });
      out.push({ player: top.player, challenge: c, week: key, value: top.entry.value });
    }
    done.add(key);
  }
  // Keep the list short: only weeks that can still come up
  save.weeklySettled = [...done].sort().slice(-12);
  return out;
}

/** Friendly countdown: "3 days left", "Ends tonight!", "Finished". */
export function timeLeftLabel(now: Date): string {
  const end = deadline(weekStart(now));
  const ms = end.getTime() - now.getTime();
  if (ms <= 0) return 'Finished! Winner gets a trophy';
  const days = Math.floor(ms / DAY);
  if (days >= 2) return `${days} days left`;
  if (days === 1) return 'Ends tomorrow evening';
  return 'Ends this evening!';
}
