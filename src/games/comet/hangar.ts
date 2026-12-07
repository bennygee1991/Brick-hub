/**
 * The hangar at Courier HQ: picture tabs for paint, trim and sticker, and
 * the three upgrade slots (engine, cargo bay, bubble beam) bought with job
 * stars. Every change shows on the real 3D ship at once.
 */
import { sfx, tune } from '../../core/audio';
import { button, h } from '../../ui/dom';
import { buyUpgrade, upgradeCost, type CometSave } from './progress';
import { SHIP_PAINTS, SHIP_STICKERS, type ShipConfig, type ShipSticker, type Slot } from './ship';
import { STAR } from './hud';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
export function shipIcon(c: Pick<ShipConfig, 'colour' | 'trim'>): string {
  return svg(`<path d="M10 40l8-4v12zM54 40l-8-4v12z" fill="${c.trim}"/><ellipse cx="32" cy="32" rx="14" ry="24" fill="${c.colour}"/><rect x="18" y="30" width="28" height="6" fill="${c.trim}"/><circle cx="32" cy="20" r="6" fill="#BFEFFF" stroke="#E2E8F0" stroke-width="2"/><path d="M26 56q6 8 12 0" fill="#FFB84D"/>`);
}
export const STICKER_ICONS: Record<ShipSticker, string> = {
  none: svg(`<circle cx="32" cy="32" r="22" fill="none" stroke="#CBD5E1" stroke-width="5" stroke-dasharray="6 6"/>`),
  star: svg(`<path d="M32 6l7.6 16 17.4 2.2-12.8 12 3.3 17.3L32 45l-15.5 8.5 3.3-17.3L7 24.2 24.4 22z" fill="#FFC93C"/>`),
  moon: svg(`<path d="M40 8a24 24 0 1 0 16 40A20 20 0 0 1 40 8z" fill="#FFF3B0" stroke="#E6C35C" stroke-width="3"/>`),
  heart: svg(`<path d="M32 54C14 41 6 32 6 21a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 11-8 20-26 33z" fill="#F2729B"/>`),
  bolt: svg(`<path d="M36 4L12 36h16l-6 24 26-34H32z" fill="#FFC93C"/>`),
  planet: svg(`<circle cx="32" cy="32" r="14" fill="#5EE0C8"/><ellipse cx="32" cy="32" rx="26" ry="8" fill="none" stroke="#B48CF2" stroke-width="4" transform="rotate(-20 32 32)"/>`),
};
const SLOT_ICONS: Record<Slot, string> = {
  engine: svg(`<path d="M20 14h24l4 30H16z" fill="#94A3B8"/><path d="M22 46q10 22 20 0" fill="#FFB84D"/><path d="M26 46q6 12 12 0" fill="#FFF3B0"/>`),
  cargo: svg(`<rect x="8" y="24" width="22" height="22" rx="3" fill="#D9A066"/><rect x="34" y="24" width="22" height="22" rx="3" fill="#D9A066"/><rect x="21" y="6" width="22" height="18" rx="3" fill="#D9A066"/><path d="M19 24v22M45 24v22M32 6v18" stroke="#E8443A" stroke-width="3"/>`),
  beam: svg(`<path d="M8 44l12-6v12z" fill="#5EE0C8"/><circle cx="34" cy="38" r="14" fill="#BFEFFF" stroke="#5EE0C8" stroke-width="3"/><circle cx="52" cy="22" r="8" fill="#BFEFFF" stroke="#5EE0C8" stroke-width="3"/><circle cx="29" cy="33" r="4" fill="#fff"/>`),
};
const TAB_ICONS = {
  paint: svg(`<path d="M12 44c0-8 6-10 10-10s7 4 5 9-9 11-15 1z" fill="#F2729B"/><path d="M26 36L48 10c2-2 6 1 4 4L32 41" fill="#FFD84D" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  trim: svg(`<rect x="10" y="24" width="44" height="16" rx="8" fill="#FFB84D"/><path d="M10 32h44" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/>`),
};

type Tab = 'paint' | 'trim' | 'sticker' | 'upgrades';

export function openHangar(parent: HTMLElement, save: CometSave, onChange: () => void, onDone: () => void, onStars: (n: number) => void): () => void {
  const panel = h('div', { class: 'garage-panel', role: 'dialog', 'aria-label': 'Hangar' });
  const tabs = h('div', { class: 'garage-tabs' });
  const body = h('div', { class: 'garage-body' });
  let tab: Tab = 'paint';
  const ship = save.ship;
  const tabDefs: [Tab, () => string, string][] = [
    ['paint', () => TAB_ICONS.paint, 'Paint'], ['trim', () => TAB_ICONS.trim, 'Trim'],
    ['sticker', () => STICKER_ICONS[ship.sticker === 'none' ? 'star' : ship.sticker], 'Sticker'], ['upgrades', () => SLOT_ICONS.engine, 'Upgrades'],
  ];
  const changed = () => { onChange(); render(); };
  const tile = (html: string, on: boolean, label: string, fn: () => void) => {
    const b = h('button', { class: `garage-tile${on ? ' on' : ''}`, type: 'button', 'aria-label': label }, h('span', { class: 'pic', html }));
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
      case 'paint': SHIP_PAINTS.forEach((c) => grid.append(tile(`<span class="swatch-dot" style="background:${c}"></span>`, ship.colour === c, `Colour ${c}`, () => { ship.colour = c; changed(); }))); break;
      case 'trim': SHIP_PAINTS.forEach((c) => grid.append(tile(`<span class="swatch-dot" style="background:${c};box-shadow:inset 0 0 0 8px #fff"></span>`, ship.trim === c, `Trim ${c}`, () => { ship.trim = c; changed(); }))); break;
      case 'sticker': SHIP_STICKERS.forEach((s) => grid.append(tile(STICKER_ICONS[s], ship.sticker === s, s === 'none' ? 'No sticker' : s, () => { ship.sticker = s; changed(); }))); break;
      case 'upgrades': {
        grid.classList.add('hangar-slots');
        for (const slot of ['engine', 'cargo', 'beam'] as Slot[]) {
          const lv = save.upgrades[slot];
          const cost = upgradeCost(save.upgrades, slot);
          const row = h('div', { class: 'hangar-slot' },
            h('span', { class: 'slot-pic', html: SLOT_ICONS[slot] }),
            h('span', { class: 'bar' }, ...[1, 2, 3].map((i) => h('i', { class: i <= lv ? 'on' : '' }))));
          if (cost !== null) {
            const b = h('button', { class: `btn hangar-buy ${save.stars >= cost ? 'green' : 'grey'}`, type: 'button', 'aria-label': `Upgrade ${slot} for ${cost} stars` }, h('span', { html: STAR }), h('b', {}, String(cost)));
            b.addEventListener('click', () => {
              if (buyUpgrade(save, slot)) { tune([0, 4, 7, 12, 16], { step: 0.07, volume: 0.08 }); onStars(save.stars); changed(); }
              else { sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
            });
            row.append(b);
          } else row.append(h('span', { class: 'hangar-max', html: STAR + STAR + STAR }));
          grid.append(row);
        }
        break;
      }
    }
    body.replaceChildren(grid);
  };
  const done = button({ icon: 'tick', label: 'Fly!', colour: 'green', big: true, onClick: () => { close(); onDone(); } });
  panel.append(tabs, body, h('div', { class: 'garage-done' }, done));
  parent.append(panel);
  render();
  const close = () => panel.remove();
  return close;
}
