/**
 * French Town pictures: Lucie the guide, and a picture for every word.
 * Drawn on a 64 x 64 grid with a dark outline, soft highlights and no text,
 * so a child who cannot read yet can still pick the right one.
 * No gradients (inline SVGs share one page).
 */
const INK = '#23324A';
const st = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
/** The things also made in Blender, in the order they are on the sheet (art/blender/french/sprites/items.py), 6 to a row. */
export const ITEMS = ['CROISSANT', 'PAIN_CHOC', 'BAGUETTE', 'GATEAU', 'TARTE', 'MACARON', 'POMME', 'BANANE', 'FRAISE', 'POIRE', 'ORANGE_FRUIT', 'CERISES'] as const;
/** A drawing that the Blender picture lies over once it has loaded. */
const item = (name: (typeof ITEMS)[number], b: string) => { const k = ITEMS.indexOf(name); return svg(b).replace('<svg ', `<svg data-item="${name.toLowerCase()}" style="--col:${k % 6};--row:${Math.floor(k / 6)}" `); };
const shine = (x: number, y: number, r = 3) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#FFFFFF" opacity=".7" transform="rotate(-30 ${x} ${y})"/>`;

// ---------------------------------------------------------------- Lucie
/** Lucie: a friendly young guide in a beret and a striped top. */
export const LUCIE = svg(
  // Hair behind
  `<path d="M28 44c-6-20 4-34 32-34s38 14 32 34c-2 8-4 14-4 20H32c0-6-2-12-4-20z" fill="#A86B3C" ${st(2.5)}/>`
  // Neck and top
  + `<path d="M52 74h16v10H52z" fill="#FFC2A1" ${st(2.5)}/>`
  + `<path d="M26 118c0-22 14-34 34-34s34 12 34 34z" fill="#FFFFFF" ${st(2.5)}/>`
  + [92, 98, 104, 110].map((y) => `<path d="M${y < 100 ? 32 : 28} ${y}h${y < 100 ? 56 : 64}" stroke="#3B5BDB" stroke-width="4"/>`).join('')
  + `<path d="M26 118c0-22 14-34 34-34s34 12 34 34" fill="none" ${st(2.5)}/>`
  + `<path d="M50 84l10 9 10-9" fill="#E5484D" ${st(2)}/>`
  // Face
  + `<ellipse cx="60" cy="50" rx="22" ry="25" fill="#FFC2A1" ${st(2.5)}/>`
  + `<ellipse cx="38" cy="52" rx="4" ry="6" fill="#FFC2A1" ${st(2)}/><ellipse cx="82" cy="52" rx="4" ry="6" fill="#FFC2A1" ${st(2)}/>`
  // Fringe and bob
  + `<path d="M37 46c2-14 12-22 24-22s22 8 23 22c-8-6-16-9-24-8-8-1-16 2-23 8z" fill="#A86B3C" ${st(2)}/>`
  // Beret
  + `<path d="M34 30c2-12 16-18 30-16 12 2 20 8 20 16-14-4-34-4-50 0z" fill="#E5484D" ${st(2.5)}/><path d="M62 14l2-5" ${st(3)}/>`
  // Eyes, brows, nose, smile, cheeks
  + `<path d="M46 42q5-3 9 0M65 42q5-3 9 0" fill="none" stroke="#A86B3C" stroke-width="2.4" stroke-linecap="round"/>`
  + `<ellipse cx="51" cy="50" rx="3.4" ry="4.2" fill="${INK}"/><ellipse cx="69" cy="50" rx="3.4" ry="4.2" fill="${INK}"/>`
  + `<circle cx="52.3" cy="48.4" r="1.3" fill="#fff"/><circle cx="70.3" cy="48.4" r="1.3" fill="#fff"/>`
  + `<path d="M60 54q-2 5 1 6" fill="none" stroke="#A86B3C" stroke-width="2" stroke-linecap="round"/>`
  + `<path d="M51 63q9 8 18 0" fill="#FFFFFF" ${st(2.2)}/>`
  + `<ellipse cx="45" cy="59" rx="4.5" ry="2.6" fill="#F2729B" opacity=".55"/><ellipse cx="75" cy="59" rx="4.5" ry="2.6" fill="#F2729B" opacity=".55"/>`,
  '0 0 120 120').replace('<svg ', '<svg data-face="lucie" ');

// ---------------------------------------------------------------- the bakery
export const CROISSANT = item('CROISSANT',
  // A plump crescent: two curled tips, two side rolls and a fat middle roll
  `<ellipse cx="11" cy="43" rx="8" ry="5.5" transform="rotate(-55 11 43)" fill="#F5A524" ${st()}/>`
  + `<ellipse cx="53" cy="43" rx="8" ry="5.5" transform="rotate(55 53 43)" fill="#F5A524" ${st()}/>`
  + `<ellipse cx="19" cy="34" rx="10" ry="8.5" transform="rotate(-35 19 34)" fill="#D9A066" ${st()}/>`
  + `<ellipse cx="45" cy="34" rx="10" ry="8.5" transform="rotate(35 45 34)" fill="#D9A066" ${st()}/>`
  + `<ellipse cx="32" cy="31" rx="11" ry="13" fill="#F5A524" ${st()}/>`
  + `<path d="M25 24q7 4 14 0M24 32q8 4 16 0" fill="none" stroke="#F5A524" stroke-width="2.2" stroke-linecap="round"/>`
  + shine(28, 22) + shine(17, 30, 2.2) + shine(42, 30, 2.2));
export const PAIN_CHOC = item('PAIN_CHOC',
  `<rect x="8" y="20" width="48" height="26" rx="10" fill="#F5A524" ${st()}/>`
  + `<path d="M14 26q18-6 36 0M14 40q18 6 36 0" fill="none" stroke="#A86B3C" stroke-width="2.5" stroke-linecap="round"/>`
  + `<rect x="5" y="29" width="8" height="8" rx="2" fill="#A86B3C" ${st(2)}/><rect x="51" y="29" width="8" height="8" rx="2" fill="#A86B3C" ${st(2)}/>`
  + shine(22, 25));
export const BAGUETTE = item('BAGUETTE',
  `<path d="M8 50C4 46 6 40 12 36L44 12c6-4 12-2 14 2s0 10-6 14L20 52c-4 3-9 2-12-2z" fill="#D9A066" ${st()}/>`
  + `<path d="M18 42l6-9M28 35l6-9M38 28l6-9M48 21l4-6" stroke="#A86B3C" stroke-width="3" stroke-linecap="round"/>`
  + shine(46, 16, 2.6));
export const GATEAU = item('GATEAU',
  `<path d="M10 30h44v22H10z" fill="#FFF1D6" ${st()}/>`
  + `<path d="M10 38h44" stroke="#F2729B" stroke-width="4"/><path d="M10 45h44" stroke="#D9A066" stroke-width="3"/>`
  + `<path d="M8 30c0-6 4-8 8-8h32c4 0 8 2 8 8-3 4-6 4-8 1-2 3-5 3-7 0-2 3-5 3-7 0-2 3-5 3-7 0-2 3-5 3-7 0-2 3-5 3-8-1z" fill="#FFFFFF" ${st(2.2)}/>`
  + `<circle cx="32" cy="16" r="6" fill="#E5484D" ${st(2)}/><path d="M32 10q2-4 5-4" ${st(2)}/>` + shine(30, 14, 1.8));
export const TARTE = item('TARTE',
  `<path d="M6 36h52l-6 16H12z" fill="#D9A066" ${st()}/>`
  + `<path d="M6 36c0-4 3-6 6-6h40c3 0 6 2 6 6z" fill="#FFF1D6" ${st(2.2)}/>`
  + [[16, 30], [26, 28], [38, 28], [48, 30], [21, 24], [33, 23], [43, 24]].map(([x, y]) => `<path d="M${x} ${y + 6}c-4-2-5-7-1-9 2-1 3 0 4 1 1-1 2-2 4-1 4 2 3 7-1 9z" fill="#E5484D" stroke="${INK}" stroke-width="1.6"/><path d="M${x + 1} ${y - 3}l1-2" stroke="#5DB143" stroke-width="2"/>`).join(''));
export const MACARON = item('MACARON',
  `<ellipse cx="32" cy="22" rx="20" ry="9" fill="#F2729B" ${st()}/>`
  + `<rect x="14" y="27" width="36" height="9" rx="4" fill="#FFF8EC" ${st(2)}/>`
  + `<ellipse cx="32" cy="42" rx="20" ry="9" fill="#F2729B" ${st()}/>`
  + `<path d="M14 36q18 6 36 0" fill="none" stroke="#F2729B" stroke-width="2"/>` + shine(24, 19));

// ---------------------------------------------------------------- the market
export const POMME = item('POMME',
  `<path d="M32 20c-10-6-24-2-24 14 0 14 10 24 18 24 3 0 4-2 6-2s3 2 6 2c8 0 18-10 18-24 0-16-14-20-24-14z" fill="#E5484D" ${st()}/>`
  + `<path d="M32 20c0-6 2-10 5-12" ${st(3)}/><path d="M35 14c4-6 12-6 14-4-2 6-10 8-14 4z" fill="#5DB143" ${st(2)}/>` + shine(20, 30, 4));
export const BANANE = item('BANANE',
  `<path d="M10 18c-2 18 10 36 30 38 8 1 14-3 16-6-2-2-6-2-10-2C28 46 18 34 16 18c0-3-6-3-6 0z" fill="#FFD84D" ${st()}/>`
  + `<path d="M16 22c4 14 14 24 30 26" fill="none" stroke="#F5A524" stroke-width="2.5" stroke-linecap="round"/>`
  + `<path d="M10 18l1-6h5l0 6" fill="#A86B3C" ${st(2)}/>`);
export const FRAISE = item('FRAISE',
  `<path d="M32 58C18 48 10 36 12 26c2-8 10-10 20-6 10-4 18-2 20 6 2 10-6 22-20 32z" fill="#E5484D" ${st()}/>`
  + [[24, 30], [32, 28], [40, 30], [22, 38], [30, 37], [38, 37], [44, 37], [27, 45], [35, 45], [31, 51]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.2" ry="1.8" fill="#FFD84D"/>`).join('')
  + `<path d="M20 22c4-2 6-6 6-8 2 2 4 4 6 4 2 0 4-2 6-4 0 2 2 6 6 8-6 2-18 2-24 0z" fill="#5DB143" ${st(2)}/>`);
export const POIRE = item('POIRE',
  `<path d="M32 12c-6 0-8 8-8 14-8 6-14 12-14 20 0 8 8 14 22 14s22-6 22-14c0-8-6-14-14-20 0-6-2-14-8-14z" fill="#86CC63" ${st()}/>`
  + `<path d="M32 12l2-6" ${st(3)}/><path d="M34 10c4-3 9-2 10 0-3 3-7 3-10 0z" fill="#5DB143" ${st(2)}/>` + shine(22, 40, 4));
export const ORANGE_FRUIT = item('ORANGE_FRUIT',
  `<circle cx="32" cy="36" r="22" fill="#F5A524" ${st()}/>`
  + [[24, 30], [36, 26], [42, 38], [28, 44], [20, 40], [38, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#F5A524"/>`).join('')
  + `<path d="M32 14c2-4 8-6 12-4-2 4-8 6-12 4z" fill="#5DB143" ${st(2)}/>` + shine(23, 27, 4));
export const CERISES = item('CERISES',
  `<path d="M22 44C24 28 30 16 42 8M42 44c-2-14 0-26 0-36" fill="none" stroke="#5DB143" stroke-width="3" stroke-linecap="round"/>`
  + `<path d="M42 8c6-2 12 0 14 4-6 2-12 0-14-4z" fill="#5DB143" ${st(2)}/>`
  + `<circle cx="20" cy="48" r="10" fill="#E5484D" ${st()}/><circle cx="42" cy="48" r="10" fill="#E5484D" ${st()}/>` + shine(16, 44, 2.6) + shine(38, 44, 2.6));

// ---------------------------------------------------------------- the park (animals, with a colour)
export type AnimalKind = 'chien' | 'chat' | 'canard' | 'oiseau' | 'lapin' | 'poisson';
export function animalPic(kind: AnimalKind, colour?: string): string {
  switch (kind) {
    case 'chien': { const c = colour ?? '#D9A066'; return svg(
      `<path d="M14 40c0-10 8-16 18-16h10c8 0 12 6 12 14v10c0 4-2 6-6 6H20c-4 0-6-2-6-6z" fill="${c}" ${st()}/>`
      + `<path d="M18 54v6M28 54v6M40 54v6M50 54v6" ${st(4)}/>`
      + `<path d="M14 40c-4-2-8-6-6-10" ${st(3.5)}/>`
      + `<circle cx="46" cy="22" r="12" fill="${c}" ${st()}/><path d="M36 16c-4 2-6 10-2 14 3-2 4-8 2-14zM54 12c4 2 6 10 2 14-3-2-4-8-2-14z" fill="#A86B3C" ${st(2)}/>`
      + `<circle cx="42" cy="21" r="2" fill="${INK}"/><circle cx="50" cy="21" r="2" fill="${INK}"/><ellipse cx="46" cy="27" rx="3" ry="2.2" fill="${INK}"/><path d="M44 31q2 2 4 0" ${st(1.6)}/>`); }
    case 'chat': { const c = colour ?? '#F5A524'; return svg(
      `<path d="M16 58c-2-14 4-24 16-24s18 10 16 24z" fill="${c}" ${st()}/>`
      + `<path d="M48 54c8 0 10-8 6-12" fill="none" ${st(4)}/>`
      + `<circle cx="32" cy="24" r="13" fill="${c}" ${st()}/><path d="M21 18l-2-12 10 6zM43 18l2-12-10 6z" fill="${c}" ${st(2.2)}/>`
      + `<ellipse cx="27" cy="23" rx="2" ry="3" fill="${colour === '#23324A' ? '#FFD84D' : INK}"/><ellipse cx="37" cy="23" rx="2" ry="3" fill="${colour === '#23324A' ? '#FFD84D' : INK}"/>`
      + `<path d="M30 29l2 2 2-2" fill="#F2729B" ${st(1.4)}/><path d="M18 28h-8M18 31l-7 3M46 28h8M46 31l7 3" stroke="${colour === '#23324A' ? '#fff' : INK}" stroke-width="1.4" stroke-linecap="round"/>`); }
    case 'canard': { const c = colour ?? '#FFD84D'; return svg(
      `<path d="M8 40c0 10 10 16 24 16s22-6 22-16c0-4-4-6-8-4-4 2-8 2-12 0-2-8-6-14-14-14z" fill="${c}" ${st()}/>`
      + `<circle cx="22" cy="22" r="11" fill="${c}" ${st()}/><path d="M10 22c-6 0-8 3-8 5 4 1 8 0 10-2z" fill="#F5A524" ${st(2)}/>`
      + `<circle cx="20" cy="19" r="2" fill="${INK}"/><path d="M30 42c6 2 12 0 14-4" fill="none" ${st(2)}/>`); }
    case 'oiseau': { const c = colour ?? '#3BA7E8'; return svg(
      `<ellipse cx="30" cy="36" rx="18" ry="14" fill="${c}" ${st()}/>`
      + `<path d="M44 34l14-6-4 12z" fill="${c}" ${st(2)}/><path d="M22 34c4 8 14 10 18 4" fill="none" ${st(2)}/>`
      + `<circle cx="20" cy="24" r="9" fill="${c}" ${st()}/><path d="M11 24l-7 2 7 2z" fill="#F5A524" ${st(1.8)}/><circle cx="18" cy="22" r="1.8" fill="${INK}"/>`
      + `<path d="M26 50v8M34 50v8" ${st(2.5)}/>`); }
    case 'lapin': { const c = colour ?? '#FFFFFF'; return svg(
      `<ellipse cx="34" cy="44" rx="18" ry="14" fill="${c}" ${st()}/><circle cx="52" cy="46" r="5" fill="#FFFFFF" ${st(2)}/>`
      + `<path d="M18 24c-4-10-2-20 2-20s6 10 4 20M28 22c0-10 4-18 8-16s2 12-2 18" fill="${c}" ${st(2.2)}/>`
      + `<circle cx="22" cy="32" r="11" fill="${c}" ${st()}/><circle cx="18" cy="30" r="2" fill="${INK}"/><circle cx="26" cy="30" r="2" fill="${INK}"/><path d="M21 35l1 1 1-1" fill="#F2729B" ${st(1.4)}/>`); }
    case 'poisson': { const c = colour ?? '#F5A524'; return svg(
      `<path d="M8 32c8-12 20-16 32-12 6 2 10 6 12 12-2 6-6 10-12 12-12 4-24 0-32-12z" fill="${c}" ${st()}/>`
      + `<path d="M50 32l10-10v20z" fill="${c}" ${st(2.2)}/><circle cx="20" cy="30" r="2.4" fill="${INK}"/>`
      + `<path d="M30 22c-2 6-2 14 0 20M38 22c-2 6-2 14 0 20" fill="none" stroke="#FFFFFF" stroke-width="2.4" opacity=".7"/>`); }
  }
}

// ---------------------------------------------------------------- the home (la famille Lapin, seen in their photo frames)
interface Rabbit { fur: string; top: string; baby?: boolean; small?: boolean; flop?: boolean; bow?: boolean; tie?: boolean; beads?: boolean; glasses?: boolean; bun?: boolean; whiskers?: boolean }
export function rabbitPic(p: Rabbit): string {
  const s = p.baby ? 0.72 : p.small ? 0.84 : 1, pale = p.fur === '#FFF8EC' ? '#FFFFFF' : '#FFF8EC';
  const ear = (x: number, tilt: number) => `<g transform="rotate(${tilt} ${x} 20)"><ellipse cx="${x}" cy="12" rx="5" ry="11" fill="${p.fur}" ${st(2.4)}/><ellipse cx="${x}" cy="13" rx="2.2" ry="7" fill="#F2729B"/></g>`;
  let b = ear(25, -8) + (p.flop ? ear(41, 72) : ear(39, 8));
  b += `<path d="M10 66c0-13 9-21 22-21s22 8 22 21z" fill="${p.top}" ${st()}/>`;
  if (p.bun) b += `<circle cx="32" cy="16" r="6" fill="${p.fur}" ${st(2.2)}/>`;
  b += `<ellipse cx="32" cy="32" rx="16" ry="14.5" fill="${p.fur}" ${st()}/><ellipse cx="32" cy="38" rx="8.5" ry="6.5" fill="${pale}"/>`;
  b += `<circle cx="26" cy="31" r="2.6" fill="${INK}"/><circle cx="38" cy="31" r="2.6" fill="${INK}"/><circle cx="27" cy="30" r=".9" fill="#FFFFFF"/><circle cx="39" cy="30" r=".9" fill="#FFFFFF"/>`;
  b += `<ellipse cx="32" cy="35.5" rx="2.2" ry="1.6" fill="#F2729B"/><path d="M28.5 39q3.5 3 7 0" fill="none" ${st(1.8)}/>`;
  b += `<ellipse cx="21" cy="36" rx="2.8" ry="1.8" fill="#F2729B" opacity=".55"/><ellipse cx="43" cy="36" rx="2.8" ry="1.8" fill="#F2729B" opacity=".55"/>`;
  if (p.glasses) b += `<circle cx="26" cy="31" r="5.4" fill="none" ${st(1.7)}/><circle cx="38" cy="31" r="5.4" fill="none" ${st(1.7)}/><path d="M31 30.5h2" ${st(1.7)}/>`;
  if (p.whiskers) b += `<path d="M24 38c2 6 14 6 16 0-3 2-5 1-8 1s-5 1-8-1z" fill="#FFFFFF" ${st(1.6)}/>`;
  if (p.tie) b += `<path d="M32 50l-8-5v10zM32 50l8-5v10z" fill="#E5484D" ${st(2)}/>`;
  if (p.beads) b += [22, 27, 32, 37, 42].map((x) => `<circle cx="${x}" cy="${51 - Math.abs(x - 32) * 0.35}" r="2.4" fill="#FFF8EC" ${st(1.4)}/>`).join('');
  if (p.bow) b += `<path d="M40 14l-7-5v10zM40 14l7-5v10z" fill="#E5484D" ${st(1.8)}/>`;
  if (p.baby) b += `<path d="M22 52q10 9 20 0v12H22z" fill="#FFFFFF" ${st(2)}/><path d="M32 55l1.6 3 3.4.4-2.5 2.2.7 3.4-3.2-1.7-3.2 1.7.7-3.4-2.5-2.2 3.4-.4z" fill="#F5A524"/>`;
  return svg(`<g transform="translate(${32 - 32 * s} ${64 - 64 * s}) scale(${s})">${b}</g>`);
}

// ---------------------------------------------------------------- the station (directions)
const arrow = (rot: number, colour: string) => svg(`<circle cx="32" cy="32" r="28" fill="${colour}" ${st()}/><g transform="rotate(${rot} 32 32)"><path d="M32 12l16 18H38v20H26V30H16z" fill="#FFFFFF" ${st(2.4)}/></g>`);
export const LEFT = arrow(-90, '#3B5BDB');
export const RIGHT = arrow(90, '#E5484D');
export const STRAIGHT = arrow(0, '#5DB143');
/** Lucie's pointing hand (from below, in her striped sleeve). */
export const HAND = svg(`<path d="M22 50h22v12H22z" fill="#FFFFFF" ${st()}/><path d="M22 56h22" stroke="#3B5BDB" stroke-width="3"/><path d="M27 32V10a5 5 0 0 1 10 0v17l9 2c4 1 5 4 4 8l-2 9c-1 4-3 5-6 5H28c-3 0-5-1-6-4l-6-9c-2-3 0-7 3-6 3 0 5 1 6 3z" fill="#FFC2A1" ${st()}/>`);
export const BILLET = svg(`<path d="M6 18h52v10a4 4 0 0 0 0 8v10H6V36a4 4 0 0 0 0-8z" fill="#FFD84D" ${st()}/><path d="M42 18v28" stroke="${INK}" stroke-width="2" stroke-dasharray="3 3"/><rect x="12" y="26" width="22" height="4" rx="2" fill="#F5A524"/><rect x="12" y="34" width="14" height="4" rx="2" fill="#F5A524"/>`);
/** A train with no face: windows, wheels and a funnel. */
export const TRAIN = svg(`<rect x="6" y="20" width="36" height="26" rx="5" fill="#3B5BDB" ${st()}/><rect x="40" y="28" width="18" height="18" rx="4" fill="#E5484D" ${st()}/><rect x="12" y="25" width="10" height="9" rx="2" fill="#BFE6FF" ${st(2)}/><rect x="26" y="25" width="10" height="9" rx="2" fill="#BFE6FF" ${st(2)}/><rect x="46" y="16" width="7" height="12" rx="2" fill="${INK}"/><circle cx="16" cy="50" r="6" fill="${INK}"/><circle cx="34" cy="50" r="6" fill="${INK}"/><circle cx="50" cy="50" r="6" fill="${INK}"/><path d="M4 58h56" ${st(3)}/>`);
export const GARE = svg(`<path d="M6 28L32 10l26 18z" fill="#66768D" ${st()}/><rect x="10" y="28" width="44" height="26" fill="#FFF1D6" ${st()}/><circle cx="32" cy="22" r="5" fill="#fff" ${st(2)}/><path d="M32 22v-3M32 22h2" ${st(1.6)}/><rect x="26" y="38" width="12" height="16" rx="2" fill="#3B5BDB" ${st(2)}/><rect x="14" y="34" width="8" height="8" rx="1" fill="#BFE6FF" ${st(2)}/><rect x="42" y="34" width="8" height="8" rx="1" fill="#BFE6FF" ${st(2)}/>`);

// ---------------------------------------------------------------- likes, for "J'aime…"
export const FOOT = svg(`<circle cx="32" cy="32" r="24" fill="#FFFFFF" ${st()}/><path d="M32 22l8 6-3 10H27l-3-10z" fill="${INK}"/><path d="M32 22V9M40 28l12-4M37 38l7 11M27 38l-7 11M24 28l-12-4" ${st(2)}/>`);
export const MUSIQUE = svg(`<path d="M24 46V14l28-6v32" fill="none" ${st(3.5)}/><path d="M24 14l28-6v8l-28 6z" fill="${INK}"/><ellipse cx="18" cy="46" rx="8" ry="6" fill="#8B5CF6" ${st()}/><ellipse cx="46" cy="40" rx="8" ry="6" fill="#8B5CF6" ${st()}/>`);
export const DESSIN = svg(`<rect x="8" y="10" width="40" height="44" rx="3" fill="#FFFFFF" ${st()}/><path d="M14 44c6-10 10-10 14-4s8 6 14-8" fill="none" stroke="#3BA7E8" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="22" r="5" fill="#FFD84D"/><path d="M40 56L58 24l4 3-18 32-6 2z" fill="#F5A524" ${st(2.2)}/>`);

// ---------------------------------------------------------------- town signs (pictures for the buildings)
export const SIGN = {
  ecole: svg(`<path d="M6 26L32 8l26 18z" fill="#E5484D" ${st()}/><rect x="10" y="26" width="44" height="30" fill="#FFF1D6" ${st()}/><rect x="27" y="38" width="10" height="18" fill="#3B5BDB" ${st(2)}/><rect x="15" y="32" width="8" height="8" fill="#BFE6FF" ${st(2)}/><rect x="41" y="32" width="8" height="8" fill="#BFE6FF" ${st(2)}/><path d="M32 8V2h8v4h-8" fill="#FFD84D" ${st(1.8)}/>`),
  boulangerie: CROISSANT,
  marche: svg(`<path d="M6 22h52l-4-12H10z" fill="#E5484D" ${st()}/><path d="M18 10l-2 12M32 10v12M46 10l2 12" ${st(2)}/><rect x="10" y="22" width="44" height="6" fill="#FFF" ${st(2)}/><rect x="10" y="28" width="44" height="24" fill="#D9A066" ${st()}/><circle cx="20" cy="38" r="5" fill="#E5484D" ${st(1.6)}/><circle cx="32" cy="38" r="5" fill="#F5A524" ${st(1.6)}/><circle cx="44" cy="38" r="5" fill="#7BC74D" ${st(1.6)}/>`),
  parc: svg(`<rect x="28" y="34" width="8" height="22" fill="#A86B3C" ${st()}/><circle cx="32" cy="24" r="18" fill="#5DB143" ${st()}/><circle cx="24" cy="20" r="4" fill="#7BC74D"/><path d="M4 58h56" stroke="#5DB143" stroke-width="5" stroke-linecap="round"/>`),
  gare: TRAIN,
  maison: svg(`<path d="M6 30L32 10l26 20" fill="#F2729B" ${st()}/><rect x="12" y="28" width="40" height="28" fill="#FFF8EC" ${st()}/><rect x="27" y="40" width="10" height="16" fill="#8B5CF6" ${st(2)}/><path d="M18 34h8v8h-8zM38 34h8v8h-8z" fill="#BFE6FF" ${st(2)}/><path d="M32 42c-4-4-6-6-4-8 1-1 3-1 4 1 1-2 3-2 4-1 2 2 0 4-4 8z" fill="#E5484D"/>`),
};

/** A passport stamp: a round inked stamp with a place's picture. */
export function stampSvg(pic: string, colour: string, gold = false): string {
  const inner = pic.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  // Ink stamps have a perforated ring; the gold one is a sticker, solid with a shine
  const ring = gold
    ? `<circle cx="32" cy="32" r="30" fill="#FFD84D" stroke="${colour}" stroke-width="3.5"/><circle cx="32" cy="32" r="23.5" fill="#FFF8EC" stroke="${colour}" stroke-width="2"/><path d="M12 22q5-10 14-14" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" fill="none"/>`
    : `<circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="${colour}" stroke-width="4" stroke-dasharray="5 3"/><circle cx="32" cy="32" r="23" fill="none" stroke="${colour}" stroke-width="2"/>`;
  return svg(`${ring}<g transform="translate(14 14) scale(.5625)">${inner}</g>`);
}
/** A stamp still to get. */
export const ringSvg = (colour: string) => svg(`<circle cx="32" cy="32" r="28" fill="#FFFFFF" fill-opacity=".5" stroke="${colour}" stroke-opacity=".6" stroke-width="3.5" stroke-dasharray="7 6"/>`);
export const SPARK = svg(`<path d="M32 4l7 21 21 7-21 7-7 21-7-21-21-7 21-7z" fill="#FFD84D" stroke="#F5A524" stroke-width="3" stroke-linejoin="round"/>`);
export const RIBBON = svg(`<path d="M22 34l-8 24 10-5 6 9 6-24zM42 34l8 24-10-5-6 9-6-24z" fill="#F5A524" ${st(2)}/><circle cx="32" cy="24" r="18" fill="#FFD84D" ${st()}/><path d="M24 24l6 6 11-11" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
