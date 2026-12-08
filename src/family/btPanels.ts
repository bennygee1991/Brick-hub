/** Brick Town's train cards: ticket needed, the station, and "All aboard for Homework Hub!". */
import { sfx, tune } from '../core/audio';
import { button, h, htmlEl } from '../ui/dom';
import { speak } from '../homework/speech';
import { PADLOCK, TICKET_ICON, progressRing } from './art';
import { goalProgress, type Child } from './family';

/** The conductor: a friendly badger in a cap. */
export const CONDUCTOR = `<svg viewBox="0 0 120 120" class="conductor" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="60" cy="100" rx="34" ry="18" fill="#2F3B52"/>
  <ellipse cx="60" cy="66" rx="36" ry="32" fill="#E2E8F0"/>
  <path d="M40 42q20 36 40 0v40q-20 14-40 0z" fill="#2F3B52"/>
  <path d="M52 40q8 20 16 0v40q-8 10-16 0z" fill="#FFFFFF"/>
  <circle cx="46" cy="64" r="5" fill="#22232B"/><circle cx="74" cy="64" r="5" fill="#22232B"/>
  <circle cx="47.5" cy="62.5" r="1.6" fill="#fff"/><circle cx="75.5" cy="62.5" r="1.6" fill="#fff"/>
  <ellipse cx="60" cy="80" rx="7" ry="5" fill="#22232B"/>
  <path d="M54 88q6 5 12 0" stroke="#22232B" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M26 40q34-24 68 0l-4 8H30z" fill="#3BA7E8" stroke="#1E6FA8" stroke-width="3"/>
  <rect x="22" y="44" width="76" height="8" rx="4" fill="#1E6FA8"/>
  <circle cx="60" cy="34" r="6" fill="#FFD84D" stroke="#C98A12" stroke-width="2"/>
  <path d="M96 70l14-22" stroke="#2F3B52" stroke-width="8" stroke-linecap="round" class="wave"/>
  <circle cx="111" cy="46" r="7" fill="#E2E8F0" class="wave"/>
</svg>`;

function overlay(parent: HTMLElement, cls: string, label: string) {
  const card = h('div', { class: `card ${cls}`, style: 'text-align:center' });
  const panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': label }, card);
  parent.append(panel);
  return { card, close: () => panel.remove() };
}

/** A game door with a padlock: what to do to get a ticket. */
export function needTicketCard(parent: HTMLElement, c: Child, onStation: () => void): void {
  const young = c.yearGroup === 'R' || c.yearGroup === '1';
  const g = goalProgress(c.key);
  const { card, close } = overlay(parent, 'need-ticket', 'You need a train ticket');
  const station = button({ icon: 'play', label: 'To the station', colour: 'green', big: true, onClick: () => { close(); onStation(); } });
  card.append(
    h('div', { class: 'station-lock' }, htmlEl(PADLOCK), htmlEl(TICKET_ICON), htmlEl(progressRing(g.frac))),
    h('h2', {}, 'You need a train ticket!'),
    young ? '' : h('p', { style: 'font-size:20px;margin:0 0 12px' }, 'Do your homework in Homework Hub to get one. The train goes from the station.'),
    h('div', { class: 'row' }, button({ icon: 'tick', aria: 'OK', colour: 'white', big: true, round: true, onClick: close }), station),
  );
  speak(young ? 'You need a train ticket! Take the train to Homework Hub to get one.' : 'You need a train ticket. Do your homework in Homework Hub to get one!');
  setTimeout(() => station.focus(), 30);
}

/** Tapping the station: back to Homework Hub (or the front door for someone not linked to a child). */
export function stationCard(parent: HTMLElement, c: Child | null, onGo: () => void): void {
  const { card, close } = overlay(parent, 'station-card', 'Train Station');
  const go = button({ icon: 'play', label: c ? 'Go to Homework Hub' : 'Go to the front door', colour: 'green', big: true, onClick: () => { close(); onGo(); } });
  card.append(
    h('div', { class: 'station-conductor', html: CONDUCTOR }),
    h('h2', {}, 'Train Station'),
    h('div', { class: 'row' }, button({ icon: 'cross', aria: 'Stay in Brick Town', colour: 'white', big: true, round: true, onClick: close }), go),
  );
  tune([7, 7, 7, 4], { step: 0.14, type: 'square', volume: 0.05 });
  speak(c ? 'Toot toot! Shall we take the train to Homework Hub?' : 'Toot toot! Back to the front door?');
  setTimeout(() => go.focus(), 30);
}

/** The ticket ran out: the conductor waves everyone aboard. No way to wave it away. */
export function allAboardCard(parent: HTMLElement, c: Child, onGo: () => void): () => void {
  const { card, close } = overlay(parent, 'all-aboard', 'All aboard for Homework Hub');
  const go = button({ icon: 'play', label: 'All aboard!', colour: 'green', big: true, onClick: () => { close(); onGo(); } });
  card.append(
    h('div', { class: 'station-conductor', html: CONDUCTOR }),
    h('h2', {}, 'All aboard for Homework Hub!'),
    h('p', { style: 'font-size:20px;margin:0 0 12px' }, c.yearGroup === 'R' ? '' : 'Your ticket is used up. Everything is saved for next time.'),
    h('div', { class: 'row' }, go),
  );
  sfx('whoosh');
  tune([7, 7, 7, 4, 12], { step: 0.16, type: 'square', volume: 0.05 });
  speak(`All aboard for Homework Hub! Great playing, ${c.displayName}. Everything is saved for next time.`);
  setTimeout(() => go.focus(), 30);
  return close;
}

/** Five minutes left: the conductor waves from the corner. */
export function conductorWave(parent: HTMLElement, young: boolean): void {
  const el = h('div', { class: 'conductor-wave', role: 'status' }, htmlEl(CONDUCTOR), young ? '' : h('span', {}, '5 minutes left!'));
  parent.append(el);
  tune([12, 7], { step: 0.2, type: 'triangle', volume: 0.06 });
  speak(young ? 'Toot toot! Nearly train time!' : 'Five minutes until the train!');
  setTimeout(() => el.remove(), 7000);
}
