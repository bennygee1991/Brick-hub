/**
 * Toy coins and notes, one spec for every money question. Each has the real UK
 * value, shape, colour and relative size, so the children know it in a shop, but
 * a big painted value and a simple emblem of our own: no portraits, no real designs.
 */
import { PAL } from '../../core/palette';

export interface Money { p: number; name: string; /** Width compared with the £2 coin. */ size: number; sides: 0 | 7 | 12; colour: string; rim: string; centre?: string; note?: true; emblem: 'acorn' | 'bell' | 'star' }
export const COINS: Money[] = [
  { p: 1, name: '1p', size: 0.71, sides: 0, colour: PAL.brick, rim: PAL.oak, emblem: 'acorn' },
  { p: 2, name: '2p', size: 0.91, sides: 0, colour: PAL.brick, rim: PAL.oak, emblem: 'bell' },
  { p: 5, name: '5p', size: 0.63, sides: 0, colour: PAL.silver, rim: PAL.steel, emblem: 'star' },
  { p: 10, name: '10p', size: 0.86, sides: 0, colour: PAL.silver, rim: PAL.steel, emblem: 'acorn' },
  { p: 20, name: '20p', size: 0.75, sides: 7, colour: PAL.silver, rim: PAL.steel, emblem: 'bell' },
  { p: 50, name: '50p', size: 0.96, sides: 7, colour: PAL.silver, rim: PAL.steel, emblem: 'star' },
  { p: 100, name: '£1', size: 0.82, sides: 12, colour: PAL.yellow, rim: PAL.orange, centre: PAL.silver, emblem: 'acorn' },
  { p: 200, name: '£2', size: 1, sides: 0, colour: PAL.yellow, rim: PAL.orange, centre: PAL.silver, emblem: 'bell' },
  { p: 500, name: '£5', size: 1, sides: 0, colour: PAL.teal, rim: PAL.teal, note: true, emblem: 'star' },
  { p: 1000, name: '£10', size: 1, sides: 0, colour: PAL.orange, rim: PAL.orange, note: true, emblem: 'star' },
];
export const coinOf = (p: number): Money => COINS.find((c) => c.p === p) ?? COINS[0];

const EMBLEM = {
  acorn: 'M-4 -1h8c0 5-2 7-4 8-2-1-4-3-4-8zM-5 -2c2-5 8-5 10 0z',
  bell: 'M-5 4c1-2 1-3 1-5 0-6 8-6 8 0 0 2 0 3 1 5zM-1.5 5.5h3',
  star: 'M0-6l1.8 4 4.2.4-3.2 2.8 1 4.2L0 3.2l-3.8 2.2 1-4.2L-6-1.6l4.2-.4z',
};
function outline(m: Money, r: number): string {
  if (!m.sides) return `<circle r="${r}"`;
  const pts = Array.from({ length: m.sides }, (_, i) => { const a = (i / m.sides) * Math.PI * 2 - Math.PI / 2; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; });
  // The seven sides of a 20p and a 50p are curved
  const to = m.sides === 7 ? `A${(r * 1.9).toFixed(1)} ${(r * 1.9).toFixed(1)} 0 0 1 ` : 'L';
  return `<path d="M${[...pts, pts[0]].join(to)}z" stroke-linejoin="round"`;
}
/** How wide a coin or note is drawn, when the £2 coin has radius R. */
export const moneyWidth = (p: number, R: number): number => { const m = coinOf(p); return m.note ? R * 3.4 : m.size * R * 2; };

/** One coin, its middle at (x, y). `dots` adds one dot for each penny, for a child who is still learning numerals. */
export function moneySvg(p: number, x: number, y: number, R: number, dots = false): string {
  const m = coinOf(p), ink = PAL.ink;
  if (m.note) return `<g class="it" transform="translate(${x} ${y})"><rect x="${-R * 1.7}" y="${-R * 0.9}" width="${R * 3.4}" height="${R * 1.8}" rx="${R * 0.2}" fill="${m.colour}" stroke="${ink}" stroke-width="3"/><rect x="${-R * 1.5}" y="${-R * 0.7}" width="${R * 3}" height="${R * 1.4}" rx="${R * 0.14}" fill="${PAL.cream}"/>` +
    // A little island from the map
    `<g transform="translate(${-R * 0.92} ${R * 0.12}) scale(${R / 30})"><ellipse cy="9" rx="15" ry="5" fill="${PAL.blue}"/><path d="M-11 9q11-8 22 0z" fill="${PAL.yellow}"/><path d="M0 5q2-7-1-12" fill="none" stroke="${PAL.wood}" stroke-width="2.4" stroke-linecap="round"/><path d="M-1-7q-8-3-10 3M-1-7q7-5 11 1M-1-7q-3-7-9-6M-1-7q3-7 8-6" fill="none" stroke="${PAL.leaf}" stroke-width="3" stroke-linecap="round"/></g>` +
    `<text x="${R * 0.45}" y="${R * 0.32}" font-size="${R * 0.95}" font-weight="800" text-anchor="middle" fill="${ink}">${m.name}</text></g>`;
  const r = m.size * R, few = dots && p <= 10;
  // A thick rim, then the face, with a soft light along its top left edge
  let b = `${outline(m, r - 1.5)} fill="${m.rim}" stroke="${ink}" stroke-width="3"/>${outline(m, r * 0.86)} fill="${m.colour}"/>`;
  if (m.centre) b += `<circle r="${r * 0.66}" fill="${m.centre}"/>`;
  b += `<path d="M${-r * 0.78} ${-r * 0.1}A${r * 0.79} ${r * 0.79} 0 0 1 ${-r * 0.1} ${-r * 0.78}" fill="none" stroke="${PAL.white}" stroke-width="${Math.max(1.5, r * 0.08)}" stroke-linecap="round" opacity=".6"/>`;
  b += `<path d="${EMBLEM[m.emblem]}" transform="translate(0 ${-r * 0.56}) scale(${r / 30})" fill="${m.colour === PAL.brick ? PAL.butter : PAL.wood}" stroke="${m.colour === PAL.brick ? PAL.butter : PAL.wood}" stroke-width="1" opacity=".8"/>`;
  b += `<text y="${r * (few ? 0.2 : 0.34)}" font-size="${r * (few ? 0.62 : m.name.length > 2 ? 0.7 : 0.8)}" font-weight="800" text-anchor="middle" fill="${ink}">${m.name}</text>`;
  if (few) {
    const per = p === 10 ? 5 : p, gap = r * 0.2;
    for (let i = 0; i < p; i++) b += `<circle cx="${((i % per) - (per - 1) / 2) * gap}" cy="${r * 0.42 + Math.floor(i / per) * gap}" r="${r * 0.075}" fill="${ink}"/>`;
  }
  return `<g class="it" transform="translate(${x} ${y})">${b}</g>`;
}

/** A handful of money in rows. */
export function moneyRow(pence: number[], dots = false): { body: string; w: number; h: number } {
  const R = dots ? 56 : 36, per = 5, rows: number[][] = [];
  for (let i = 0; i < pence.length; i += per) rows.push(pence.slice(i, i + per));
  let body = '', w = 0;
  const tall = Math.max(...pence.map((p) => (coinOf(p).note ? R * 1.8 : coinOf(p).size * R * 2))) + 8;
  rows.forEach((row, j) => { let x = 4; for (const p of row) { const cw = moneyWidth(p, R); body += moneySvg(p, x + cw / 2, 4 + tall * j + tall / 2 - 4, R, dots); x += cw + 8; } w = Math.max(w, x - 4); });
  return { body, w, h: tall * rows.length };
}
