/**
 * The most sensible next thing to do in Turbo Town. The town screen shows it as
 * a picture, and a Little Driver's arrow leads there. No Three.js.
 * (Driving School's first lesson goes at the front when the school opens.)
 */
import { ALL_STARS, CAR_PRICES, CHASES, CUPS, LONG_CHALLENGE, PARTS, STAR, UPGRADE_COST, chaseDone, chaseOpen, starsOn, type Wallet } from '../economy/rules';
import { TRACKS, type Layout, type TrackDef } from '../world/tracks';
import { WORLD } from '../world/worldMap';

export interface Goal {
  kind: 'race' | 'star' | 'cup' | 'upgrade' | 'car' | 'chase';
  /** The drive-in place or gate to head for. */
  pad: string;
  track?: string; layout?: Layout; cup?: string; car?: string;
  /** Short words for the screen, and the same as a sentence to hear. */
  words: string; say: string;
}

export const LAYOUTS: Layout[] = ['standard', 'short', 'long'];
/** How close to a car's price counts as nearly there. */
export const NEARLY = 0.8;
const raced = (w: Wallet, id: string) => LAYOUTS.some((l) => (w.best[`${id}:${l}`] ?? 0) > 0 || starsOn(w, id, l) > 0);
const padOf = (t: TrackDef) => (WORLD.pads.some((p) => p.id === t.id) ? t.id : 'launchpad');
const fromSquare = (t: TrackDef) => { const p = WORLD.pads.find((x) => x.id === padOf(t))!; return Math.hypot(p.x, p.z); };

export function nextGoal(w: Wallet): Goal {
  // Easy circuits first, then the nearest
  const circuits = [...TRACKS].sort((a, b) => a.difficulty - b.difficulty || fromSquare(a) - fromSquare(b));
  const race = (t: TrackDef): Goal => ({ kind: 'race', pad: padOf(t), track: t.id, layout: 'standard', words: `Race at ${t.name}`, say: `Let's race at ${t.name}!` });
  if (!circuits.some((t) => raced(w, t.id))) return race(circuits[0]);
  const tune = w.current ? w.cars[w.current]?.tune : undefined;
  if (tune && PARTS.some((p) => (UPGRADE_COST[tune[p]] ?? Infinity) <= w.coins)) return { kind: 'upgrade', pad: 'garage', words: 'Upgrade your car', say: 'You have enough coins to make your car better! Go to the Garage.' };
  if (CHASES.some((c) => chaseOpen(w, c.n) && !chaseDone(w, c.n))) return { kind: 'chase', pad: 'police', words: 'Catch the Sticky Paws', say: 'The Sticky Paws have the doughnuts! Go to the Police Station to help Chief Hattie.' };
  const cup = (id: string, name: string): Goal => ({ kind: 'cup', pad: 'cups', cup: id, words: `Win the ${name}`, say: `You're ready for the ${name}! Go to the Cups Hall.` });
  const ready = CUPS.find((c) => !w.cups?.[c.id] && c.tracks.every((t) => raced(w, t)));
  if (ready) return cup(ready.id, ready.name);
  const fresh = circuits.find((t) => !raced(w, t.id));
  if (fresh) return race(fresh);
  const dear = Object.entries(CAR_PRICES).filter(([id, price]) => !w.cars[id] && w.coins >= price * NEARLY).sort((a, b) => b[1] - a[1])[0];
  if (dear) return { kind: 'car', pad: 'showroom', car: dear[0], words: w.coins >= dear[1] ? 'Buy a new car' : 'Nearly a new car', say: w.coins >= dear[1] ? 'You have enough coins for a new car! Go to the Showroom.' : 'You nearly have enough coins for a new car! Take a look in the Showroom.' };
  for (const l of LAYOUTS) for (const t of circuits) if (starsOn(w, t.id, l) !== ALL_STARS) return { kind: 'star', pad: padOf(t), track: t.id,
    // (Starlight's third star is won on the long track, for all three)
    layout: t.id === LONG_CHALLENGE && starsOn(w, t.id, l) === (STAR.finish | STAR.podium) ? 'long' : l, words: `Stars at ${t.name}`, say: `There are more stars to win at ${t.name}!` };
  const better = CUPS.find((c) => w.cups?.[c.id] !== 'gold');
  return better ? cup(better.id, better.name) : race(circuits[0]);
}
