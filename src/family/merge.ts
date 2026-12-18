/**
 * How two copies of the family's data are joined together: the tablet's copy
 * and the home server's copy. Used by both the apps and the server, so this
 * file imports nothing and holds only plain functions.
 *
 * Rules:
 * - Tickets: matched by id; used time only ever goes up, an ended ticket stays ended.
 * - Homework progress: the newer copy wins, but each day's counts keep the higher number.
 * - Family settings: the newer copy wins.
 * - Word lists: matched by id, the newer copy wins (a deleted list stays as a marker).
 * - Brick Town players: the newer copy wins, but scores, play log and Weekly
 *   Challenge wins from both copies are kept, so a race time is never lost.
 */

export interface Stamped { updatedAt: string }

export interface TicketLike extends Stamped {
  id: string;
  child: string;
  minutes: number;
  usedSeconds: number;
  startedAt: string | null;
  endedAt: string | null;
  earnedAt: string;
}

const earliest = (a: string | null, b: string | null) => (a && b ? (a < b ? a : b) : a ?? b);
const later = <T extends Stamped>(a: T, b: T) => (b.updatedAt > a.updatedAt ? b : a);

export function mergeTicket<T extends TicketLike>(a: T, b: T): T {
  const base = later(a, b);
  return {
    ...base,
    minutes: Math.max(a.minutes, b.minutes),
    usedSeconds: Math.max(a.usedSeconds, b.usedSeconds),
    startedAt: earliest(a.startedAt, b.startedAt),
    endedAt: earliest(a.endedAt, b.endedAt),
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
  };
}

export function mergeTickets<T extends TicketLike>(mine: T[], theirs: T[]): T[] {
  const out = new Map<string, T>();
  for (const t of [...mine, ...theirs]) {
    const have = out.get(t.id);
    out.set(t.id, have ? mergeTicket(have, t) : t);
  }
  return [...out.values()].sort((x, y) => (x.earnedAt < y.earnedAt ? -1 : x.earnedAt > y.earnedAt ? 1 : 0));
}

export interface DayLike { [k: string]: number | boolean | undefined }
export interface ProgressLike extends Stamped { days: Record<string, DayLike> }

export function mergeDays(a: Record<string, DayLike>, b: Record<string, DayLike>): Record<string, DayLike> {
  const out: Record<string, DayLike> = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key] ?? {}, y = b[key] ?? {};
    const day: DayLike = {};
    for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const u = x[f], v = y[f];
      if (typeof u === 'boolean' || typeof v === 'boolean') day[f] = Boolean(u) || Boolean(v);
      else day[f] = Math.max(Number(u ?? 0), Number(v ?? 0));
    }
    out[key] = day;
  }
  return out;
}

export function mergeProgress<T extends ProgressLike>(a: T | undefined, b: T | undefined): T | undefined {
  if (!a) return b;
  if (!b) return a;
  const base = later(a, b);
  return { ...base, days: mergeDays(a.days ?? {}, b.days ?? {}) };
}

/** Joins two lists of records matched by id; the newer copy of each wins. */
export function mergeById<T extends Stamped & { id: string }>(mine: T[], theirs: T[]): T[] {
  const out = new Map<string, T>();
  for (const x of [...mine, ...theirs]) {
    const have = out.get(x.id);
    out.set(x.id, have ? later(have, x) : x);
  }
  return [...out.values()];
}

export function newer<T extends Stamped>(a: T | undefined, b: T | undefined): T | undefined {
  if (!a) return b;
  if (!b) return a;
  return later(a, b);
}

// ---------------------------------------------------------------- Brick Town players

interface ScoreLike { board: string; value: number; date: string }
interface LogLike { start: string; game: string }
interface WinLike { week: string; challenge: string }
export interface PlayerLike {
  id: string;
  updatedAt?: string;
  scores?: ScoreLike[];
  log?: LogLike[];
  weeklyWins?: WinLike[];
  wardrobe?: string[];
}

function union<T>(a: T[] | undefined, b: T[] | undefined, key: (x: T) => string): T[] {
  const seen = new Map<string, T>();
  for (const x of [...(a ?? []), ...(b ?? [])]) if (!seen.has(key(x))) seen.set(key(x), x);
  return [...seen.values()];
}

export function mergePlayer<T extends PlayerLike>(a: T, b: T): T {
  const base = (b.updatedAt ?? '') > (a.updatedAt ?? '') ? b : a;
  const out = { ...base };
  out.scores = union(a.scores, b.scores, (s) => `${s.board}|${s.date}|${s.value}`).sort((x, y) => (x.date < y.date ? -1 : 1));
  out.log = union(a.log, b.log, (l) => `${l.game}|${l.start}`).sort((x, y) => (x.start < y.start ? -1 : 1));
  if (a.weeklyWins || b.weeklyWins) out.weeklyWins = union(a.weeklyWins, b.weeklyWins, (w) => `${w.week}|${w.challenge}`);
  // Clothes bought on either tablet stay bought
  if (a.wardrobe || b.wardrobe) out.wardrobe = union(a.wardrobe, b.wardrobe, (w) => w);
  return out;
}

/** Joins two player lists; ids in `gone` were deleted by a grown-up and stay deleted. */
export function mergePlayers<T extends PlayerLike>(mine: T[], theirs: T[], gone: string[] = []): T[] {
  const dead = new Set(gone);
  const out = new Map<string, T>();
  for (const p of mine) if (!dead.has(p.id)) out.set(p.id, p);
  for (const p of theirs) {
    if (dead.has(p.id)) continue;
    const have = out.get(p.id);
    out.set(p.id, have ? mergePlayer(have, p) : p);
  }
  return [...out.values()];
}
