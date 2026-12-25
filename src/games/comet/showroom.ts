/**
 * The Showroom at Comet Central: flick through the ten ships, watch each one
 * turn on the big turntable (drag to spin it), compare it with the ship you
 * fly, and buy it with credits. The wallet (home server, or this device)
 * checks every sale; this panel only asks.
 */
import { sfx, tune } from '../../core/audio';
import { button, h } from '../../ui/dom';
import type { CometBank } from './economy/bank';
import { baseLevels, flyStats, SHIPS, shipById, STARTER_SHIP, type Levels, type ShipClass, type ShipDef } from './economy/rules';
import { CREDIT_ICON, REP_ICON } from './cargo';
import { HULLS, type ShipConfig } from './ship';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

/** A picture of a ship from above, nose up, in your paint or its showroom colours. */
export function hullIcon(id: string, cfg?: Pick<ShipConfig, 'colour' | 'trim'>): string {
  const H = HULLS[id] ?? HULLS.dipper;
  const [c, t] = cfg ? [cfg.colour, cfg.trim] : H.factory;
  const rx = 8.5 * H.rad, ry = Math.min(25, 19 * H.len), cy = 32;
  const parts: string[] = [];
  if (H.halo) parts.push(`<ellipse cx="32" cy="${cy + 2}" rx="${Math.min(28, 20 * H.rad)}" ry="${Math.min(14, 9 * H.rad)}" fill="none" stroke="${t}" stroke-width="3"/>`);
  if (H.wings === 1) parts.push(`<path d="M32 ${cy - 4}L${32 - rx - 16} ${cy + 12}v4L32 ${cy + 8}zM32 ${cy - 4}L${32 + rx + 16} ${cy + 12}v4L32 ${cy + 8}z" fill="${t}"/>`);
  if (H.wings === 2) parts.push(`<path d="M32 ${cy - 10}L${32 - rx - 16} ${cy + 16}H${32 + rx + 16}z" fill="${t}"/>`);
  if (H.fins.length) parts.push(`<path d="M${32 - rx} ${cy + ry - 10}l-6 10h6zM${32 + rx} ${cy + ry - 10}l6 10h-6z" fill="${t}"/>`);
  if (H.twin) for (const sd of [-1, 1]) parts.push(`<rect x="${32 + sd * (rx + 4) - 3}" y="${cy - 2}" width="6" height="${ry + 4}" rx="3" fill="${c}" stroke="${t}" stroke-width="1.5"/>`);
  if (H.pods) for (const sd of [-1, 1]) for (let k = 0; k < H.pods / 2; k++) parts.push(`<rect x="${32 + sd * (rx + 2) - 4}" y="${cy - 8 + k * 12}" width="8" height="10" rx="2" fill="${t}"/>`);
  parts.push(`<ellipse cx="32" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}"/>`);
  if (H.nose === 'needle') parts.push(`<path d="M${32 - 3} ${cy - ry + 3}L32 ${cy - ry - 5}L${32 + 3} ${cy - ry + 3}z" fill="${t}"/>`);
  parts.push(`<rect x="${32 - rx}" y="${cy + 2}" width="${2 * rx}" height="4" fill="${t}"/>`);
  H.stripes.forEach((s, i) => parts.push(`<rect x="${32 - rx * 0.8}" y="${cy + 9 + i * 3}" width="${1.6 * rx}" height="2.5" fill="${s}"/>`));
  parts.push(`<circle cx="32" cy="${cy - ry * 0.45}" r="${Math.min(5, rx * 0.55)}" fill="#BFE6FF" stroke="#CBD5E1" stroke-width="1.5"/>`);
  parts.push(`<path d="M28 ${cy + ry - 1}q4 9 8 0" fill="#F5A524"/>`);
  return svg(parts.join(''));
}

export const CLASS_NAMES: Record<ShipClass, string> = { starter: 'Starter', courier: 'Fast courier', hauler: 'Heavy cargo', racer: 'Racer', explorer: 'Explorer', special: 'Special' };
export const CLASS_ICONS: Record<ShipClass, string> = {
  starter: svg('<path d="M32 6c9 8 12 22 10 34H22c-2-12 1-26 10-34z" fill="#E5484D"/><path d="M22 40l-8 10 10-3M42 40l8 10-10-3" fill="#F5A524"/><circle cx="32" cy="22" r="5" fill="#BFE6FF"/>'),
  courier: svg('<rect x="10" y="22" width="30" height="26" rx="4" fill="#D9A066"/><path d="M25 22v26" stroke="#E5484D" stroke-width="4"/><path d="M44 26h14M46 34h12M44 42h14" stroke="#2EC4B6" stroke-width="4" stroke-linecap="round"/>'),
  hauler: svg('<rect x="6" y="30" width="24" height="22" rx="3" fill="#D9A066"/><rect x="34" y="30" width="24" height="22" rx="3" fill="#D9A066"/><rect x="20" y="8" width="24" height="22" rx="3" fill="#D9A066"/><path d="M18 30v22M46 30v22M32 8v22" stroke="#2F3B52" stroke-width="3"/>'),
  racer: svg('<path d="M10 10h8v8h-8zM26 10h8v8h-8zM18 18h8v8h-8zM34 18h8v8h-8zM10 26h8v8h-8zM26 26h8v8h-8z" fill="#2F3B52"/><path d="M10 10v48" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/><rect x="10" y="10" width="32" height="24" fill="none" stroke="#2F3B52" stroke-width="2"/>'),
  explorer: svg('<circle cx="28" cy="28" r="16" fill="#BFE6FF" stroke="#7BC74D" stroke-width="6"/><path d="M40 40l14 14" stroke="#7BC74D" stroke-width="8" stroke-linecap="round"/><path d="M28 20l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="#FFD84D"/>'),
  special: svg('<path d="M8 44a24 24 0 0 1 48 0" fill="none" stroke="#E5484D" stroke-width="5"/><path d="M14 44a18 18 0 0 1 36 0" fill="none" stroke="#FFD84D" stroke-width="5"/><path d="M20 44a12 12 0 0 1 24 0" fill="none" stroke="#7BC74D" stroke-width="5"/><path d="M26 44a6 6 0 0 1 12 0" fill="none" stroke="#3BA7E8" stroke-width="5"/>'),
};
const STAT_ICONS = {
  speed: svg('<path d="M8 46a24 24 0 0 1 48 0" fill="none" stroke="#CBD5E1" stroke-width="7" stroke-linecap="round"/><path d="M8 46a24 24 0 0 1 36-20" fill="none" stroke="#E5484D" stroke-width="7" stroke-linecap="round"/><path d="M32 46l14-18" stroke="#2F3B52" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46" r="5" fill="#2F3B52"/>'),
  turn: svg('<path d="M14 50V30a16 16 0 0 1 32 0v2" fill="none" stroke="#3BA7E8" stroke-width="7" stroke-linecap="round"/><path d="M36 30l10 12 10-12z" fill="#3BA7E8"/>'),
  cargo: svg('<rect x="8" y="24" width="22" height="22" rx="3" fill="#D9A066"/><rect x="34" y="24" width="22" height="22" rx="3" fill="#D9A066"/><rect x="21" y="6" width="22" height="18" rx="3" fill="#D9A066"/><path d="M19 24v22M45 24v22M32 6v18" stroke="#E5484D" stroke-width="3"/>'),
  beam: svg('<path d="M8 44l12-6v12z" fill="#2EC4B6"/><circle cx="34" cy="38" r="14" fill="#BFE6FF" stroke="#2EC4B6" stroke-width="3"/><circle cx="52" cy="22" r="8" fill="#BFE6FF" stroke="#2EC4B6" stroke-width="3"/><circle cx="29" cy="33" r="4" fill="#fff"/>'),
};
const LOCK_ICON = svg('<rect x="14" y="28" width="36" height="28" rx="6" fill="#FFD84D"/><path d="M22 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#94A3B8" stroke-width="6"/><circle cx="32" cy="42" r="4" fill="#2F3B52"/>');
const FLY_ICON = svg('<path d="M32 6c9 8 12 22 10 34H22c-2-12 1-26 10-34z" fill="#2EC4B6"/><circle cx="32" cy="22" r="5" fill="#fff"/><path d="M26 44q6 14 12 0" fill="#F5A524"/>');

/** Numbers for the bars, out of 1. Speed is cruise speed; the others are what the ship can do. */
function bars(d: ShipDef, lv: Levels = baseLevels()) {
  const f = flyStats(d, lv);
  return { speed: Math.min(1, f.speed / 44), turn: Math.min(1, f.turn / 1.4), cargo: Math.min(1, f.cargo / 6), beam: f.beam / 3 };
}

export interface ShowroomOpts {
  bank: CometBank;
  /** Your paint, for ships you own. */
  paint: ShipConfig;
  /** Put this ship on the turntable (owned ships in your paint). */
  show(id: string, owned: boolean): void;
  /** The ship you fly changed (bought one, or picked one): rebuild it. */
  onActive(): void;
  /** A helper speaks. */
  say(line: string): void;
  onDone(): void;
}

export function openShowroom(parent: HTMLElement, o: ShowroomOpts): () => void {
  const { bank } = o;
  let i = Math.max(0, SHIPS.findIndex((x) => x.id === bank.wallet.active) + 1) % SHIPS.length;
  let busy = false;
  const panel = h('div', { class: 'garage-panel showroom-panel', role: 'dialog', 'aria-label': 'Showroom' });
  const body = h('div', { class: 'garage-body showroom-body' });
  const prev = button({ icon: 'back', aria: 'Previous ship', colour: 'blue', round: true, onClick: () => go(-1) });
  const next = button({ icon: 'back', aria: 'Next ship', colour: 'blue', round: true, onClick: () => go(1) });
  const head = h('div', { class: 'showroom-head' });
  const actions = h('div', { class: 'garage-done showroom-actions' });
  panel.append(h('div', { class: 'showroom-nav' }, prev, head, next), body, actions);
  const dots = h('div', { class: 'showroom-dots', 'aria-hidden': 'true' });

  function go(by: number) {
    sfx('tap');
    i = (i + by + SHIPS.length) % SHIPS.length;
    render(true);
  }
  const shake = (b: HTMLElement) => { sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); };

  function render(turn = false) {
    const w = bank.wallet;
    const d = SHIPS[i];
    const owned = !!w.ships[d.id];
    const flying = w.active === d.id;
    if (turn) o.show(d.id, owned);
    head.replaceChildren(
      h('span', { class: 'pic', html: hullIcon(d.id, owned ? o.paint : undefined) }),
      h('div', {}, h('b', { class: 'showroom-name' }, d.name),
        h('span', { class: `showroom-class cls-${d.cls}` }, h('span', { html: CLASS_ICONS[d.cls] }), CLASS_NAMES[d.cls])));
    dots.replaceChildren(...SHIPS.map((x, k) => h('i', { class: `${k === i ? 'on' : ''}${w.ships[x.id] ? ' own' : ''}` })));
    // Bars, with a marker where the ship you fly sits, to compare
    const mine = shipById(w.active) ?? shipById(STARTER_SHIP)!;
    const now = bars(d);
    const yours = bars(mine, w.ships[mine.id]);
    const label = { speed: 'Speed', turn: 'Turning', cargo: 'Cargo', beam: 'Bubble beam' } as const;
    const rows = (Object.keys(label) as (keyof typeof label)[]).map((k) =>
      h('div', { class: 'showroom-stat', role: 'meter', 'aria-label': `${label[k]}: ${Math.round(now[k] * 10)} out of 10${flying ? '' : `, yours ${Math.round(yours[k] * 10)}`}`, 'aria-valuemin': '0', 'aria-valuemax': '10', 'aria-valuenow': String(Math.round(now[k] * 10)) },
        h('span', { class: 'pic', html: STAT_ICONS[k] }),
        h('span', { class: 'bar' }, h('i', { class: now[k] > yours[k] + 0.01 && !flying ? 'up' : '', style: `width:${Math.round(now[k] * 100)}%` }), flying ? '' : h('em', { style: `left:${Math.round(yours[k] * 100)}%` })),
        h('small', {}, label[k])));
    const tag = owned
      ? h('div', { class: 'showroom-price own' }, h('span', { html: FLY_ICON }), flying ? 'You are flying it!' : 'Yours!')
      : h('div', { class: 'showroom-price' }, h('span', { html: CREDIT_ICON }), h('b', {}, String(d.price)),
        w.rep < d.rep ? h('span', { class: 'showroom-lock', 'aria-label': `Needs ${d.rep} thank-you stamps` }, h('span', { html: LOCK_ICON }), h('span', { html: REP_ICON }), h('b', {}, String(d.rep))) : '');
    body.replaceChildren(h('p', { class: 'showroom-blurb' }, d.blurb), h('div', { class: 'showroom-stats' }, ...rows), h('p', { class: 'showroom-legend' }, flying ? '' : h('em', {}), flying ? '' : 'Your ship'), dots);
    // Actions
    const btns: HTMLElement[] = [tag];
    if (!owned) {
      const can = w.rep >= d.rep && w.credits >= d.price;
      const buy = button({ icon: 'tick', label: 'Buy', aria: `Buy the ${d.name} for ${d.price} tokens`, colour: can ? 'green' : 'grey', big: true, onClick: () => {
        if (busy) return;
        if (w.rep < d.rep) { shake(buy); o.say(`The ${d.name} needs ${d.rep} thank-you stamps. Deliver more cargo to collect them!`); return; }
        if (w.credits < d.price) { shake(buy); o.say(`You need ${d.price - w.credits} more tokens for the ${d.name}.`); return; }
        busy = true;
        void bank.act({ op: 'buy', ship: d.id }).then((err) => {
          busy = false;
          if (err) { shake(buy); o.say(err === 'offline' ? 'The Showroom computer cannot reach home. Try again soon!' : 'Hmm, that did not work. Try again!'); render(); return; }
          tune([0, 4, 7, 12, 16, 19], { step: 0.08, volume: 0.09 });
          o.say(`The ${d.name} is yours! Paint it in the Hangar. It is ready to fly.`);
          o.onActive();
          render(true);
        });
      } });
      btns.push(buy);
    } else if (!flying) {
      btns.push(button({ icon: 'play', label: 'Fly this one', aria: `Fly the ${d.name}`, colour: 'blue', big: true, onClick: () => {
        if (busy) return;
        busy = true;
        void bank.act({ op: 'select', ship: d.id }).then((err) => {
          busy = false;
          if (err) { o.say('Hmm, that did not work. Try again!'); return; }
          tune([0, 4, 7], { step: 0.07, volume: 0.08 });
          o.onActive();
          render();
        });
      } }));
    }
    btns.push(button({ icon: 'back', aria: 'Back', colour: 'white', round: true, onClick: () => { close(); o.onDone(); } }));
    actions.replaceChildren(...btns);
  }

  parent.append(panel);
  render(true);
  const close = () => panel.remove();
  return close;
}
