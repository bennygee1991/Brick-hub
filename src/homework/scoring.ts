/**
 * One place that writes an answer down, used by rounds and Play games alike:
 * today's goal, the time, tables facts, the learning level, the skill itself
 * and the train ticket.
 */
import { checkTicket, progressFor, settingsFor, today, touchProgress, type Child, type Ticket } from '../family/family';
import type { ActivityId } from './activities';
import { record } from './adaptive';
import { SUBJECT_OF, noteAnswer, type SubjectId } from './learning';
import type { Question } from './questions';

/** One more answer given at this table today (for Today's Plan). */
export function countAt(c: Child, activity: ActivityId): void {
  const d = today(c.key), by = (d.byActivity ??= {});
  by[activity] = (by[activity] ?? 0) + 1;
}

export interface Scored {
  /** A new train ticket, if this answer earned one. */
  ticket: Ticket | null;
  /** The skill has just been mastered. */
  mastered: boolean;
}

/**
 * `firstTry`: right, first time. `miss`: the question ended without a right
 * answer. (Right on a second try is neither: it counts as practice only.)
 * `subject`: which subject it is, at a table that mixes them (the arcade).
 */
export function scoreAnswer(c: Child, q: Question, o: { activity: ActivityId; firstTry: boolean; miss: boolean; secs: number; young: boolean; subject?: SubjectId }): Scored {
  const p = progressFor(c.key), day = today(c.key);
  if (o.firstTry) day.correct += 1;
  if (o.miss) day.wrong += 1;
  day.seconds += Math.min(o.secs, 45);
  countAt(c, o.activity);
  if (q.factKey) {
    const facts = (p.facts ??= {}), f = facts[q.factKey], date = new Date().toISOString().slice(0, 10);
    if (!o.firstTry) facts[q.factKey] = { miss: (f?.miss ?? 0) + 1, due: date };
    else if (f) { f.miss -= 1; if (f.miss <= 0) delete facts[q.factKey]; }
    const log = ((p.factLog ??= {})[q.factKey] ??= { r: 0, w: 0, ok: false, last: '' });
    if (o.firstTry) log.r++; else log.w++;
    log.ok = o.firstTry; log.last = date;
  }
  const subject = o.subject ?? SUBJECT_OF[o.activity];
  if (subject) noteAnswer(p, settingsFor(c.key), subject, o.firstTry);
  const mastered = q.input !== 'letters' && record(p, q, o.firstTry, o.secs, { young: o.young });
  touchProgress(c.key);
  return { ticket: checkTicket(c.key), mastered };
}
