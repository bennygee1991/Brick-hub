/**
 * The Experiment Notebook: what each try in a lab goes down as. A lab says only
 * the key of what was tried; the words, the pictures and the number come from
 * here, so a saved page is just a short list of keys.
 * Ebony-Rose fills in a table and can turn it into a bar chart. Ezra sticks in
 * pictures, with a smiley for "it worked" and a thinking face for "hmm".
 */
import { moonShape, type LabId } from '../../discovery/exhibits';
import * as P from '../../discovery/pics';
import * as R from '../../discovery/pics3';
import { h } from '../../ui/dom';
import { OCTO_COLOURS, OCTO_PLACES, PHASES, PLANET_FACTS } from './labs';
import { MAGNET_ITEMS, ROCK_WAYS, shadowHeight, SHADOW_PLACES, SHADOW_THINGS, SKIES } from './labs2';
import { goodMaterial, JOBS, MATERIALS, SENSE_THINGS } from './labs3';
import { BEE_FLOWERS, LEG_ANIMALS, OLD_NEW, PLATE_FOODS, PLATE_JOBS, SOIL_LAYERS, YEAR } from './labs4';

export interface Row {
  /** What was changed, as pictures (Ezra) and as words. `no` puts a line through a picture. */
  pics: { svg: string; no?: boolean }[];
  changed: string;
  happened: string;
  /** Did something work (a smiley), or is it one to think about? */
  face: 'smile' | 'think';
  value?: number;
}

const INK = '#23324A';
const pic = (body: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const patch = (fill: string, more = '') => pic(`<rect x="6" y="6" width="52" height="52" rx="12" fill="${fill}" stroke="${INK}" stroke-width="3"/>${more}`);
const dot = (fill: string, r = 20) => pic(`<circle cx="32" cy="32" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`);
const low = (t: string) => t.toLowerCase();
const sunAt = (x: number, y: number, sky: string) => patch(sky, `<circle cx="${x}" cy="${y}" r="9" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/><path d="M7.5 48h49" stroke="#D9A066" stroke-width="6"/>`);
/** The torch, and how far along the thing stands. */
const along = (k: number) => pic(`<path d="M4 24h14l6-5v26l-6-5H4z" fill="#E5484D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 32h34" stroke="#94A3B8" stroke-width="3" stroke-dasharray="3 4"/><circle cx="${32 + k * 12}" cy="32" r="6" fill="#3BA7E8" stroke="${INK}" stroke-width="2.5"/>`);

const GROW: Record<string, [string, number, string]> = {
  'true-true': ['Water and sun', 24, 'tall, with a flower'],
  'true-false': ['Water, in the dark', 12, 'thin and floppy'],
  'false-true': ['Sun, no water', 4, 'dried up'],
  'false-false': ['Dark, no water', 4, 'dried up'],
};
const TIMES: Record<string, [string, boolean]> = {
  Morning: [sunAt(18, 22, '#BFE6FF'), false], Afternoon: [sunAt(32, 17, '#7DD3FC'), false],
  Evening: [sunAt(46, 32, '#F5A524'), true], Night: [patch('#2B2F6B', '<path d="M30 16a15 15 0 1 0 15 21 12 12 0 0 1-15-21z" fill="#FFF1A8"/>'), true],
};
const HIDES: Record<string, [string, string, boolean]> = {
  grass: ['Tall grass', patch('#FFD84D', `<path d="M16 54L20 16M28 54L26 12M38 54L42 14M50 54L46 20" stroke="#A86B3C" stroke-width="4" stroke-linecap="round"/>`), true],
  snow: ['Snowy field', P.PIC_SNOW, false],
  lawn: ['Short green grass', patch('#BFE6FF', '<path d="M7.5 40h49v5a12 12 0 0 1-12 12h-25a12 12 0 0 1-12-12z" fill="#7BC74D"/>'), false],
};
const SEEDS: Record<string, [string, string]> = {
  Dandelion: [R.PIC_DANDELION, 'Blown by the wind'], Sycamore: [R.PIC_SYCAMORE, 'Spun away on the wind'], Coconut: [R.PIC_COCONUT, 'Floated on the sea'],
  Burr: [R.PIC_BURR, 'Stuck to a dog\'s fur'], Cherry: [R.PIC_CHERRY, 'Eaten and dropped by a bird'],
};

const PLATE_GROUPS = PLATE_JOBS.map((j) => `${j.name[0].toUpperCase()}${j.name.slice(1)}`);

type Reader = (key: string) => Row | null;
const READ: Record<LabId, Reader> = {
  grow: (k) => {
    const g = GROW[k]; if (!g) return null;
    const [water, sun] = k.split('-').map((x) => x === 'true');
    return { pics: [{ svg: P.PIC_DROP, no: !water }, { svg: sun ? P.PIC_SUN : P.PIC_NIGHT }], changed: g[0], happened: `${g[1]} cm, ${g[2]}`, face: water && sun ? 'smile' : 'think', value: g[1] };
  },
  hide: (k) => HIDES[k] && { pics: [{ svg: P.PIC_TIGER }, { svg: HIDES[k][1] }], changed: HIDES[k][0], happened: HIDES[k][2] ? 'Hard to spot' : 'Easy to spot', face: HIDES[k][2] ? 'smile' : 'think' },
  tail: (k) => (k === 'grip' || k === 'short' ? { pics: [{ svg: k === 'grip' ? P.PIC_MONKEY_TAIL : P.PIC_MONKEY }], changed: k === 'grip' ? 'Long gripping tail' : 'Short tail', happened: k === 'grip' ? 'It held on' : 'It dropped down', face: k === 'grip' ? 'smile' : 'think' } : null),
  daynight: (k) => TIMES[k] && { pics: [{ svg: P.PIC_HAMSTER }, { svg: TIMES[k][0] }], changed: k, happened: TIMES[k][1] ? 'Awake and busy' : 'Fast asleep', face: TIMES[k][1] ? 'smile' : 'think' },
  octopus: (k) => {
    const [p, c] = k.split('-').map(Number), place = OCTO_PLACES[p], col = OCTO_COLOURS[c]; if (!place || !col) return null;
    const hid = place.match === c;
    return { pics: [{ svg: dot(col.c) }, { svg: patch(place.bg) }], changed: `${col.label} on ${low(place.label)}`, happened: hid ? 'Hidden' : 'The fish saw it', face: hid ? 'smile' : 'think' };
  },
  phases: (k) => { const p = PHASES[Number(k)]; return p ? { pics: [{ svg: moonShape(p.lit) }], changed: `Place ${Number(k) + 1} of 5`, happened: p.older, face: 'smile' } : null; },
  planets: (k) => { const p = PLANET_FACTS.find((x) => x.name === k); return p ? { pics: [{ svg: dot(p.colour, Math.min(27, 12 + p.size * 1.5)) }], changed: p.name, happened: `${p.size === 1 ? 'Our own planet' : `${p.size} times as wide as Earth`}, ${p.rocky ? 'rocky' : 'gas'}`, face: 'smile', value: p.size } : null; },
  shadow: (k) => {
    const [t, p] = k.split('-').map(Number), thing = SHADOW_THINGS[t], place = SHADOW_PLACES[p]; if (!thing || !place) return null;
    const v = thing.opaque ? Math.round(shadowHeight(place.x)) : 0;
    return { pics: [{ svg: thing.pic }, { svg: along(p) }], changed: `${thing.label}, ${['near', 'middle', 'far'][p]}`, happened: v ? `Shadow ${v} cm tall` : 'Hardly any shadow', face: v ? 'smile' : 'think', value: v };
  },
  magnet: (k) => { const m = MAGNET_ITEMS.find((x) => x.label === k); return m ? { pics: [{ svg: m.pic }], changed: m.label, happened: m.pulls ? 'Pulled' : 'Not pulled', face: m.pulls ? 'smile' : 'think', value: m.pulls ? 1 : 0 } : null; },
  rockmaker: (k) => { const w = ROCK_WAYS.find((x) => x.rock === k); return w ? { pics: [{ svg: w.pic }, { svg: w.out }], changed: w.label, happened: `${w.rock[0].toUpperCase()}${w.rock.slice(1)} rock`, face: 'smile' } : null; },
  weather: (k) => { const s = SKIES.find((x) => x.label === k); return s ? { pics: [{ svg: s.pic }], changed: s.label, happened: k === 'Sun and rain' ? 'A rainbow' : 'No rainbow', face: k === 'Sun and rain' ? 'smile' : 'think', value: k === 'Sun and rain' ? 1 : 0 } : null; },
  seeds: (k) => SEEDS[k] && { pics: [{ svg: SEEDS[k][0] }], changed: k, happened: SEEDS[k][1], face: 'smile' },
  arm: (k) => (k === 'bend' || k === 'straight' ? { pics: [{ svg: k === 'bend' ? R.PIC_ARM_BENT : R.PIC_ARM_STRAIGHT }], changed: k === 'bend' ? 'Tightened the biceps' : 'Tightened the triceps', happened: k === 'bend' ? 'The arm bent' : 'The arm went straight', face: 'smile' } : null),
  senses: (k) => { const t = SENSE_THINGS.find((x) => x.label === k); return t ? { pics: [{ svg: t.pic }, { svg: t.part }], changed: t.label, happened: `${t.sense[0].toUpperCase()}${t.sense.slice(1)}`, face: 'smile', value: 1 } : null; },
  materials: (k) => {
    const [j, m] = k.split('-').map(Number), job = JOBS[j], mat = MATERIALS[m]; if (!job || !mat) return null;
    const good = goodMaterial(j, m);
    return { pics: [{ svg: job.pic }, { svg: mat.pic }], changed: `${job.label}: ${low(mat.label)}`, happened: good ? 'Good choice' : 'Not so good', face: good ? 'smile' : 'think', value: good ? 1 : 0 };
  },
  bee: (k) => {
    const [a, b] = k.split('-').map(Number), from = BEE_FLOWERS[a], to = BEE_FLOWERS[b]; if (!from || !to) return null;
    return { pics: [{ svg: dot(from.c) }, { svg: dot(to.c) }], changed: `${from.label} to ${low(to.label)}`, happened: 'Pollen moved', face: 'smile' };
  },
  legs: (k) => { const a = LEG_ANIMALS.find((x) => x.label === k); return a ? { pics: [{ svg: a.pic }], changed: a.label, happened: a.legs ? `${a.legs} legs` : 'No legs', face: 'smile', value: a.legs } : null; },
  plate: (k) => { const f = PLATE_FOODS.find((x) => x.label === k); return f ? { pics: [{ svg: f.pic }], changed: f.label, happened: PLATE_GROUPS[f.job], face: 'smile', value: 1 } : null; },
  season: (k) => { const y = YEAR.find((x) => x.label === k); return y ? { pics: [{ svg: y.pic }], changed: y.label, happened: `${y.light} hours of daylight`, face: 'smile', value: y.light } : null; },
  soil: (k) => { const l = SOIL_LAYERS.find((x) => x.label === k); return l ? { pics: [{ svg: l.pic }], changed: l.label, happened: l.made, face: 'smile' } : null; },
  oldnew: (k) => { const t = OLD_NEW.find((x) => x.label === k); return t ? { pics: [{ svg: t.pic }], changed: `${t.label}, made of ${t.made}`, happened: t.old ? 'Long ago' : 'Now', face: 'smile', value: 1 } : null; },
};

export const rowFor = (lab: LabId, key: string): Row | null => READ[lab](key) ?? null;
/** What can still be read from a page (a key from an older version is simply left out). */
export const rowsFor = (lab: LabId, keys: string[]): Row[] => keys.map((k) => rowFor(lab, k)).filter((r): r is Row => !!r);

// ---------------------------------------------------------------- the bar chart
export interface Chart { bars: { label: string; value: number }[]; y: string; x: string; q: string; options: { label: string; right: boolean }[] }

/** A chart needs three tries that gave a number, and something to see in them. */
export const CHART_ROWS = 3;
const MEASURED: Partial<Record<LabId, { y: string; x: string; q: string }>> = {
  grow: { y: 'Height in cm', x: 'What it had', q: 'Which made the tallest plant?' },
  shadow: { y: 'Shadow height in cm', x: 'What and where', q: 'Which made the tallest shadow?' },
  planets: { y: 'Times as wide as Earth', x: 'Planet', q: 'Which of these planets is the widest?' },
  legs: { y: 'How many legs', x: 'Minibeast', q: 'Which has the most legs?' },
  season: { y: 'Hours of daylight', x: 'Season', q: 'Which has the most daylight?' },
};
const COUNTED: Partial<Record<LabId, { groups: string[]; y: string; x: string; q: string }>> = {
  magnet: { groups: ['Pulled', 'Not pulled'], y: 'How many things', x: 'What the magnet did', q: 'How many things did the magnet pull?' },
  weather: { groups: ['A rainbow', 'No rainbow'], y: 'How many kinds of weather', x: 'What we saw', q: 'How many kinds of weather had no rainbow?' },
  materials: { groups: ['Good choice', 'Not so good'], y: 'How many tries', x: 'How it went', q: 'How many good choices did you find?' },
  senses: { groups: ['Taste', 'Hearing', 'Smell', 'Touch', 'Sight'], y: 'How many things', x: 'Sense', q: 'How many things used touch?' },
  plate: { groups: PLATE_GROUPS, y: 'How many foods', x: 'What it is for', q: 'How many foods for energy did you try?' },
  oldnew: { groups: ['Long ago', 'Now'], y: 'How many toys', x: 'When it is from', q: 'How many toys were from long ago?' },
};
const COUNT_ASKS: Partial<Record<LabId, string>> = { magnet: 'Pulled', weather: 'No rainbow', materials: 'Good choice', senses: 'Touch', plate: 'Energy', oldnew: 'Long ago' };

export function chartFor(lab: LabId, keys: string[]): Chart | null {
  const rows = rowsFor(lab, keys).filter((r) => r.value !== undefined);
  if (rows.length < CHART_ROWS) return null;
  const m = MEASURED[lab], c = COUNTED[lab];
  if (m) {
    const bars = rows.slice(-8).map((r) => ({ label: r.changed, value: r.value! }));
    const top = Math.max(...bars.map((b) => b.value)), low2 = Math.min(...bars.map((b) => b.value));
    if (top === low2) return null;
    const right = bars.filter((b) => b.value === top), wrong = bars.filter((b) => b.value !== top);
    const options = [...right.slice(0, 1).map((b) => ({ label: b.label, right: true })), ...wrong.slice(0, 3).map((b) => ({ label: b.label, right: false }))];
    return { bars, ...m, options };
  }
  if (!c) return null;
  const bars = c.groups.map((g) => ({ label: g, value: rows.filter((r) => r.happened === g).length }));
  const n = bars.find((b) => b.label === COUNT_ASKS[lab])!.value;
  const near = [n - 1, n + 1, n + 2].filter((x) => x >= 0).slice(0, 2);
  return { bars, x: c.x, y: c.y, q: c.q, options: [{ label: String(n), right: true }, ...near.map((x) => ({ label: String(x), right: false }))] };
}

/** Whole steps up the side that a child can count in. */
export function chartStep(top: number): number {
  for (const s of [1, 2, 5, 10, 20, 25, 50]) if (top / s <= 6) return s;
  return 100;
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function chartSvg(c: Chart): string {
  const step = chartStep(Math.max(1, ...c.bars.map((b) => b.value))), top = Math.ceil(Math.max(1, ...c.bars.map((b) => b.value)) / step) * step;
  const L = 52, B = 172, T = 18, slot = Math.max(58, 300 / c.bars.length), W = L + slot * c.bars.length + 10, hgt = B - T;
  const y = (v: number) => B - (v / top) * hgt;
  let out = '';
  for (let v = 0; v <= top; v += step) out += `<path d="M${L} ${y(v)}H${W - 6}" stroke="#CBD5E1" stroke-width="${v ? 1 : 0}"/><text x="${L - 7}" y="${y(v) + 4}" font-size="12" text-anchor="end" fill="${INK}">${v}</text>`;
  c.bars.forEach((b, i) => {
    const x = L + slot * i + slot * 0.18, w = slot * 0.64, words = b.label.split(/,\s*/);
    out += `<rect class="mu-bar" style="animation-delay:${i * 90}ms" x="${x}" y="${y(b.value)}" width="${w}" height="${B - y(b.value)}" rx="4" fill="#2EC4B6"/>`
      + `<text x="${x + w / 2}" y="${y(b.value) - 5}" font-size="13" font-weight="800" text-anchor="middle" fill="${INK}">${b.value}</text>`
      + words.map((t, k) => `<text x="${x + w / 2}" y="${B + 15 + k * 13}" font-size="11" font-weight="700" text-anchor="middle" fill="${INK}">${esc(t)}</text>`).join('');
  });
  return `<svg class="mu-chart-art" viewBox="0 0 ${W} 222" role="img" aria-label="Bar chart. ${esc(c.y)}. ${c.bars.map((b) => `${esc(b.label)}: ${b.value}`).join('. ')}" xmlns="http://www.w3.org/2000/svg">${out}<path d="M${L} ${T - 6}V${B}H${W - 6}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><text transform="translate(14 ${(T + B) / 2}) rotate(-90)" font-size="12" font-weight="800" text-anchor="middle" fill="${INK}">${esc(c.y)}</text><text x="${(L + W) / 2}" y="217" font-size="12" font-weight="800" text-anchor="middle" fill="${INK}">${esc(c.x)}</text></svg>`;
}

// ---------------------------------------------------------------- the page
const FACE = {
  smile: pic(`<circle cx="32" cy="32" r="26" fill="#FFD84D" stroke="${INK}" stroke-width="3"/><circle cx="23" cy="27" r="3.5" fill="${INK}"/><circle cx="41" cy="27" r="3.5" fill="${INK}"/><path d="M19 38c6 11 20 11 26 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`),
  think: pic(`<circle cx="32" cy="32" r="26" fill="#BFE6FF" stroke="${INK}" stroke-width="3"/><circle cx="25" cy="25" r="3.5" fill="${INK}"/><circle cx="43" cy="25" r="3.5" fill="${INK}"/><path d="M25 42l14-3" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M38 14q6-4 10 1" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`),
};
/** One of Ezra's rows: pictures of what was tried, and how it went. */
export function stickerRow(r: Row): HTMLElement {
  const label = `${r.changed}: ${r.happened}`;
  return h('span', { class: 'mu-nb-sticker', role: 'img', 'aria-label': label }, ...r.pics.map((p) => h('i', { class: p.no ? 'no' : '', html: p.svg })), h('i', { class: 'face', html: FACE[r.face] }));
}
/** A finished page, for the notebook beside a lab and for My Museum. */
export function pageEl(lab: LabId, keys: string[], young: boolean): HTMLElement {
  const rows = rowsFor(lab, keys);
  if (young) return h('div', { class: 'mu-nb-stickers' }, ...rows.map(stickerRow));
  return h('table', { class: 'mu-nb-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'What I changed'), h('th', {}, 'What happened'))), h('tbody', {}, ...rows.map((r) => h('tr', {}, h('td', {}, r.changed), h('td', {}, r.happened)))));
}
