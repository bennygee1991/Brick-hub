/** The Big Launch's questions: one for each planet, with three rings to choose from. */
import { shuffle, skillById, type Question, type Rng, type Visual } from '../../questions';
import type { Track } from '../../worlds/world';
import { PLANETS, type Planet } from '../planets';

export interface Ring { text: string; visual?: Visual; right: boolean }
export interface Gate { planet: Planet; q: Question; rings: Ring[] }

/** Sums that can be done in the head while flying (never a long column sum), by planet. */
const IN_FLIGHT: Record<string, string[]> = {
  number: ['nr-count', 'nr-frame', 'nr-fingers', 'nr-match', 'n3-partition', 'y3-moreless', 'n3-compare'],
  add: ['nr-combine', 'nr-onemore', 'n3-estimate', 'y3-add'],
  sub: ['nr-takeaway', 'nr-oneless', 'y3-sub'],
  pattern: ['nr-pattern', 'y3-count', 'y3-t348', 'n3-scale'],
  fraction: ['nr-share', 'nr-double', 'n3-tenths', 'y3-fraceq'],
  measure: ['nr-teens', 'nr-to20', 'n3-mental', 'y3-moreless'],
  bonds: ['nr-lost', 'n3-bonds100', 'n3-scale'],
  stories: ['nr-story', 'nr-combine', 'y3-word', 'r-steps2'],
};
/** What a planet can ask on the way past: only ever its own skills. */
export const flightSkills = (p: Planet, track: Track): string[] => (p[track]?.skills ?? []).filter((id) => IN_FLIGHT[p.id].includes(id));

function ringsFor(q: Question, r: Rng): Ring[] | null {
  const all = q.choices?.length ? q.choices : [q.answer], n = Number(q.answer);
  const ring = (c: string): Ring => ({ text: c, visual: q.choiceVisuals?.[q.choices!.indexOf(c)], right: c === q.answer });
  const wrong = shuffle(r, all.filter((c) => c !== q.answer)).slice(0, 2);
  if (wrong.length < 2) {
    // A typed answer gets two near numbers beside it
    if (!Number.isInteger(n) || q.choiceVisuals) return null;
    const step = n >= 100 && n % 100 === 0 ? 100 : n >= 20 && n % 10 === 0 ? 10 : 1;
    for (const d of shuffle(r, [-2, -1, 1, 2, 3, 4])) { const v = String(n + d * step); if (+v > 0 && wrong.length < 2 && !wrong.includes(v)) wrong.push(v); }
  }
  return wrong.length < 2 ? null : shuffle(r, [q.answer, ...wrong]).map(ring);
}

export function makeGate(r: Rng, planet: Planet, track: Track): Gate {
  const skills = flightSkills(planet, track);
  for (let i = 0; i < 60; i++) {
    const q = skillById(skills[Math.floor(r() * skills.length)])!.gen(r), rings = ringsFor(q, r);
    if (rings) return { planet, q, rings };
  }
  throw new Error(`No question for the rings at ${planet.id}`);
}

/** The way through the planets: in order the first time, a new route each time after. */
export const route = (r: Rng, again: boolean): Planet[] => (again ? shuffle(r, [...PLANETS]) : [...PLANETS]);
