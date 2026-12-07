/**
 * The garage screen: picture tabs for paint, body, spoiler, engine, wheels,
 * sticker, number and horn. Every change shows on the real 3D car at once,
 * and the bars show how it drives (speed, zoom, grip).
 */
import { sfx, tune } from '../../core/audio';
import { button, h } from '../../ui/dom';
import { BODIES, ENGINES, HORNS, PAINTS, SPOILERS, STICKERS, WHEELS, statBars, type Body, type CarConfig, type Engine, type Horn, type Spoiler, type Sticker, type Wheels } from './car';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const wheel = (x: number, y: number, r = 7, fill = '#1F2430') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#CBD5E1"/>`;

export function carIcon(c: Pick<CarConfig, 'colour' | 'body'>): string {
  const p = c.colour;
  if (c.body === 'buggy') return svg(`<path d="M10 40q0-10 10-10h24q10 0 10 10v4H10z" fill="${p}"/><path d="M20 30l4-12h16l4 12" fill="none" stroke="#94A3B8" stroke-width="3"/>${wheel(18, 46, 9)}${wheel(46, 46, 9)}`);
  if (c.body === 'muscle') return svg(`<path d="M4 42q0-8 8-8h6l6-10h18l6 10h8q4 0 4 8v4H4z" fill="${p}"/><path d="M26 26h14l4 8H22z" fill="#9ED7F5"/>${wheel(16, 46)}${wheel(48, 46)}`);
  return svg(`<path d="M6 42q0-8 10-9l8-11h16l8 11q10 1 10 9v4H6z" fill="${p}"/><path d="M27 24h10l6 9H22z" fill="#9ED7F5"/>${wheel(18, 46)}${wheel(46, 46)}`);
}
const SPOILER_ICONS: Record<Spoiler, string> = {
  none: svg(`<path d="M8 44q0-10 12-10h28q8 0 8 10v4H8z" fill="#CBD5E1"/><path d="M14 14l36 36M50 14L14 50" stroke="#E8443A" stroke-width="5" stroke-linecap="round"/>`),
  small: svg(`<path d="M8 44q0-10 12-10h28q8 0 8 10v4H8z" fill="#CBD5E1"/><rect x="6" y="30" width="16" height="5" rx="2" fill="#E8443A"/>`),
  big: svg(`<path d="M8 44q0-10 12-10h28q8 0 8 10v4H8z" fill="#CBD5E1"/><rect x="12" y="24" width="4" height="10" fill="#1F2430"/><rect x="4" y="20" width="22" height="6" rx="3" fill="#E8443A"/>`),
  wing: svg(`<path d="M8 44q0-10 12-10h28q8 0 8 10v4H8z" fill="#CBD5E1"/><rect x="12" y="16" width="4" height="18" fill="#1F2430"/><rect x="2" y="10" width="26" height="7" rx="3" fill="#1F2430"/><rect x="2" y="6" width="4" height="14" rx="2" fill="#E8443A"/><rect x="24" y="6" width="4" height="14" rx="2" fill="#E8443A"/>`),
};
const ENGINE_ICONS: Record<Engine, string> = {
  zippy: svg(`<rect x="14" y="22" width="36" height="24" rx="6" fill="#8AC926"/><path d="M30 26l-6 10h8l-4 8 12-12h-8l4-6z" fill="#fff"/>`),
  turbo: svg(`<rect x="10" y="22" width="36" height="24" rx="6" fill="#3A86FF"/><circle cx="50" cy="34" r="9" fill="#94A3B8"/><circle cx="50" cy="34" r="4" fill="#E2E8F0"/>${[0, 1, 2].map((i) => `<rect x="${16 + i * 9}" y="16" width="5" height="8" rx="2" fill="#2F3B52"/>`).join('')}`),
  rocket: svg(`<rect x="18" y="20" width="32" height="26" rx="6" fill="#E8443A"/><rect x="6" y="24" width="14" height="7" rx="3" fill="#94A3B8"/><rect x="6" y="35" width="14" height="7" rx="3" fill="#94A3B8"/><path d="M6 27L-2 27M6 38H-2" stroke="#FFC93C" stroke-width="6" stroke-linecap="round"/><circle cx="34" cy="33" r="6" fill="#FFC93C"/>`),
};
const WHEEL_ICONS: Record<Wheels, string> = {
  road: svg(`${wheel(32, 32, 24)}`),
  mud: svg(`${Array.from({ length: 10 }, (_, i) => `<rect x="29" y="4" width="6" height="10" rx="2" fill="#1F2430" transform="rotate(${i * 36} 32 32)"/>`).join('')}${wheel(32, 32, 22, '#2F3B52')}<circle cx="32" cy="32" r="6" fill="#FFC93C"/>`),
  snow: svg(`${wheel(32, 32, 24, '#33405A')}${Array.from({ length: 12 }, (_, i) => `<circle cx="32" cy="10" r="2.6" fill="#DFE9F1" transform="rotate(${i * 30} 32 32)"/>`).join('')}`),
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
const TAB_ICONS = {
  paint: svg(`<path d="M12 44c0-8 6-10 10-10s7 4 5 9-9 11-15 1z" fill="#F2729B"/><path d="M26 36L48 10c2-2 6 1 4 4L32 41" fill="#FFD84D" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  number: svg(`<circle cx="32" cy="32" r="24" fill="#FBFBF8" stroke="#1F2430" stroke-width="4"/><text x="32" y="42" text-anchor="middle" font-size="28" font-weight="700" font-family="Fredoka, sans-serif" fill="#1F2430">7</text>`),
};
const STAT_ICONS = {
  speed: svg(`<path d="M8 44a24 24 0 0 1 48 0" fill="none" stroke="#3A86FF" stroke-width="7" stroke-linecap="round"/><path d="M32 44l14-16" stroke="#E8443A" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="44" r="5" fill="#1F2430"/>`),
  zoom: svg(`<path d="M18 40h14l-4 16 18-26H32l6-16z" fill="#FFC93C" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  grip: svg(`${wheel(32, 32, 22)}<path d="M8 56h48" stroke="#8AC926" stroke-width="6" stroke-linecap="round"/>`),
};

type Tab = 'paint' | 'body' | 'spoiler' | 'engine' | 'wheels' | 'sticker' | 'number' | 'horn';

export function openGarage(parent: HTMLElement, start: CarConfig, onChange: (c: CarConfig) => void, onDone: (c: CarConfig) => void): () => void {
  const car: CarConfig = { ...start };
  const panel = h('div', { class: 'garage-panel', role: 'dialog', 'aria-label': 'Garage' });
  const tabs = h('div', { class: 'garage-tabs' });
  const body = h('div', { class: 'garage-body' });
  const stats = h('div', { class: 'garage-stats' });
  let tab: Tab = 'paint';
  const tabDefs: [Tab, () => string, string][] = [
    ['paint', () => TAB_ICONS.paint, 'Paint'], ['body', () => carIcon(car), 'Body'], ['spoiler', () => SPOILER_ICONS[car.spoiler === 'none' ? 'big' : car.spoiler], 'Spoiler'],
    ['engine', () => ENGINE_ICONS[car.engine], 'Engine'], ['wheels', () => WHEEL_ICONS[car.wheels], 'Wheels'], ['sticker', () => STICKER_ICONS[car.sticker === 'none' ? 'star' : car.sticker], 'Sticker'],
    ['number', () => TAB_ICONS.number, 'Number'], ['horn', () => HORN_ICON, 'Horn'],
  ];
  const changed = () => { onChange({ ...car }); render(); };
  const tile = (html: string, on: boolean, label: string, fn: () => void, style = '') => {
    const b = h('button', { class: `garage-tile${on ? ' on' : ''}`, type: 'button', 'aria-label': label, style }, h('span', { class: 'pic', html }));
    b.addEventListener('click', () => { sfx('pop'); fn(); });
    return b;
  };
  const render = () => {
    tabs.replaceChildren(...tabDefs.map(([id, icon, label]) => {
      const b = h('button', { class: `garage-tab${tab === id ? ' on' : ''}`, type: 'button', 'aria-label': label, html: icon() });
      b.addEventListener('click', () => { sfx('tap'); tab = id; render(); });
      return b;
    }));
    const grid = h('div', { class: 'garage-grid' });
    switch (tab) {
      case 'paint': PAINTS.forEach((c) => grid.append(tile(`<span class="swatch-dot" style="background:${c}"></span>`, car.colour === c, `Colour ${c}`, () => { car.colour = c; changed(); }))); break;
      case 'body': (Object.keys(BODIES) as Body[]).forEach((b) => grid.append(tile(carIcon({ colour: car.colour, body: b }), car.body === b, BODIES[b].name, () => { car.body = b; changed(); }))); break;
      case 'spoiler': (Object.keys(SPOILERS) as Spoiler[]).forEach((s) => grid.append(tile(SPOILER_ICONS[s], car.spoiler === s, SPOILERS[s].name, () => { car.spoiler = s; changed(); }))); break;
      case 'engine': (Object.keys(ENGINES) as Engine[]).forEach((e) => grid.append(tile(ENGINE_ICONS[e], car.engine === e, ENGINES[e].name, () => { car.engine = e; changed(); tune(e === 'zippy' ? [12, 16] : e === 'turbo' ? [0, 7, 12] : [-12, -5, 0, 7], { type: 'sawtooth', step: 0.08, volume: 0.05 }); }))); break;
      case 'wheels': (Object.keys(WHEELS) as Wheels[]).forEach((w) => grid.append(tile(WHEEL_ICONS[w], car.wheels === w, `${WHEELS[w].name} wheels`, () => { car.wheels = w; changed(); }))); break;
      case 'sticker': STICKERS.forEach((s) => grid.append(tile(STICKER_ICONS[s], car.sticker === s, s === 'none' ? 'No sticker' : s, () => { car.sticker = s; changed(); }))); break;
      case 'number': {
        const n = h('div', { class: 'garage-number' }, String(car.number));
        grid.append(button({ label: '−', aria: 'Smaller number', colour: 'blue', round: true, big: true, onClick: () => { car.number = (car.number + 99) % 100; changed(); } }), n,
          button({ icon: 'plus', aria: 'Bigger number', colour: 'blue', round: true, big: true, onClick: () => { car.number = (car.number + 1) % 100; changed(); } }));
        grid.classList.add('row-grid');
        break;
      }
      case 'horn': (Object.keys(HORNS) as Horn[]).forEach((hn) => grid.append(tile(`${HORN_ICON}<b>${hn}</b>`, car.horn === hn, `${hn} horn`, () => { car.horn = hn; tune(HORNS[hn], { type: hn === 'quack' ? 'sawtooth' : 'square', step: 0.12, volume: 0.1 }); changed(); }))); break;
    }
    body.replaceChildren(grid);
    const s = statBars(car);
    stats.replaceChildren(...(['speed', 'zoom', 'grip'] as const).map((k) => h('div', { class: 'stat', 'aria-label': `${k} ${s[k]} of 5` }, h('span', { html: STAT_ICONS[k] }), h('span', { class: 'bar' }, ...Array.from({ length: 5 }, (_, i) => h('i', { class: i < s[k] ? 'on' : '' }))))));
  };
  const done = button({ icon: 'tick', label: 'Drive!', colour: 'green', big: true, onClick: () => { close(); onDone({ ...car }); } });
  panel.append(tabs, body, stats, h('div', { class: 'garage-done' }, done));
  parent.append(panel);
  render();
  const close = () => panel.remove();
  return close;
}
