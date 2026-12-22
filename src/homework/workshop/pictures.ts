/**
 * The Times Tables workshop's pictures: crates of cogs, bolts or wheels, socks
 * on a washing line, and fact families. Each
 * item has the class "it" so Cog can light them up one at a time while
 * counting in the worked examples. A crate can be a mystery, shown with "?".
 */
import { PAL } from '../../core/palette';
import type { Visual } from '../questions';
import { svg } from '../rocket/pictures';

const INK = PAL.ink;

function cog(cx: number, cy: number, r: number, i: number): string {
  const fill = ['#F5A524', '#E5484D', '#3BA7E8', '#7BC74D'][i % 4];
  let teeth = '';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    teeth += `<rect x="${cx - r * 0.2}" y="${cy - r * 1.15}" width="${r * 0.4}" height="${r * 0.5}" rx="2" fill="${fill}" stroke="${INK}" stroke-width="2" transform="rotate(${(a * 180) / Math.PI} ${cx} ${cy})"/>`;
  }
  return `<g class="it">${teeth}<circle cx="${cx}" cy="${cy}" r="${r * 0.85}" fill="${fill}" stroke="${INK}" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="${r * 0.3}" fill="#FFF8EC" stroke="${INK}" stroke-width="2.5"/></g>`;
}
function bolt(cx: number, cy: number, r: number): string {
  return `<g class="it"><path d="M${cx - r * 0.75} ${cy - r * 0.95}h${r * 1.5}l${r * 0.3} ${r * 0.45}-${r * 0.3} ${r * 0.45}h-${r * 1.5}l-${r * 0.3}-${r * 0.45}z" fill="#CBD5E1" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="${cx - r * 0.32}" y="${cy - r * 0.05}" width="${r * 0.64}" height="${r * 1.1}" fill="#94A3B8" stroke="${INK}" stroke-width="2.5"/><path d="M${cx - r * 0.32} ${cy + r * 0.3}h${r * 0.64}M${cx - r * 0.32} ${cy + r * 0.62}h${r * 0.64}" stroke="${INK}" stroke-width="2"/></g>`;
}
function wheel(cx: number, cy: number, r: number): string {
  return `<g class="it"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#66768D" stroke="${INK}" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="${r * 0.5}" fill="#FFD84D" stroke="${INK}" stroke-width="2.5"/><circle cx="${cx}" cy="${cy}" r="${r * 0.15}" fill="${INK}"/></g>`;
}

const SOCKS = [PAL.blue, PAL.pink, PAL.yellow, PAL.green, PAL.purple, PAL.orange];
/** A sock hanging from (x, y), about 34 wide and 62 tall. */
const sock = (x: number, y: number, colour: string) => `<path d="M${x - 11} ${y}h20v30l12 12c6 8-2 18-12 16h-10c-6 0-10-5-10-11z" fill="${colour}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 11} ${y + 9}h20" stroke="${PAL.white}" stroke-width="5"/>`;
const peg = (x: number, y: number) => `<rect x="${x - 4}" y="${y - 9}" width="8" height="19" rx="3" fill="${PAL.oak}" stroke="${INK}" stroke-width="2.5"/>`;

export type Item = 'cog' | 'bolt' | 'wheel';
/** One cog, bolt or wheel by itself. */
export const itemSvg = (kind: Item, x: number, y: number, r: number, i: number): string => (kind === 'cog' ? cog(x, y, r, i) : kind === 'bolt' ? bolt(x, y, r) : wheel(x, y, r));

export function workshopVisual(v: Visual): string | null {
  switch (v.kind) {
    case 'boxes': {
      // Each crate holds its items in rows (up to 4 across), all crates the same size
      const r = 22, gap = r * 2.5;
      const most = Math.max(1, ...v.counts);
      const across = Math.min(4, most), down = Math.ceil(most / across);
      const bw = across * gap + 24, bh = down * gap + 34;
      const draw = v.item === 'cog' ? cog : v.item === 'bolt' ? bolt : wheel;
      const wide = Math.min(v.perRow ?? v.counts.length, v.counts.length), rows = Math.ceil(v.counts.length / wide);
      let body = '';
      v.counts.forEach((n, b) => {
        const ox = 8 + (b % wide) * (bw + 16), oy = 8 + Math.floor(b / wide) * (bh + 10);
        body += `<g class="box"><rect x="${ox}" y="${oy + 14}" width="${bw}" height="${bh - 14}" rx="10" fill="#D9A066" stroke="#A86B3C" stroke-width="3"/><path d="M${ox} ${oy + 30}h${bw}" stroke="#A86B3C" stroke-width="3"/><rect x="${ox + bw / 2 - 18}" y="${oy + 4}" width="36" height="14" rx="5" fill="#A86B3C" stroke="#A86B3C" stroke-width="3"/>`;
        if (b === v.hide) body += `<text x="${ox + bw / 2}" y="${oy + 14 + (bh - 14) / 2 + 16}" font-size="44" font-weight="700" text-anchor="middle" fill="#FFF8EC">?</text>`;
        else for (let i = 0; i < n; i++) body += draw(ox + 12 + gap / 2 + (i % across) * gap, oy + 36 + gap / 2 + Math.floor(i / across) * gap - 4, r, i);
        body += '</g>';
      });
      const label = v.counts.map((n, b) => (b === v.hide ? 'a mystery box' : `${n}`)).join(', ');
      return svg(wide * (bw + 16) + 2, rows * (bh + 10) + 8, body, `Boxes of ${v.item}s: ${label}`, 'tw-boxes');
    }
    case 'socks': {
      // Partners are the same colour. In pairs they share a peg, and one left over hangs alone
      const pairs = Math.ceil(v.n / 2), w = 16 + (v.paired ? pairs * 92 : v.n * 52), at: [number, number][] = [];
      let body = '';
      for (let i = 0; i < v.n; i++) {
        const k = Math.floor(i / 2), alone = i === v.n - 1 && v.n % 2 === 1;
        const x = v.paired ? 8 + k * 92 + 44 + (alone ? 0 : i % 2 ? 19 : -19) : 8 + i * 52 + 24;
        body += `<g class="it">${sock(x, 26, SOCKS[k % SOCKS.length])}</g>`;
        if (!v.paired || alone) at.push([x, 24]); else if (i % 2) at.push([x - 19, 24]);
      }
      return svg(w, 98, `<path d="M2 24h${w - 4}" stroke="${PAL.wood}" stroke-width="4" stroke-linecap="round"/>${body}${at.map(([x, y]) => peg(x, y)).join('')}`, `${v.n} sock${v.n === 1 ? '' : 's'} on a washing line${v.paired ? ', in pairs' : ''}`, 'tw-socks');
    }
    case 'family': {
      const num = (x: number, y: number, k: 'a' | 'b' | 'product', fill: string) => `<circle cx="${x}" cy="${y}" r="32" fill="${v.hide === k ? PAL.butter : fill}" stroke="${INK}" stroke-width="4"/><text x="${x}" y="${y + 11}" font-size="30" font-weight="700" text-anchor="middle" fill="${INK}">${v.hide === k ? '?' : v[k]}</text>`;
      const say = (k: 'a' | 'b' | 'product') => (v.hide === k ? 'a mystery number' : v[k]);
      return svg(240, 186, `<path d="M120 40L44 146h152z" fill="${PAL.cream}" stroke="${PAL.sky}" stroke-width="10" stroke-linejoin="round"/><text x="120" y="126" font-size="34" font-weight="700" text-anchor="middle" fill="${INK}">×</text>${num(120, 38, 'product', PAL.sky)}${num(40, 146, 'a', PAL.white)}${num(200, 146, 'b', PAL.white)}`, `A fact family: ${say('product')} at the top, ${say('a')} and ${say('b')} below`, 'tw-family');
    }
    default:
      return null;
  }
}
