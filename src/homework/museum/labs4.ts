/**
 * Experiments for batch 3: a bee's round, counting legs, a balanced plate, a
 * year of seasons, a jar of soil, and old or new. Same rules as the other
 * labs: big choice buttons, every new thing tried calls `seen(key)`, and the
 * words come from the pack's cards.
 */
import { sfx } from '../../core/audio';
import * as R from '../../discovery/pics3';
import * as S from '../../discovery/pics5';
import { h } from '../../ui/dom';
import type { LabHost } from './labs';

const INK = '#23324A';
const art = (body: string, label: string) => `<svg class="mu-lab-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const noteEl = () => h('div', { class: 'mu-lab-note', role: 'status', 'aria-live': 'polite' });
const frame = (scene: HTMLElement, note: HTMLElement, ...rows: HTMLElement[]) => h('div', { class: 'mu-lab' }, h('div', { class: 'mu-lab-scene' }, scene, note), h('div', { class: 'mu-lab-controls' }, ...rows));
const row = (label: string, el: HTMLElement) => h('div', { class: 'mu-lab-row' }, h('small', {}, label), el);
const at = (x: number, y: number, s: number, b: string) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;
const st = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

function choices(name: string, opts: { label: string; pic?: string }[], start: number | null, onPick: (i: number) => void) {
  const btns = opts.map((o, i) => {
    const b = h('button', { class: 'mu-opt', type: 'button', 'aria-pressed': String(i === start) }, o.pic ? h('span', { class: 'mu-opt-pic', html: o.pic }) : null, h('b', {}, o.label));
    b.addEventListener('click', () => { sfx('tap'); press(i); onPick(i); });
    return b;
  });
  const press = (i: number | null) => btns.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
  return Object.assign(h('div', { class: 'mu-opts', role: 'group', 'aria-label': name }, ...btns), { press });
}

// ---------------------------------------------------------------- the bee's round
export const BEE_FLOWERS = [{ label: 'Pink flower', c: '#F2729B' }, { label: 'Purple flower', c: '#C9A7FF' }, { label: 'Blue flower', c: '#7DD3FC' }];
/** From one flower to another, by number. */
export const beeKey = (from: number, to: number) => `${from}-${to}`;

function beeLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  let here: number | null = null;
  const dusted = new Set<number>();
  const X = [36, 100, 164];
  const draw = (from: number | null) => {
    const bee = here === null ? at(100, 18, 0.8, S.beeBody(0)) : at(X[here] + 4, 38, 0.95, S.beeBody(2));
    scene.innerHTML = art(`<rect width="200" height="130" fill="#BFE6FF"/><path d="M0 106q50-10 100 0t100 0v24H0z" fill="#86CC63"/>` +
      BEE_FLOWERS.map((f, k) => `<path d="M${X[k]} 122V80" stroke="#5DB143" stroke-width="5" stroke-linecap="round"/>${R.flowerHead(X[k], 72, 16, f.c)}${dusted.has(k) ? `<path d="M${X[k]} 92c9 0 13 6 13 12s-5 11-13 11-13-5-13-11 4-12 13-12z" fill="#FFF4DC" ${st(2)}/>${[[0, 98], [-6, 104], [6, 104], [0, 109]].map(([x, y]) => `<ellipse cx="${X[k] + x}" cy="${y}" rx="2.2" ry="3" fill="#A86B3C"/>`).join('')}` : ''}`).join('') +
      (from !== null && here !== null && from !== here ? `<path d="M${X[from]} 46Q${(X[from] + X[here]) / 2} 2 ${X[here]} 26" fill="none" stroke="${INK}" stroke-width="1.8" stroke-dasharray="3 4"/>` : '') + bee,
      here === null ? 'A bee with no pollen yet, and three flowers' : `The bee, dusty with pollen, on the ${BEE_FLOWERS[here].label.toLowerCase()}`);
  };
  const pick = (i: number) => {
    const from = here;
    here = i;
    let msg: string;
    if (from === null) msg = host.young ? 'Slurp! And yellow pollen sticks to the bee. Pick another flower!' : 'The bee drinks nectar, and pollen sticks to its hairy body. Now send it to a different flower.';
    else if (from === i) msg = host.young ? 'It is here already! Pick a different flower.' : 'The bee is on this one already. To move the pollen, pick a different flower.';
    else {
      dusted.add(i); host.seen(beeKey(from, i)); sfx('coin');
      msg = host.young ? 'Some pollen rubs off. Now this flower can make seeds!' : `Pollen from the ${BEE_FLOWERS[from].label.toLowerCase()} rubs off here. That is pollination: now this flower can make seeds.`;
    }
    draw(from); note.textContent = msg; host.say(msg);
  };
  draw(null);
  return frame(scene, note, choices('Flower', BEE_FLOWERS.map((f) => ({ label: f.label, pic: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${R.flowerHead(32, 34, 20, f.c)}</svg>` })), null, pick));
}

// ---------------------------------------------------------------- counting legs
export const LEG_ANIMALS = [
  { label: 'Ladybird', pic: S.PIC_LADYBIRD6, body: S.ladybirdBody, legs: 6, kind: 'an insect' },
  { label: 'Spider', pic: S.PIC_SPIDER, body: S.spiderBody, legs: 8, kind: 'an arachnid' },
  { label: 'Snail', pic: S.PIC_SNAIL, body: S.snailBody, legs: 0, kind: 'a mollusc' },
  { label: 'Worm', pic: S.PIC_WORM, body: S.wormBody, legs: 0, kind: 'an annelid' },
  { label: 'Woodlouse', pic: S.PIC_WOODLOUSE, body: S.woodlouseBody, legs: 14, kind: 'a crustacean' },
];
const NUMBERS: Record<number, string> = { 0: 'no', 6: 'six', 8: 'eight', 14: 'fourteen' };

function legsLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const ground = `<rect width="200" height="130" fill="#BFE6FF"/><rect y="96" width="200" height="34" fill="#A86B3C"/><path d="M0 96h200" ${st(2)}/>`;
  const show = (i: number) => {
    const a = LEG_ANIMALS[i];
    const boots = Array.from({ length: a.legs }, (_, k) => { const per = a.legs > 8 ? 7 : a.legs / 2, x = 130 + (k % per) * (per > 4 ? 9.5 : 16), y = 30 + Math.floor(k / per) * 30; return `<path d="M${x} ${y}v12h7" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x} ${y}v12h7" fill="none" ${st(4)}/>`; }).join('');
    scene.innerHTML = art(`${ground}${at(62, 70, 1.75, a.body)}${boots}${a.legs ? '' : `<path d="M140 40q14 12 28 0t28 0" transform="translate(-14 4)" fill="none" stroke="#9EE6C9" stroke-width="9" stroke-linecap="round"/>`}<circle cx="160" cy="106" r="17" fill="#FFD84D" ${st(2.5)}/><text x="160" y="113" font-size="19" font-weight="800" text-anchor="middle" fill="${INK}">${a.legs}</text>`, `${a.label}: ${NUMBERS[a.legs]} legs`);
    const the = a.label.toLowerCase();
    const msg = host.young ? (a.legs ? `The ${the} has ${NUMBERS[a.legs]} legs!` : `The ${the} has no legs. It slides!`) : `The ${the} has ${NUMBERS[a.legs]} legs. It is ${a.kind}.`;
    note.textContent = msg; host.say(msg); host.seen(a.label);
  };
  scene.innerHTML = art(`${ground}${S.place(S.PIC_LOG, 50, 26, 1.5)}`, 'A log. Who is under it?');
  return frame(scene, note, choices('Minibeast', LEG_ANIMALS, null, show));
}

// ---------------------------------------------------------------- a balanced plate
export const PLATE_JOBS = [
  { name: 'energy', fill: '#FFD84D', young: 'gives you energy to play', older: 'is food for energy' },
  { name: 'growing', fill: '#D9774B', young: 'helps you grow', older: 'is food for growing' },
  { name: 'strong bones', fill: '#BFE6FF', young: 'helps make strong bones', older: 'is food for strong bones and teeth' },
  { name: 'fruit and vegetables', fill: '#7BC74D', young: 'keeps you well', older: 'is full of vitamins to keep you well' },
];
export const PLATE_FOODS = [
  { label: 'Bread', pic: S.PIC_BREAD, job: 0 }, { label: 'Pasta', pic: S.PIC_PASTA, job: 0 }, { label: 'Egg', pic: S.PIC_EGG, job: 1 }, { label: 'Beans', pic: S.PIC_BEANS, job: 1, many: true },
  { label: 'Milk', pic: S.PIC_MILK, job: 2 }, { label: 'Cheese', pic: S.PIC_CHEESE, job: 2 }, { label: 'Broccoli', pic: S.PIC_BROCCOLI, job: 3 }, { label: 'Apple', pic: S.PIC_APPLE, job: 3 },
];

function plateLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const on: (number | null)[] = [null, null, null, null];
  const P = [[100, 65, 'M100 65V13a52 52 0 0 1 52 52z', 106, 26], [100, 65, 'M100 65h52a52 52 0 0 1-52 52z', 106, 70], [100, 65, 'M100 65v52a52 52 0 0 1-52-52z', 62, 70], [100, 65, 'M100 65H48a52 52 0 0 1 52-52z', 62, 26]] as const;
  const draw = () => {
    const full = on.every((x) => x !== null);
    scene.innerHTML = art(`<rect width="200" height="130" fill="${full ? '#9EE6C9' : '#FFF8EC'}"/><circle cx="100" cy="65" r="60" fill="#fff" ${st()}/>${P.map((p, k) => `<path d="${p[2]}" fill="${on[k] === null ? '#FFF4DC' : PLATE_JOBS[k].fill}" stroke="#fff" stroke-width="3"/>${on[k] === null ? '' : S.place(PLATE_FOODS[on[k]!].pic, p[3], p[4], 0.5)}`).join('')}${full ? `<path d="M178 14l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM20 90l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFD84D" ${st(1.8)}/>` : ''}`, `A plate with ${on.filter((x) => x !== null).length} of 4 parts filled`);
  };
  const pick = (i: number) => {
    const f = PLATE_FOODS[i], j = PLATE_JOBS[f.job];
    on[f.job] = i; draw(); host.seen(f.label);
    const left = on.findIndex((x) => x === null);
    const one = f.many ? j.young.replace('gives', 'give').replace('helps', 'help').replace('keeps', 'keep') : j.young;
    const two = f.many ? j.older.replace(/^is /, 'are ') : j.older;
    let msg = host.young ? `${f.label}! ${f.many ? 'They' : 'It'} ${one}.` : `${f.label} ${two}.`;
    if (left < 0) { msg += host.young ? ' Your plate is full. Yum!' : ' Every part is filled: a balanced plate!'; sfx('coin'); }
    else if (!host.young) msg += ` Now find some ${left === 3 ? PLATE_JOBS[3].name : `food for ${PLATE_JOBS[left].name}`}.`;
    note.textContent = msg; host.say(msg);
  };
  draw();
  return frame(scene, note, choices('Food', PLATE_FOODS, null, pick));
}

// ---------------------------------------------------------------- a year of seasons
/** Daylight in the middle of each season in the middle of the UK, to the nearest hour. */
export const YEAR = [
  { label: 'Spring', id: 'spring', pic: S.PIC_SPRING, sky: '#BFE6FF', land: '#86CC63', light: 13, young: 'Spring! New leaves grow, and it gets warmer.', older: 'Spring: the days get longer and warmer, and new leaves sprout.' },
  { label: 'Summer', id: 'summer', pic: S.PIC_SUMMER, sky: '#7DD3FC', land: '#7BC74D', light: 17, young: 'Summer! Long, hot days. The tree is full of leaves.', older: 'Summer: the hottest and longest days, and the tree is full of leaves.' },
  { label: 'Autumn', id: 'autumn', pic: S.PIC_AUTUMN, sky: '#FFF1A8', land: '#D9A066', light: 11, young: 'Autumn! The leaves turn gold and fall down.', older: 'Autumn: it gets cooler, the days get shorter, and the golden leaves fall.' },
  { label: 'Winter', id: 'winter', pic: S.PIC_WINTER, sky: '#CBD5E1', land: '#FFFFFF', light: 8, young: 'Winter! Short, cold days. The tree is bare.', older: 'Winter: the coldest months and the shortest days, and the tree is bare.' },
] as const;

function seasonLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const draw = (i: number | null) => {
    const y = YEAR[i ?? 0], up = (y.light - 6) * 5.5;
    const dial = i === null ? '' : `<g transform="translate(160 100)"><circle r="22" fill="#2B2F6B" ${st(2.5)}/>${(() => { const a = (y.light / 24) * Math.PI, x = Math.sin(a) * 20, yy = -Math.cos(a) * 20; return `<path d="M0 0L${(-x).toFixed(1)} ${yy.toFixed(1)}A20 20 0 ${y.light > 12 ? 1 : 0} 1 ${x.toFixed(1)} ${yy.toFixed(1)}z" fill="#FFD84D"/>`; })()}<circle r="3" fill="${INK}"/></g>`;
    scene.innerHTML = art(`<rect width="200" height="130" fill="${y.sky}"/><path d="M20 106Q100 ${106 - up * 2} 180 106" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 6"/><circle cx="100" cy="${106 - up}" r="12" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/><path d="M0 104q50-8 100 0t100 0v26H0z" fill="${y.land}"/>${at(52, 116, 1.55, S.seasonTree(y.id))}${y.id === 'winter' ? [[20, 20], [84, 34], [130, 22], [176, 40], [110, 74], [14, 66]].map(([x, z]) => `<circle cx="${x}" cy="${z}" r="3" fill="#fff"/>`).join('') : ''}${dial}`, i === null ? 'A tree, waiting for a season' : `${y.label}: about ${y.light} hours of daylight`);
  };
  const pick = (i: number) => {
    const y = YEAR[i]; draw(i);
    const msg = host.young ? y.young : `${y.older} There are about ${y.light} hours of daylight.`;
    note.textContent = msg; host.say(msg); host.seen(y.label);
  };
  draw(null);
  return frame(scene, note, choices('Season', YEAR.map((y) => ({ label: y.label, pic: y.pic })), null, pick));
}

// ---------------------------------------------------------------- a jar of soil
/** From the top down. */
export const SOIL_LAYERS = [
  { label: 'Humus', short: 'Old leaves', pic: S.PIC_OLD_LEAVES, young: 'Old leaves go on the top.', older: 'Humus goes on top: dark, rotting leaves that feed the plants.', made: 'Rotting leaves' },
  { label: 'Topsoil', short: 'Topsoil', pic: S.PIC_TOPSOIL, young: 'Topsoil! Roots and worms live here.', older: 'Topsoil comes next: rotted plants and minerals, where most roots grow.', made: 'Rotted plants and minerals' },
  { label: 'Subsoil', short: 'Stony soil', pic: S.PIC_SUBSOIL, young: 'Pale soil with stones goes under that.', older: 'Subsoil is paler, with fewer living things and minerals washed down by the rain.', made: 'Minerals and stones' },
  { label: 'Bedrock', short: 'Rock', pic: S.PIC_BEDROCK, young: 'Hard rock goes right at the bottom.', older: 'Bedrock is the solid rock at the very bottom, under all the soil.', made: 'Solid rock' },
];

function soilLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const inJar = new Set<number>();
  const Y = [30, 44, 70, 96], H = [14, 26, 26, 24];
  const fills = ['#B5523B', '#A86B3C', '#D9A066', '#94A3B8'];
  const bits = [
    [30, 62, 96, 128].map((x, k) => `<ellipse cx="${x + 18}" cy="37" rx="9" ry="4" fill="${k % 2 ? '#F5A524' : '#D9774B'}" ${st(1.5)} transform="rotate(${k * 25 - 30} ${x + 18} 37)"/>`).join(''),
    `${at(128, 57, 0.62, S.wormBody)}<path d="M68 44v18M68 50l-8 9M68 50l8 10" fill="none" stroke="#FFF4DC" stroke-width="3" stroke-linecap="round"/>`,
    [[56, 80, 4], [80, 88, 3], [102, 78, 5], [126, 86, 3], [146, 80, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#B9AE9A" ${st(1.5)}/>`).join(''),
    `<path d="M74 98l-8 20M112 98l8 20M66 108l46-2" fill="none" ${st(2)}/>`,
  ];
  const draw = () => {
    const full = inJar.size === 4;
    scene.innerHTML = art(`<rect width="200" height="130" fill="${full ? '#9EE6C9' : '#FFF8EC'}"/><rect x="42" y="18" width="116" height="104" rx="10" fill="#fff" ${st(3)}/>${SOIL_LAYERS.map((_, k) => (inJar.has(k) ? `<rect x="44" y="${Y[k]}" width="112" height="${H[k]}" fill="${fills[k]}"/>${bits[k]}` : `<rect x="47" y="${Y[k] + 2}" width="106" height="${H[k] - 4}" rx="4" fill="none" stroke="#CBD5E1" stroke-width="1.8" stroke-dasharray="4 4"/>`)).join('')}<rect x="42" y="18" width="116" height="104" rx="10" fill="none" ${st(3)}/><rect x="38" y="8" width="124" height="12" rx="4" fill="#2EC4B6" ${st(2.5)}/>${full ? [0, 1, 2].map((k) => `<path d="M${70 + k * 30} 8v-4" stroke="#5DB143" stroke-width="4" stroke-linecap="round"/>`).join('') : ''}`, `A jar with ${inJar.size} of 4 layers`);
  };
  const pick = (i: number) => {
    inJar.add(i); draw(); host.seen(SOIL_LAYERS[i].label);
    let msg = host.young ? SOIL_LAYERS[i].young : SOIL_LAYERS[i].older;
    if (inJar.size === 4) { msg += host.young ? ' A soil sandwich!' : ' The jar is full: a whole soil sandwich!'; sfx('coin'); }
    note.textContent = msg; host.say(msg);
  };
  draw();
  // Mixed up, so the jar shows the order and the buttons don't
  const order = [1, 3, 0, 2];
  return frame(scene, note, choices('Layer', order.map((k) => ({ label: host.young ? SOIL_LAYERS[k].short : SOIL_LAYERS[k].label, pic: SOIL_LAYERS[k].pic })), null, (i) => pick(order[i])));
}

// ---------------------------------------------------------------- old or new?
export const OLD_NEW = [
  { label: 'Rag doll', pic: S.PIC_RAG_DOLL, made: 'rags', old: true },
  { label: 'Plastic car', pic: S.PIC_PLASTIC_CAR, made: 'plastic', old: false },
  { label: 'Wooden top', pic: S.PIC_TOP, made: 'wood', old: true },
  { label: 'Light-up toy', pic: S.PIC_LIGHT_TOY, made: 'plastic, with a battery', old: false },
  { label: 'Wooden horse', pic: S.PIC_WHEEL_HORSE, made: 'wood', old: true },
];

function oldNewLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  let toy: number | null = null;
  const say = (msg: string) => { note.textContent = msg; host.say(msg); };
  const draw = (guess: 'old' | 'new' | null, right = false) => {
    const t = toy === null ? null : OLD_NEW[toy];
    scene.innerHTML = art(`<rect width="200" height="130" fill="${right ? '#9EE6C9' : '#FFF4DC'}"/><path d="M20 112h160" ${st(9)}/><path d="M20 112h160" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/>${t ? S.place(t.pic, 58, 24, 1.32) : `<path d="M70 108V60h60v48z" fill="#D9A066" ${st()}/><path d="M66 50h68v12H66z" fill="#D9774B" ${st()}/><path d="M92 62h16v14H92z" fill="#FFD84D" ${st(2)}/>`}${right ? `<g transform="translate(168 34)"><circle r="17" fill="#5DB143" ${st()}/><path d="M-8 0l6 7 11-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}`, t ? `${t.label}, made of ${t.made}${guess && right ? `: from ${t.old ? 'long ago' : 'now'}` : ''}` : 'A toy box');
  };
  const toys = choices('Toy', OLD_NEW, null, (i) => { toy = i; when.press(null); draw(null); say(host.young ? `${OLD_NEW[i].label}. It is made of ${OLD_NEW[i].made}. Long ago, or now?` : `Look closely: it is made of ${OLD_NEW[i].made}. Long ago, or now?`); });
  const when = choices('When', [{ label: 'Long ago', pic: S.PIC_ROCKING_HORSE }, { label: 'Now', pic: S.PIC_BATTERY }], null, (i) => {
    if (toy === null) { when.press(null); say(host.young ? 'Pick a toy first!' : 'Choose a toy first, then decide.'); return; }
    const t = OLD_NEW[toy], right = t.old === (i === 0);
    draw(i ? 'new' : 'old', right);
    if (right) { host.seen(t.label); sfx('coin'); say(t.old ? (host.young ? `Yes! ${t.made === 'rags' ? 'Rags' : 'Wood'}, from long ago.` : `Yes. Toys were made of ${t.made} long before there was any plastic.`) : host.young ? 'Yes! Plastic toys are from now.' : 'Yes. Long ago there was no plastic, so this one must be newer.'); }
    else say(t.old ? (host.young ? 'Look again! It is not plastic.' : `Look at the clue again. It is made of ${t.made}, not plastic.`) : host.young ? 'Look again! It is plastic.' : 'Look at the clue again. Was there plastic long ago?');
  });
  draw(null);
  return frame(scene, note, row(host.young ? '1. Pick a toy' : '1. Choose a toy', toys), row('2. Long ago or now?', when));
}

export const LABS4 = { bee: beeLab, legs: legsLab, plate: plateLab, season: seasonLab, soil: soilLab, oldnew: oldNewLab };
export const LAB_NEED4 = { bee: 3, legs: 4, plate: 4, season: 4, soil: 4, oldnew: 3 };
export const LAB_MAX4 = { bee: 6, legs: 5, plate: 8, season: 4, soil: 4, oldnew: 5 };
