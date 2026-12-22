/**
 * Thirty little treasures buried in the hill, five on each floor. Each hill
 * hides them in its own places, worked out from its seed.
 */
import { DIGGABLE, FLOORS, H, idx, inside, rng, W, type Cell } from './world';

export interface Treasure { id: string; name: string; floor: number; pic: string }
const g = (d: string, c: string, more = '') => `<path d="${d}" fill="${c}"${more}/>`;
const line = (d: string, c: string, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const T = (floor: number, id: string, name: string, art: string): Treasure => ({ id, name, floor, pic: `<svg class="icon" viewBox="0 0 64 64" aria-hidden="true">${art}</svg>` });

export const TREASURES: Treasure[] = [
  T(0, 'button', 'a shiny button', dot(32, 32, 24, '#E5484D') + dot(32, 32, 17, '#F2729B') + [[26, 26], [38, 26], [26, 38], [38, 38]].map(([x, y]) => dot(x, y, 3.5, '#5B3FA8')).join('')),
  T(0, 'marble', 'a toy marble', dot(32, 32, 23, '#7DD3FC') + line('M18 40q8-24 26-20', '#3BA7E8', 7) + line('M24 46q12-14 22-16', '#7BC74D', 5) + dot(24, 21, 5, '#FFFFFF')),
  T(0, 'key', 'a lost key', dot(20, 22, 14, '#F5A524') + dot(20, 22, 6, '#FFF8EC') + line('M29 31l24 24M44 46l7-7M37 39l6-6', '#F5A524', 7)),
  T(0, 'acorn', 'an acorn cup', g('M12 28q20 40 40 0z', '#D9A066') + g('M8 30q4-20 24-20t24 20q-24 8-48 0z', '#A86B3C') + line('M32 10V4', '#A86B3C', 5)),
  T(0, 'shell', 'a snail shell', dot(32, 34, 22, '#FFC2A1') + line('M32 34q6-6 10 1t-6 13-20-3 0-25 30 0', '#D9774B', 4)),
  T(1, 'heart', 'a crystal heart', g('M32 56L8 30a14 14 0 0 1 24-16 14 14 0 0 1 24 16z', '#F2729B') + g('M32 56L20 28l12-14 12 14z', '#FFC2A1') + line('M8 30h48', '#FFFFFF', 2)),
  T(1, 'bell', 'a tiny bell', g('M12 46q6-6 6-20a14 14 0 0 1 28 0q0 14 6 20z', '#FFD84D') + dot(32, 50, 6, '#F5A524') + dot(32, 9, 5, '#F5A524') + line('M24 24q1-6 6-7', '#FFF8EC', 4)),
  T(1, 'echo', 'an echo stone', g('M10 44q0-22 20-26t26 16-10 20-36-10z', '#94A3B8') + line('M24 38a8 8 0 0 1 14-6M19 42a15 15 0 0 1 25-13', '#CBD5E1', 3.5)),
  T(1, 'star', 'a star pebble', g('M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z', '#C9A7FF') + dot(27, 32, 2.5, '#5B3FA8') + dot(38, 32, 2.5, '#5B3FA8')),
  T(1, 'bead', 'a purple bead', dot(32, 32, 22, '#8B5CF6') + dot(32, 32, 8, '#5B3FA8') + line('M17 26q4-9 12-10', '#C9A7FF', 5)),
  T(2, 'bottle', 'a bottle with a picture inside', g('M26 4h12v14q12 6 12 18v18q0 6-6 6H20q-6 0-6-6V36q0-12 12-18z', '#9EE6C9') + `<rect x="21" y="34" width="22" height="18" rx="3" fill="#FFF8EC"/>` + dot(29, 41, 3.5, '#FFD84D') + line('M23 49l7-5 5 4 5-5', '#5DB143', 3) + `<rect x="25" y="2" width="14" height="8" rx="3" fill="#A86B3C"/>`),
  T(2, 'wishing', 'a wishing shell', g('M32 58L8 28q2-18 24-20 22 2 24 20z', '#FFC2A1') + line('M32 56V12M32 56L18 16M32 56L46 16M32 56L9 28M32 56L55 28', '#F2729B', 3)),
  T(2, 'pearl', 'a glow pearl', dot(32, 32, 26, '#FFF1A8') + dot(32, 32, 18, '#FFF8EC') + dot(26, 26, 5, '#FFFFFF') + line('M22 40q9 8 19 1', '#BFE6FF', 4)),
  T(2, 'oar', 'a little oar', line('M12 52L40 24', '#D9A066', 7) + g('M36 28q-2-16 14-22 12 0 10 8-8 16-24 14z', '#E5484D')),
  T(2, 'whistle', 'a frog whistle', dot(28, 36, 20, '#7BC74D') + `<rect x="36" y="28" width="24" height="13" rx="4" fill="#5DB143"/>` + dot(20, 18, 7, '#7BC74D') + dot(35, 18, 7, '#7BC74D') + dot(20, 17, 3, '#23324A') + dot(35, 17, 3, '#23324A') + line('M18 38q9 8 18 0', '#23324A', 3)),
  T(3, 'spore', 'a spotty spore', dot(32, 32, 23, '#F2729B') + dot(24, 24, 5, '#FFF8EC') + dot(42, 27, 6, '#FFF8EC') + dot(28, 43, 6, '#FFF8EC') + dot(44, 43, 3.5, '#FFF8EC')),
  T(3, 'hatpin', 'a mushroom hat pin', line('M32 26l-10 32', '#94A3B8', 4) + g('M10 28a24 20 0 0 1 44 0q-22 8-44 0z', '#F5A524') + dot(26, 18, 4, '#FFF8EC') + dot(40, 20, 4.5, '#FFF8EC')),
  T(3, 'seed', 'a bouncy seed', `<ellipse cx="32" cy="26" rx="13" ry="18" fill="#86CC63"/>` + line('M26 18q2-6 6-7', '#FFF8EC', 4) + line('M18 48q14 8 28 0M22 56q10 5 20 0', '#F5A524', 4)),
  T(3, 'umbrella', 'a tiny umbrella', g('M6 32a26 24 0 0 1 52 0q-6-5-13 0-6-5-13 0-7-5-13 0-7-5-13 0z', '#3BA7E8') + line('M32 30v22q0 6 6 6t6-6', '#A86B3C', 4) + line('M32 8V4', '#A86B3C', 4)),
  T(3, 'puffball', 'a giggle puffball', dot(32, 34, 21, '#FFF8EC') + line('M22 32l4-4 4 4M35 32l4-4 4 4', '#23324A', 3) + g('M24 39h17q-2 9-8.5 9T24 39z', '#E5484D') + dot(12, 14, 3, '#FFC2A1') + dot(52, 12, 4, '#FFC2A1')),
  T(4, 'warmstone', 'a warm pebble', g('M8 42q2-24 26-24t22 22-24 16T8 42z', '#D9774B') + line('M20 40l6-7 5 6 8-9', '#FFD84D', 4) + line('M22 12q-4-4 0-8M34 10q-4-4 0-8', '#FFC2A1', 4)),
  T(4, 'steam', 'a steam whistle', `<rect x="24" y="26" width="16" height="34" rx="5" fill="#F5A524"/><rect x="20" y="20" width="24" height="9" rx="4" fill="#D9774B"/>` + line('M32 18V12M22 14l-6-6M42 14l6-6', '#CBD5E1', 5) + line('M40 46h12', '#D9774B', 5)),
  T(4, 'duck', 'a rubber duck', g('M6 36q4 22 28 22t24-22q-10 4-20 0t-14 0-18 0z', '#FFD84D') + dot(24, 22, 15, '#FFD84D') + g('M10 22q-8 0-8 5 8 4 12 1z', '#F5A524') + dot(20, 18, 3, '#23324A') + line('M34 46q8 4 14-3', '#F5A524', 4)),
  T(4, 'sock', 'a cosy sock', g('M20 6h20v28l12 10q4 6-1 11t-12 3L20 42z', '#8B5CF6') + `<rect x="18" y="4" width="24" height="10" rx="4" fill="#C9A7FF"/>` + line('M20 24h20M21 34h18', '#FFF1A8', 4)),
  T(4, 'lid', 'a kettle lid', g('M6 44a26 22 0 0 1 52 0z', '#94A3B8') + `<rect x="4" y="42" width="56" height="8" rx="4" fill="#66768D"/>` + dot(32, 18, 7, '#E5484D') + line('M16 36q4-9 12-11', '#CBD5E1', 4)),
  T(5, 'song', 'the shell with Lumen\'s old song', g('M10 50q-2-34 30-40 16 8 12 28-10 22-42 12z', '#FFF1A8') + line('M18 46q2-20 22-26M26 48q6-14 20-18', '#F5A524', 4) + line('M48 58V44l8-3v13', '#8B5CF6', 3) + dot(46, 58, 3, '#8B5CF6') + dot(54, 55, 3, '#8B5CF6')),
  T(5, 'leaf', 'a golden leaf', g('M10 54Q4 14 54 8q4 46-34 42z', '#FFD84D') + line('M10 56Q26 34 46 16M26 40V26M34 32h14', '#F5A524', 3.5)),
  T(5, 'map', 'a piece of an old map', g('M8 14l14-5 18 6 16-6v40l-16 6-18-6-14 5z', '#FFF1A8') + line('M22 9v40M40 15v40', '#D9A066', 2.5) + line('M14 40q8-14 16-8t16-10', '#3BA7E8', 3.5) + line('M44 38l7 7M51 38l-7 7', '#E5484D', 4)),
  T(5, 'oldhat', 'a very old Pebbling hat', g('M8 48Q30 34 34 8q14 18 22 40z', '#3B5BDB') + `<rect x="4" y="44" width="56" height="12" rx="6" fill="#7DD3FC"/>` + dot(34, 9, 7, '#FFD84D') + `<rect x="24" y="28" width="12" height="11" rx="2" fill="#F2729B" transform="rotate(12 30 33)"/>`),
  T(5, 'first', 'the very first pebble', g('M8 40q0-24 24-24t24 24-24 16T8 40z', '#B9AE9A') + dot(24, 36, 3, '#23324A') + dot(40, 36, 3, '#23324A') + line('M26 44q6 5 12 0', '#23324A', 3) + line('M32 10V3M14 14L9 9M50 14l5-5', '#FFD84D', 4)),
];
const BY_ID = new Map(TREASURES.map((t) => [t.id, t]));
export const treasure = (id: string) => BY_ID.get(id)!;

/** Hides every treasure that hasn't been found, never in a place already dug. The same hill always hides them the same way. */
export function hideTreasures(seed: number, grid: Cell[], found: string[] = []): Map<number, string> {
  const r = rng(seed ^ 0x7ea5), at = new Map<number, string>();
  for (const t of TREASURES) {
    const { top, bottom } = FLOORS[t.floor];
    for (let tries = 0; tries < 400; tries++) {
      const x = 2 + Math.floor(r() * (W - 4)), y = Math.max(4, top + 1) + Math.floor(r() * (bottom - Math.max(4, top + 1) + 1)), i = idx(x, y);
      if (!inside(x, y) || y >= H || !DIGGABLE.has(grid[i]) || at.has(i)) continue;
      if (!found.includes(t.id)) at.set(i, t.id);
      break;
    }
  }
  return at;
}
