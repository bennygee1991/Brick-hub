/**
 * Town coins as a purse that two tablets can both use while apart and then join, with nothing
 * lost and nothing paid twice. Used by the apps and the home server, so it imports nothing.
 *
 * One number can't be joined ("100 here, 80 there" could mean anything), so the purse keeps
 * what each tablet has put in and taken out, which only ever goes up:
 *
 *   coins = what was there at the start + every tablet's in - every tablet's out + named rewards
 *
 * - Named rewards ("bolt:world-1") are kept by name, so the same one earned on two tablets
 *   counts once.
 * - Joining takes the bigger of each number. Joining twice, or in any order, gives the same.
 * - `coins` on the player is this sum worked out. If something changed `coins` directly (an
 *   older version of the app on another tablet), the difference is put down as in or out.
 */
export interface Purse {
  /** Coins from before the purse, and how new that number was. */
  base: { v: number; at: string };
  /** By tablet: [put in, taken out]. */
  dev: Record<string, [number, number]>;
  /** Named rewards already paid, and how much. */
  paid: Record<string, number>;
  /** Sources with a daily limit: the day, and what each tablet has paid out in it. */
  days: Record<string, { day: string; by: Record<string, number> }>;
}

export interface HasPurse { coins?: number; purse?: Purse; updatedAt?: string }

/** Where a change made by an older version of the app is put down. */
const OLD_APP = 'old';
const whole = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0);
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The sum, which can be under nothing if two tablets apart both spent the same coins. */
export function rawBalance(u: Purse): number {
  let n = u.base.v;
  for (const [i, o] of Object.values(u.dev)) n += i - o;
  for (const v of Object.values(u.paid)) n += v;
  return n;
}
export const balance = (u: Purse): number => Math.max(0, rawBalance(u));

/** A player's purse, tidied and matching their `coins`. Does not change the player. */
export function purseOf(p: HasPurse, device = OLD_APP): Purse {
  const r = isObj(p.purse) ? p.purse : null;
  const coins = Math.max(0, whole(p.coins));
  if (!r || !isObj(r.base)) return { base: { v: coins, at: p.updatedAt ?? '' }, dev: {}, paid: {}, days: {} };
  const u: Purse = { base: { v: whole(r.base.v), at: String(r.base.at ?? '') }, dev: {}, paid: {}, days: {} };
  for (const [k, v] of Object.entries(r.dev ?? {})) if (Array.isArray(v)) u.dev[k] = [Math.max(0, whole(v[0])), Math.max(0, whole(v[1]))];
  for (const [k, v] of Object.entries(r.paid ?? {})) u.paid[k] = Math.max(0, whole(v));
  for (const [k, v] of Object.entries(r.days ?? {})) if (isObj(v) && isObj(v.by)) u.days[k] = { day: String(v.day), by: { ...v.by } };
  const gap = coins - balance(u);
  if (gap) put(u, device, gap);
  return u;
}

/** Puts coins in (or takes them out, if negative). */
function put(u: Purse, device: string, n: number): void {
  if (n > 0) forgive(u, device);
  const d = (u.dev[device] ??= [0, 0]);
  if (n > 0) d[0] += n; else d[1] -= n;
}
/** Two tablets apart both spent the same coins: that is let go, so new coins count from nothing, not from below it. */
function forgive(u: Purse, device: string): void {
  const owed = -rawBalance(u);
  if (owed > 0) (u.dev[device] ??= [0, 0])[0] += owed;
}

export interface Payment {
  /** Which game or area is paying, e.g. 'blocks'. Limits are counted by this. */
  source: string;
  amount: number;
  /** A reward that is only ever given once, on any tablet, e.g. 'blocks:first-house'. */
  id?: string;
  /** The most this source pays in one day (midnight to midnight, UK time). */
  dayCap?: number;
}

/** Works out a payment: the new purse, and what was really paid (nothing, if it was paid before or today's limit is reached). */
export function pay(u: Purse, device: string, day: string, o: Payment): number {
  let n = Math.max(0, whole(o.amount));
  if (!n || (o.id !== undefined && u.paid[o.id] !== undefined)) return 0;
  if (o.dayCap !== undefined) {
    const t = u.days[o.source]?.day === day ? u.days[o.source] : { day, by: {} };
    const had = Object.values(t.by).reduce((a, b) => a + b, 0);
    n = Math.min(n, Math.max(0, o.dayCap - had));
    if (!n) return 0;
    t.by[device] = (t.by[device] ?? 0) + n;
    u.days[o.source] = t;
  }
  if (o.id !== undefined) {
    forgive(u, device);
    u.paid[o.id] = n;
  } else put(u, device, n);
  return n;
}

export function take(u: Purse, device: string, n: number): boolean {
  if (n < 0 || balance(u) < n) return false;
  if (n) put(u, device, -n);
  return true;
}

export function mergePurse(a: Purse, b: Purse): Purse {
  const base = a.base.at === b.base.at ? (a.base.v >= b.base.v ? a.base : b.base) : a.base.at > b.base.at ? a.base : b.base;
  const out: Purse = { base: { ...base }, dev: {}, paid: {}, days: {} };
  for (const u of [a, b]) {
    for (const [k, [i, o]] of Object.entries(u.dev)) { const h = out.dev[k] ?? [0, 0]; out.dev[k] = [Math.max(h[0], i), Math.max(h[1], o)]; }
    for (const [k, v] of Object.entries(u.paid)) out.paid[k] = Math.max(out.paid[k] ?? 0, v);
    for (const [k, v] of Object.entries(u.days)) {
      const h = out.days[k];
      if (!h || v.day > h.day) out.days[k] = { day: v.day, by: { ...v.by } };
      else if (v.day === h.day) for (const [d, n] of Object.entries(v.by)) h.by[d] = Math.max(h.by[d] ?? 0, n);
    }
  }
  return out;
}

/** The date in the UK (yyyy-mm-dd), whatever the tablet's own time zone, in summer time or not. */
export function ukDay(d: Date = new Date()): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
