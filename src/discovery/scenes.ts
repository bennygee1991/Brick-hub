/**
 * Big museum scenes for "Investigate": each is a drawing (200 x 130) with
 * named parts the children find by tapping. Every part is a button over the
 * picture, so it works by touch and by keyboard. All drawings are original.
 */
import { SCIENCE_SCENES } from './scenes2';
import { BATCH2_SCENES } from './scenes3';
import { BATCH3_SCENES } from './scenes4';

const INK = '#2F3B52';
const st = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const W = 200, H = 130;
const frame = (bg: string, body: string, label: string) => `<svg class="mu-scene-art" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${bg}${body}</svg>`;

export interface Spot { id: string; name: string; x: number; y: number }
export interface Scene { svg: string; spots: Spot[] }
/** How far from a part's centre still counts (scene units); parts are at least twice this apart. */
export const SPOT_R = 16;

// ---------------------------------------------------------------- sunflower
function petals(cx: number, cy: number, r1: number, r2: number, n = 16): string {
  let s = '';
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1, x2 = cx + Math.cos(a) * r2, y2 = cy + Math.sin(a) * r2;
    const nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6;
    s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${(x1 + (x2 - x1) / 2 + nx).toFixed(1)} ${(y1 + (y2 - y1) / 2 + ny).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}Q${(x1 + (x2 - x1) / 2 - nx).toFixed(1)} ${(y1 + (y2 - y1) / 2 - ny).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}z" fill="#FFD84D" stroke="#F5A524" stroke-width="1.5"/>`;
  }
  return s;
}
export const SUNFLOWER_SCENE: Scene = {
  svg: frame(`<rect width="${W}" height="${H}" fill="#BFE6FF"/><rect y="112" width="${W}" height="18" fill="#D9A066"/>`,
    `<path d="M100 74V114" stroke="#5DB143" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M100 96C112 78 132 72 150 76C140 90 120 96 100 96z" fill="#7BC74D" ${st()}/><path d="M100 96Q124 84 146 78" fill="none" stroke="#5DB143" stroke-width="2"/>` +
    `<path d="M100 104C88 92 70 90 58 96C68 106 86 108 100 104z" fill="#7BC74D" ${st()}/>` +
    petals(100, 40, 14, 35) + `<circle cx="100" cy="40" r="16" fill="#A86B3C" ${st()}/>` +
    [[-6, -6], [0, -8], [6, -5], [-8, 1], [-1, 0], [7, 2], [-5, 7], [2, 8], [8, 9]].map(([x, y]) => `<circle cx="${100 + x}" cy="${40 + y}" r="1.8" fill="${INK}"/>`).join('') +
    `<path d="M80 112h40l-4 18H84z" fill="#D9774B" ${st()}/>`,
    'A sunflower in a pot'),
  spots: [
    { id: 'middle', name: 'the middle', x: 100, y: 40 },
    { id: 'petals', name: 'the petals', x: 68, y: 26 },
    { id: 'stem', name: 'the stem', x: 100, y: 84 },
    { id: 'leaf', name: 'a leaf', x: 136, y: 80 },
  ],
};

// ---------------------------------------------------------------- tiger
export function tigerBody(o: { x?: number; y?: number; stripes?: string; tailRings?: number; scale?: number; coat?: string; face?: string } = {}): string {
  const x = o.x ?? 0, y = o.y ?? 0, sc = o.scale ?? 1, coat = o.coat ?? '#F5A524';
  const rings = o.tailRings ?? 4;
  let tail = `<path d="M48 64C30 60 20 50 18 34" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M48 64C30 60 20 50 18 34" fill="none" stroke="${coat}" stroke-width="7" stroke-linecap="round"/>`;
  for (let k = 0; k < rings; k++) { const t = (k + 1) / (rings + 1); const px = 48 - 30 * t, py = 64 - 30 * t * t - 4 * t; tail += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${INK}"/>`; }
  const legs = [66, 84, 114, 132].map((lx) => `<rect x="${lx - 6}" y="78" width="12" height="30" rx="5" fill="${coat}" ${st()}/><ellipse cx="${lx + 2}" cy="109" rx="9" ry="5" fill="#FFF4DC" ${st()}/>`).join('');
  const stripes = o.stripes ?? [70, 84, 98, 112, 126].map((sx, k) => `<path d="M${sx} 50q${k % 2 ? 4 : -4} 10 0 20" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${sc})">${tail}${legs}<ellipse cx="98" cy="68" rx="52" ry="22" fill="${coat}" ${st()}/><path d="M60 80Q98 96 138 80Q98 90 60 80z" fill="#FFF4DC"/><ellipse cx="98" cy="84" rx="36" ry="5" fill="#FFF4DC"/>${stripes}` +
    `<circle cx="152" cy="54" r="20" fill="${coat}" ${st()}/><circle cx="140" cy="36" r="6" fill="${coat}" ${st()}/><circle cx="164" cy="36" r="6" fill="${coat}" ${st()}/>` +
    `<ellipse cx="156" cy="62" rx="10" ry="7" fill="#FFF4DC"/><circle cx="146" cy="50" r="2.6" fill="${INK}"/><circle cx="160" cy="50" r="2.6" fill="${INK}"/><path d="M155 58l3 3 3-3z" fill="${INK}"/>` +
    (o.face ?? `<path d="M142 42l4 5M152 38v6M162 42l-4 5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`) + '</g>';
}
export const TIGER_SCENE: Scene = {
  svg: frame(`<rect width="${W}" height="${H}" fill="#FFF4DC"/><rect y="112" width="${W}" height="18" fill="#86CC63"/>`, tigerBody(), 'A tiger'),
  spots: [
    { id: 'stripes', name: 'the stripes', x: 98, y: 56 },
    { id: 'belly', name: 'the white belly', x: 84, y: 88 },
    { id: 'tail', name: 'the tail', x: 22, y: 40 },
    { id: 'paws', name: 'a paw', x: 134, y: 110 },
  ],
};

// ---------------------------------------------------------------- monkey
export const MONKEY_SCENE: Scene = {
  svg: frame(`<rect width="${W}" height="${H}" fill="#FFF9EE"/>`,
    `<path d="M0 22h200" stroke="#A86B3C" stroke-width="9" stroke-linecap="round"/><path d="M120 106h80" stroke="#A86B3C" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M60 22l8 12M150 22l-6 14" stroke="#5DB143" stroke-width="4"/><ellipse cx="66" cy="38" rx="9" ry="5" fill="#7BC74D"/>` +
    // a bunch of bananas hanging on the left
    `<path d="M36 22v10" stroke="${INK}" stroke-width="2.5"/>${[-8, -2, 4, 10].map((dx) => `<path d="M${36 + dx / 2} 32c-2 8 ${dx} 14 ${dx + 2} 16" fill="none" stroke="#FFD84D" stroke-width="7" stroke-linecap="round"/>`).join('')}` +
    // the tail curls round the lower branch
    `<path d="M104 94C126 104 150 110 160 102C170 94 160 88 154 96" fill="none" stroke="#A86B3C" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M88 60L72 26M112 60L128 26" stroke="#A86B3C" stroke-width="9" stroke-linecap="round"/><circle cx="72" cy="24" r="6" fill="#FFC2A1" ${st()}/><circle cx="128" cy="24" r="6" fill="#FFC2A1" ${st()}/>` +
    `<ellipse cx="100" cy="76" rx="16" ry="22" fill="#A86B3C" ${st()}/><ellipse cx="100" cy="80" rx="9" ry="13" fill="#D9A066"/>` +
    `<path d="M92 94l-6 14M108 94l6 14" stroke="#A86B3C" stroke-width="8" stroke-linecap="round"/>` +
    `<circle cx="100" cy="46" r="15" fill="#A86B3C" ${st()}/><circle cx="86" cy="46" r="5" fill="#D9A066" ${st(2)}/><circle cx="114" cy="46" r="5" fill="#D9A066" ${st(2)}/><ellipse cx="100" cy="50" rx="10" ry="9" fill="#FFC2A1"/><circle cx="96" cy="46" r="2.2" fill="${INK}"/><circle cx="104" cy="46" r="2.2" fill="${INK}"/><path d="M96 54q4 3 8 0" fill="none" ${st(2)}/>`,
    'A monkey holding a branch with its hands and tail'),
  spots: [
    { id: 'tail', name: 'the tail', x: 158, y: 100 },
    { id: 'hand', name: 'a hand', x: 128, y: 26 },
    { id: 'face', name: 'the face', x: 100, y: 48 },
    { id: 'food', name: 'some food', x: 38, y: 40 },
  ],
};

// ---------------------------------------------------------------- hamster
export const HAMSTER_SCENE: Scene = {
  svg: frame(`<rect width="${W}" height="${H}" fill="#FFF4DC"/><rect y="116" width="${W}" height="14" fill="#D9C9A8"/>`,
    `<circle cx="66" cy="38" r="13" fill="#FFC2A1" ${st()}/><circle cx="66" cy="38" r="7" fill="#FFC2A1"/><circle cx="134" cy="38" r="13" fill="#FFC2A1" ${st()}/><circle cx="134" cy="38" r="7" fill="#FFC2A1"/>` +
    `<ellipse cx="100" cy="78" rx="52" ry="44" fill="#FFC2A1" ${st()}/>` +
    `<ellipse cx="60" cy="90" rx="18" ry="16" fill="#FFC2A1" ${st()}/><ellipse cx="140" cy="90" rx="18" ry="16" fill="#FFC2A1" ${st()}/>` +
    [[54, 86], [62, 94], [134, 86], [144, 94], [140, 82]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2" fill="#D9A066" opacity=".55"/>`).join('') +
    `<ellipse cx="100" cy="98" rx="22" ry="18" fill="#FFF4DC"/><circle cx="84" cy="62" r="4" fill="${INK}"/><circle cx="116" cy="62" r="4" fill="${INK}"/>` +
    `<ellipse cx="100" cy="76" rx="5" ry="3.5" fill="#F2729B" ${st(1.5)}/><path d="M80 78h-18M80 82l-16 4M120 78h18M120 82l16 4" stroke="${INK}" stroke-width="1.5"/>` +
    `<path d="M92 104q8 6 16 0" fill="#E5484D" ${st(2)}/><rect x="95.5" y="104" width="4" height="6" rx="1" fill="#fff" ${st(1.2)}/><rect x="100.5" y="104" width="4" height="6" rx="1" fill="#fff" ${st(1.2)}/>`,
    'A hamster with full cheeks'),
  spots: [
    { id: 'ear', name: 'an ear', x: 134, y: 38 },
    { id: 'cheek', name: 'a cheek pouch', x: 142, y: 92 },
    { id: 'nose', name: 'the nose', x: 100, y: 74 },
    { id: 'teeth', name: 'the front teeth', x: 100, y: 108 },
  ],
};

// ---------------------------------------------------------------- octopus
export function octopusBody(colour = '#F2729B', pattern = '', x = 0, y = 0): string {
  const dark = colour;
  const arms = [36, 56, 76, 92, 108, 124, 144].map((ax, k) => `<path d="M${100 + (ax - 100) * 0.35} 66C${ax} 84 ${ax + (k % 2 ? 10 : -10)} 104 ${ax + (k < 3 ? -8 : 8)} 120" fill="none" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>`).join('');
  const curl = `<path d="M128 66C150 70 166 74 166 88C166 98 156 98 156 92" fill="none" stroke="${dark}" stroke-width="10" stroke-linecap="round"/>` + [[146, 71], [156, 76], [162, 84]].map(([sx, sy]) => `<circle cx="${sx}" cy="${sy}" r="2.6" fill="#FFFFFF" stroke="${INK}" stroke-width="1"/>`).join('');
  return `<g transform="translate(${x} ${y})">${arms}${curl}<path d="M68 68C64 34 78 14 100 14S136 34 132 68z" fill="${colour}" ${st()}/>${pattern}` +
    `<circle cx="88" cy="56" r="7" fill="#fff" ${st(2)}/><circle cx="112" cy="56" r="7" fill="#fff" ${st(2)}/><circle cx="89" cy="57" r="3.2" fill="${INK}"/><circle cx="113" cy="57" r="3.2" fill="${INK}"/></g>`;
}
export const OCTOPUS_SCENE: Scene = {
  svg: frame(`<rect width="${W}" height="${H}" fill="#BFE6FF"/><path d="M0 116q50-8 100 0t100 0v14H0z" fill="#D9C9A8"/>`,
    `<path d="M14 30c4-14 26-16 30-4 12-4 20 10 10 18 6 12-12 20-22 12-14 6-24-8-18-26z" fill="#2F3B52" opacity=".85"/>` + octopusBody(),
    'An octopus, with a cloud of ink'),
  spots: [
    { id: 'ink', name: 'the ink', x: 30, y: 34 },
    { id: 'eye', name: 'an eye', x: 112, y: 56 },
    { id: 'suckers', name: 'the suckers', x: 158, y: 78 },
    { id: 'arm', name: 'an arm', x: 58, y: 108 },
  ],
};

// ---------------------------------------------------------------- the Moon
export const MOON_SCENE: Scene = {
  svg: frame(`<rect width="${W}" height="${H}" fill="#2B2F6B"/>` + [[20, 14], [60, 30], [96, 12], [120, 40], [186, 60], [40, 50], [84, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#fff"/>`).join(''),
    `<circle cx="160" cy="30" r="17" fill="#3BA7E8" ${st(2)}/><path d="M150 22c6-4 10 2 6 6s2 10 8 8M162 40c4-4 10-2 12 2" fill="none" stroke="#5DB143" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M0 74Q60 62 120 70T200 66V130H0z" fill="#CBD5E1" ${st(2)}/>` +
    `<ellipse cx="114" cy="96" rx="26" ry="9" fill="#94A3B8" ${st(2)}/><ellipse cx="114" cy="98" rx="19" ry="5" fill="#94A3B8"/><ellipse cx="170" cy="84" rx="10" ry="3.5" fill="#94A3B8" ${st(1.5)}/><ellipse cx="20" cy="86" rx="9" ry="3" fill="#94A3B8" ${st(1.5)}/>` +
    [[30, 120], [40, 112], [50, 118], [60, 110], [70, 116]].map(([x, y], k) => `<rect x="${x - 3}" y="${y - 5}" width="6" height="10" rx="3" fill="#66768D" transform="rotate(${k % 2 ? 20 : -10} ${x} ${y})"/>`).join(''),
    'The Moon, with the Earth in the sky'),
  spots: [
    { id: 'crater', name: 'a crater', x: 114, y: 96 },
    { id: 'earth', name: 'the Earth', x: 160, y: 30 },
    { id: 'footprints', name: 'the footprints', x: 50, y: 114 },
  ],
};

// ---------------------------------------------------------------- the solar system
const PLANETS: [number, number, number, string][] = [[44, 50, 3, '#94A3B8'], [52, 82, 4.5, '#D9A066'], [68, 60, 5, '#3BA7E8'], [84, 84, 4, '#D9774B'], [112, 56, 16, '#FFC2A1'], [152, 84, 12, '#FFF1A8'], [176, 40, 8, '#9EE6C9'], [190, 104, 7, '#3B5BDB']];
export const SPACE_SCENE: Scene = {
  svg: frame(`<rect width="${W}" height="${H}" fill="#2B2F6B"/>` + [[30, 14], [90, 20], [140, 12], [128, 110], [70, 120], [160, 60], [100, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#fff"/>`).join(''),
    `<circle cx="-6" cy="65" r="34" fill="#FFD84D" stroke="#F5A524" stroke-width="4"/>` +
    PLANETS.map(([x, y, r, f]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${st(1.5)}/>`).join('') +
    `<path d="M98 50h28M97 60h30" stroke="#A86B3C" stroke-width="3"/><ellipse cx="118" cy="60" rx="5" ry="3" fill="#B5523B"/>` +
    `<ellipse cx="152" cy="84" rx="22" ry="5" fill="none" stroke="#D9A066" stroke-width="3"/>` +
    `<path d="M62 56c2-2 6-2 6 2s4 4 6 2" fill="none" stroke="#5DB143" stroke-width="2"/>`,
    'The Sun and the eight planets'),
  spots: [
    { id: 'sun', name: 'the Sun', x: 14, y: 65 },
    { id: 'earth', name: 'the Earth', x: 68, y: 60 },
    { id: 'jupiter', name: 'Jupiter', x: 112, y: 56 },
    { id: 'saturn', name: 'Saturn', x: 152, y: 84 },
  ],
};

export const SCENES: Record<string, Scene> = { sunflowers: SUNFLOWER_SCENE, tigers: TIGER_SCENE, monkeys: MONKEY_SCENE, hamsters: HAMSTER_SCENE, octopuses: OCTOPUS_SCENE, moon: MOON_SCENE, planets: SPACE_SCENE, ...SCIENCE_SCENES, ...BATCH2_SCENES, ...BATCH3_SCENES };
