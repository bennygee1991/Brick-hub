/** What a child knows of their times tables: every fact, every table's stars, which rows the Light-up Wall has, and what to practise next. */
import { progressFor, settingsFor, type Child, type Progress } from '../../family/family';
import { PICKER_TABLES } from '../questions';

/** The tables Year 3 focuses on. */
export const FOCUS_TABLES = [2, 3, 4, 5, 8, 10];
/** The youngest meet these first, and they are at the top of their wall. */
export const FIRST_TABLES = [2, 5, 10];
/** Reception and Year 1: never timed, and tables are groups to count. */
export const isYoung = (c: Child): boolean => c.yearGroup === 'R' || c.yearGroup === '1';

/** How far each table goes for this child. */
export const upToOf = (c: Child): 10 | 12 => (settingsFor(c.key).upTo12 ? 12 : 10);

/** The rows of a child's wall, top to bottom. A grown-up can hide some of the first ten; 11 and 12 come with "up to 12", for readers. */
export function shownTables(c: Child): number[] {
  const s = settingsFor(c.key), young = isYoung(c);
  const all = young ? [...FIRST_TABLES, ...PICKER_TABLES.filter((t) => !FIRST_TABLES.includes(t))] : PICKER_TABLES;
  return [...(s.showTables?.length ? all.filter((t) => s.showTables!.includes(t)) : all), ...(s.upTo12 && !young ? [11, 12] : [])];
}

export type FactState = 'known' | 'practising' | 'new';
/** A fact is known once it has been right first time at least twice, the last time was right, and it isn't waiting to come back. Either way round counts. */
export function factState(p: Progress, t: number, b: number): FactState {
  const logs = [p.factLog?.[`${t}x${b}`], p.factLog?.[`${b}x${t}`]].filter((x) => !!x);
  if (!logs.length) return 'new';
  const r = logs.reduce((n, l) => n + l!.r, 0);
  const miss = (p.facts?.[`${t}x${b}`]?.miss ?? 0) + (p.facts?.[`${b}x${t}`]?.miss ?? 0);
  const lastOk = logs.sort((a, z) => (a!.last < z!.last ? 1 : -1))[0]!.ok;
  return r >= 2 && lastOk && miss === 0 ? 'known' : 'practising';
}
export const rowStates = (p: Progress, t: number, upTo: number): FactState[] => Array.from({ length: upTo }, (_, i) => factState(p, t, i + 1));
export const rowLit = (p: Progress, t: number, upTo: number): boolean => rowStates(p, t, upTo).every((s) => s === 'known');

/** Facts got wrong and due to come back. */
export function dueFacts(p: Progress): string[] {
  const today = new Date().toISOString().slice(0, 10);
  return Object.entries(p.facts ?? {}).filter(([, f]) => f.miss > 0 && f.due <= today).map(([k]) => k);
}

/** How well a table is known, as stars: three is mastered (90% over the last 20, answered quickly). */
export function starsOfTable(p: Progress, t: number): 0 | 1 | 2 | 3 {
  const s = p.skills[`tt-${t}`];
  if (!s) return 0;
  if (s.mastered) return 3;
  const last = s.recent.slice(-20);
  const acc = last.length ? last.filter(Boolean).length / last.length : 0;
  if (last.length >= 10 && acc >= 0.8) return 2;
  return s.seen >= 5 && acc >= 0.5 ? 1 : 0;
}

/** Right first time over the last answers to a table (or null if too few), and the change from the ones before. For grown-ups. */
export function tableTrend(p: Progress, t: number): { acc: number | null; change: number | null } {
  const rec = p.skills[`tt-${t}`]?.recent ?? [];
  const pc = (xs: boolean[]) => Math.round((xs.filter(Boolean).length / xs.length) * 100);
  const now = rec.slice(-10), before = rec.slice(-20, -10);
  return { acc: now.length >= 5 ? pc(now) : null, change: now.length >= 5 && before.length >= 5 ? pc(now) - pc(before) : null };
}

export type TableMood = 'growing' | 'steady' | 'practise';
/** How a table is going, in a kind word: never a number, and never "down". Null until there are enough answers to say. */
export function tableMood(p: Progress, t: number): TableMood | null {
  const { acc, change } = tableTrend(p, t);
  if (acc === null) return null;
  if (acc >= 80 || (change ?? 0) > 10) return 'growing';
  return change !== null && change >= -10 ? 'steady' : 'practise';
}

/**
 * The row to light up next. The youngest go down their wall in order; for
 * readers it's the school or focus table with the most still to learn (ties:
 * the lowest), then any other.
 */
export function suggestTable(c: Child): number {
  const p = progressFor(c.key), upTo = upToOf(c), shown = shownTables(c);
  if (isYoung(c)) return shown.find((t) => !rowLit(p, t, upTo)) ?? shown[0] ?? 2;
  const pick = (pool: number[]) => {
    let best = 0, most = 0;
    for (const t of pool) {
      const left = rowStates(p, t, upTo).reduce((n, s) => n + (s === 'known' ? 0 : s === 'practising' ? 2 : 1), 0);
      if (left > most) { most = left; best = t; }
    }
    return best;
  };
  const focus = [...new Set([...settingsFor(c.key).schoolTables, ...FOCUS_TABLES])].filter((t) => shown.includes(t)).sort((a, b) => a - b);
  return pick(focus) || pick(shown) || focus[0] || shown[0] || 2;
}
