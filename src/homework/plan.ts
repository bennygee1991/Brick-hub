/**
 * Today's Plan: one maths table, one words table and anything they like, sized
 * so that the three together reach the day's goal. It is an idea for the day
 * and never a rule: the train ticket can be earned at any table.
 */
import { dayKey, progressFor, settingsFor, type Child, type Progress } from '../family/family';
import { testSoon } from '../family/wordLists';
import { ACTIVITIES, shownTables, type ActivityId } from './activities';
import { TROPHIES, trophyState } from './trophies';
import { stationsFor, trackOf } from './worlds/world';

export type PlanId = ActivityId | 'free';
export interface PlanItem { id: PlanId; target: number; done: number }

/** The same number for the same child and day, on every tablet. */
function seed(text: string): number {
  let n = 2166136261;
  for (const ch of text) { n ^= ch.charCodeAt(0); n = Math.imul(n, 16777619); }
  return n >>> 0;
}

const MATHS: ActivityId[] = ['rocket', 'tables', 'maths3'];

/** How many of a world's skills are due to be practised again. */
function dueAt(c: Child, p: Progress, id: ActivityId, day: string): number {
  const w = TROPHIES.find((t) => t.table === id)!, track = trackOf(c.yearGroup);
  const skills = new Set(stationsFor(w.cfg, track).flatMap((s) => s[track]!.skills));
  return [...skills].filter((k) => { const s = p.skills[k]; return s?.mastered && s.due && s.due <= day; }).length;
}

function choose(c: Child, day: string): ActivityId[] {
  const p = progressFor(c.key), seen = shownTables(c), n = seed(`${c.key}|${day}`);
  const out: ActivityId[] = [];
  const maths = MATHS.filter((id) => seen.includes(id));
  if (maths.length) {
    const due = maths.map((id) => dueAt(c, p, id, day)), most = Math.max(...due);
    // Most in need of practice first; with nothing due, a world with something left to find
    const left = maths.filter((id) => !trophyState(c, TROPHIES.find((t) => t.table === id)!.id).done);
    const from = most > 0 ? maths.filter((_, i) => due[i] === most) : left.length ? left : maths;
    out.push(from[n % from.length]);
  }
  const words = (['spell', 'tricky'] as ActivityId[]).filter((id) => seen.includes(id));
  if (words.length) out.push(testSoon(c.key) && words.includes('spell') ? 'spell' : words[(n >>> 8) % words.length]);
  return out;
}

/** Today's tables. Chosen once a day and kept, so that practising can't change the plan. */
export function planFor(c: Child, now = new Date()): ActivityId[] {
  const p = progressFor(c.key), day = dayKey(now), seen = shownTables(c);
  if (p.plan?.day !== day || !p.plan.ids.every((id) => seen.includes(id as ActivityId))) {
    // Not marked as a change: just opening the room mustn't make an old tablet look newer. The first answer saves it.
    p.plan = { day, ids: choose(c, day) };
  }
  return p.plan.ids as ActivityId[];
}

/** The cards on the whiteboard: what each one asks for, and how far along it is. */
export function planCards(c: Child, now = new Date()): PlanItem[] {
  const ids = planFor(c, now), goal = settingsFor(c.key).goal;
  const all = goal.kind === 'correct' ? goal.target : trackOf(c.yearGroup) === 'R' ? 15 : 25;
  const share = Math.round(all * (ids.length === 2 ? 0.4 : 0.6));
  const by = progressFor(c.key).days[dayKey(now)]?.byActivity ?? {};
  let spare = Object.values(by).reduce<number>((n, v) => n + (v ?? 0), 0);
  const cards: PlanItem[] = ids.map((id) => { const done = Math.min(share, by[id] ?? 0); spare -= done; return { id, target: share, done }; });
  // Anything at all counts for the last one, a bit extra at the first two as well
  const free = Math.max(1, all - share * ids.length);
  cards.push({ id: 'free', target: free, done: Math.min(free, spare) });
  return cards;
}
export const cardDone = (i: PlanItem): boolean => i.done >= i.target;
export const planDone = (c: Child, now = new Date()): boolean => planCards(c, now).every(cardDone);

/** The plan in a sentence, with only what is still to do. */
export function planSays(c: Child, now = new Date()): string {
  const left = planCards(c, now).filter((i) => !cardDone(i));
  if (!left.length) return "You've done today's plan!";
  const tables = left.filter((i) => i.id !== 'free').map((i, k) => `${k ? 'some' : 'a bit of'} ${ACTIVITIES[i.id as ActivityId].name}`);
  const free = left.some((i) => i.id === 'free');
  return tables.length ? `Today: ${tables.join(', ')}${free ? `, then anything you like!` : '.'}` : 'Now anything you like!';
}
