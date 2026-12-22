/** Pictures for questions, drawn as SVG: dots, blocks, arrays, clocks, coins and more. */
import type { Visual } from './questions';
import { rocketVisual } from './rocket/pictures';
import { workshopVisual } from './workshop/pictures';
import { questVisual } from './quest/pictures';

const COLOURS = ['#F2729B', '#3BA7E8', '#7BC74D', '#F5A524', '#8B5CF6'];
const svg = (w: number, h: number, body: string, label: string) =>
  `<svg class="hw-visual" viewBox="0 0 ${w} ${h}" style="--w:${Math.round(Math.max(170, Math.min(560, w * 1.35)))}px" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

/** Dice and ten-frame layouts so small numbers can be seen at a glance. */
function dotSpots(n: number): [number, number][] {
  const dice: Record<number, [number, number][]> = {
    1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
    5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  };
  if (n <= 6) return dice[n].map(([x, y]) => [x * 1.2, y * 1.2]);
  // Ten frames: rows of five
  return Array.from({ length: n }, (_, i) => [(i % 5) * 1.2, Math.floor(i / 5) * 1.2] as [number, number]);
}

function dots(n: number, colour: string, ox = 0, oy = 0, r = 22): string {
  const spots = dotSpots(n);
  return spots.map(([x, y]) => `<circle cx="${ox + 30 + x * r * 2.2}" cy="${oy + 30 + y * r * 2.2}" r="${r}" fill="${colour}" stroke="rgba(0,0,0,.15)" stroke-width="3"/>`).join('');
}

function size(n: number, r = 22): [number, number] {
  const spots = dotSpots(n);
  const maxX = Math.max(...spots.map((s) => s[0])), maxY = Math.max(...spots.map((s) => s[1]));
  return [60 + maxX * r * 2.2, 60 + maxY * r * 2.2];
}

export function visualSvg(v: Visual): string {
  switch (v.kind) {
    case 'dots': {
      const [w, h] = size(v.n);
      return svg(w, h, dots(v.n, '#F2729B'), `${v.n} dots`);
    }
    case 'compare': {
      const [wa, ha] = size(v.a, 16), [wb, hb] = size(v.b, 16);
      const w = wa + wb + 60, h = Math.max(ha, hb) + 70;
      return svg(w, h,
        `<rect x="2" y="2" width="${wa + 16}" height="${h - 4}" rx="18" fill="#FFF1A8"/>${dots(v.a, '#3BA7E8', 10, 10, 16)}<text x="${wa / 2 + 10}" y="${h - 14}" font-size="34" text-anchor="middle" fill="#23324A" font-weight="700">${v.a}</text>` +
        `<rect x="${wa + 42}" y="2" width="${wb + 16}" height="${h - 4}" rx="18" fill="#FFC2A1" fill-opacity=".6"/>${dots(v.b, '#F2729B', wa + 50, 10, 16)}<text x="${wa + 50 + wb / 2}" y="${h - 14}" font-size="34" text-anchor="middle" fill="#23324A" font-weight="700">${v.b}</text>`,
        `${v.a} dots and ${v.b} dots`);
    }
    case 'bond': {
      // A row of boxes: filled ones are "have", empty ones are the missing part
      const box = 44, w = v.total * (box + 8) + 8;
      const cells = Array.from({ length: v.total }, (_, i) => `<rect ${i < v.have ? '' : 'class="it" '}x="${8 + i * (box + 8)}" y="8" width="${box}" height="${box}" rx="10" fill="${i < v.have ? '#7BC74D' : '#FFFFFF'}" stroke="${i < v.have ? '#5DB143' : '#94A3B8'}" stroke-width="3" ${i < v.have ? '' : 'stroke-dasharray="6 5"'}/>`).join('');
      return svg(w, box + 16, cells, `${v.have} filled out of ${v.total}`);
    }
    case 'array': {
      const r = v.cols > 8 ? 12 : 16, gap = r * 2.5;
      const w = v.cols * gap + 20, h = v.rows * gap + 20;
      let body = '';
      for (let y = 0; y < v.rows; y++) for (let x = 0; x < v.cols; x++) body += `<circle class="it" cx="${10 + gap / 2 + x * gap}" cy="${10 + gap / 2 + y * gap}" r="${r}" fill="${COLOURS[y % COLOURS.length]}"/>`;
      return svg(w, h, body, `${v.rows} rows of ${v.cols}`);
    }
    case 'share': {
      const each = v.total / v.groups;
      const r = 12, plate = Math.max(80, Math.ceil(Math.sqrt(each)) * 30 + 20);
      const w = v.groups * (plate + 14) + 10;
      let body = '';
      for (let g = 0; g < v.groups; g++) {
        const cx = 10 + g * (plate + 14) + plate / 2;
        body += `<ellipse cx="${cx}" cy="${plate / 2 + 10}" rx="${plate / 2}" ry="${plate / 2}" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="4"/>`;
        body += `<text x="${cx}" y="${plate / 2 + 22}" font-size="34" text-anchor="middle" fill="#94A3B8" font-weight="700">?</text>`;
      }
      let sweets = '';
      for (let i = 0; i < v.total; i++) sweets += `<circle cx="${20 + (i % 12) * 28}" cy="${plate + 40 + Math.floor(i / 12) * 28}" r="${r}" fill="${COLOURS[i % COLOURS.length]}"/>`;
      return svg(Math.max(w, 360), plate + 50 + Math.ceil(v.total / 12) * 28, body + sweets, `${v.total} sweets and ${v.groups} plates`);
    }
    case 'blocks': {
      let x = 10, body = '';
      for (let i = 0; i < v.hundreds; i++) { body += `<rect x="${x}" y="10" width="100" height="100" rx="4" fill="#3BA7E8" stroke="#66768D" stroke-width="3"/>`; for (let k = 1; k < 10; k++) body += `<path d="M${x + k * 10} 10v100M${x} ${10 + k * 10}h100" stroke="#66768D" stroke-width="1" opacity=".5"/>`; x += 110; }
      for (let i = 0; i < v.tens; i++) { body += `<rect x="${x}" y="10" width="12" height="100" rx="3" fill="#F5A524" stroke="#A86B3C" stroke-width="2"/>`; for (let k = 1; k < 10; k++) body += `<path d="M${x} ${10 + k * 10}h12" stroke="#A86B3C" stroke-width="1"/>`; x += 18; }
      x += 6;
      for (let i = 0; i < v.ones; i++) body += `<rect x="${x + (i % 3) * 16}" y="${68 + Math.floor(i / 3) * 16 - 16}" width="12" height="12" rx="2" fill="#7BC74D" stroke="#5DB143" stroke-width="2"/>`;
      if (v.ones) x += 50;
      return svg(Math.max(x + 10, 120), 120, body, `${v.hundreds} hundreds, ${v.tens} tens and ${v.ones} ones`);
    }
    case 'clock': {
      const hourA = ((v.h % 12) + v.m / 60) * 30 * (Math.PI / 180), minA = v.m * 6 * (Math.PI / 180);
      let body = `<circle cx="110" cy="110" r="100" fill="#FFFFFF" stroke="#23324A" stroke-width="8"/>`;
      for (let i = 1; i <= 12; i++) { const a = i * 30 * (Math.PI / 180); body += `<text x="${110 + Math.sin(a) * 76}" y="${110 - Math.cos(a) * 76 + 10}" font-size="28" text-anchor="middle" fill="#23324A" font-weight="700">${i}</text>`; }
      for (let i = 0; i < 60; i++) { if (i % 5 === 0) continue; const a = i * 6 * (Math.PI / 180); body += `<circle cx="${110 + Math.sin(a) * 92}" cy="${110 - Math.cos(a) * 92}" r="2" fill="#94A3B8"/>`; }
      body += `<line x1="110" y1="110" x2="${110 + Math.sin(hourA) * 50}" y2="${110 - Math.cos(hourA) * 50}" stroke="#E5484D" stroke-width="10" stroke-linecap="round"/>`;
      body += `<line x1="110" y1="110" x2="${110 + Math.sin(minA) * 80}" y2="${110 - Math.cos(minA) * 80}" stroke="#3BA7E8" stroke-width="7" stroke-linecap="round"/>`;
      body += `<circle cx="110" cy="110" r="8" fill="#23324A"/>`;
      return svg(220, 220, body, 'A clock');
    }
    case 'fraction': {
      const w = 360, part = w / v.den;
      let body = '';
      for (let i = 0; i < v.den; i++) body += `<rect x="${10 + i * part}" y="10" width="${part}" height="60" fill="${i < v.num ? '#C9A7FF' : '#FFFFFF'}" stroke="#5B3FA8" stroke-width="3"/>`;
      return svg(w + 20, 80, body, `${v.num} out of ${v.den} parts`);
    }
    case 'coins': {
      let x = 10, body = '';
      for (const p of v.pence) {
        const r = p >= 100 ? 34 : p >= 20 ? 30 : 24;
        const fill = p >= 100 ? '#FFD84D' : p >= 5 ? '#CBD5E1' : '#D9A066';
        body += `<circle cx="${x + r}" cy="44" r="${r}" fill="${fill}" stroke="rgba(0,0,0,.25)" stroke-width="3"/><text x="${x + r}" y="${44 + 9}" font-size="${p >= 100 ? 24 : 22}" text-anchor="middle" fill="#23324A" font-weight="700">${p >= 100 ? `£${p / 100}` : `${p}p`}</text>`;
        x += r * 2 + 8;
      }
      return svg(Math.max(x + 4, 100), 90, body, 'Coins');
    }
    case 'rect': {
      const k = Math.min(30, 300 / Math.max(v.w, v.h));
      const w = v.w * k, h = v.h * k;
      const body = `<rect x="50" y="20" width="${w}" height="${h}" fill="#F2729B" fill-opacity=".2" stroke="#F2729B" stroke-width="5" rx="2"/>` +
        `<text x="${50 + w / 2}" y="${20 + h + 38}" font-size="30" text-anchor="middle" fill="#23324A" font-weight="700">${v.w} ${v.unit}</text>` +
        `<text x="${50 + w + 12}" y="${20 + h / 2 + 10}" font-size="30" fill="#23324A" font-weight="700">${v.h} ${v.unit}</text>`;
      return svg(w + 150, h + 70, body, `A rectangle ${v.w} by ${v.h} ${v.unit}`);
    }
    case 'pyramid': {
      const b = (x: number, y: number, t: string, fill: string) => `<rect x="${x}" y="${y}" width="120" height="64" rx="10" fill="${fill}" stroke="rgba(0,0,0,.2)" stroke-width="3"/><text x="${x + 60}" y="${y + 44}" font-size="34" text-anchor="middle" fill="#23324A" font-weight="700">${t}</text>`;
      return svg(260, 150, b(70, 8, '?', '#FFD84D') + b(8, 78, String(v.left), '#7DD3FC') + b(132, 78, String(v.right), '#7DD3FC'), `Pyramid with ${v.left} and ${v.right}`);
    }
    default:
      return rocketVisual(v) ?? workshopVisual(v) ?? questVisual(v) ?? '';
  }
}
