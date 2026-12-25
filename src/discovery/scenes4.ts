/** Investigate scenes for batch 3: a toy shop, a park through the year, bees, a lunch table, under a log and under the ground (200 x 130, original drawings). */
import type { Scene } from './scenes';
import { flowerHead } from './pics3';
import * as S from './pics5';

const INK = '#2F3B52';
const st = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const frame = (bg: string, body: string, label: string) => `<svg class="mu-scene-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${bg}${body}</svg>`;
const at = (x: number, y: number, s: number, b: string) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;

export const TOY_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#FFF4DC"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<path d="M${k * 22} 0v130" stroke="#D9C9A8" stroke-width="3"/>`).join('')}`,
    `<path d="M6 0h188v16H6z" fill="#D9774B" ${st()}/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path d="M${6 + k * 27} 14h27q-2 12-13.5 12T${6 + k * 27} 14z" fill="${k % 2 ? '#FFF8EC' : '#D9774B'}" ${st(2)}/>`).join('')}` +
    `<path d="M8 72h184M8 122h184" ${st(9)}/><path d="M8 72h184M8 122h184" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/>` +
    S.place(S.PIC_RAG_DOLL, 14, 28, 0.66) + S.place(S.PIC_TOP, 80, 28, 0.66) + S.place(S.PIC_PLASTIC_CAR, 142, 33, 0.66) + S.place(S.PIC_ROCKING_HORSE, 24, 77, 0.7) + S.place(S.PIC_LIGHT_TOY, 118, 78, 0.68),
    'A toy shop shelf with a rag doll, a spinning top, a plastic car, a rocking horse and a toy with lights'),
  spots: [
    { id: 'doll', name: 'the rag doll', x: 35, y: 50 },
    { id: 'top', name: 'the spinning top', x: 101, y: 48 },
    { id: 'car', name: 'the plastic car', x: 164, y: 54 },
    { id: 'horse', name: 'the rocking horse', x: 46, y: 98 },
    { id: 'lights', name: 'the toy that needs a battery', x: 140, y: 100 },
  ],
};

export const SEASON_SCENE: Scene = {
  svg: frame(`<rect width="50" height="130" fill="#BFE6FF"/><rect x="50" width="50" height="130" fill="#7DD3FC"/><rect x="100" width="50" height="130" fill="#FFF1A8"/><rect x="150" width="50" height="130" fill="#CBD5E1"/>`,
    `<path d="M0 98h50v32H0z" fill="#86CC63"/><path d="M50 98h50v32H50z" fill="#7BC74D"/><path d="M100 98h50v32h-50z" fill="#D9A066"/><path d="M150 98h50v32h-50z" fill="#fff"/><path d="M50 0v130M100 0v130M150 0v130" stroke="#fff" stroke-width="3"/>` +
    `<circle cx="75" cy="20" r="11" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/><circle cx="25" cy="24" r="8" fill="#FFD84D"/>${[[160, 14], [172, 26], [186, 12], [192, 34], [158, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`).join('')}` +
    at(25, 104, 0.95, S.seasonTree('spring')) + at(75, 104, 0.95, S.seasonTree('summer')) + at(125, 104, 0.95, S.seasonTree('autumn')) + at(175, 104, 0.95, S.seasonTree('winter')) +
    `${[[12, 116], [38, 120]].map(([x, y]) => at(x, y, 0.32, flowerHead(0, 0, 13, '#C9A7FF'))).join('')}${[[110, 114], [122, 120], [138, 112], [116, 124]].map(([x, y], k) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4" fill="${k % 2 ? '#E5484D' : '#D9774B'}" transform="rotate(${k * 40} ${x} ${y})"/>`).join('')}`,
    'The same tree in spring, summer, autumn and winter'),
  spots: [
    { id: 'spring', name: 'the tree with new leaves', x: 25, y: 66 },
    { id: 'summer', name: 'the tree full of green leaves', x: 75, y: 66 },
    { id: 'autumn', name: 'the tree with golden leaves', x: 125, y: 66 },
    { id: 'winter', name: 'the bare tree', x: 175, y: 66 },
  ],
};

export const BEE_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#BFE6FF"/><path d="M0 100q50-12 100 0t100 0v30H0z" fill="#86CC63"/>`,
    `<path d="M40 112V66M100 116V84M164 112V94" stroke="#5DB143" stroke-width="5" stroke-linecap="round"/>${flowerHead(40, 54, 17, '#C9A7FF')}${flowerHead(100, 78, 14, '#F2729B')}` +
    `<path d="M138 20q30-6 58 10" fill="none" stroke="#A86B3C" stroke-width="8" stroke-linecap="round"/><path d="M170 20v6" ${st(3)}/>${at(156, 24, 0.44, S.PIC_APPLE.replace(/<svg[^>]*>/, '').replace('</svg>', ''))}` +
    at(94, 32, 1.05, S.beeBody(2)) + `<path d="M64 48q8-12 16-14" fill="none" stroke="${INK}" stroke-width="1.8" stroke-dasharray="3 4"/>` +
    `${flowerHead(164, 88, 13, '#FFC2A1')}`,
    'A bee with pollen on its legs, flying from flower to flower, and an apple on a branch'),
  spots: [
    { id: 'bee', name: 'the furry bee', x: 94, y: 30 },
    { id: 'nectar', name: 'the flower with nectar', x: 40, y: 54 },
    { id: 'next', name: 'the next flower to visit', x: 100, y: 78 },
    { id: 'apple', name: 'the apple', x: 170, y: 38 },
  ],
};

export const LUNCH_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#FFF8EC"/><rect y="42" width="200" height="88" fill="#9EE6C9"/><path d="M0 42h200" ${st(2)}/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path d="M${k * 32 + 8} 42v88" stroke="#fff" stroke-width="5" opacity=".5"/>`).join('')}`,
    `<ellipse cx="100" cy="82" rx="56" ry="42" fill="#fff" ${st()}/><ellipse cx="100" cy="82" rx="46" ry="34" fill="none" stroke="#CBD5E1" stroke-width="2"/>` +
    S.place(S.PIC_PASTA, 62, 44, 0.58) + S.place(S.PIC_EGG, 106, 44, 0.54) + S.place(S.PIC_BROCCOLI, 84, 80, 0.56) + S.place(S.PIC_MILK, 6, 48, 0.62) + S.place(S.PIC_TOOTHBRUSH, 158, 66, 0.62),
    'A lunch plate with pasta, egg and broccoli, a glass of milk and a toothbrush'),
  spots: [
    { id: 'pasta', name: 'the food for energy', x: 80, y: 68 },
    { id: 'egg', name: 'the food for growing', x: 123, y: 62 },
    { id: 'milk', name: 'the milk for strong bones', x: 26, y: 70 },
    { id: 'broccoli', name: 'the vegetable', x: 102, y: 98 },
    { id: 'brush', name: 'the toothbrush', x: 178, y: 86 },
  ],
};

export const LOG_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#BFE6FF"/><rect y="56" width="200" height="74" fill="#A86B3C"/><path d="M0 56h200" ${st(2)}/>`,
    `${[[14, 120], [70, 122], [118, 118], [190, 116], [96, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#D9A066"/>`).join('')}` +
    `<g transform="translate(0 4) rotate(-4 100 30)"><path d="M26 14h150a11 15 0 0 1 0 30H26z" fill="#D9774B" ${st()}/><ellipse cx="27" cy="29" rx="10" ry="15" fill="#D9A066" ${st()}/><ellipse cx="27" cy="29" rx="5" ry="8" fill="none" stroke="#A86B3C" stroke-width="2"/><path d="M54 24h40M80 34h50" stroke="#A86B3C" stroke-width="3" stroke-linecap="round"/><path d="M110 14c0-9 14-9 14 0M132 14c0-6 9-6 9 0" fill="#7BC74D" ${st(2)}/></g>` +
    at(28, 92, 0.85, S.snailBody) + at(76, 90, 0.8, S.woodlouseBody) + at(124, 98, 0.85, S.wormBody) + at(172, 88, 0.85, S.spiderBody) + at(166, 22, 0.62, S.ladybirdBody),
    'A log lifted up, with a snail, a woodlouse, a worm and a spider under it, and a ladybird on top'),
  spots: [
    { id: 'snail', name: 'the snail', x: 28, y: 92 },
    { id: 'woodlouse', name: 'the woodlouse', x: 76, y: 92 },
    { id: 'worm', name: 'the worm', x: 124, y: 100 },
    { id: 'spider', name: 'the spider', x: 172, y: 90 },
    { id: 'ladybird', name: 'the ladybird', x: 166, y: 22 },
  ],
};

export const SOIL_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#BFE6FF"/><rect y="30" width="200" height="14" fill="#B5523B"/><rect y="44" width="200" height="34" fill="#A86B3C"/><rect y="78" width="200" height="40" fill="#D9A066"/><path d="M0 108l24-6 26 8 30-8 34 8 30-8 30 6 26-4v30H0z" fill="#94A3B8" ${st(2)}/>`,
    `<path d="M0 30q8-14 14 0 6-16 12 0 6-12 12 0 6-16 12 0 6-12 12 0 6-14 12 0 6-12 12 0 6-16 12 0 6-12 12 0 6-14 12 0 6-12 12 0 6-16 12 0 6-12 12 0 6-14 12 0 6-12 12 0 6-14 14 0" fill="#7BC74D" ${st(1.6)}/>` +
    `${[[22, 36, '#D9774B', 20], [66, 38, '#F5A524', -20], [112, 36, '#D9774B', 40], [150, 38, '#F5A524', 0], [184, 36, '#D9774B', 30]].map(([x, y, c, a]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="4" fill="${c}" ${st(1.6)} transform="rotate(${a} ${x} ${y})"/>`).join('')}` +
    `<path d="M46 30v38M46 42l-12 10-3 10M46 46l12 10 2 12M46 56l-7 12" fill="none" stroke="#FFF4DC" stroke-width="3.5" stroke-linecap="round"/>` +
    at(116, 60, 0.8, S.wormBody) + `${[[20, 88, 4], [48, 96, 3], [76, 86, 5], [108, 94, 4], [140, 88, 3], [164, 96, 5], [186, 86, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#B9AE9A" ${st(1.6)}/>`).join('')}<path d="M40 112l8 16M100 110l-6 18M150 110l10 18" ${st(2)}/>`,
    'The ground cut open: grass and old leaves, topsoil with roots and a worm, stony subsoil, and rock at the bottom'),
  spots: [
    { id: 'leaves', name: 'the old leaves', x: 176, y: 36 },
    { id: 'roots', name: 'the roots', x: 46, y: 54 },
    { id: 'worm', name: 'the worm', x: 116, y: 60 },
    { id: 'stones', name: 'the pale soil with stones', x: 166, y: 88 },
    { id: 'rock', name: 'the solid rock', x: 72, y: 116 },
  ],
};

export const BATCH3_SCENES: Record<string, Scene> = { 'toys-long-ago': TOY_SCENE, seasons: SEASON_SCENE, 'bee-and-flower': BEE_SCENE, 'food-and-teeth': LUNCH_SCENE, minibeasts: LOG_SCENE, 'soil-sandwich': SOIL_SCENE };
