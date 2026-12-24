/**
 * Maths Quest's pictures, drawn as SVG: 3-D shapes, angles, a compass for
 * turns, pairs of lines, pictograms, bar charts, tables, a measuring jug,
 * kitchen scales, and a teddy placed on, under, next to, in, behind or in
 * front of a box (for position words). Countable things have the class "it".
 */
import type { Dir, Solid, Visual } from '../questions';
import { COLOUR_HEX, svg } from '../rocket/pictures';
import { teddyPic, thingPic } from './blender';
import { questVisualR } from './picturesR';

const INK = '#23324A';
const fillOf = (c: string) => COLOUR_HEX[c] ?? c;

/** A 3-D shape with its hidden edges dashed, so faces and edges can be counted. */
function solid(shape: Solid, colour: string): string {
  const f = fillOf(colour);
  const st = `fill="${f}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
  const shade = 'fill="rgba(0,0,0,.14)"';
  const dash = `fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="6 5"`;
  switch (shape) {
    case 'cube': return `<path d="M40 70h90v90H40z" ${st}/><path d="M40 70l40-34h90l-40 34z" ${st}/><path d="M130 70l40-34v90l-40 34z" ${st}/><path d="M130 70l40-34v90l-40 34z" ${shade}/><path d="M40 160l40-34h90M80 126V36" ${dash}/>`;
    case 'cuboid': return `<path d="M20 80h140v70H20z" ${st}/><path d="M20 80l36-30h140l-36 30z" ${st}/><path d="M160 80l36-30v70l-36 30z" ${st}/><path d="M160 80l36-30v70l-36 30z" ${shade}/><path d="M20 150l36-30h140M56 120V50" ${dash}/>`;
    case 'cylinder': return `<path d="M50 50v100a50 16 0 0 0 100 0V50" ${st}/><ellipse cx="100" cy="50" rx="50" ry="16" ${st}/><path d="M50 150a50 16 0 0 1 100 0" ${dash}/>`;
    case 'cone': return `<path d="M100 20L50 150a50 16 0 0 0 100 0z" ${st}/><path d="M50 150a50 16 0 0 1 100 0" ${dash}/>`;
    case 'sphere': return `<circle cx="100" cy="95" r="64" ${st}/><path d="M36 95a64 20 0 0 0 128 0" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M36 95a64 20 0 0 1 128 0" ${dash}/><ellipse cx="78" cy="70" rx="16" ry="10" fill="rgba(255,255,255,.45)"/>`;
    case 'pyramid': return `<path d="M100 20L40 140l70 22z" ${st}/><path d="M100 20l10 142 54-30z" ${st}/><path d="M100 20l10 142 54-30z" ${shade}/><path d="M40 140l56-24 68 16M100 20l-4 96" ${dash}/>`;
    default: return `<path d="M80 60L150 30L200 120L130 150z" ${st}/><path d="M80 60L150 30L200 120L130 150z" ${shade}/><path d="M30 150L80 60L130 150z" ${st}/><path d="M30 150L100 120L200 120M100 120L150 30" ${dash}/>`; // triangular prism
  }
}

const DIRS: Dir[] = ['north', 'east', 'south', 'west'];

function compass(facing: Dir, turn?: { quarters: 1 | 2 | 3; clockwise: boolean }): string {
  const c = 110, R = 84;
  let body = `<circle cx="${c}" cy="${c}" r="${R}" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/>`;
  DIRS.forEach((d, i) => {
    const a = (i * Math.PI) / 2 - Math.PI / 2;
    body += `<text x="${c + Math.cos(a) * (R + 20)}" y="${c + Math.sin(a) * (R + 20) + 9}" font-size="26" font-weight="700" text-anchor="middle" fill="${INK}">${d[0].toUpperCase()}</text>`;
    body += `<path d="M${c + Math.cos(a) * (R - 10)} ${c + Math.sin(a) * (R - 10)}L${c + Math.cos(a) * R} ${c + Math.sin(a) * R}" stroke="${INK}" stroke-width="4"/>`;
  });
  const fi = DIRS.indexOf(facing);
  const fa = (fi * 90);
  body += `<g transform="rotate(${fa} ${c} ${c})"><path d="M${c} ${c - 66}l18 34h-11v44h-14v-44h-11z" fill="#E5484D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g><circle cx="${c}" cy="${c}" r="7" fill="${INK}"/>`;
  if (turn) {
    // A curved arrow showing the turn, starting at the arrow's direction
    const r2 = 46, start = (fa - 90) * (Math.PI / 180), sweep = (turn.quarters * Math.PI) / 2 * (turn.clockwise ? 1 : -1);
    const end = start + sweep * 0.92;
    const x1 = c + Math.cos(start) * r2, y1 = c + Math.sin(start) * r2, x2 = c + Math.cos(end) * r2, y2 = c + Math.sin(end) * r2;
    const large = turn.quarters >= 2 ? 1 : 0;
    const tip = end + (turn.clockwise ? 1 : -1) * 0.001;
    const tx = Math.cos(tip + (turn.clockwise ? Math.PI / 2 : -Math.PI / 2)), ty = Math.sin(tip + (turn.clockwise ? Math.PI / 2 : -Math.PI / 2));
    body += `<path d="M${x1} ${y1}A${r2} ${r2} 0 ${large} ${turn.clockwise ? 1 : 0} ${x2} ${y2}" fill="none" stroke="#3BA7E8" stroke-width="7" stroke-linecap="round"/>`;
    body += `<path d="M${x2 + tx * 14} ${y2 + ty * 14}L${x2 - ty * 10} ${y2 + tx * 10}L${x2 + ty * 10} ${y2 - tx * 10}z" fill="#3BA7E8" transform="rotate(0)"/>`;
  }
  return svg(220, 220, body, `A compass, the arrow facing ${facing}${turn ? `, turning ${turn.quarters === 2 ? 'a half turn' : turn.quarters === 1 ? 'a quarter turn' : 'a three-quarter turn'} ${turn.clockwise ? 'clockwise' : 'anticlockwise'}` : ''}`, 'mq-compass');
}

function angle(deg: number): string {
  const ox = 40, oy = 150, L = 130;
  const a = (deg * Math.PI) / 180;
  const x2 = ox + Math.cos(-a) * L, y2 = oy + Math.sin(-a) * L;
  let mark = '';
  if (deg === 90) mark = `<path d="M${ox + 24} ${oy}v-24h-24" fill="none" stroke="#E5484D" stroke-width="4"/>`;
  else mark = `<path d="M${ox + 30} ${oy}A30 30 0 0 0 ${ox + Math.cos(-a) * 30} ${oy + Math.sin(-a) * 30}" fill="none" stroke="#E5484D" stroke-width="4"/>`;
  const minX = Math.min(ox, x2) - 20, w = Math.max(ox + L, x2) - minX + 20;
  return `<svg class="hw-visual" viewBox="${minX} 0 ${w} 175" style="--w:${Math.round(Math.min(420, w * 1.4))}px" role="img" aria-label="An angle" xmlns="http://www.w3.org/2000/svg">` +
    `<path d="M${ox} ${oy}H${ox + L}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${ox} ${oy}L${x2} ${y2}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>${mark}<circle cx="${ox}" cy="${oy}" r="6" fill="${INK}"/></svg>`;
}

function lines(pair: 'parallel' | 'perpendicular' | 'horizontal' | 'vertical' | 'neither'): string {
  const st = `stroke="${INK}" stroke-width="7" stroke-linecap="round"`;
  const b = {
    parallel: `<path d="M30 50l150 40M30 110l150 40" ${st}/>`,
    perpendicular: `<path d="M40 150L170 60" ${st}/><path d="M80 40l63 91" ${st}/>`,
    horizontal: `<path d="M20 100h180" ${st}/>`,
    vertical: `<path d="M110 20v160" ${st}/>`,
    neither: `<path d="M30 60l160 30M40 160l150-30" ${st}/>`,
  }[pair];
  return svg(220, 200, b, 'Lines');
}

const DRAWN: Record<string, (x: number, y: number) => string> = {
  fish: (x, y) => `<g class="it"><path d="M${x - 16} ${y}c8-12 24-12 30 0-6 12-22 12-30 0z" fill="#3BA7E8" stroke="${INK}" stroke-width="2.5"/><path d="M${x + 14} ${y}l10-8v16z" fill="#3BA7E8" stroke="${INK}" stroke-width="2.5"/><circle cx="${x - 7}" cy="${y - 2}" r="2.5" fill="${INK}"/></g>`,
  shell: (x, y) => `<g class="it"><path d="M${x} ${y - 16}l16 26h-32z" fill="#F2729B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M${x} ${y - 16}v26M${x} ${y - 16}l-8 26M${x} ${y - 16}l8 26" stroke="${INK}" stroke-width="1.5"/></g>`,
  star: (x, y) => { let d = ''; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const rr = i % 2 ? 7 : 16; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`; } return `<g class="it"><path d="${d}z" fill="#FFD84D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>`; },
};
/** The same with their Blender pictures. Half a one is cut from it, so the symbols keep their size. */
const PICTO = Object.fromEntries(Object.entries(DRAWN).map(([k, draw]) => [k, (x: number, y: number) => `<g class="it" transform="translate(${x} ${y})">${thingPic(k === 'fish' ? 'fish_0' : k, k === 'fish' ? 18 : 17, draw(0, 0).replace('class="it"', ''))}</g>`])) as typeof DRAWN;

function pictogram(rows: { label: string; count: number }[], each: number, icon: 'fish' | 'shell' | 'star'): string {
  const lw = 120, cw = 40, rh = 46;
  const most = Math.max(...rows.map((r) => Math.ceil(r.count / each)));
  const w = lw + most * cw + 20, hgt = rows.length * rh + 58;
  let body = `<rect x="2" y="2" width="${w - 4}" height="${rows.length * rh + 8}" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>`;
  rows.forEach((r, i) => {
    const y = 8 + i * rh + rh / 2;
    body += `<text x="12" y="${y + 7}" font-size="20" font-weight="700" fill="${INK}">${r.label}</text>`;
    if (i) body += `<path d="M6 ${8 + i * rh}H${w - 6}" stroke="#CBD5E1" stroke-width="2"/>`;
    const full = Math.floor(r.count / each), half = r.count % each !== 0;
    for (let k = 0; k < full; k++) body += PICTO[icon](lw + k * cw + 20, y);
    if (half) {
      const x = lw + full * cw + 20;
      body += `<clipPath id="half-${i}"><rect x="${x - 20}" y="${y - 20}" width="20" height="40"/></clipPath><g clip-path="url(#half-${i})">${PICTO[icon](x, y)}</g>`;
    }
  });
  const ky = rows.length * rh + 40;
  body += `${PICTO[icon](30, ky)}<text x="54" y="${ky + 7}" font-size="20" font-weight="700" fill="${INK}">= ${each}</text>`;
  return svg(w, hgt, body, `A pictogram. Each picture stands for ${each}`, 'mq-picto');
}

function barchart(bars: { label: string; value: number }[], step: number): string {
  const top = Math.ceil(Math.max(...bars.map((b) => b.value)) / step) * step;
  const ox = 56, H = 200, bw = 54, gap = 26;
  const w = ox + bars.length * (bw + gap) + 20, y = (v: number) => 20 + H - (v / top) * H;
  let body = '';
  for (let v = 0; v <= top; v += step) body += `<path d="M${ox} ${y(v)}H${w - 10}" stroke="#CBD5E1" stroke-width="2"/><text x="${ox - 8}" y="${y(v) + 6}" font-size="16" text-anchor="end" fill="${INK}">${v}</text>`;
  const cols = ['#3BA7E8', '#F5A524', '#7BC74D', '#F2729B', '#8B5CF6'];
  bars.forEach((b, i) => {
    const x = ox + gap / 2 + i * (bw + gap);
    body += `<rect class="it" x="${x}" y="${y(b.value)}" width="${bw}" height="${y(0) - y(b.value)}" fill="${cols[i % cols.length]}" stroke="${INK}" stroke-width="3"/>`;
    body += `<text x="${x + bw / 2}" y="${y(0) + 24}" font-size="17" font-weight="700" text-anchor="middle" fill="${INK}">${b.label}</text>`;
  });
  body += `<path d="M${ox} 14V${y(0)}H${w - 10}" fill="none" stroke="${INK}" stroke-width="3"/>`;
  return svg(w, H + 56, body, 'A bar chart', 'mq-bar');
}

function table(head: [string, string], rows: [string, string][]): string {
  const cw = 170, rh = 40, w = cw * 2 + 4, hgt = (rows.length + 1) * rh + 4;
  let body = `<rect x="2" y="2" width="${w - 4}" height="${hgt - 4}" rx="8" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><rect x="2" y="2" width="${w - 4}" height="${rh}" rx="8" fill="#FFF1A8"/>`;
  [head, ...rows].forEach((r, i) => {
    const y = 2 + i * rh + 27;
    body += `<text x="${2 + cw / 2}" y="${y}" font-size="19" font-weight="${i ? 600 : 800}" text-anchor="middle" fill="${INK}">${r[0]}</text><text x="${2 + cw * 1.5}" y="${y}" font-size="19" font-weight="${i ? 600 : 800}" text-anchor="middle" fill="${INK}">${r[1]}</text>`;
    if (i) body += `<path d="M2 ${2 + i * rh}H${w - 2}" stroke="#CBD5E1" stroke-width="2"/>`;
  });
  body += `<path d="M${2 + cw} 2V${hgt - 2}" stroke="#CBD5E1" stroke-width="2"/>`;
  return svg(w, hgt, body, 'A table', 'mq-table');
}

function jug(ml: number, max: number, step: number, plain = false): string {
  const x = 60, top = 20, H = 200, W = 110;
  const lvl = top + H - (ml / max) * H;
  let body = `<path d="M${x} ${top}v${H}a12 12 0 0 0 12 12h${W - 24}a12 12 0 0 0 12-12V${top}" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>`;
  if (ml > 0) body += `<path d="M${x + 2} ${lvl}H${x + W - 2}V${top + H}a10 10 0 0 1-10 10H${x + 12}a10 10 0 0 1-10-10z" fill="#3BA7E8" opacity=".85"/>`;
  body += `<path d="M${x + W} ${top + 20}c22 0 30 20 30 50s-8 50-30 50" fill="none" stroke="${INK}" stroke-width="6"/>`;
  if (!plain) for (let v = 0; v <= max; v += step) {
    const yy = top + H - (v / max) * H, big = v % (step * 2) === 0 || step * 2 > max;
    body += `<path d="M${x} ${yy}h${big ? 22 : 12}" stroke="${INK}" stroke-width="3"/>`;
    if (big || max / step <= 5) body += `<text x="${x - 8}" y="${yy + 6}" font-size="16" text-anchor="end" fill="${INK}">${v}</text>`;
  }
  if (!plain) body += `<text x="${x + W / 2}" y="${top + H + 36}" font-size="18" font-weight="700" text-anchor="middle" fill="${INK}">ml</text>`;
  return svg(220, H + 64, body, plain ? (ml >= max ? 'A full jug' : ml === 0 ? 'An empty jug' : 'A jug with some water') : 'A measuring jug', 'mq-jug');
}

function scales(g: number, max: number, step: number): string {
  const c = 120, R = 92;
  // The dial goes from -135° (0) to +135° (max)
  const ang = (v: number) => ((-225 + (v / max) * 270) * Math.PI) / 180;
  let body = `<rect x="30" y="200" width="180" height="40" rx="10" fill="#E5484D" stroke="${INK}" stroke-width="4"/><circle cx="${c}" cy="${c}" r="${R}" fill="#FFF8EC" stroke="${INK}" stroke-width="5"/>`;
  for (let v = 0; v <= max; v += step) {
    const a = ang(v), big = v % (step * 2) === 0;
    body += `<path d="M${c + Math.cos(a) * (R - (big ? 20 : 12))} ${c + Math.sin(a) * (R - (big ? 20 : 12))}L${c + Math.cos(a) * (R - 4)} ${c + Math.sin(a) * (R - 4)}" stroke="${INK}" stroke-width="3"/>`;
    if (big) body += `<text x="${c + Math.cos(a) * (R - 38)}" y="${c + Math.sin(a) * (R - 38) + 6}" font-size="15" font-weight="700" text-anchor="middle" fill="${INK}">${v}</text>`;
  }
  const a = ang(g);
  body += `<path d="M${c} ${c}L${c + Math.cos(a) * (R - 16)} ${c + Math.sin(a) * (R - 16)}" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/><circle cx="${c}" cy="${c}" r="8" fill="${INK}"/><text x="${c}" y="${c + 48}" font-size="18" font-weight="700" text-anchor="middle" fill="${INK}">g</text>`;
  return svg(240, 250, body, 'Kitchen scales', 'mq-scales');
}

/** A friendly teddy and a box (a toy box with an open top when the teddy is in it). */
function position(where: string): string {
  const teddy = (x: number, y: number, s = 1, hide = false) => `<g class="it" transform="translate(${x} ${y}) scale(${s})"${hide ? ' opacity=".55"' : ''}>` +
    `<circle cx="-16" cy="-44" r="9" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><circle cx="16" cy="-44" r="9" fill="#A86B3C" stroke="${INK}" stroke-width="3"/>` +
    `<ellipse cx="0" cy="8" rx="22" ry="24" fill="#D9A066" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="-30" r="20" fill="#D9A066" stroke="${INK}" stroke-width="3"/>` +
    `<circle cx="-7" cy="-33" r="3" fill="${INK}"/><circle cx="7" cy="-33" r="3" fill="${INK}"/><ellipse cx="0" cy="-23" rx="7" ry="5" fill="#D9C9A8"/><circle cx="0" cy="-25" r="2.5" fill="${INK}"/></g>`;
  const box = (front = true) => `<rect x="80" y="110" width="120" height="80" rx="6" fill="#7BC74D" stroke="${INK}" stroke-width="4"${front ? '' : ' opacity="1"'}/><path d="M80 130h120" stroke="${INK}" stroke-width="3" opacity=".4"/>`;
  const ground = '<path d="M10 192h260" stroke="#CBD5E1" stroke-width="4"/>';
  const b: Record<string, string> = {
    on: ground + box() + teddy(140, 84),
    under: `<rect x="80" y="40" width="120" height="70" rx="6" fill="#7BC74D" stroke="${INK}" stroke-width="4"/><path d="M90 110v80M190 110v80" stroke="${INK}" stroke-width="7"/>` + ground + teddy(140, 166, 0.9),
    'next to': ground + box() + teddy(236, 166),
    in: ground + teddy(140, 128) + `<rect x="80" y="120" width="120" height="70" rx="6" fill="#7BC74D" stroke="${INK}" stroke-width="4"/>`,
    behind: ground + teddy(140, 112, 0.85, true) + box(),
    'in front of': ground + box() + teddy(140, 180, 1.05),
  };
  return svg(280, 200, teddyPic(b[where] ? where : 'on', b[where] ?? b.on), `A teddy ${where} the box`, 'mq-position');
}

/** Clocktower Valley's tower, with the sky for the time of day. */
function tower(hh: number, m: number): string {
  const day = hh >= 7 && hh < 19, c = 130, y = 92, R = 60;
  const hand = (a: number, l: number, w: number, col: string) => `<path d="M${c} ${y}L${c + Math.sin(a) * l} ${y - Math.cos(a) * l}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  let b = `<rect x="2" y="2" width="256" height="216" rx="18" fill="${day ? '#7DD3FC' : '#23324A'}" stroke="${INK}" stroke-width="4"/>`;
  b += day ? `<circle cx="222" cy="40" r="17" fill="#FFD84D"/>` : `<path d="M228 26a18 18 0 1 0 4 30a22 22 0 0 1-4-30z" fill="#FFF1A8"/>${[[30, 40], [52, 84], [24, 128], [234, 104], [214, 142]].map(([x, z]) => `<circle cx="${x}" cy="${z}" r="3" fill="#FFF1A8"/>`).join('')}`;
  b += `<path d="M4 188q64-26 126-6t126-6v24a16 16 0 0 1-16 16H20a16 16 0 0 1-16-16z" fill="#86CC63"/><path d="M84 214V${y}h92v122z" fill="#D9A066" stroke="${INK}" stroke-width="4"/><path d="M118 214v-26a12 12 0 0 1 24 0v26z" fill="#A86B3C" stroke="${INK}" stroke-width="3"/>`;
  b += `<circle cx="${c}" cy="${y}" r="${R + 8}" fill="#A86B3C" stroke="${INK}" stroke-width="4"/><circle cx="${c}" cy="${y}" r="${R}" fill="#FFF8EC"/>`;
  for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6; b += `<text x="${c + Math.sin(a) * 47}" y="${y - Math.cos(a) * 47 + 6}" font-size="17" font-weight="700" text-anchor="middle" fill="${INK}">${i}</text>`; }
  b += hand((((hh % 12) + m / 60) * Math.PI) / 6, 27, 8, '#E5484D') + hand((m * Math.PI) / 30, 40, 5, '#3BA7E8') + `<circle cx="${c}" cy="${y}" r="5" fill="${INK}"/>`;
  return svg(260, 220, b, `The clock tower in the ${day ? 'daytime' : 'dark'}`, 'mq-tower');
}

/** A chart of the sea in squares: the boat where it starts, four lettered squares and a compass. */
function seachart(n: number, boat: [number, number], face: Dir | undefined, spots: [number, number][]): string {
  const k = 46, at = (p: [number, number]) => [6 + p[0] * k, 6 + (n - 1 - p[1]) * k];
  let b = `<rect x="6" y="6" width="${n * k}" height="${n * k}" rx="6" fill="#7DD3FC" stroke="${INK}" stroke-width="4"/>`;
  for (let i = 1; i < n; i++) b += `<path d="M${6 + i * k} 6v${n * k}M6 ${6 + i * k}h${n * k}" stroke="#FFF8EC" stroke-width="2.5"/>`;
  spots.forEach((p, i) => { const [x, y] = at(p); b += `<ellipse cx="${x + k / 2}" cy="${y + k / 2}" rx="19" ry="17" fill="#FFF1A8" stroke="${INK}" stroke-width="3"/><text x="${x + k / 2}" y="${y + k / 2 + 8}" font-size="22" font-weight="800" text-anchor="middle" fill="${INK}">${'ABCD'[i]}</text>`; });
  const [x, y] = at(boat);
  b += `<g transform="translate(${x + k / 2} ${y + k / 2})"><path d="M-15 5h30l-6 10H-9z" fill="#E5484D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M0 4v-20l13 16z" fill="#FFF8EC" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>`;
  if (face) b += `<g transform="translate(${x + k / 2} ${y + k / 2}) rotate(${DIRS.indexOf(face) * 90})"><path d="M0-34l9 13h-18z" fill="#F5A524" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>`;
  const cx = n * k + 64, cy = 74;
  b += `<circle cx="${cx}" cy="${cy}" r="28" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><path d="M${cx} ${cy - 24}l7 24h-14z" fill="#E5484D"/><path d="M${cx} ${cy + 24}l7-24h-14z" fill="${INK}"/>`;
  for (const [t, dx, dy] of [['N', 0, -34], ['E', 39, 7], ['S', 0, 48], ['W', -39, 7]] as const) b += `<text x="${cx + dx}" y="${cy + dy}" font-size="20" font-weight="800" text-anchor="middle" fill="${INK}">${t}</text>`;
  return svg(n * k + 120, n * k + 12, b, 'A chart of the sea, with a boat and squares A, B, C and D', 'mq-seachart');
}

export function questVisual(v: Visual): string | null {
  switch (v.kind) {
    case 'solid': return svg(220, 180, solid(v.shape, v.colour), `A ${v.shape}`, 'mq-solid');
    case 'angle': return angle(v.deg);
    case 'compass': return compass(v.facing, v.turn);
    case 'lines': return lines(v.pair);
    case 'pictogram': return pictogram(v.rows, v.each, v.icon);
    case 'barchart': return barchart(v.bars, v.step);
    case 'table': return table(v.head, v.rows);
    case 'jug': return jug(v.ml, v.max, v.step, v.plain);
    case 'scales': return scales(v.g, v.max, v.step);
    case 'tower': return tower(v.h, v.m);
    case 'seachart': return seachart(v.size, v.boat, v.face, v.spots);
    case 'position': return position(v.where);
    default: return questVisualR(v);
  }
}
