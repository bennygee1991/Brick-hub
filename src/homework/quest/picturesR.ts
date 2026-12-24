/** Ezra's Maths Quest pictures: sorting hoops, two matched rows, the stump wood, story cards, skies and price tags. */
import { PAL } from '../../core/palette';
import type { Bit, Hop, Visual } from '../questions';
import { COLOUR_HEX, svg, THING_ART } from '../rocket/pictures';
import { pawnStill, scenePic, skyPic, stumpPic, thingPic } from './blender';
import { moneyRow } from './coins';

const INK = PAL.ink, line = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

function bit(b: Bit, x: number, y: number): string {
  const f = `fill="${COLOUR_HEX[b.colour]}"`, k = b.big ? 1.15 : 0.62;
  const art = {
    ball: `<circle r="26" ${f} ${line}/><path d="M-24 -9q24 14 48 0M-24 9q24-14 48 0" fill="none" stroke="${PAL.cream}" stroke-width="4"/>`,
    leaf: `<path d="M-25 20C-30-14-4-28 26-25 28 6 10 30-25 20z" ${f} ${line}/><path d="M-30 26L12-12M-10 7h14M0-2v-12" fill="none" ${line}/>`,
    button: `<circle r="26" ${f} ${line}/><circle r="18" fill="none" stroke="${PAL.cream}" stroke-width="3"/>${[[-6, -6], [6, -6], [-6, 6], [6, 6]].map(([a, c]) => `<circle cx="${a}" cy="${c}" r="3.5" fill="${INK}"/>`).join('')}`,
    flower: `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-17" rx="11" ry="13" transform="rotate(${a})" ${f} ${line}/>`).join('')}<circle r="9" fill="${PAL.cream}" ${line}/>`,
  }[b.kind];
  return `<g class="it" transform="translate(${x} ${y}) scale(${k})">${thingPic(`${b.kind}_${b.colour}`, 28, art)}</g>`;
}
function bits(items: Bit[], hoop?: string): string {
  if (!hoop) return svg(items.length * 76 + 8, 84, items.map((b, i) => bit(b, 42 + i * 76, 42)).join(''), 'Things to sort', 'mq-bits');
  const at = items.length > 3 ? [[82, 74], [158, 74], [82, 146], [158, 146]] : [[120, 68], [80, 140], [160, 140]];
  return svg(240, 220, `<circle cx="120" cy="110" r="102" fill="${PAL.cream}" stroke="${COLOUR_HEX[hoop]}" stroke-width="11"/><circle cx="120" cy="110" r="108" fill="none" stroke="${INK}" stroke-width="2.5"/>${items.map((b, i) => bit(b, at[i][0], at[i][1])).join('')}`, 'A sorting hoop', 'mq-hoop');
}

function rows(v: Extract<Visual, { kind: 'rows' }>): string {
  const n = Math.max(v.top[1], v.bottom[1]), g = 58;
  let b = '';
  for (let i = 0; i < Math.min(v.top[1], v.bottom[1]); i++) b += `<path d="M${34 + i * g} 56v44" stroke="${PAL.steel}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>`;
  ([v.top, v.bottom] as const).forEach(([t, k], j) => { for (let i = 0; i < k; i++) b += THING_ART[t](34 + i * g, 30 + j * 96, 22, 0); });
  return svg(n * g + 10, 156, b, 'Two rows, joined one to one', 'mq-rows');
}

const FOX = `<path d="M-21-16l6 14 12-9zM21-16L15-2 3-11z" fill="${PAL.orange}" ${line}/><path d="M-23 0c0-10 11-15 23-15S23-10 23 0c0 9-10 17-23 20C-13 17-23 9-23 0z" fill="${PAL.orange}" ${line}/><path d="M-14 6C-9 10-5 14 0 19 5 14 9 10 14 6 8 8 4 7 0 5-4 7-8 8-14 6z" fill="${PAL.cream}"/><circle cx="-8" cy="0" r="3.2" fill="${INK}"/><circle cx="8" cy="0" r="3.2" fill="${INK}"/><ellipse cy="13" rx="3.8" ry="3" fill="${INK}"/>`;
const ROT = { forwards: 0, right: 90, backwards: 180, left: 270 } as const;
/** A big arrow with one dot for each hop. Left and right also show that hand's glove. */
function hopSign(h: Hop, x: number, y: number): string {
  const side = h.way === 'left' || h.way === 'right';
  let b = `<rect x="-38" y="-36" width="${side ? 118 : 76}" height="86" rx="16" fill="${PAL.cream}" ${line}/><path d="M0-25l21 23H9v21H-9V-2h-12z" transform="rotate(${ROT[h.way]})" fill="${PAL.blue}" ${line}/>`;
  for (let i = 0; i < h.n; i++) b += `<circle cx="${(i - (h.n - 1) / 2) * 16}" cy="38" r="5.5" fill="${PAL.red}" stroke="${INK}" stroke-width="2"/>`;
  // Backs of the hands, thumbs pointing to the middle, as they look in front of you
  if (side) b += `<g transform="translate(52 4) scale(${h.way === 'left' ? 1 : -1} 1)"><path d="M-15 16v-24c0-20 24-20 24 0v5c5-6 13 0 8 6L9 16z" fill="${h.way === 'left' ? PAL.teal : PAL.pink}" ${line}/><rect x="-17" y="16" width="28" height="11" rx="4" fill="${PAL.butter}" ${line}/></g>`;
  return `<g transform="translate(${x} ${y})">${b}</g>`;
}
function stumps(v: Extract<Visual, { kind: 'stumps' }>): string {
  const k = 74, cx = (x: number) => 46 + x * k, cy = (y: number) => 46 + (2 - y) * k;
  let b = `<rect x="3" y="3" width="${k * 3 + 12}" height="${k * 3 + 12}" rx="22" fill="${PAL.grass}" ${line}/>`;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) b += stumpPic(cx(x), cy(y) + 7, 29, `<ellipse cx="${cx(x)}" cy="${cy(y) + 13}" rx="29" ry="19" fill="${PAL.wood}" ${line}/><ellipse cx="${cx(x)}" cy="${cy(y) + 7}" rx="29" ry="18" fill="${PAL.oak}" ${line}/><ellipse cx="${cx(x)}" cy="${cy(y) + 7}" rx="15" ry="9" fill="none" stroke="${PAL.wood}" stroke-width="2.5"/>`);
  for (const t of v.treats ?? []) b += THING_ART[t.item](cx(t.at[0]), cy(t.at[1]) - 2, 19, 0);
  b += `<g transform="translate(${cx(v.at[0])} ${cy(v.at[1]) - 6}) scale(1.05)">${pawnStill('fidget', 0, 14, 0.2, FOX)}</g>`;
  const signs = v.hops ?? [];
  signs.forEach((h, i) => { b += hopSign(h, k * 3 + 68, signs.length > 1 ? 58 + i * 112 : 114); });
  if (signs.length > 1) b += `<path d="M${k * 3 + 68} 112v6" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  return svg(signs.length ? k * 3 + 156 : k * 3 + 18, k * 3 + 18, b, 'Fidget on the tree stumps', 'mq-stumps');
}

/** Each scene is drawn in a box 160 wide and 130 tall. */
const bedArt = (cover: string, up: boolean) => `<rect x="18" y="66" width="10" height="50" rx="4" fill="${PAL.wood}" ${line}/><rect x="134" y="80" width="10" height="36" rx="4" fill="${PAL.wood}" ${line}/><rect x="26" y="84" width="110" height="20" rx="6" fill="${PAL.cream}" ${line}/>` +
  (up ? `<circle cx="54" cy="52" r="17" fill="${PAL.peach}" ${line}/><path d="M37 50c0-22 34-22 34 0-8-8-24-8-34 0z" fill="${PAL.wood}" ${line}/><path d="M40 86c0-22 28-22 28 0z" fill="${PAL.teal}" ${line}/><path d="M40 70L26 50M68 70l16-20" fill="none" stroke="${PAL.teal}" stroke-width="8" stroke-linecap="round"/><circle cx="49" cy="54" r="2.5" fill="${INK}"/><circle cx="60" cy="54" r="2.5" fill="${INK}"/><path d="M49 60q5 5 11 0" fill="none" ${line}/>`
    : `<rect x="30" y="70" width="38" height="18" rx="8" fill="${PAL.white}" ${line}/><circle cx="50" cy="66" r="15" fill="${PAL.peach}" ${line}/><path d="M35 64c0-20 30-20 30 0-8-7-22-7-30 0z" fill="${PAL.wood}" ${line}/><path d="M42 68q3 3 6 0M53 68q3 3 6 0" fill="none" ${line}/>`) +
  `<path d="M${up ? 72 : 66} 104V82q34-14 70 0v22z" fill="${cover}" ${line}/>`;
const soil = `<path d="M4 126V96q76-16 152 0v30z" fill="${PAL.wood}" ${line}/>`;
const SUN = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="13" fill="${PAL.yellow}" ${line}/>`;
const nightSky = `<rect x="4" y="4" width="152" height="122" rx="12" fill="${PAL.night}"/><path d="M130 18a15 15 0 1 0 6 24 18 18 0 0 1-6-24z" fill="${PAL.butter}"/>${[[24, 24], [58, 18], [88, 34], [40, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${PAL.butter}"/>`).join('')}`;
const eggArt = (cut: string) => `<path d="M36 108q44-16 88 0l-8 14H44z" fill="${PAL.oak}" ${line}/><path d="M80 26c20 0 30 32 30 50 0 22-14 34-30 34S50 98 50 76c0-18 10-50 30-50z" fill="${PAL.cream}" ${line}/>${cut}`;
const brickArt = (x: number, y: number, c: string) => `<rect x="${x + 7}" y="${y - 6}" width="9" height="8" fill="${c}" ${line}/><rect x="${x + 24}" y="${y - 6}" width="9" height="8" fill="${c}" ${line}/><rect x="${x}" y="${y}" width="40" height="22" rx="3" fill="${c}" ${line}/>`;
const child = (x: number) => `<circle cx="${x}" cy="56" r="14" fill="${PAL.wood}" ${line}/><path d="M${x - 14} 54c0-20 28-20 28 0-8-6-20-6-28 0z" fill="${INK}"/><rect x="${x - 12}" y="70" width="24" height="30" rx="8" fill="${PAL.red}" ${line}/><rect x="${x - 21}" y="74" width="12" height="22" rx="5" fill="${PAL.blue}" ${line}/><path d="M${x - 5} 100v18M${x + 6} 100v18" ${line} stroke-width="7"/><circle cx="${x + 5}" cy="56" r="2.4" fill="${INK}"/>`;
const SCENES: Record<string, string> = {
  wake: `<rect x="96" y="14" width="46" height="42" rx="5" fill="${PAL.sky}" ${line}/><path d="M99 54a20 20 0 0 1 40 0z" fill="${PAL.yellow}" ${line}/>${bedArt(PAL.blue, true)}`,
  bed: `${nightSky}${bedArt(PAL.purple, false)}`,
  breakfast: `<rect x="8" y="94" width="144" height="14" rx="5" fill="${PAL.oak}" ${line}/><path d="M34 62h66q-4 32-24 32H58q-20 0-24-32z" fill="${PAL.sky}" ${line}/><ellipse cx="67" cy="62" rx="33" ry="9" fill="${PAL.cream}" ${line}/>${[[52, 60], [66, 64], [80, 60], [68, 57]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${PAL.orange}" stroke="${INK}" stroke-width="2"/>`).join('')}<path d="M90 56l20-30" stroke="${PAL.steel}" stroke-width="7" stroke-linecap="round"/><path d="M118 58h24l-3 36h-18z" fill="${PAL.white}" ${line}/>${SUN(28, 26)}`,
  school: `<path d="M4 118h152" ${line}/><rect x="70" y="52" width="80" height="66" fill="${PAL.brick}" ${line}/><path d="M62 54l48-30 48 30z" fill="${PAL.red}" ${line}/><rect x="99" y="84" width="22" height="34" rx="3" fill="${PAL.blue}" ${line}/><circle cx="110" cy="42" r="7" fill="${PAL.cream}" ${line}/><rect x="77" y="66" width="15" height="15" fill="${PAL.glass}" ${line}/><rect x="128" y="66" width="15" height="15" fill="${PAL.glass}" ${line}/>${child(36)}`,
  home: `<path d="M4 118h152" ${line}/>${SUN(26, 24)}<rect x="88" y="62" width="56" height="56" fill="${PAL.butter}" ${line}/><path d="M80 64l36-32 36 32z" fill="${PAL.green}" ${line}/><rect x="106" y="86" width="20" height="32" rx="3" fill="${PAL.red}" ${line}/>${child(46)}`,
  stars: `${nightSky}<path d="M4 126V98q76-26 152 0v28z" fill="${PAL.leaf}" ${line}/><rect x="60" y="72" width="36" height="32" fill="${PAL.navy}" ${line}/><path d="M54 74l24-20 24 20z" fill="${PAL.plum}" ${line}/><rect x="71" y="82" width="13" height="12" fill="${PAL.yellow}" ${line}/>`,
  seed: `${soil}<ellipse cx="80" cy="108" rx="9" ry="7" fill="${PAL.butter}" ${line}/><path d="M112 30l26 12-8 26-28-10z" fill="${PAL.blue}" ${line}/><path d="M104 44L80 34" stroke="${PAL.blue}" stroke-width="9" stroke-linecap="round"/><path d="M74 46v14M82 50v16M66 48v10" stroke="${PAL.sky}" stroke-width="5" stroke-linecap="round"/>`,
  shoot: `${soil}<path d="M80 94V66" stroke="${PAL.leaf}" stroke-width="8" stroke-linecap="round"/><path d="M80 70c-4-18-22-18-28-14 4 14 16 18 28 14zM80 66c4-18 22-18 28-14-4 14-16 18-28 14z" fill="${PAL.green}" ${line}/>${SUN(132, 26)}`,
  bloom: `${soil}<path d="M80 94V48" stroke="${PAL.leaf}" stroke-width="8" stroke-linecap="round"/><path d="M80 84c-4-14-18-14-24-10 4 10 14 14 24 10z" fill="${PAL.green}" ${line}/>${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="80" cy="18" rx="10" ry="14" transform="rotate(${a} 80 38)" fill="${PAL.pink}" ${line}/>`).join('')}<circle cx="80" cy="38" r="11" fill="${PAL.yellow}" ${line}/>${SUN(132, 26)}`,
  egg: eggArt(''),
  crack: eggArt(`<path d="M51 70l12-10 9 12 10-14 10 13 9-11 8 10" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`),
  chick: `<path d="M46 92l10-8 10 8 14-9 13 9 11-8 10 8c0 18-16 26-34 26S46 110 46 92z" fill="${PAL.cream}" ${line}/><circle cx="80" cy="60" r="28" fill="${PAL.yellow}" ${line}/><path d="M46 92l10-8 10 8 14-9 13 9 11-8 10 8" fill="none" ${line}/><circle cx="71" cy="54" r="3.4" fill="${INK}"/><circle cx="89" cy="54" r="3.4" fill="${INK}"/><path d="M73 62h14l-7 9z" fill="${PAL.orange}" ${line}/>`,
  brick: `<path d="M4 118h152" ${line}/>${brickArt(60, 96, PAL.red)}`,
  wall: `<path d="M4 118h152" ${line}/>${[[20, 96, 'red'], [60, 96, 'yellow'], [100, 96, 'blue'], [40, 74, 'green'], [80, 74, 'red']].reverse().map(([x, y, c]) => brickArt(+x, +y, PAL[c as 'red'])).join('')}`,
  house: `<path d="M4 118h152" ${line}/>${[[20, 96, 'red'], [100, 96, 'blue'], [20, 74, 'green'], [60, 74, 'yellow'], [100, 74, 'red'], [20, 52, 'blue'], [60, 52, 'red'], [100, 52, 'green']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="40" height="22" rx="3" fill="${PAL[c as 'red']}" ${line}/>`).join('')}<rect x="66" y="82" width="28" height="36" rx="3" fill="${PAL.wood}" ${line}/><path d="M10 54l70-44 70 44z" fill="${PAL.orange}" ${line}/>`,
};
function cards(scenes: (string | null)[]): string {
  const w = 168;
  return svg(scenes.length * w + 4, 138, scenes.map((s, i) => `<g transform="translate(${4 + i * w} 4)"><rect width="160" height="130" rx="14" fill="${s ? PAL.cream : PAL.butter}" stroke="${INK}" stroke-width="4"${s ? '' : ' stroke-dasharray="10 8"'}/>${s ? scenePic(s, SCENES[s]) : `<text x="80" y="90" font-size="70" font-weight="800" text-anchor="middle" fill="${PAL.purple}">?</text>`}</g>`).join(''), scenes.length > 1 ? 'Story pictures, with one missing' : 'A picture', 'mq-cards');
}
function sky(part: 'morning' | 'afternoon' | 'night'): string {
  const top = { morning: PAL.peach, afternoon: PAL.sky, night: PAL.night }[part];
  const sun = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="21" fill="${PAL.yellow}" ${line}/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M0-29v-9" transform="translate(${x} ${y}) rotate(${a})" stroke="${PAL.orange}" stroke-width="5" stroke-linecap="round"/>`).join('')}`;
  const b = `<rect x="3" y="3" width="174" height="144" rx="18" fill="${top}" ${line}/>${part === 'morning' ? sun(44, 92) : part === 'afternoon' ? sun(112, 48) : `<path d="M118 26a24 24 0 1 0 10 38 28 28 0 0 1-10-38z" fill="${PAL.butter}" ${line}/>${[[34, 34], [62, 22], [54, 62], [146, 84], [28, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${PAL.butter}"/>`).join('')}`}<path d="M5 128V106q42-24 86-6t84-4v32a17 17 0 0 1-17 17H22a17 17 0 0 1-17-17z" fill="${part === 'night' ? PAL.leaf : PAL.grass}" ${line}/>`;
  return svg(180, 150, skyPic(part, b), `The sky in the ${part}`.replace('in the night', 'at night'), 'mq-sky');
}
function price(item: Extract<Visual, { kind: 'price' }>['item'], p: number): string {
  let b = `${THING_ART[item](70, 72, 46, 0)}<path d="M146 34h92a10 10 0 0 1 10 10v64a10 10 0 0 1-10 10h-92l-22-42z" fill="${PAL.butter}" ${line}/><circle cx="146" cy="76" r="5" fill="${PAL.cream}" ${line}/><path d="M116 66q14-14 28 8" fill="none" ${line}/><text x="198" y="76" font-size="38" font-weight="800" text-anchor="middle" fill="${INK}">${p}p</text>`;
  const per = 5;
  for (let i = 0; i < p; i++) { const n = Math.min(per, p - Math.floor(i / per) * per); b += `<circle cx="${198 + ((i % per) - (n - 1) / 2) * 16}" cy="${91 + Math.floor(i / per) * 15}" r="5.5" fill="${PAL.red}" stroke="${INK}" stroke-width="1.5"/>`; }
  return svg(256, 144, b, 'Something for sale, with a price tag', 'mq-price');
}

export function questVisualR(v: Visual): string | null {
  switch (v.kind) {
    case 'bits': return bits(v.items, v.hoop);
    case 'rows': return rows(v);
    case 'stumps': return stumps(v);
    case 'cards': return cards(v.scenes);
    case 'sky': return sky(v.part);
    case 'price': return price(v.item, v.p);
    case 'coins': { const m = moneyRow(v.pence, v.dots); return v.dots && v.pence.length === 1 ? svg(108, 108, `<g transform="translate(${(108 - m.w) / 2 - 1} ${(108 - m.h) / 2})">${m.body}</g>`, `A ${v.pence[0]}p coin`, 'mq-coin') : svg(Math.max(m.w + 4, v.pence.every((p) => p === 1) ? 300 : 100), m.h, m.body, 'Coins', 'mq-coins'); }
    default: return null;
  }
}
