/**
 * Number Rocket's pictures, drawn as SVG: moon rocks, ten frames, dice,
 * fingers, groups to join, shape patterns, things to measure, a balance, number
 * lines, column sums, fraction bars and a ruler.
 *
 * Anything that can be counted has the class "it", so a worked example can
 * light the items up one at a time while Beep counts out loud.
 */
import type { Thing, Visual } from '../questions';
import { thingPic } from '../quest/blender';

export const svg = (w: number, h: number, body: string, label: string, cls = '') =>
  `<svg class="hw-visual ${cls}" viewBox="0 0 ${w} ${h}" style="--w:${Math.round(Math.max(170, Math.min(560, w * 1.35)))}px" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export const COLOUR_HEX: Record<string, string> = { red: '#E5484D', blue: '#3BA7E8', yellow: '#FFD84D', green: '#5DB143', purple: '#8B5CF6', orange: '#F5A524', pink: '#F2729B' };
const INK = '#23324A';

/** A lumpy moon rock (no two quite the same). */
/** An acorn, for Maths Quest's meadow: a brown nut under a bumpy cap. */
function acorn(cx: number, cy: number, r: number, i: number, gone = false): string {
  const tilt = [-8, 4, -3, 7, 0][i % 5];
  if (gone) return `<g class="it gone"><g transform="rotate(${tilt} ${cx} ${cy})"><path d="M${cx - r * 0.7} ${cy - r * 0.2}Q${cx - r * 0.7} ${cy + r} ${cx} ${cy + r}Q${cx + r * 0.7} ${cy + r} ${cx + r * 0.7} ${cy - r * 0.2}z" fill="#FFFFFF" stroke="#B9AE9A" stroke-width="3" stroke-dasharray="6 5"/><path d="M${cx - r * 0.85} ${cy - r * 0.2}Q${cx} ${cy - r * 1.05} ${cx + r * 0.85} ${cy - r * 0.2}z" fill="#FFFFFF" stroke="#B9AE9A" stroke-width="3" stroke-dasharray="6 5"/></g></g>`;
  return `<g class="it"><g transform="rotate(${tilt} ${cx} ${cy})"><path d="M${cx - r * 0.7} ${cy - r * 0.2}Q${cx - r * 0.7} ${cy + r} ${cx} ${cy + r}Q${cx + r * 0.7} ${cy + r} ${cx + r * 0.7} ${cy - r * 0.2}z" fill="${['#D9A066', '#A86B3C', '#D9A066'][i % 3]}" stroke="#A86B3C" stroke-width="3"/>` +
    `<path d="M${cx - r * 0.85} ${cy - r * 0.15}Q${cx} ${cy - r * 1.05} ${cx + r * 0.85} ${cy - r * 0.15}z" fill="#A86B3C" stroke="#A86B3C" stroke-width="3"/>` +
    `<path d="M${cx - r * 0.45} ${cy - r * 0.35}h${r * 0.2}M${cx - r * 0.05} ${cy - r * 0.5}h${r * 0.2}M${cx + r * 0.3} ${cy - r * 0.35}h${r * 0.2}" stroke="#A86B3C" stroke-width="2.5" stroke-linecap="round"/>` +
    `<path d="M${cx} ${cy - r * 0.6}v${-r * 0.35}" stroke="#A86B3C" stroke-width="4" stroke-linecap="round"/>` +
    `<ellipse cx="${cx - r * 0.3}" cy="${cy + r * 0.3}" rx="${r * 0.12}" ry="${r * 0.22}" fill="#fff" opacity=".35"/></g></g>`;
}

/** A fish, for the otters at Sharing Falls. */
function fish(cx: number, cy: number, r: number, i: number, gone = false): string {
  const c = gone ? '#FFFFFF' : ['#3BA7E8', '#F5A524', '#9EE6C9'][i % 3], st = gone ? '#CBD5E1' : '#23324A', d = gone ? ' stroke-dasharray="6 5"' : '';
  return `<g class="it${gone ? ' gone' : ''}"><path d="M${cx - r} ${cy}c${r * 0.5}-${r * 0.8} ${r * 1.4}-${r * 0.8} ${r * 1.7} 0-${r * 0.3} ${r * 0.8}-${r * 1.2} ${r * 0.8}-${r * 1.7} 0z" fill="${c}" stroke="${st}" stroke-width="3"${d}/><path d="M${cx + r * 0.6} ${cy}l${r * 0.45}-${r * 0.4}v${r * 0.8}z" fill="${c}" stroke="${st}" stroke-width="3" stroke-linejoin="round"${d}/>${gone ? '' : `<circle cx="${cx - r * 0.5}" cy="${cy - r * 0.1}" r="${r * 0.12}" fill="${st}"/>`}</g>`;
}

/** Things in Ezra's number stories. Cars are only cars: no faces. */
const gonePaint = (gone: boolean, fill: string) => `fill="${gone ? '#FFFFFF' : fill}" stroke="${gone ? '#CBD5E1' : INK}" stroke-width="3" stroke-linejoin="round"${gone ? ' stroke-dasharray="6 5"' : ''}`;
type Draw = (cx: number, cy: number, r: number, i: number, gone?: boolean) => string;
const item = (gone: boolean, x: number, y: number, r: number, body: string) => `<g class="it${gone ? ' gone' : ''}"><g transform="translate(${x} ${y}) scale(${r / 26})">${body}</g></g>`;
const apple: Draw = (x, y, r, i, gone = false) => item(gone, x, y, r, `<path d="M0 -12c-8-7-23-4-23 11 0 13 11 25 18 25 3 0 3-1 5-1s2 1 5 1c7 0 18-12 18-25 0-15-15-18-23-11z" ${gonePaint(gone, ['#E5484D', '#7BC74D'][i % 2])}/><path d="M0 -12c0-6 2-9 5-12" fill="none" stroke="${gone ? '#CBD5E1' : '#A86B3C'}" stroke-width="4" stroke-linecap="round"/>`);
const duck: Draw = (x, y, r, _i, gone = false) => item(gone, x, y, r, `<path d="M-24 2c3 4 9 4 13 1 0-6-4-9-4-15a12 12 0 0 1 24 0c0 5-2 7-1 9 8 1 16 6 16 12 0 9-10 14-24 14S-24 15-24 2z" transform="translate(-1 1) scale(-1 1)" ${gonePaint(gone, '#FFD84D')}/><path d="M9 -13l12 3-11 6z" transform="translate(0 2)" ${gonePaint(gone, '#F5A524')}/>${gone ? '' : `<circle cx="1" cy="-14" r="2.6" fill="${INK}"/>`}`);
const car: Draw = (x, y, r, i, gone = false) => item(gone, x, y, r, `<path d="M-25 12v-8c0-4 3-6 7-6l7-12h17l8 12c7 0 11 3 11 8v6z" ${gonePaint(gone, ['#3BA7E8', '#E5484D', '#5DB143'][i % 3])}/>${gone ? '' : '<path d="M-10 -3l4-7h4v7zM2 -3v-7h3l5 7z" fill="#BFE6FF"/>'}<circle cx="-13" cy="13" r="7" ${gonePaint(gone, '#66768D')}/><circle cx="13" cy="13" r="7" ${gonePaint(gone, '#66768D')}/>`);
const biscuit: Draw = (x, y, r, _i, gone = false) => item(gone, x, y, r, `<circle r="23" ${gonePaint(gone, '#D9A066')}/>${gone ? '' : '<g fill="#A86B3C"><circle cx="-9" cy="-8" r="3.5"/><circle cx="8" cy="-10" r="3.5"/><circle cx="0" cy="3" r="3.5"/><circle cx="-11" cy="9" r="3.5"/><circle cx="11" cy="8" r="3.5"/></g>'}`);
/** Maths Quest swaps each for its Blender picture (never the dashed ones that have gone); Number Rocket keeps the drawings. */
const pictured = (name: string, looks: number, draw: Draw): Draw => (x, y, r, i, gone = false) => (gone ? draw(x, y, r, i, true)
  : `<g class="it" transform="translate(${x} ${y})">${thingPic(looks > 1 ? `${name}_${i % looks}` : name, r, draw(0, 0, r, i).replace('class="it"', ''))}</g>`);
export const THING_ART: Record<Thing, Draw> = { acorn: pictured('acorn', 1, acorn), fish: pictured('fish', 3, fish), apple: pictured('apple', 2, apple), duck: pictured('duck', 1, duck), car: pictured('car', 3, car), biscuit: pictured('biscuit', 1, biscuit) };
/** "fish", but "ducks". */
const manyOf = (t: Thing) => (t === 'fish' ? t : `${t}s`);

function rock(cx: number, cy: number, r: number, i: number, gone = false): string {
  const k = [0.92, 1, 0.88, 1.05, 0.95][i % 5];
  const path = `M${cx - r} ${cy + r * 0.1}C${cx - r} ${cy - r * 0.8} ${cx - r * 0.2} ${cy - r * k} ${cx + r * 0.3} ${cy - r * 0.9}C${cx + r} ${cy - r * 0.7} ${cx + r * 1.05} ${cy + r * 0.3} ${cx + r * 0.7} ${cy + r * 0.75}C${cx + r * 0.2} ${cy + r * 1.05} ${cx - r * 0.8} ${cy + r * 0.95} ${cx - r} ${cy + r * 0.1}z`;
  const fill = gone ? '#FFFFFF' : ['#C9A7FF', '#94A3B8', '#C9A7FF', '#94A3B8'][i % 4];
  return `<g class="it${gone ? ' gone' : ''}"><path d="${path}" fill="${fill}" stroke="${gone ? '#CBD5E1' : '#5B3FA8'}" stroke-width="3" ${gone ? 'stroke-dasharray="6 5"' : ''}/>` +
    (gone ? `<path d="M${cx + r * 0.6} ${cy - r * 0.9}l${r * 0.5} ${-r * 0.6}" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round"/>` : `<circle cx="${cx - r * 0.3}" cy="${cy - r * 0.15}" r="${r * 0.18}" fill="#5B3FA8" opacity=".45"/><circle cx="${cx + r * 0.35}" cy="${cy + r * 0.3}" r="${r * 0.12}" fill="#5B3FA8" opacity=".45"/>`) + '</g>';
}

/** Rocks in rows of five, like a ten frame without the frame. */
function rockRows(n: number, ox: number, oy: number, r = 26, gone = 0, item?: Thing): { body: string; w: number; h: number } {
  const draw = item ? THING_ART[item] : rock;
  const per = 5, gap = r * 2.4;
  let body = '';
  for (let i = 0; i < n; i++) body += draw(ox + r + 6 + (i % per) * gap, oy + r + 6 + Math.floor(i / per) * gap, r, i, i >= n - gone);
  const cols = Math.min(per, Math.max(1, n));
  return { body, w: cols * gap + 12 - (gap - 2 * r), h: Math.ceil(Math.max(1, n) / per) * gap + 12 - (gap - 2 * r) };
}

function counter(cx: number, cy: number, r: number, colour: string): string {
  return `<circle class="it" cx="${cx}" cy="${cy}" r="${r}" fill="${colour}" stroke="rgba(0,0,0,.2)" stroke-width="3"/>`;
}

const DICE: Record<number, [number, number][]> = {
  1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

/** One hand with some fingers up (thumb first). */
/**
 * One hand, palm towards us, thumb on the left (mirrored for the other hand).
 * Every finger and the thumb grow out of the palm: raised ones stand up from
 * a point inside the palm, folded ones show only their knuckles, and a folded
 * thumb lies across the palm. Raised ones are wrapped in `.it`, so the count
 * highlight can scale them without undoing their tilt.
 */
const HAND_W = 170;
function hand(ox: number, up: number, mirror: boolean): string {
  const skin = '#FFC2A1', fold = '#FFC2A1', line = 'stroke="#A86B3C" stroke-width="3"';
  const thumbUp = up >= 5;
  const fingers = [
    { cx: 62, w: 20, h: 78, rot: -8 },
    { cx: 84, w: 20, h: 88, rot: -2 },
    { cx: 106, w: 20, h: 80, rot: 4 },
    { cx: 126, w: 18, h: 62, rot: 10 },
  ];
  let body = '';
  // The thumb (last to go up, at 5), standing out from the side of the palm
  if (thumbUp) body += `<g class="it"><rect x="40" y="70" width="22" height="72" rx="11" fill="${skin}" ${line} transform="rotate(-35 51 138)"/></g>`;
  fingers.forEach((f, k) => {
    const isUp = k < up;
    body += isUp
      ? `<g class="it"><rect x="${f.cx - f.w / 2}" y="${112 - f.h}" width="${f.w}" height="${f.h + 6}" rx="${f.w / 2}" fill="${skin}" ${line} transform="rotate(${f.rot} ${f.cx} 112)"/></g>`
      : `<rect x="${f.cx - f.w / 2}" y="76" width="${f.w}" height="34" rx="${f.w / 2}" fill="${fold}" ${line}/>`;
  });
  body += `<rect x="44" y="86" width="96" height="86" rx="34" fill="${skin}" ${line}/><rect x="52" y="152" width="80" height="38" rx="10" fill="#F5A524"/>`;
  // A folded thumb lies across the palm
  if (!thumbUp) body += `<rect x="52" y="118" width="58" height="22" rx="11" fill="${fold}" ${line} transform="rotate(-12 81 129)"/>`;
  return `<g transform="translate(${ox} 0)${mirror ? ` translate(${HAND_W} 0) scale(-1 1)` : ''}">${body}</g>`;
}

const SHAPE_NAMES: Record<string, string> = { circle: 'circle', square: 'square', triangle: 'triangle', star: 'star', rect: 'rectangle', diamond: 'diamond' };
export const shapeName = (code: string) => { const [c, s] = code.split('-'); return `${c} ${SHAPE_NAMES[s] ?? s}`; };

function shape(code: string, cx: number, cy: number, r: number): string {
  const [c, s] = code.split('-');
  const fill = COLOUR_HEX[c] ?? c, st = `fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
  switch (s) {
    case 'circle': return `<circle cx="${cx}" cy="${cy}" r="${r}" ${st}/>`;
    case 'square': return `<rect x="${cx - r * 0.9}" y="${cy - r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" rx="4" ${st}/>`;
    case 'rect': return `<rect x="${cx - r * 1.2}" y="${cy - r * 0.65}" width="${r * 2.4}" height="${r * 1.3}" rx="4" ${st}/>`;
    case 'triangle': return `<path d="M${cx} ${cy - r}L${cx + r * 1.05} ${cy + r * 0.85}H${cx - r * 1.05}z" ${st}/>`;
    case 'diamond': return `<path d="M${cx} ${cy - r}L${cx + r * 0.8} ${cy}L${cx} ${cy + r}L${cx - r * 0.8} ${cy}z" ${st}/>`;
    default: { // star
      let d = '';
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const rr = i % 2 ? r * 0.45 : r; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`; }
      return `<path d="${d}z" ${st}/>`;
    }
  }
}

/** Things to compare by size: a rocket, a brick tower or a space snake. */
function thing(item: string, colour: string, size: number): { body: string; w: number; h: number } {
  const fill = COLOUR_HEX[colour] ?? colour;
  if (item === 'tower') {
    let body = '';
    for (let i = 0; i < size; i++) body += `<rect class="it" x="10" y="${10 + (size - 1 - i) * 26}" width="56" height="24" rx="4" fill="${fill}" stroke="${INK}" stroke-width="3"/><circle cx="26" cy="${10 + (size - 1 - i) * 26 - 2}" r="0" />`;
    return { body, w: 76, h: size * 26 + 18 };
  }
  if (item === 'snake') {
    const len = 40 + size * 34;
    const body = `<path d="M20 40 ${Array.from({ length: Math.ceil(len / 40) }, (_, i) => `q 20 ${i % 2 ? 22 : -22} 40 0`).join(' ')}" fill="none" stroke="${fill}" stroke-width="22" stroke-linecap="round"/><circle cx="${20 + Math.ceil(len / 40) * 40}" cy="40" r="15" fill="${fill}" stroke="${INK}" stroke-width="3"/><circle cx="${24 + Math.ceil(len / 40) * 40}" cy="35" r="3.5" fill="${INK}"/>`;
    return { body, w: Math.ceil(len / 40) * 40 + 50, h: 80 };
  }
  // A rocket standing up: taller with size
  const h = 50 + size * 26;
  const body = `<path d="M40 8c18 14 22 ${h * 0.4} 18 ${h - 10}H22C18 ${h * 0.4} 22 22 40 8z" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>` +
    `<circle cx="40" cy="${18 + h * 0.18}" r="9" fill="#BFE6FF" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M22 ${h - 30}l-14 22h16zM58 ${h - 30}l14 22H56z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M30 ${h - 2}c0 8 4 14 10 18 6-4 10-10 10-18z" fill="#F5A524"/><path d="M40 8c8 6 12 12 14 20H26c2-8 6-14 14-20z" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
  return { body, w: 80, h: h + 24 };
}

function crate(cx: number, cy: number, colour: string): string {
  const fill = COLOUR_HEX[colour] ?? colour;
  return `<rect x="${cx - 32}" y="${cy - 56}" width="64" height="56" rx="6" fill="${fill}" stroke="${INK}" stroke-width="4"/><path d="M${cx - 32} ${cy - 56}l64 56M${cx + 32} ${cy - 56}l-64 56" stroke="rgba(0,0,0,.22)" stroke-width="4"/>`;
}

export function rocketVisual(v: Visual): string | null {
  switch (v.kind) {
    case 'rocks': {
      const g = rockRows(v.n, 4, 4, 26, v.gone ?? 0, v.item);
      const things = v.item ? manyOf(v.item) : 'moon rocks';
      return svg(Math.max(g.w + 8, 80), g.h + 8, g.body, `${v.n} ${things}${v.gone ? `, ${v.gone} ${v.item ? 'gone' : 'flying away'}` : ''}`, 'nr-rocks');
    }
    case 'tenframe': {
      const of = v.of ?? 10, cell = 64, cols = 5, rows = of / 5;
      if (of === 20) {
        // Two frames side by side: a whole ten, and some more
        const w = cols * cell + 16, gap = 28;
        const one = (n: number, colour: string) => Array.from({ length: 10 }, (_, i) => {
          const x = 8 + (i % 5) * cell, y = 8 + Math.floor(i / 5) * cell;
          return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="none" stroke="${INK}" stroke-width="2.5"/>${i < n ? counter(x + cell / 2, y + cell / 2, 22, colour) : ''}`;
        }).join('');
        const box = `<rect x="4" y="4" width="${w - 8}" height="${2 * cell + 8}" rx="12" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/>`;
        return svg(w * 2 + gap, 2 * cell + 16, `${box}${one(Math.min(10, v.n), '#E5484D')}<g transform="translate(${w + gap} 0)">${box}${one(Math.max(0, v.n - 10), '#3BA7E8')}</g>`, `Two ten frames with ${v.n} counters`, 'nr-frame');
      }
      let body = `<rect x="4" y="4" width="${cols * cell + 8}" height="${rows * cell + 8}" rx="12" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/>`;
      for (let i = 0; i < of; i++) {
        const x = 8 + (i % cols) * cell, y = 8 + Math.floor(i / cols) * cell;
        body += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="none" stroke="${INK}" stroke-width="2.5"/>`;
        if (i < v.n) body += counter(x + cell / 2, y + cell / 2, 22, i < 5 ? '#E5484D' : '#3BA7E8');
      }
      return svg(cols * cell + 16, rows * cell + 16, body, `A ten frame with ${v.n} counters`, 'nr-frame');
    }
    case 'dice': {
      let body = `<rect x="6" y="6" width="168" height="168" rx="30" fill="#FFFFFF" stroke="${INK}" stroke-width="6"/>`;
      for (const [x, y] of DICE[v.n] ?? []) body += counter(40 + x * 50, 40 + y * 50, 17, INK);
      return svg(180, 180, body, `A dice showing ${v.n}`, `nr-dice${v.flash ? ' flash' : ''}`);
    }
    case 'fingers': {
      const a = Math.min(5, v.n), b = Math.max(0, v.n - 5);
      return svg(v.n > 5 ? HAND_W * 2 + 10 : HAND_W, 196, hand(0, a, false) + (v.n > 5 ? hand(HAND_W + 10, b, true) : ''), `${v.n} fingers`, 'nr-hands');
    }
    case 'groups': {
      const A = rockRows(v.a, 14, 14, 22, 0, v.item), B = rockRows(v.b, 0, 14, 22, 0, v.item);
      const wa = A.w + 28, wb = B.w + 28, h = Math.max(A.h, B.h) + 28;
      const body = `<rect x="4" y="4" width="${wa - 8}" height="${h - 8}" rx="24" fill="#C9A7FF" fill-opacity=".4" stroke="#8B5CF6" stroke-width="3"/>${A.body}` +
        `<text x="${wa + 22}" y="${h / 2 + 16}" font-size="48" font-weight="700" text-anchor="middle" fill="${INK}">+</text>` +
        `<g transform="translate(${wa + 44} 0)"><rect x="4" y="4" width="${wb - 8}" height="${h - 8}" rx="24" fill="#BFE6FF" stroke="#3BA7E8" stroke-width="3"/><g transform="translate(14 0)">${B.body}</g></g>`;
      return svg(wa + wb + 44, h, body, `${v.a} and ${v.b} ${v.item ? manyOf(v.item) : 'rocks'}`, 'nr-groups');
    }
    case 'pattern': {
      const r = 30, gap = 84;
      let body = '';
      v.items.forEach((code, i) => { body += shape(code, 46 + i * gap, 50, r); });
      const x = 46 + v.items.length * gap;
      body += `<rect x="${x - 36}" y="14" width="72" height="72" rx="14" fill="#FFFFFF" stroke="#94A3B8" stroke-width="4" stroke-dasharray="8 6"/><text x="${x}" y="64" font-size="40" text-anchor="middle" fill="#94A3B8" font-weight="700">?</text>`;
      return svg(x + 50, 100, body, `A pattern: ${v.items.map(shapeName).join(', ')}, then what?`, 'nr-pattern');
    }
    case 'shape':
      return svg(100, 100, shape(v.code, 50, 52, 36), shapeName(v.code), 'nr-shape');
    case 'thing': {
      const t = thing(v.item, v.colour, v.size);
      const W = v.item === 'snake' ? 380 : 90, H = v.item === 'snake' ? 80 : v.item === 'tower' ? 280 : 340;
      // Same canvas for every choice, standing on the ground, so sizes compare fairly
      return svg(W, H, `<g transform="translate(${(W - t.w) / 2} ${H - t.h})">${t.body}</g>`, `${v.colour} ${v.item}`, 'nr-thing');
    }
    case 'balance': {
      const tilt = v.heavy === 'left' ? -12 : 12;
      const body = `<path d="M150 200l-34 30h68z" fill="#94A3B8" stroke="${INK}" stroke-width="4"/><rect x="144" y="70" width="12" height="134" fill="#94A3B8" stroke="${INK}" stroke-width="3"/>` +
        `<g transform="rotate(${-tilt} 150 76)"><rect x="20" y="70" width="260" height="12" rx="6" fill="#66768D" stroke="${INK}" stroke-width="3"/>` +
        `<g transform="rotate(${tilt} 50 82)"><path d="M50 82v20" stroke="${INK}" stroke-width="3"/><rect x="10" y="100" width="80" height="10" rx="4" fill="#66768D"/>${crate(50, 100, v.left)}</g>` +
        `<g transform="rotate(${tilt} 250 82)"><path d="M250 82v20" stroke="${INK}" stroke-width="3"/><rect x="210" y="100" width="80" height="10" rx="4" fill="#66768D"/>${crate(250, 100, v.right)}</g></g>` +
        `<circle cx="150" cy="76" r="9" fill="${INK}"/>`;
      return svg(300, 240, body, `A balance: the ${v.heavy === 'left' ? v.left : v.right} crate is lower`, 'nr-balance');
    }
    case 'numberline': {
      const W = 620, x0 = 36, x1 = W - 36, span = v.max - v.min;
      const X = (n: number) => x0 + ((n - v.min) / span) * (x1 - x0);
      let body = `<path d="M${x0 - 16} 70H${x1 + 16}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
      for (let n = v.min; n <= v.max + 1e-9; n += v.step) body += `<path d="M${X(n)} 58v24" stroke="${INK}" stroke-width="3"/>`;
      for (const n of v.labels) body += `<text x="${X(n)}" y="116" font-size="28" text-anchor="middle" fill="${INK}" font-weight="700">${n}</text>`;
      if (v.gap !== undefined) body += `<rect x="${X(v.gap) - 24}" y="88" width="48" height="40" rx="8" fill="#FFF8EC" stroke="#F5A524" stroke-width="3"/><text x="${X(v.gap)}" y="118" font-size="28" text-anchor="middle" fill="#A86B3C" font-weight="700">?</text>`;
      if (v.jumps) for (let i = 1; i < v.jumps.length; i++) { const a = X(v.jumps[i - 1]), b = X(v.jumps[i]), top = Math.max(6, 54 - Math.abs(b - a) * 0.5); body += `<path class="it" d="M${a} 54Q${(a + b) / 2} ${2 * top - 54} ${b} 54" fill="none" stroke="#8B5CF6" stroke-width="5" stroke-linecap="round"/><circle cx="${b}" cy="54" r="6" fill="#8B5CF6"/>`; }
      if (v.arrow !== undefined) body += `<path d="M${X(v.arrow)} 50l-14 -26h28z" fill="#E5484D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
      return svg(W, 136, body, `A number line from ${v.min} to ${v.max}`, 'nr-line');
    }
    case 'column': {
      // Column sum, with the answer filled in for `done` columns (ones first) and any carries or exchanges
      const a = String(v.a).padStart(3, ' '), b = String(v.b).padStart(3, ' ');
      const res = v.op === '+' ? v.a + v.b : v.a - v.b;
      const r = String(res).padStart(v.op === '+' && res > 999 ? 4 : 3, ' ');
      const cw = 62, ox = 70 + (r.length > 3 ? cw : 0);
      const done = v.done ?? 0;
      let body = `<rect x="${ox - 4}" y="0" width="${cw}" height="236" rx="8" fill="#BFE6FF"/><rect x="${ox - 4 + cw}" y="0" width="${cw}" height="236" rx="8" fill="#FFF1A8"/><rect x="${ox - 4 + cw * 2}" y="0" width="${cw}" height="236" rx="8" fill="#9EE6C9" fill-opacity=".5"/>`;
      body += ['H', 'T', 'O'].map((t, i) => `<text x="${ox + 27 + i * cw}" y="28" font-size="22" text-anchor="middle" fill="#66768D" font-weight="700">${t}</text>`).join('');
      const row = (s: string, y: number, fill = INK) => s.split('').map((ch, i) => `<text x="${ox + 27 + (i - (s.length - 3)) * cw}" y="${y}" font-size="46" text-anchor="middle" fill="${fill}" font-weight="700">${ch.trim()}</text>`).join('');
      body += row(a, 82) + row(b, 140) + `<text x="${ox - 30}" y="140" font-size="46" text-anchor="middle" fill="${INK}" font-weight="700">${v.op}</text>`;
      body += `<path d="M${ox - 50} 158H${ox + cw * 3}" stroke="${INK}" stroke-width="4"/><path d="M${ox - 50} 228H${ox + cw * 3}" stroke="${INK}" stroke-width="4"/>`;
      // Answer digits, ones first
      const shown = r.split('').map((ch, i) => (r.length - 1 - i < done || (done >= 3 && r.length > 3) ? ch : ' ')).join('');
      body += row(shown, 218, '#5DB143');
      // Carries (addition, written small under the line) or exchanges (subtraction: the digit crossed out with its new value above, and a small 1 by the digit that borrowed)
      const da = String(v.a).padStart(3, '0'), db = String(v.b).padStart(3, '0');
      const X = (col: number) => ox + 27 + col * cw;
      let carry = 0;
      for (let col = 2; col >= 0 && 2 - col < done; col--) {
        const x = +da[col], y = +db[col];
        if (v.op === '+') {
          carry = x + y + carry >= 10 ? 1 : 0;
          if (carry && col > 0) body += `<text x="${X(col - 1) + 16}" y="178" font-size="20" text-anchor="middle" fill="#E5484D" font-weight="700">1</text>`;
        } else {
          const top = x - carry;
          if (carry) body += `<path d="M${X(col) - 14} 74l26 -24" stroke="#E5484D" stroke-width="4"/><text x="${X(col) + 22}" y="50" font-size="22" text-anchor="middle" fill="#E5484D" font-weight="700">${top < 0 ? 9 : top}</text>`;
          carry = top < y ? 1 : 0;
          if (carry && col > 0) body += `<text x="${X(col) - 24}" y="66" font-size="20" text-anchor="middle" fill="#E5484D" font-weight="700">1</text>`;
        }
      }
      return svg(ox + cw * 3 + 10, 236, body, `${v.a} ${v.op === '+' ? 'add' : 'subtract'} ${v.b}, in columns`, 'nr-column');
    }
    case 'fractions': {
      const W = 380;
      let body = '';
      v.list.forEach(([num, den], k) => {
        const part = W / den, y = 10 + k * 76;
        for (let i = 0; i < den; i++) body += `<rect x="${10 + i * part}" y="${y}" width="${part}" height="54" fill="${i < num ? ['#C9A7FF', '#9EE6C9', '#FFF1A8'][k % 3] : '#FFFFFF'}" stroke="#5B3FA8" stroke-width="3"/>`;
        body += `<text x="${W + 26}" y="${y + 38}" font-size="28" fill="${INK}" font-weight="700">${num}/${den}</text>`;
      });
      return svg(W + 80, v.list.length * 76 + 10, body, v.list.map(([n, d]) => `${n} out of ${d} parts`).join(' and '), 'nr-fracs');
    }
    case 'ruler': {
      const k = 520 / v.max, ox = 20;
      let body = `<rect x="${ox}" y="80" width="${v.max * k}" height="58" rx="6" fill="#FFF1A8" stroke="${INK}" stroke-width="3"/>`;
      for (let i = 0; i <= v.max; i++) body += `<path d="M${ox + i * k} 80v${i % 5 === 0 ? 26 : 16}" stroke="${INK}" stroke-width="2.5"/><text x="${ox + i * k}" y="130" font-size="${v.max > 12 ? 15 : 20}" text-anchor="middle" fill="${INK}" font-weight="700">${i}</text>`;
      // A space pencil lying along the ruler from 0
      const L = v.length * k;
      body += `<rect x="${ox}" y="40" width="${L - 22}" height="28" rx="6" fill="#3BA7E8" stroke="${INK}" stroke-width="3"/><path d="M${ox + L - 22} 40l22 14-22 14z" fill="#FFC2A1" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${ox + L - 6} 50l6 4-6 4z" fill="${INK}"/>`;
      return svg(v.max * k + 40, 146, body, `A pencil on a ruler`, 'nr-ruler');
    }
    default:
      return null;
  }
}
