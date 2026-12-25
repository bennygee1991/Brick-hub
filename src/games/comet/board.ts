/**
 * The job board at Courier HQ: four fresh deliveries every day, alongside
 * Gran Galaxy's story jobs. The same day always gives the same board, so
 * a board survives a reload. Each board job pays its stars once that day.
 */
import type { JobDef, ParcelKind, PlanetId } from './jobs';
import { PLANET_NAMES } from './jobs';

export type BoardTag = 'standard' | 'rush' | 'fragile';

export interface BoardJob extends JobDef {
  board: true;
  tag: BoardTag;
  /** Cargo bay size needed (1 or 2 boxes). */
  size: 1 | 2;
  /** Name of the cargo, e.g. "Moon honey". */
  cargo: string;
}

interface Cargo { kind: ParcelKind; name: string; size: 1 | 2; fragile?: boolean }
const CARGO: Cargo[] = [
  { kind: 'honey', name: 'Moon honey', size: 1, fragile: true },
  { kind: 'cake', name: 'A party cake', size: 1, fragile: true },
  { kind: 'telescope', name: 'A telescope', size: 2, fragile: true },
  { kind: 'letter', name: 'A bag of post', size: 1 },
  { kind: 'acorns', name: 'Golden acorns', size: 1 },
  { kind: 'seedling', name: 'A sea flower', size: 1, fragile: true },
  { kind: 'bell', name: 'A shiny bell', size: 1 },
  { kind: 'spoon', name: 'Spoons for a picnic', size: 1 },
  { kind: 'acorns', name: 'Seeds for planting', size: 2 },
  { kind: 'letter', name: 'Picture cards', size: 1 },
];

const THANKS: Record<PlanetId, string[]> = {
  jellybean: ['Lovely! Courier HQ says thank you, Captain.', 'Right on time. Gran Galaxy is proud of you!'],
  hootle: ['Hoo hoo! Thank you, Captain.', 'The owls are hooting with joy!'],
  fizz: ['Splash! Thank you, Captain.', 'The whales sing you a thank-you song!'],
};

/** Today's date as the board's day key (local time). */
export function boardDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function seeded(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  let seed = (h >>> 0) % 2147483646 + 1;
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

export interface BoardPlace { id: PlanetId; x: number; z: number }

/**
 * Four jobs for a day. `places` gives where each landing ring is, so the
 * times for stars fit the real flying distance (from HQ to the pick-up,
 * then on to the drop).
 */
export function boardJobs(day: string, places: BoardPlace[], cruise = 26): BoardJob[] {
  const R = seeded('board-' + day);
  const at = (id: PlanetId) => places.find((p) => p.id === id)!;
  const ids = places.map((p) => p.id);
  const used = new Set<string>();
  const out: BoardJob[] = [];
  let big = false;
  for (let i = 0; out.length < 4 && i < 60; i++) {
    const from = ids[Math.floor(R() * ids.length)];
    const others = ids.filter((x) => x !== from);
    const to = others[Math.floor(R() * others.length)];
    const c = CARGO[Math.floor(R() * CARGO.length)];
    const key = `${c.name}>${to}`;
    if (used.has(key) || (c.size === 2 && big)) continue;
    used.add(key);
    if (c.size === 2) big = true;
    const roll = R();
    const tag: BoardTag = c.fragile && roll < 0.5 ? 'fragile' : roll > 0.82 && !out.some((o) => o.tag === 'rush') ? 'rush' : 'standard';
    const hq = at('jellybean'), a = at(from), b = at(to);
    const dist = Math.hypot(a.x - hq.x, a.z - hq.z) + Math.hypot(b.x - a.x, b.z - a.z);
    const fly = dist / cruise;
    // Same allowance as Gran Galaxy's jobs (the first cake job: about 40 s for 3 stars)
    const base = fly * 3 + 14;
    const k = tag === 'rush' ? 0.8 : 1;
    const par: [number, number] = [Math.round(base * k), Math.round(base * k * 1.75)];
    const thanks = THANKS[to][Math.floor(R() * 2)];
    out.push({
      id: `board-${day}-${out.length}`, n: 0, chapter: 0, kind: 'deliver', board: true, tag, size: c.size, cargo: c.name,
      title: `${c.name} for ${PLANET_NAMES[to]}`, from, to, parcel: c.kind, par, thanks,
      brief: tag === 'rush' ? `A rush job! ${c.name}, from ${PLANET_NAMES[from]} to ${PLANET_NAMES[to]}. Quick as you can!`
        : tag === 'fragile' ? `Careful! ${c.name} is fragile. Take it from ${PLANET_NAMES[from]} to ${PLANET_NAMES[to]}, and don't bump the rocks.`
          : `${c.name}, please, from ${PLANET_NAMES[from]} to ${PLANET_NAMES[to]}.`,
    });
  }
  return out;
}

/**
 * Stars for a finished board job. A rush job adds one star for beating
 * its time; each bump knocks a star off fragile cargo. Never below 1.
 */
export function boardStars(job: BoardJob, seconds: number, bumps: number, little = false): number {
  if (little) return 3;
  let s = seconds <= job.par[0] ? 3 : seconds <= job.par[1] ? 2 : 1;
  if (job.tag === 'rush' && seconds <= job.par[0]) s += 1;
  if (job.tag === 'fragile') s -= Math.min(2, bumps);
  return Math.max(1, s);
}
