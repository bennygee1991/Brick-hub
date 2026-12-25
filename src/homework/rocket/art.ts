/**
 * Number Rocket's own characters and things, drawn as SVG: Captain Nova (a
 * young space explorer), Beep (a little robot helper), the planets, and the
 * rocket that gets one part back for every planet mended.
 */
import { COVER, padlock, sleepy } from '../worlds/locked';
import { planetPic, shipPic } from './blender';
import { PLANETS, type Planet } from './planets';

const INK = '#23324A';

export const NOVA = `<svg class="nr-nova" viewBox="0 0 120 150" role="img" aria-label="Captain Nova" xmlns="http://www.w3.org/2000/svg">
  <path d="M30 150v-34c0-18 14-30 30-30s30 12 30 30v34z" fill="#F5A524" stroke="${INK}" stroke-width="4"/>
  <path d="M44 96h32v22H44z" fill="#FFF8EC" stroke="${INK}" stroke-width="3" rx="4"/>
  <path d="M60 100l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFD84D" stroke="#F5A524" stroke-width="2" stroke-linejoin="round"/>
  <path d="M30 118l-14 18M90 118l14 18" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
  <path d="M30 118l-14 18M90 118l14 18" stroke="#F5A524" stroke-width="6" stroke-linecap="round"/>
  <circle cx="60" cy="50" r="44" fill="#3BA7E8" stroke="${INK}" stroke-width="4"/>
  <circle cx="60" cy="54" r="36" fill="#BFE6FF"/>
  <circle cx="33" cy="38" r="11" fill="${INK}"/><circle cx="87" cy="38" r="11" fill="${INK}"/>
  <circle cx="60" cy="54" r="30" fill="#A86B3C"/>
  <path d="M30 50c2-20 18-30 32-28 14 2 26 12 28 26-10-8-22-10-34-6-10 4-18 6-26 8z" fill="#23324A"/>
  <circle cx="49" cy="56" r="4.5" fill="${INK}"/><circle cx="71" cy="56" r="4.5" fill="${INK}"/>
  <circle cx="50.5" cy="54.5" r="1.5" fill="#fff"/><circle cx="72.5" cy="54.5" r="1.5" fill="#fff"/>
  <path d="M50 68c6 6 14 6 20 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="42" cy="64" r="4" fill="#F2729B" opacity=".4"/><circle cx="78" cy="64" r="4" fill="#F2729B" opacity=".4"/>
  <path d="M30 26c8-10 18-14 30-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>
</svg>`;

export const BEEP = `<svg class="nr-beep" viewBox="0 0 100 110" role="img" aria-label="Beep the robot" xmlns="http://www.w3.org/2000/svg">
  <path d="M50 20c-5-3 5-5 0-8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><g class="nr-beep-light"><circle cx="50" cy="7" r="7" fill="#FFD84D" stroke="${INK}" stroke-width="3" stroke-dasharray="3 1.5"/></g>
  <rect x="14" y="18" width="72" height="56" rx="22" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/>
  <rect x="24" y="28" width="52" height="34" rx="14" fill="#23324A"/>
  <circle cx="40" cy="44" r="6" fill="#7DD3FC"/><circle cx="60" cy="44" r="6" fill="#7DD3FC"/>
  <path d="M42 54c5 4 11 4 16 0" fill="none" stroke="#7DD3FC" stroke-width="3" stroke-linecap="round"/>
  <rect x="26" y="74" width="48" height="22" rx="8" fill="#3BA7E8" stroke="${INK}" stroke-width="4"/>
  <circle cx="30" cy="100" r="8" fill="#66768D" stroke="${INK}" stroke-width="3"/><circle cx="70" cy="100" r="8" fill="#66768D" stroke="${INK}" stroke-width="3"/>
  <path d="M14 46H4M86 46h10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
</svg>`;

/** A planet picture. A locked one is asleep under a cloud, in its own colours. */
export function planetSvg(p: Planet, locked = false): string {
  const [base, mark, glow] = p.look;
  const id = `g-${p.id}${locked ? '-l' : ''}`;
  let body = `<defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${glow}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${mark}"/></radialGradient></defs>`;
  if (p.rings) body += `<ellipse cx="60" cy="62" rx="58" ry="14" fill="none" stroke="${glow}" stroke-width="7" transform="rotate(-14 60 62)"/>`;
  // The comet's tail: little picture cards on a string
  const cards = [[14, 100, -14], [24, 80, 10], [40, 96, -6]].map(([x, y, a], i) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-10" y="-13" width="20" height="26" rx="4" fill="#FFF1A8" stroke="${INK}" stroke-width="3"/>${['<circle r="4.5" fill="#E5484D"/>', '<rect x="-4.5" y="-4.5" width="9" height="9" fill="#3BA7E8"/>', '<path d="M0 -5l5 9H-5z" fill="#F5A524"/>'][i]}</g>`).join('');
  if (p.id === 'stories') body += `<path d="M46 66C30 78 20 90 8 114M62 88C50 94 44 102 34 116" fill="none" stroke="${mark}" stroke-width="9" stroke-linecap="round"/>${cards}`;
  const r = p.id === 'bonds' ? 30 : p.id === 'stories' ? 34 : 44, cy = p.id === 'stories' ? 54 : 60;
  body += `<circle cx="60" cy="${cy}" r="${r}" fill="url(#${id})" stroke="${INK}" stroke-width="4"/>`;
  // Each planet has its own markings
  const m = mark;
  switch (p.id) {
    case 'number': body += `<circle cx="44" cy="48" r="8" fill="${m}" opacity=".55"/><circle cx="72" cy="70" r="11" fill="${m}" opacity=".5"/><circle cx="66" cy="38" r="5" fill="${m}" opacity=".5"/>`; break;
    case 'add': body += `<path d="M38 60h44M60 38v44" stroke="${m}" stroke-width="9" stroke-linecap="round" opacity=".55"/>`; break;
    case 'sub': body += `<path d="M22 50c14-8 30 8 44 0s22-6 32 2M22 70c14-8 30 8 44 0s22-6 32 2" fill="none" stroke="${m}" stroke-width="7" stroke-linecap="round" opacity=".55"/>`; break;
    case 'pattern': body += `<circle cx="42" cy="50" r="6" fill="${m}" opacity=".6"/><rect x="54" y="44" width="12" height="12" fill="${m}" opacity=".6"/><circle cx="78" cy="50" r="6" fill="${m}" opacity=".6"/><rect x="36" y="66" width="12" height="12" fill="${m}" opacity=".6"/><circle cx="60" cy="72" r="6" fill="${m}" opacity=".6"/><rect x="72" y="66" width="12" height="12" fill="${m}" opacity=".6"/>`; break;
    case 'fraction': body += `<path d="M60 16v88M16 60h88M29 29l62 62" stroke="${m}" stroke-width="5" opacity=".5"/>`; break;
    // Moon Base: craters, and a little cardboard dome on top
    case 'measure': body += `<circle cx="38" cy="66" r="7" fill="${m}" opacity=".5"/><circle cx="78" cy="78" r="9" fill="${m}" opacity=".5"/><circle cx="58" cy="86" r="5" fill="${m}" opacity=".5"/><path d="M40 28a20 20 0 0 1 40 0z" fill="#FFF8EC" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M55 28v-8a5 5 0 0 1 10 0v8z" fill="#F5A524" stroke="${INK}" stroke-width="3"/>`; break;
    // Bond Belt: pairs of round asteroids going round
    case 'bonds': body += [[12, 62], [24, 76], [50, 100], [68, 101], [97, 76], [109, 60], [92, 30], [76, 21], [30, 30], [44, 20]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 7 : 9}" fill="${i % 4 < 2 ? glow : base}" stroke="${INK}" stroke-width="3"/>`).join('') + `<circle cx="50" cy="52" r="5" fill="${m}" opacity=".5"/><circle cx="70" cy="68" r="7" fill="${m}" opacity=".5"/>`; break;
    case 'stories': body += `<path d="M44 40c8-8 22-10 32-2M40 54c10-8 30-8 40 0" fill="none" stroke="${m}" stroke-width="6" stroke-linecap="round"/>`; break;
  }
  if (p.rings) body += `<path d="M6 76c30 4 80-8 108-30" fill="none" stroke="${glow}" stroke-width="7" stroke-linecap="round" transform="rotate(0 60 62)"/>`;
  // Fast asleep, with its eyes shut
  body = planetPic(p.id, locked, locked ? sleepy(body) : body);
  if (locked) body += `<g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M38 46c3 5 10 5 13 0M69 46c3 5 10 5 13 0"/><path d="M96 22h9l-9 10h9M108 6h7l-7 8h7" stroke="#FFF1A8" stroke-width="3.5"/></g>${COVER.cloud}${padlock(60, 76)}`;
  return `<svg class="nr-planet-art" viewBox="0 0 120 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

/** The rocket's parts, in the order the planets give them. */
export const PART_ORDER: string[] = PLANETS.map((p) => p.part.id);

/** How one part is painted: its colour once mended, or plain paper. */
type Paint = (fill: string) => string;
interface PartArt {
  /** Behind the body, or stuck on the front. */
  layer: 'back' | 'front';
  /** Where the question mark sits until it is mended. */
  ask: [number, number];
  draw(paint: Paint, on: boolean): string;
}
const shine = (d: string) => `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
/** A cardboard-box rocket: a paper cup nose, a bottle-top window, foil tubes and a lolly-stick flag. */
const PART_ART: Record<string, PartArt> = {
  nose: { layer: 'front', ask: [80, 30], draw: (p, on) => `<path d="M80 6c-14 8-24 20-30 40h60C104 26 94 14 80 6z" ${p('#E5484D')}/>${on ? shine('M66 38c3-8 7-14 12-19') : ''}` },
  window: { layer: 'front', ask: [80, 84], draw: (p, on) => `<circle cx="80" cy="84" r="19" ${p('#FFFFFF')}/>${on ? `<circle cx="80" cy="84" r="12" fill="#BFE6FF" stroke="${INK}" stroke-width="3"/>${shine('M74 84c0-4 2-6 5-7')}` : ''}` },
  fins: { layer: 'back', ask: [32, 180], draw: (p, on) => `<path d="M52 146l-28 46h30zM108 146l28 46h-30z" ${p('#F5A524')}/>${on ? shine('M46 166l-10 18') : ''}` },
  boosters: { layer: 'back', ask: [26, 132], draw: (p, on) => `<path d="M16 116a10 10 0 0 1 20 0v40H16zM124 116a10 10 0 0 1 20 0v40h-20z" ${p('#CBD5E1')}/>${on ? `<path d="M16 126h20M16 144h20M124 126h20M124 144h20" stroke="#66768D" stroke-width="5"/>` : ''}<path d="M36 134h14M124 134h-14" stroke="${INK}" stroke-width="4" opacity="${on ? 1 : 0.6}"/>` },
  engine: { layer: 'back', ask: [80, 194], draw: (p, on) => `<path d="M56 180h48l-8 25H64z" ${p('#66768D')}/>${on ? shine('M66 188l3 10') : ''}` },
  flag: { layer: 'back', ask: [97, -9], draw: (p, on) => `<path d="M80 10V-20" stroke="${on ? '#A86B3C' : INK}" stroke-width="5" stroke-linecap="round" opacity="${on ? 1 : 0.6}"/><path d="M82 -21h32l-8 11 8 11H82z" ${p('#7BC74D')}/>${on ? shine('M88 -15h14') : ''}` },
  radio: { layer: 'back', ask: [132, 72], draw: (p, on) => `<path d="M108 92l16-12" stroke="${INK}" stroke-width="5" opacity="${on ? 1 : 0.6}"/><circle cx="132" cy="72" r="15" ${p('#FFFFFF')}/>${on ? '<circle cx="132" cy="72" r="7" fill="#7DD3FC"/>' : ''}` },
  seats: { layer: 'front', ask: [80, 138], draw: (p, on) => `<path d="M58 154v-20a10 10 0 0 1 20 0v20zM82 154v-20a10 10 0 0 1 20 0v20z" ${p('#F2729B')}/>${on ? shine('M64 134v8M88 134v8') : ''}` },
};

const OWN: Paint = (fill) => `fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
const FLAME = '<path d="M64 204c2 13 9 20 16 26 7-6 14-13 16-26z" fill="#F5A524"/><path d="M72 204c1 8 4 12 8 16 4-4 7-8 8-16z" fill="#FFF1A8"/>';
/** One part by itself, for its sticker. */
const PART_VIEW: Record<string, string> = { nose: '40 0 80 56', window: '52 56 56 56', fins: '14 136 132 66', boosters: '4 96 152 70', engine: '40 172 80 62', flag: '66 -32 60 50', radio: '96 48 60 52', seats: '46 114 68 50' };
export const partSvg = (id: string): string => `<svg viewBox="${PART_VIEW[id]}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${shipPic(id, true, PART_ART[id].draw(OWN, true))}</svg>`;

const BODY = `<path d="M50 70c0-10 2-18 6-26h48c4 8 6 16 6 26v112H50z" fill="#3BA7E8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M52 108h56v11H52z" fill="#FFF8EC"/><path d="M50 162h60" stroke="${INK}" stroke-width="3" opacity=".3"/>
    <path d="M57 60v112" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".45"/>`;
/** The crew's rocket. A part not mended yet is a paper template with a question mark; `glow` makes a part shine (just mended). */
export function rocketSvg(parts: Set<string>, glow?: string, order: string[] = PART_ORDER): string {
  const draw = (id: string) => {
    const art = PART_ART[id];
    if (!art) return '';
    const on = parts.has(id), [x, y] = art.ask;
    const paint: Paint = (fill) => (on ? OWN(fill) : `fill="#FFF8EC" stroke="${INK}" stroke-opacity=".6" stroke-width="3" stroke-dasharray="7 6" stroke-linejoin="round"`);
    const ask = on ? '' : `<g class="nr-ask" transform="translate(${x} ${y})"><circle r="9" fill="#FFF1A8" stroke="${INK}" stroke-width="2"/><path d="M-3 -2.5a3 3 0 1 1 4.5 2.5c-1.200.8-1.500 1.200-1.500 2.200M0 5v.1" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/></g>`;
    return `<g data-part="${id}"${on && glow === id ? ' class="nr-glow"' : ''}>${on && id === 'engine' ? `<g class="nr-flame">${shipPic('flame', true, FLAME)}</g>` : ''}${shipPic(id, on, art.draw(paint, on))}${ask}</g>`;
  };
  const layer = (l: PartArt['layer']) => order.filter((id) => PART_ART[id]?.layer === l).map(draw).join('');
  const got = order.filter((id) => parts.has(id)).length;
  return `<svg class="nr-rocket" viewBox="0 -28 160 262" role="img" aria-label="The rocket: ${got} of ${order.length} parts mended" xmlns="http://www.w3.org/2000/svg">
    ${layer('back')}
    ${shipPic('base', true, BODY)}
    ${layer('front')}
  </svg>`;
}
