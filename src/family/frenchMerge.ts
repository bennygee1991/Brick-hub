/**
 * French Town's save: version 1 to version 2, and joining a tablet's copy with
 * the home server's. Used by the server too, so plain functions only.
 */
export interface FrenchWordSave { seen: number; right: number; wrong: number; level: 0 | 1 | 2 | 3 | 4; due?: string; last?: string }
export interface FrenchErrands { day: string; list: unknown[]; done: boolean[] }
export interface FrenchTownSave {
  v: 2;
  /** The day each stamp was won, by place. */
  stamps: Record<string, { bronze?: string; silver?: string; gold?: string }>;
  words: Record<string, FrenchWordSave>;
  errands?: FrenchErrands;
  souvenirs?: string[];
  paint?: Record<string, string>;
  districts?: string[];
  outfits?: string[];
}

/** Fills in whatever an older save doesn't have. Nothing already there is lost. */
export function upFrench(old: unknown, today: string): FrenchTownSave {
  const o = (old && typeof old === 'object' ? old : {}) as Partial<FrenchTownSave> & { stamps?: unknown };
  const stamps = Array.isArray(o.stamps)
    ? Object.fromEntries((o.stamps as unknown[]).filter((id): id is string => typeof id === 'string').map((id) => [id, { bronze: today }]))
    : (o.stamps as FrenchTownSave['stamps']) ?? {};
  return { ...o, v: 2, stamps, words: o.words ?? {} };
}

const first = (a?: string, b?: string) => (a && b ? (a < b ? a : b) : a ?? b);
const both = (a?: string[], b?: string[]) => (a || b ? [...new Set([...(a ?? []), ...(b ?? [])])] : undefined);

/** `a` is the newer copy. Every stamp from either stays, with the earlier day; each word follows whichever tablet has seen more of it. */
export function mergeFrench(a: unknown, b: unknown, today: string): FrenchTownSave | undefined {
  if (!a && !b) return undefined;
  if (!a || !b) return upFrench(a ?? b, today);
  const x = upFrench(a, today), y = upFrench(b, today), out: FrenchTownSave = { ...y, ...x, stamps: {}, words: {} };
  for (const id of new Set([...Object.keys(y.stamps), ...Object.keys(x.stamps)])) {
    const s = out.stamps[id] = {} as FrenchTownSave['stamps'][string];
    for (const k of ['bronze', 'silver', 'gold'] as const) { const d = first(x.stamps[id]?.[k], y.stamps[id]?.[k]); if (d) s[k] = d; }
  }
  for (const id of new Set([...Object.keys(y.words), ...Object.keys(x.words)])) {
    const p = x.words[id], q = y.words[id];
    out.words[id] = p && q ? (q.seen > p.seen ? q : p) : p ?? q;
  }
  const e = x.errands, f = y.errands;
  if (e && f) out.errands = e.day === f.day
    // The same day: what's ticked on either tablet is done, if it's the same list
    ? (JSON.stringify(e.list) === JSON.stringify(f.list) ? { ...e, done: e.list.map((_, i) => !!e.done[i] || !!f.done[i]) } : e.done.filter(Boolean).length >= f.done.filter(Boolean).length ? e : f)
    : e.day > f.day ? e : f;
  for (const k of ['souvenirs', 'districts', 'outfits'] as const) { const u = both(x[k], y[k]); if (u) out[k] = u; }
  if (x.paint || y.paint) out.paint = { ...y.paint, ...x.paint };
  return out;
}
