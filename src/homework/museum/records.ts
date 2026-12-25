/**
 * What the museum remembers for each exhibit: Discovery Stars, the Passport's
 * stamps and ranks, and when a Mystery Crate is next due. Pure sums, no screens.
 */
import type { DiscoveryPack } from '../../discovery/types';
import { exhibitFor } from '../../discovery/exhibits';
import { dayKey, progressFor, type Child, type DiscoveryRecord, type MuseumRecord } from '../../family/family';
import { packsFor } from './packs';

export type StarId = 'explored' | 'tested' | 'quizzed';
export const STARS: { id: StarId; young: string; older: string }[] = [
  { id: 'explored', young: 'Explored', older: 'Explored' },
  { id: 'tested', young: 'Tested', older: 'Tested' },
  { id: 'quizzed', young: 'Quizzed', older: 'Quizzed' },
];

// ---------------------------------------------------------------- Mystery Crates: when each pack comes back
/** Days until the next crate, after each one that goes well. The last one repeats. */
export const REVIEW_STEPS = [3, 7, 21, 60];
/** A crate that didn't go so well comes back this soon, on the same step. */
export const PEEK_AGAIN = 2;
export const CRATES_A_DAY = 2;

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

/** When a crate is due. A pack passed before there were crates keeps its three weeks. */
export const reviewDay = (d: DiscoveryRecord | undefined): string | undefined => d?.nextReview ?? (d?.passed ? addDays(d.passed, REVIEW_STEPS[2]) : undefined);

/** After a first pass, or after a crate. Nothing ever takes the gold away. */
export function schedule(d: DiscoveryRecord, went: 'passed' | 'well' | 'again', now = new Date()): void {
  const today = dayKey(now);
  if (went === 'passed') { d.reviewStep = 0; d.nextReview = addDays(today, REVIEW_STEPS[0]); return; }
  const step = d.reviewStep ?? 2;
  if (went === 'again') { d.reviewStep = step; d.nextReview = addDays(today, PEEK_AGAIN); return; }
  d.reviewStep = Math.min(step + 1, REVIEW_STEPS.length - 1);
  d.nextReview = addDays(today, REVIEW_STEPS[d.reviewStep]);
}

/**
 * The crates on the dock today: at most two, the ones that have waited longest.
 * Today's pair is written down, so opening them doesn't bring more.
 */
export function cratesToday(c: Child, now = new Date()): DiscoveryPack[] {
  const p = progressFor(c.key), today = dayKey(now), m = (p.museum ??= {});
  const due = (x: DiscoveryPack) => { const day = reviewDay(p.discovery?.[x.id]); return !!day && !!p.discovery![x.id].passed && day <= today; };
  const packs = packsFor(c);
  if (m.crates?.day !== today) {
    const ids = packs.filter(due).sort((a, b) => reviewDay(p.discovery![a.id])!.localeCompare(reviewDay(p.discovery![b.id])!)).slice(0, CRATES_A_DAY).map((x) => x.id);
    m.crates = { day: today, ids };
  }
  return m.crates.ids.map((id) => packs.find((x) => x.id === id)).filter((x): x is DiscoveryPack => !!x && due(x));
}

// ---------------------------------------------------------------- Discovery Stars
/**
 * Fills in what an exhibit's record should have. Old saves get their stars from
 * the stages they had already finished, and their next crate from the day they passed.
 */
export function fillRecord(d: DiscoveryRecord, id: string): DiscoveryRecord {
  const st = d.stages ?? {};
  const explored = st.explore, quizzed = d.passed;
  const tested = exhibitFor(id) ? st.experiment : explored && quizzed ? quizzed : undefined;
  if (explored || quizzed || tested) {
    const s = (d.stars ??= {});
    if (explored) s.explored ??= explored;
    if (tested) s.tested ??= tested;
    if (quizzed) s.quizzed ??= quizzed;
  }
  if (d.passed && !d.nextReview) { d.nextReview = reviewDay(d); d.reviewStep = 2; }
  return d;
}
export const starCount = (d: DiscoveryRecord | undefined): number => STARS.filter((s) => d?.stars?.[s.id]).length;

export function starTotal(c: Child): { have: number; of: number } {
  const packs = packsFor(c), p = progressFor(c.key);
  let have = 0;
  for (const x of packs) { const d = p.discovery?.[x.id]; if (d) have += starCount(fillRecord(d, x.id)); }
  return { have, of: packs.length * STARS.length };
}

// ---------------------------------------------------------------- ranks
export const RANKS = [
  { name: 'Junior Explorer', at: 0 },
  { name: 'Explorer', at: 9 },
  { name: 'Senior Explorer', at: 24 },
  { name: 'Head Explorer', at: 45 },
  /** Every star in the museum. */
  { name: 'Curator', at: Infinity },
];
export function rankFor(have: number, of: number): number {
  if (of >= RANKS[3].at && have >= of) return 4;
  return have >= RANKS[3].at ? 3 : have >= RANKS[2].at ? 2 : have >= RANKS[1].at ? 1 : 0;
}
/** The child's rank. Once reached it is theirs, even when new exhibits open. */
export function rankOf(c: Child): number {
  const t = starTotal(c);
  return Math.max(rankFor(t.have, t.of), progressFor(c.key).museum?.rank ?? 0);
}
/** Stars still to go to the next rank (none for a Curator). */
export function toNext(c: Child): { name: string; left: number; done: number } | null {
  const t = starTotal(c), r = rankOf(c);
  if (r >= 4) return null;
  const at = Math.min(RANKS[r + 1].at, t.of), from = RANKS[r].at;
  return { name: RANKS[r + 1].name, left: Math.max(0, at - t.have), done: Math.max(0, Math.min(1, (t.have - from) / Math.max(1, at - from))) };
}
export type { MuseumRecord };
