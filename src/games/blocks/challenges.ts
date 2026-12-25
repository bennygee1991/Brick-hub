/**
 * Block Builder's build challenges: little picture jobs that give the
 * sandbox something to aim for. Pure checks on the world and the save, so
 * they can be tested without Three.js. Nothing is ever lost: a challenge
 * stays done, even in a new world.
 */
import { PAL } from '../../core/palette';
import { B, H, idx, W, type World } from './world';

export interface ChallengeSave { /** Gems ever found. */ gemsFound: number; booms?: number; challenges?: string[] }
export interface Challenge { id: string; text: string; icon: string; done(w: World, s: ChallengeSave): boolean }

const S = (b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="icon">${b}</svg>`;
const brick = (x: number, y: number, c: string, w = 14, h = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="rgba(0,0,0,.15)" stroke-width="1.5"/>`;

/** Placed by the child (not the hillside's own blocks). */
const mine = (w: World, x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && w.placed[idx(x, y)] === 1 && w.cells[idx(x, y)] !== B.Air;
const kindAt = (w: World, x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < H ? w.cells[idx(x, y)] : B.Air);
function countMine(w: World, k: number): number {
  let n = 0;
  for (let i = 0; i < w.cells.length; i++) if (w.placed[i] && w.cells[i] === k) n++;
  return n;
}
const BRICKS: number[] = [B.Red, B.Yellow, B.Blue, B.Green];

export const CHALLENGES: Challenge[] = [
  { id: 'tower', text: 'Build a tower 8 blocks tall', icon: S([0, 1, 2, 3, 4].map((i) => brick(25, 50 - i * 10, [PAL.red, PAL.yellow, PAL.blue, PAL.green, PAL.red][i])).join('') + `<path d="M32 2v6" stroke="${PAL.ink}" stroke-width="2"/><path d="M33 2h10l-3 3 3 3H33z" fill="${PAL.pink}"/>`),
    done: (w) => { for (let x = 0; x < W; x++) { let run = 0; for (let y = 1; y < H; y++) { run = mine(w, x, y) ? run + 1 : 0; if (run >= 8) return true; } } return false; } },
  { id: 'bridge', text: 'Build a bridge over the pond', icon: S(`<rect x="0" y="40" width="64" height="24" fill="${PAL.sky}"/><path d="M0 46q8-4 16 0t16 0 16 0 16 0" stroke="${PAL.glass}" stroke-width="3" fill="none"/>` + [0, 1, 2, 3].map((i) => brick(4 + i * 14, 28, PAL.oak)).join('') + `<rect x="6" y="38" width="6" height="14" fill="${PAL.wood}"/><rect x="52" y="38" width="6" height="14" fill="${PAL.wood}"/>`),
    done: (w) => { for (let y = 1; y < H; y++) { let run = 0; for (let x = 0; x < W; x++) { run = mine(w, x, y) && kindAt(w, x, y - 1) === B.Water ? run + 1 : 0; if (run >= 4) return true; } } return false; } },
  { id: 'rainbow', text: 'Put red, yellow, blue and green bricks in a row', icon: S(BRICKS.map((_, i) => brick(2 + i * 15, 27, [PAL.red, PAL.yellow, PAL.blue, PAL.green][i], 14, 12)).join('')),
    done: (w) => { for (let y = 1; y < H; y++) for (let x = 0; x + 3 < W; x++) { const got = new Set([0, 1, 2, 3].map((d) => (mine(w, x + d, y) ? kindAt(w, x + d, y) : -1))); if (BRICKS.every((k) => got.has(k))) return true; } return false; } },
  { id: 'window', text: 'Build a glass window, 2 by 2', icon: S(`<rect x="12" y="12" width="40" height="40" rx="5" fill="${PAL.glass}" stroke="${PAL.wood}" stroke-width="5"/><path d="M32 12v40M12 32h40" stroke="${PAL.wood}" stroke-width="4"/><path d="M18 22l8-5M38 22l8-5" stroke="${PAL.white}" stroke-width="3" stroke-linecap="round"/>`),
    done: (w) => { for (let y = 1; y + 1 < H; y++) for (let x = 0; x + 1 < W; x++) if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => mine(w, x + dx, y + dy) && kindAt(w, x + dx, y + dy) === B.Glass)) return true; return false; } },
  { id: 'lamps', text: 'Light up the night with 3 lamps', icon: S(`<rect width="64" height="64" rx="10" fill="${PAL.night}"/><circle cx="48" cy="14" r="6" fill="${PAL.ivory}"/>` + [0, 1, 2].map((i) => `<rect x="${6 + i * 19}" y="34" width="14" height="14" rx="3" fill="${PAL.butter}"/><circle cx="${13 + i * 19}" cy="41" r="10" fill="${PAL.butter}" opacity=".35"/>`).join('')),
    done: (w) => countMine(w, B.Lamp) >= 3 },
  { id: 'garden', text: 'Plant a garden of 5 flowers', icon: S(`<rect x="0" y="48" width="64" height="16" fill="${PAL.grass}"/>` + [0, 1, 2].map((i) => `<rect x="${13 + i * 18}" y="30" width="3" height="20" fill="${PAL.leaf}"/><circle cx="${14.5 + i * 18}" cy="26" r="7" fill="${[PAL.pink, PAL.yellow, PAL.lilac][i]}"/><circle cx="${14.5 + i * 18}" cy="26" r="3" fill="${PAL.white}"/>`).join('')),
    done: (w) => countMine(w, B.Flower) >= 5 },
  { id: 'gems', text: 'Find 5 gems in the stone', icon: S(`<rect x="4" y="10" width="56" height="44" rx="8" fill="${PAL.stone}"/><path d="M22 18l10 9-10 15-10-15z" fill="${PAL.pink}"/><path d="M44 28l8 7-8 12-8-12z" fill="${PAL.pink}"/><path d="M22 18l5 9H17z" fill="${PAL.white}"/>`),
    done: (_w, s) => s.gemsFound >= 5 },
  { id: 'deep', text: 'Dig all the way down to the bouncy base', icon: S(`<rect x="4" y="4" width="56" height="44" fill="${PAL.stone}"/><rect x="4" y="4" width="56" height="8" fill="${PAL.grass}"/><rect x="26" y="4" width="12" height="46" fill="${PAL.sky}"/><rect x="4" y="48" width="56" height="12" rx="4" fill="${PAL.slate}"/><path d="M32 22v18m-6-6l6 6 6-6" stroke="${PAL.ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`),
    done: (w) => { for (let x = 0; x < W; x++) if (w.cells[idx(x, 1)] === B.Air || w.cells[idx(x, 1)] === B.Water) return true; return false; } },
  { id: 'boom', text: 'Set off a TNT boom', icon: S(`<circle cx="32" cy="34" r="22" fill="${PAL.yellow}"/><circle cx="32" cy="34" r="14" fill="${PAL.orange}"/>` + [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<rect x="${30 + Math.cos(a) * 26}" y="${32 + Math.sin(a) * 26}" width="5" height="5" rx="1" fill="${[PAL.red, PAL.blue, PAL.green][i % 3]}"/>`; }).join('')),
    done: (_w, s) => (s.booms ?? 0) >= 1 },
];

/** Challenges done just now (not done before). Marks them done in the save. */
export function checkChallenges(w: World, s: ChallengeSave): Challenge[] {
  const have = new Set(s.challenges ?? []);
  const fresh = CHALLENGES.filter((c) => !have.has(c.id) && c.done(w, s));
  if (fresh.length) s.challenges = [...have, ...fresh.map((c) => c.id)];
  return fresh;
}
