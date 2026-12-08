/**
 * The garage, version 2. The car stands on a turntable in a bright studio
 * (drag to spin it); the panel on the right has big picture cards for every
 * part, drawn from the real 3D car, and each card shows what it does to
 * speed, zoom and grip. There's a Surprise button for a random car.
 */
import { sfx, tune } from '../../core/audio';
import { button, h } from '../../ui/dom';
import {
  BODIES, ENGINES, HORNS, PAINTS, PATTERNS, SPOILERS, STICKERS, WHEELS, partner, statBars,
  type Body, type CarConfig, type Engine, type Horn, type Pattern, type Spoiler, type Sticker, type Wheels,
} from './car';
import type { Driver } from './models';
import { carThumb, disposeThumbs, type ThumbView } from './studio';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const wheel = (x: number, y: number, r = 7, fill = '#1F2430') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#CBD5E1"/>`;

/** A little flat car picture (used by the HUD and the village too). */
export function carIcon(c: Pick<CarConfig, 'colour' | 'body'>): string {
  const p = c.colour;
  switch (c.body) {
    case 'buggy': return svg(`<path d="M10 40q0-10 10-10h24q10 0 10 10v4H10z" fill="${p}"/><path d="M20 30l4-12h16l4 12" fill="none" stroke="#94A3B8" stroke-width="3"/>${wheel(18, 46, 9)}${wheel(46, 46, 9)}`);
    case 'muscle': return svg(`<path d="M4 42q0-8 8-8h6l6-10h18l6 10h8q4 0 4 8v4H4z" fill="${p}"/><path d="M26 26h14l4 8H22z" fill="#9ED7F5"/>${wheel(16, 46)}${wheel(48, 46)}`);
    case 'bubble': return svg(`<path d="M10 44q0-10 8-11 2-15 16-15 14 0 16 15 8 1 8 11v2H10z" fill="${p}"/><path d="M22 32q2-10 12-10 10 0 12 10z" fill="#9ED7F5"/>${wheel(20, 46)}${wheel(46, 46)}`);
    case 'truck': return svg(`<path d="M6 34h22l4-10h14l4 10h8v8H6z" fill="${p}"/><path d="M34 26h10l3 8H31z" fill="#9ED7F5"/>${wheel(16, 46, 11)}${wheel(48, 46, 11)}`);
    case 'formula': return svg(`<path d="M6 40h52l-6-6H36l-4-6h-8l-2 6H12z" fill="${p}"/><rect x="4" y="26" width="6" height="12" fill="#1F2430"/><rect x="52" y="38" width="10" height="4" fill="#1F2430"/>${wheel(16, 44, 8)}${wheel(48, 44, 8)}`);
    default: return svg(`<path d="M6 42q0-8 10-9l8-11h16l8 11q10 1 10 9v4H6z" fill="${p}"/><path d="M27 24h10l6 9H22z" fill="#9ED7F5"/>${wheel(18, 46)}${wheel(46, 46)}`);
  }
}

const ENGINE_ICONS: Record<Engine, string> = {
  zippy: svg(`<rect x="14" y="22" width="36" height="24" rx="6" fill="#8AC926"/><path d="M30 26l-6 10h8l-4 8 12-12h-8l4-6z" fill="#fff"/>`),
  turbo: svg(`<rect x="10" y="22" width="36" height="24" rx="6" fill="#3A86FF"/><circle cx="50" cy="34" r="9" fill="#94A3B8"/><circle cx="50" cy="34" r="4" fill="#E2E8F0"/>${[0, 1, 2].map((i) => `<rect x="${16 + i * 9}" y="16" width="5" height="8" rx="2" fill="#2F3B52"/>`).join('')}`),
  rocket: svg(`<rect x="18" y="20" width="32" height="26" rx="6" fill="#E8443A"/><rect x="6" y="24" width="14" height="7" rx="3" fill="#94A3B8"/><rect x="6" y="35" width="14" height="7" rx="3" fill="#94A3B8"/><path d="M6 27L-2 27M6 38H-2" stroke="#FFC93C" stroke-width="6" stroke-linecap="round"/><circle cx="34" cy="33" r="6" fill="#FFC93C"/>`),
};
export const STICKER_ICONS: Record<Sticker, string> = {
  none: svg(`<circle cx="32" cy="32" r="22" fill="none" stroke="#CBD5E1" stroke-width="5" stroke-dasharray="6 6"/>`),
  star: svg(`<path d="M32 6l7.6 16 17.4 2.2-12.8 12 3.3 17.3L32 45l-15.5 8.5 3.3-17.3L7 24.2 24.4 22z" fill="#FFC93C" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  flame: svg(`<path d="M32 58c-14 0-20-10-18-20 2-8 8-10 8-18 6 4 8 10 8 14 2-6 6-12 4-26 12 8 18 20 16 32-2 10-8 18-18 18z" fill="#FF8A3D"/><path d="M32 56c-6 0-9-5-8-10s5-6 6-10c4 4 10 8 10 12 0 5-3 8-8 8z" fill="#FFC93C"/>`),
  bolt: svg(`<path d="M36 4L12 36h16l-6 24 26-34H32z" fill="#FFC93C" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  heart: svg(`<path d="M32 54C14 41 6 32 6 21a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 11-8 20-26 33z" fill="#F2729B"/>`),
  paw: svg(`<ellipse cx="32" cy="42" rx="13" ry="11" fill="#1F2430"/>${[[16, 26], [26, 16], [38, 16], [48, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#1F2430"/>`).join('')}`),
  flower: svg(`${[0, 1, 2, 3, 4].map((i) => `<circle cx="32" cy="16" r="10" fill="#F2729B" transform="rotate(${i * 72} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="8" fill="#FFC93C"/>`),
};
const HORN_ICON = svg(`<path d="M10 26h8l18-12v36L18 38h-8z" fill="#3A86FF"/><path d="M44 22l8-6M44 32h10M44 42l8 6" stroke="#3A86FF" stroke-width="5" stroke-linecap="round"/>`);
const STAT_ICONS = {
  speed: svg(`<path d="M8 44a24 24 0 0 1 48 0" fill="none" stroke="#3A86FF" stroke-width="7" stroke-linecap="round"/><path d="M32 44l14-16" stroke="#E8443A" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="44" r="5" fill="#1F2430"/>`),
  zoom: svg(`<path d="M18 40h14l-4 16 18-26H32l6-16z" fill="#FFC93C" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  grip: svg(`${wheel(32, 32, 22)}<path d="M8 56h48" stroke="#8AC926" stroke-width="6" stroke-linecap="round"/>`),
};
const STAT_WORDS = { speed: 'Speed', zoom: 'Zoom', grip: 'Grip' } as const;
const CAT_ICONS = {
  body: (c: CarConfig) => carIcon(c),
  paint: () => svg(`<path d="M12 44c0-8 6-10 10-10s7 4 5 9-9 11-15 1z" fill="#F2729B"/><path d="M26 36L48 10c2-2 6 1 4 4L32 41" fill="#FFD84D" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  pattern: (c: CarConfig) => svg(`<rect x="6" y="14" width="52" height="36" rx="10" fill="${c.colour}"/><rect x="20" y="14" width="8" height="36" fill="${c.colour2 ?? partner(c.colour)}"/><rect x="36" y="14" width="8" height="36" fill="${c.colour2 ?? partner(c.colour)}"/><rect x="6" y="14" width="52" height="36" rx="10" fill="none" stroke="#1F2430" stroke-opacity=".15" stroke-width="3"/>`),
  wheels: () => svg(`${wheel(32, 32, 24)}`),
  spoiler: () => svg(`<path d="M8 44q0-10 12-10h28q8 0 8 10v4H8z" fill="#CBD5E1"/><rect x="12" y="24" width="4" height="10" fill="#1F2430"/><rect x="4" y="20" width="22" height="6" rx="3" fill="#E8443A"/>`),
  engine: (c: CarConfig) => ENGINE_ICONS[c.engine],
  sticker: (c: CarConfig) => STICKER_ICONS[c.sticker === 'none' ? 'star' : c.sticker],
  number: (c: CarConfig) => svg(`<circle cx="32" cy="32" r="24" fill="#FBFBF8" stroke="#1F2430" stroke-width="4"/><text x="32" y="42" text-anchor="middle" font-size="26" font-weight="700" font-family="Fredoka, sans-serif" fill="#1F2430">${c.number}</text>`),
  horn: () => HORN_ICON,
};
type Cat = keyof typeof CAT_ICONS;
const CATS: [Cat, string][] = [['body', 'Car'], ['paint', 'Paint'], ['pattern', 'Pattern'], ['wheels', 'Wheels'], ['spoiler', 'Spoiler'], ['engine', 'Engine'], ['sticker', 'Sticker'], ['number', 'Number'], ['horn', 'Horn']];
const UP = `<svg viewBox="0 0 16 16"><path d="M8 3l6 8H2z" fill="#3FA34D"/></svg>`;
const DOWN = `<svg viewBox="0 0 16 16"><path d="M8 13L2 5h12z" fill="#F08A24"/></svg>`;
const SPIN_ICON = svg(`<path d="M14 30a18 18 0 0 1 34-8" fill="none" stroke="#3A86FF" stroke-width="6" stroke-linecap="round"/><path d="M50 10v14H36" fill="none" stroke="#3A86FF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 34a18 18 0 0 1-34 8" fill="none" stroke="#3A86FF" stroke-width="6" stroke-linecap="round"/><path d="M14 54V40h14" fill="none" stroke="#3A86FF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
const DICE_ICON = svg(`<rect x="8" y="8" width="48" height="48" rx="12" fill="#fff"/>${[[20, 20], [44, 20], [32, 32], [20, 44], [44, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#1F2430"/>`).join('')}`);

const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export interface GarageOpts {
  driver: Driver;
  /** Every change, so the showroom car can be rebuilt. */
  onChange(c: CarConfig): void;
  onDone(c: CarConfig): void;
  /** Drag on the showroom to spin the turntable (radians). */
  onSpin(d: number): void;
}

export function openGarage(parent: HTMLElement, start: CarConfig, o: GarageOpts): () => void {
  const car: CarConfig = { colour2: partner(start.colour), pattern: 'none', ...start };
  const root = h('div', { class: 'garage2', role: 'dialog', 'aria-label': 'Garage' });
  const panel = h('div', { class: 'g2-panel' });
  const cats = h('div', { class: 'g2-cats' });
  const opts = h('div', { class: 'g2-opts' });
  const stats = h('div', { class: 'g2-stats' });
  let cat: Cat = 'body';
  let lastBars = statBars(car);
  let jobs: (() => void)[] = [];
  let jobTimer = 0;
  const runJobs = () => {
    const j = jobs.shift();
    if (j) j();
    jobTimer = jobs.length ? window.setTimeout(runJobs, 0) : 0;
  };

  const changed = () => { o.onChange({ ...car }); render(); };

  /** Little up/down arrows for what a choice would change. */
  const deltas = (next: CarConfig) => {
    const a = statBars(car), b = statBars(next);
    const row = h('span', { class: 'g2-delta' });
    for (const k of ['speed', 'zoom', 'grip'] as const) {
      const d = b[k] - a[k];
      if (!d) continue;
      row.append(h('span', { class: 'chip', 'aria-label': `${STAT_WORDS[k]} ${d > 0 ? 'up' : 'down'}`, html: STAT_ICONS[k] + (d > 0 ? UP : DOWN) }));
    }
    return row;
  };

  const card = (label: string, on: boolean, fn: () => void, pic: string | ((img: HTMLImageElement) => void), next?: CarConfig) => {
    const b = h('button', { class: `g2-card${on ? ' on' : ''}`, type: 'button', 'aria-label': label, 'aria-pressed': String(on) });
    const p = h('span', { class: 'pic' });
    if (typeof pic === 'string') p.innerHTML = pic;
    else { const img = h('img', { alt: '' }) as HTMLImageElement; p.append(img); p.classList.add('loading'); jobs.push(() => { pic(img); p.classList.remove('loading'); }); }
    b.append(p, h('span', { class: 'name' }, label));
    if (next && !on) b.append(deltas(next));
    b.addEventListener('click', () => { sfx('pop'); fn(); });
    return b;
  };
  const thumb = (next: CarConfig, view: ThumbView) => (img: HTMLImageElement) => { img.src = carThumb(next, o.driver, view); };

  const render = () => {
    window.clearTimeout(jobTimer); jobs = [];
    cats.replaceChildren(...CATS.map(([id, word]) => {
      const b = h('button', { class: `g2-cat${cat === id ? ' on' : ''}`, type: 'button', 'aria-label': word, 'aria-pressed': String(cat === id) }, h('span', { class: 'pic', html: CAT_ICONS[id](car) }), h('span', { class: 'word' }, word));
      b.addEventListener('click', () => { sfx('tap'); cat = id; render(); opts.scrollTop = 0; });
      return b;
    }));
    const grid = h('div', { class: 'g2-grid' });
    const with_ = (patch: Partial<CarConfig>): CarConfig => ({ ...car, ...patch });
    switch (cat) {
      case 'body':
        (Object.keys(BODIES) as Body[]).forEach((b) => { const n = with_({ body: b }); grid.append(card(BODIES[b].name, car.body === b, () => { car.body = b; changed(); }, thumb(n, 'front'), n)); });
        break;
      case 'paint': {
        grid.classList.add('paint');
        const row = (title: string, key: 'colour' | 'colour2') => {
          const r = h('div', { class: 'g2-swatches' });
          for (const c of PAINTS) {
            const b = h('button', { class: `g2-swatch${car[key] === c ? ' on' : ''}`, type: 'button', 'aria-label': `${title} ${c}`, style: `--c:${c}` });
            b.addEventListener('click', () => { sfx('pop'); car[key] = c; if (key === 'colour' && car.colour2 === c) car.colour2 = partner(c); changed(); });
            r.append(b);
          }
          return h('div', { class: 'g2-paintrow' }, h('div', { class: 'g2-sub', html: key === 'colour' ? carIcon({ colour: car.colour, body: car.body }) : CAT_ICONS.pattern(car) }, h('span', {}, title)), r);
        };
        grid.append(row('Main colour', 'colour'), row('Second colour', 'colour2'));
        break;
      }
      case 'pattern':
        (Object.keys(PATTERNS) as Pattern[]).forEach((pt) => { const n = with_({ pattern: pt }); grid.append(card(PATTERNS[pt].name, (car.pattern ?? 'none') === pt, () => { car.pattern = pt; changed(); }, thumb(n, 'side'))); });
        break;
      case 'wheels':
        (Object.keys(WHEELS) as Wheels[]).forEach((w) => { const n = with_({ wheels: w }); grid.append(card(`${WHEELS[w].name} wheels`, car.wheels === w, () => { car.wheels = w; changed(); }, thumb(n, 'wheel'), n)); });
        grid.append(h('p', { class: 'g2-tip' }, 'Mud wheels for the forest, snow wheels for the mountain!'));
        break;
      case 'spoiler':
        (Object.keys(SPOILERS) as Spoiler[]).forEach((sp) => { const n = with_({ spoiler: sp }); grid.append(card(SPOILERS[sp].name, car.spoiler === sp, () => { car.spoiler = sp; changed(); }, thumb(n, 'rear'), n)); });
        break;
      case 'engine':
        (Object.keys(ENGINES) as Engine[]).forEach((e) => { const n = with_({ engine: e }); grid.append(card(ENGINES[e].name, car.engine === e, () => { car.engine = e; changed(); tune(e === 'zippy' ? [12, 16] : e === 'turbo' ? [0, 7, 12] : [-12, -5, 0, 7], { type: 'sawtooth', step: 0.08, volume: 0.05 }); }, ENGINE_ICONS[e], n)); });
        break;
      case 'sticker':
        STICKERS.forEach((st) => grid.append(card(st === 'none' ? 'None' : st[0].toUpperCase() + st.slice(1), car.sticker === st, () => { car.sticker = st; changed(); }, STICKER_ICONS[st])));
        break;
      case 'number': {
        grid.classList.add('number');
        const n = h('div', { class: 'garage-number' }, String(car.number));
        grid.append(button({ label: '−', aria: 'Smaller number', colour: 'blue', round: true, big: true, onClick: () => { car.number = (car.number + 99) % 100; changed(); } }), n,
          button({ icon: 'plus', aria: 'Bigger number', colour: 'blue', round: true, big: true, onClick: () => { car.number = (car.number + 1) % 100; changed(); } }));
        break;
      }
      case 'horn':
        (Object.keys(HORNS) as Horn[]).forEach((hn) => grid.append(card(hn[0].toUpperCase() + hn.slice(1), car.horn === hn, () => { car.horn = hn; tune(HORNS[hn], { type: hn === 'quack' ? 'sawtooth' : 'square', step: 0.12, volume: 0.1 }); changed(); }, HORN_ICON)));
        break;
    }
    opts.replaceChildren(grid);
    jobTimer = window.setTimeout(runJobs, 30);
    const s = statBars(car);
    stats.replaceChildren(...(['speed', 'zoom', 'grip'] as const).map((k) => h('div', { class: `stat${s[k] !== lastBars[k] ? ' flash' : ''}`, 'aria-label': `${STAT_WORDS[k]} ${s[k]} of 5` },
      h('span', { class: 'ico', html: STAT_ICONS[k] }), h('span', { class: 'word' }, STAT_WORDS[k]),
      h('span', { class: 'bar' }, ...Array.from({ length: 5 }, (_, i) => h('i', { class: i < s[k] ? 'on' : '' }))))));
    lastBars = s;
  };

  const surprise = button({ label: 'Surprise', colour: 'orange', onClick: () => {
    car.body = pick(Object.keys(BODIES) as Body[]);
    car.colour = pick(PAINTS);
    car.colour2 = pick(PAINTS.filter((c) => c !== car.colour));
    car.pattern = pick(Object.keys(PATTERNS) as Pattern[]);
    car.wheels = pick(Object.keys(WHEELS) as Wheels[]);
    car.spoiler = pick(Object.keys(SPOILERS) as Spoiler[]);
    car.engine = pick(Object.keys(ENGINES) as Engine[]);
    car.sticker = pick(STICKERS);
    sfx('boing');
    changed();
  } });
  surprise.prepend(h('span', { html: DICE_ICON }));
  const done = button({ icon: 'tick', label: 'Drive!', colour: 'green', big: true, onClick: () => { close(); o.onDone({ ...car }); } });
  panel.append(cats, opts, stats, h('div', { class: 'g2-foot' }, surprise, done));

  // Drag anywhere on the showroom to spin the car
  const spin = h('div', { class: 'g2-spin', 'aria-hidden': 'true' }, h('span', { html: SPIN_ICON }));
  const show = h('div', { class: 'g2-show' }, spin);
  let dragX: number | null = null;
  show.addEventListener('pointerdown', (e) => { dragX = e.clientX; show.setPointerCapture(e.pointerId); spin.classList.add('gone'); });
  show.addEventListener('pointermove', (e) => { if (dragX === null) return; o.onSpin((e.clientX - dragX) * 0.012); dragX = e.clientX; });
  const up = () => { dragX = null; };
  show.addEventListener('pointerup', up); show.addEventListener('pointercancel', up);

  root.append(show, panel);
  parent.append(root);
  render();
  const close = () => { window.clearTimeout(jobTimer); root.remove(); disposeThumbs(); };
  return close;
}
