/** The five stations, the games at each, and how a round is dealt from them. */
import type { Level } from '../learning';
import * as A from './art';
import { apostrophe } from './games/apostrophe';
import { blend } from './games/blend';
import { build } from './games/build';
import { dictation } from './games/dictation';
import { firstSound } from './games/firstSound';
import { fixLabel } from './games/fixLabel';
import { homophone } from './games/homophone';
import type { GameDef, Item, Kit, Rng } from './games/kit';
import { morph } from './games/morph';
import { proofread } from './games/proofread';
import { readIt } from './games/readIt';
import { rhyme } from './games/rhyme';
import { sentence } from './games/sentence';
import { soundItem } from './games/soundItem';
import { trace } from './games/trace';

export type StationId = 'studio' | 'builder' | 'machine' | 'factory' | 'desk';
export const STATIONS: { id: StationId; name: string; icon: string; young: string; old: string }[] = [
  { id: 'studio', name: 'Sound Studio', icon: A.STUDIO, young: 'Listen to the sounds', old: 'Ways to spell a sound' },
  { id: 'builder', name: 'Letter Builder', icon: A.BUILDER, young: 'Build a word', old: 'The Spelling Show' },
  { id: 'machine', name: 'Word Machine', icon: A.MACHINE, young: 'Read a word', old: 'Prefixes and suffixes' },
  { id: 'factory', name: 'Sentence Factory', icon: A.FACTORY, young: 'Make a sentence', old: 'Words in sentences' },
  { id: 'desk', name: 'Proofreading Desk', icon: A.DESK, young: "Fix Pipkin's label", old: 'Find the mistakes' },
];

/** Ebony-Rose's Letter Builder has none: it is the Friday Spelling Show (show.ts). */
export const STATION_GAMES: Record<StationId, { young: GameDef[]; old: GameDef[] }> = {
  studio: { young: [firstSound, rhyme, blend], old: [soundItem] },
  builder: { young: [build, trace], old: [] },
  machine: { young: [readIt], old: [morph] },
  factory: { young: [sentence], old: [homophone, apostrophe, dictation] },
  desk: { young: [fixLabel], old: [proofread] },
};

export const gamesFor = (id: StationId, young: boolean, level: Level, set: number): GameDef[] =>
  STATION_GAMES[id][young ? 'young' : 'old'].filter((g) => level >= (g.minLevel ?? 1) && (!young || set >= (g.minSet ?? 0)));

/** Which game each question comes from: by weight, never one more than twice running if there is another. */
export function deal(games: GameDef[], n: number, r: Rng): GameDef[] {
  const out: GameDef[] = [];
  const used = (g: GameDef) => out.filter((x) => x === g).length;
  while (out.length < n) {
    const left = games.filter((g) => used(g) < (g.most ?? Infinity));
    if (!left.length) break;
    const fresh = left.filter((g) => !(out.at(-1) === g && out.at(-2) === g)), from = fresh.length ? fresh : left;
    // One not played yet this round is more likely, so a round has a bit of everything
    const w = from.map((g) => g.weight * (used(g) ? 1 : 3));
    let at = r() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (at -= w[i]) >= 0) i++;
    out.push(from[i]);
  }
  return out;
}

export function makeRound(k: Kit, id: StationId, n: number): Item[] {
  const order = deal(gamesFor(id, k.young, k.level(), k.set()), n, k.r);
  const made = new Map([...new Set(order)].map((g) => [g, g.make(k, order.filter((x) => x === g).length)]));
  return order.map((g) => made.get(g)!.shift()!);
}
