/**
 * Adapts per skill, not per child: Ezra can be on Year 4 times tables while
 * still practising something else at Reception level.
 *
 * - Mastered: 90% right over the last 20 (at least 10 tries), and for facts a
 *   middle answer time under 5 seconds (8 for Reception and Year 1 children).
 * - Fast track: the first 6 all right and quick, so a child who already knows
 *   it never grinds through it.
 * - Struggling (under 70% over the last 10): easier skills are quietly mixed
 *   in. Nothing ever says "you went down".
 * - Mastered skills come back for review after 1, 3, 7, 14 and 30 days.
 */
import { dayKey, type Progress, type SkillState } from '../family/family';
import type { Question, Rng, Skill } from './questions';

const REVIEW_DAYS = [1, 3, 7, 14, 30];

export function skillState(p: Progress, id: string): SkillState {
  p.skills[id] ??= { recent: [], times: [], mastered: false, box: 0, due: null, seen: 0 };
  return p.skills[id];
}

const median = (xs: number[]) => { if (!xs.length) return Infinity; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const accuracy = (xs: boolean[], n: number) => { const last = xs.slice(-n); return last.length ? last.filter(Boolean).length / last.length : 0; };
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return dayKey(x); };

/** Records one answer. `right` means right first time. Returns true when the skill was just mastered. */
export function record(p: Progress, q: Pick<Question, 'skill' | 'fact'>, right: boolean, seconds: number, opts: { young?: boolean; now?: Date } = {}): boolean {
  const s = skillState(p, q.skill);
  const now = opts.now ?? new Date();
  s.recent = [...s.recent, right].slice(-20);
  s.times = [...s.times, Math.min(60, seconds)].slice(-20);
  s.seen += 1;
  const limit = opts.young ? 8 : 5;
  const quick = !q.fact || median(s.times) < limit;
  if (s.mastered) {
    if (s.due && s.due <= dayKey(now)) {
      // A review: right moves it to a longer gap, wrong brings it back soon
      s.box = right ? Math.min(REVIEW_DAYS.length - 1, s.box + 1) : 0;
      s.due = addDays(now, REVIEW_DAYS[s.box]);
    }
    if (s.recent.length >= 10 && accuracy(s.recent, 10) < 0.7) { s.mastered = false; s.box = 0; s.due = null; }
    return false;
  }
  const fastTrack = s.seen <= 6 && s.recent.length === 6 && s.recent.every(Boolean) && median(s.times) < (opts.young ? 6 : 4);
  const steady = s.recent.length >= 10 && accuracy(s.recent, 20) >= 0.9 && quick;
  if (fastTrack || steady) {
    s.mastered = true;
    s.box = 0;
    s.due = addDays(now, REVIEW_DAYS[0]);
    return true;
  }
  return false;
}

export const struggling = (p: Progress, id: string) => { const s = p.skills[id]; return !!s && s.recent.length >= 5 && accuracy(s.recent, 10) < 0.7; };
export const mastered = (p: Progress, id: string) => !!p.skills[id]?.mastered;

/** The skills being learned now: the first three not yet mastered, in order. */
export function frontier(p: Progress, skills: Skill[], maxStage = 99): Skill[] {
  return skills.filter((s) => s.stage <= maxStage && !mastered(p, s.id)).slice(0, 3);
}

/** Number Rocket stage reached (the stage of the first skill not yet mastered). */
export function currentStage(p: Progress, skills: Skill[], maxStage = 8): number {
  const f = frontier(p, skills, maxStage)[0];
  return f ? f.stage : maxStage;
}

/** Picks the skill for the next question. */
export function pickSkill(p: Progress, skills: Skill[], r: Rng, opts: { maxStage?: number; now?: Date } = {}): Skill {
  const allowed = skills.filter((s) => s.stage <= (opts.maxStage ?? 99));
  const pool = allowed.length ? allowed : skills;
  const today = dayKey(opts.now ?? new Date());
  const due = pool.filter((s) => p.skills[s.id]?.mastered && p.skills[s.id].due && p.skills[s.id].due! <= today);
  const done = pool.filter((s) => mastered(p, s.id));
  const front = frontier(p, pool);
  if (!front.length) return (due.length ? due : pool)[Math.floor(r() * (due.length || pool.length))];
  if (due.length && r() < 0.25) return due[Math.floor(r() * due.length)];
  const lead = front[0];
  // Struggling: mix in something easier (already mastered, or from before)
  if (struggling(p, lead.id) && r() < 0.4) {
    const easier = done.length ? done : pool.slice(0, Math.max(1, pool.indexOf(lead)));
    if (easier.length) return easier[Math.floor(r() * easier.length)];
  }
  // Mostly the first skill on the frontier, sometimes the next ones
  const w = r();
  return w < 0.6 ? front[0] : w < 0.85 ? (front[1] ?? front[0]) : (front[2] ?? front[0]);
}
