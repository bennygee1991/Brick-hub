/**
 * The Times Tables workshop's pictures: crates of cogs, bolts or wheels. Each
 * item has the class "it" so Cog can light them up one at a time while
 * counting in the worked examples. A crate can be a mystery, shown with "?".
 */
import type { Visual } from '../questions';
import { svg } from '../rocket/pictures';

const INK = '#23324A';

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
    default:
      return null;
  }
}
