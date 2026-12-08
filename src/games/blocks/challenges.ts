/**
 * Block Builder's build challenges: little picture jobs that give the
 * sandbox something to aim for. Pure checks on the world and the save, so
 * they can be tested without Three.js. Nothing is ever lost: a challenge
 * stays done, even in a new world.
 */
import { B, H, idx, W, type World } from './world';

export interface ChallengeSave { gems: number; booms?: number; challenges?: string[] }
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
  { id: 'tower', text: 'Build a tower 8 blocks tall', icon: S([0, 1, 2, 3, 4].map((i) => brick(25, 50 - i * 10, ['#E8443A', '#FFD23F', '#3B8DE8', '#4CC38A', '#E8443A'][i])).join('') + '<path d="M32 2v6" stroke="#2F3B52" stroke-width="2"/><path d="M33 2h10l-3 3 3 3H33z" fill="#F2729B"/>'),
    done: (w) => { for (let x = 0; x < W; x++) { let run = 0; for (let y = 1; y < H; y++) { run = mine(w, x, y) ? run + 1 : 0; if (run >= 8) return true; } } return false; } },
  { id: 'bridge', text: 'Build a bridge over the pond', icon: S('<rect x="0" y="40" width="64" height="24" fill="#4FB6EC"/><path d="M0 46q8-4 16 0t16 0 16 0 16 0" stroke="#BFE6FF" stroke-width="3" fill="none"/>' + [0, 1, 2, 3].map((i) => brick(4 + i * 14, 28, '#E0AA6A')).join('') + '<rect x="6" y="38" width="6" height="14" fill="#9A6A3E"/><rect x="52" y="38" width="6" height="14" fill="#9A6A3E"/>'),
    done: (w) => { for (let y = 1; y < H; y++) { let run = 0; for (let x = 0; x < W; x++) { run = mine(w, x, y) && kindAt(w, x, y - 1) === B.Water ? run + 1 : 0; if (run >= 4) return true; } } return false; } },
  { id: 'rainbow', text: 'Put red, yellow, blue and green bricks in a row', icon: S(BRICKS.map((_, i) => brick(2 + i * 15, 27, ['#E8443A', '#FFD23F', '#3B8DE8', '#4CC38A'][i], 14, 12)).join('')),
    done: (w) => { for (let y = 1; y < H; y++) for (let x = 0; x + 3 < W; x++) { const got = new Set([0, 1, 2, 3].map((d) => (mine(w, x + d, y) ? kindAt(w, x + d, y) : -1))); if (BRICKS.every((k) => got.has(k))) return true; } return false; } },
  { id: 'window', text: 'Build a glass window, 2 by 2', icon: S('<rect x="12" y="12" width="40" height="40" rx="5" fill="#BFE6FF" stroke="#9A6A3E" stroke-width="5"/><path d="M32 12v40M12 32h40" stroke="#9A6A3E" stroke-width="4"/><path d="M18 22l8-5M38 22l8-5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
    done: (w) => { for (let y = 1; y + 1 < H; y++) for (let x = 0; x + 1 < W; x++) if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => mine(w, x + dx, y + dy) && kindAt(w, x + dx, y + dy) === B.Glass)) return true; return false; } },
  { id: 'lamps', text: 'Light up the night with 3 lamps', icon: S('<rect width="64" height="64" rx="10" fill="#2B2F45"/><circle cx="48" cy="14" r="6" fill="#F4F1FF"/>' + [0, 1, 2].map((i) => `<rect x="${6 + i * 19}" y="34" width="14" height="14" rx="3" fill="#FFE38A"/><circle cx="${13 + i * 19}" cy="41" r="10" fill="#FFF6C8" opacity=".35"/>`).join('')),
    done: (w) => countMine(w, B.Lamp) >= 3 },
  { id: 'garden', text: 'Plant a garden of 5 flowers', icon: S('<rect x="0" y="48" width="64" height="16" fill="#5FC44A"/>' + [0, 1, 2].map((i) => `<rect x="${13 + i * 18}" y="30" width="3" height="20" fill="#3F9A3A"/><circle cx="${14.5 + i * 18}" cy="26" r="7" fill="${['#F2729B', '#FFD23F', '#B48CF2'][i]}"/><circle cx="${14.5 + i * 18}" cy="26" r="3" fill="#fff"/>`).join('')),
    done: (w) => countMine(w, B.Flower) >= 5 },
  { id: 'gems', text: 'Find 5 gems in the stone', icon: S('<rect x="4" y="10" width="56" height="44" rx="8" fill="#A9A3BC"/><path d="M22 18l10 9-10 15-10-15z" fill="#FF6FB5"/><path d="M44 28l8 7-8 12-8-12z" fill="#FF6FB5"/><path d="M22 18l5 9H17z" fill="#FFB3DA"/>'),
    done: (_w, s) => s.gems >= 5 },
  { id: 'deep', text: 'Dig all the way down to the bouncy base', icon: S('<rect x="4" y="4" width="56" height="44" fill="#A9A3BC"/><rect x="4" y="4" width="56" height="8" fill="#5FC44A"/><rect x="26" y="4" width="12" height="46" fill="#9ED8FF"/><rect x="4" y="48" width="56" height="12" rx="4" fill="#5B5F7A"/><path d="M32 22v18m-6-6l6 6 6-6" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/>'),
    done: (w) => { for (let x = 0; x < W; x++) if (w.cells[idx(x, 1)] === B.Air || w.cells[idx(x, 1)] === B.Water) return true; return false; } },
  { id: 'boom', text: 'Set off a TNT boom', icon: S('<circle cx="32" cy="34" r="22" fill="#FFD84D"/><circle cx="32" cy="34" r="14" fill="#FF9F43"/>' + [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<rect x="${30 + Math.cos(a) * 26}" y="${32 + Math.sin(a) * 26}" width="5" height="5" rx="1" fill="${['#E8443A', '#3B8DE8', '#4CC38A'][i % 3]}"/>`; }).join('')),
    done: (_w, s) => (s.booms ?? 0) >= 1 },
];

/** Challenges done just now (not done before). Marks them done in the save. */
export function checkChallenges(w: World, s: ChallengeSave): Challenge[] {
  const have = new Set(s.challenges ?? []);
  const fresh = CHALLENGES.filter((c) => !have.has(c.id) && c.done(w, s));
  if (fresh.length) s.challenges = [...have, ...fresh.map((c) => c.id)];
  return fresh;
}

export const CHALLENGE_COINS = 5;
