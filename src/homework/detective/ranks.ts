/** Detective ranks, and the gadget each one brings. */
import { layeredSvg } from '../spell/sprites';
import { INK, svg } from './art';

export interface Rank { name: string; at: number; colour: string; gadget: string; say: string }
export const RANKS: Rank[] = [
  { name: 'Junior Detective', at: 0, colour: '#F5A524', gadget: 'magnifier', say: 'This is your magnifier. It makes clues big!' },
  { name: 'Clue Finder', at: 3, colour: '#2EC4B6', gadget: 'torch', say: 'You have a torch! It finds words in a cosy cupboard.' },
  { name: 'Sharp Eye', at: 9, colour: '#7DD3FC', gadget: 'prints', say: 'You have a fingerprint kit! It helps you match clues.' },
  { name: 'Super Sleuth', at: 18, colour: '#8B5CF6', gadget: 'wheel', say: 'You have a code wheel! It cracks secret codes.' },
  { name: 'Master Detective', at: 27, colour: '#F2729B', gadget: 'walkie', say: 'You have a walkie-talkie! Clover can call you with clues.' },
  { name: 'Chief of Puzzle Lane', at: 42, colour: '#FFD84D', gadget: 'disguises', say: 'You are the Chief! Here is a box of silly hats for Dot.' },
];
export const rankAt = (cases: number): number => RANKS.reduce((n, r, i) => (cases >= r.at ? i : n), 0);
export const gadgetsAt = (cases: number): string[] => RANKS.slice(0, rankAt(cases) + 1).map((r) => r.gadget);

const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
/** A wooden badge with a coloured middle, and one more star for each rank. */
export function badge(i: number): string {
  const n = i + 1, star = (x: number, y: number, r: number) => `<path d="M${Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, q = k % 2 ? r * 0.46 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L')}z" fill="#FFF8EC" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const at = [[[32, 30, 11]], [[25, 30, 8], [39, 30, 8]], [[32, 23, 7], [24, 36, 7], [40, 36, 7]], [[25, 23, 6], [39, 23, 6], [25, 37, 6], [39, 37, 6]], [[32, 30, 6], [22, 23, 5], [42, 23, 5], [22, 38, 5], [42, 38, 5]], [[32, 30, 10], [32, 15, 3.6], [19, 25, 3.6], [45, 25, 3.6], [23, 41, 3.6], [41, 41, 3.6]]][n - 1];
  return layeredSvg(svg(`<path d="M20 44l-5 16 9-4 5 6 3-14 3 14 5-6 9 4-5-16z" fill="#F2729B" ${O}/><circle cx="32" cy="30" r="25" fill="#D9A066" ${O}/><circle cx="32" cy="30" r="19" fill="${RANKS[i].colour}" ${O}/>${at.map(([x, y, r]) => star(x, y, r)).join('')}`), 'dt_bits', `bit_badge_${i}`, 32, 32, 0.3);
}
export const GADGETS: Record<string, string> = {
  magnifier: svg(`<path d="M40 40l16 16" stroke="#A86B3C" stroke-width="8" stroke-linecap="round"/><circle cx="27" cy="27" r="17" fill="#BFE6FF" stroke="#CBD5E1" stroke-width="6"/><circle cx="27" cy="27" r="20.5" fill="none" ${O}/>`),
  torch: svg(`<path d="M36 28L60 8v44z" fill="#FFF1A8" opacity=".8"/><rect x="6" y="24" width="26" height="14" rx="4" fill="#E5484D" ${O}/><path d="M32 22l8-4v26l-8-4z" fill="#FFD84D" ${O}/><circle cx="20" cy="31" r="3" fill="#FFF8EC"/>`),
  prints: svg(`<rect x="8" y="14" width="48" height="40" rx="6" fill="#2EC4B6" ${O}/><path d="M24 14V8h16v6" fill="none" ${O}/><circle cx="32" cy="34" r="13" fill="#FFF8EC" ${O}/><path d="M26 38q-2-10 6-10t6 10M29 40q-1-8 3-8t3 8M32 36v5" fill="none" stroke="#2EC4B6" stroke-width="2.4" stroke-linecap="round"/>`),
  wheel: svg(`<circle cx="32" cy="32" r="26" fill="#2EC4B6" ${O}/><path d="M32 6v52M6 32h52M14 14l36 36M50 14L14 50" stroke="${INK}" stroke-width="2"/><circle cx="32" cy="32" r="11" fill="#FFD84D" ${O}/><path d="M32 2l5 8H27z" fill="#E5484D" ${O}/>`),
  walkie: svg(`<path d="M42 18V4" ${O}/><rect x="16" y="16" width="32" height="44" rx="7" fill="#FFD84D" ${O}/><path d="M23 26h18M23 32h18M23 38h18" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="26" cy="50" r="4" fill="#5DB143" ${O}/><circle cx="39" cy="50" r="4" fill="#E5484D" ${O}/>`),
  disguises: svg(`<path d="M8 28h48v28H8z" fill="#8B5CF6" ${O}/><path d="M6 20h52v10H6z" fill="#C9A7FF" ${O}/><path d="M22 20q-2-14 10-14t10 14z" fill="#FFD84D" ${O}/><path d="M16 20h32" ${O}/><path d="M22 44h20" stroke="#FFF8EC" stroke-width="4" stroke-linecap="round"/>`),
};
