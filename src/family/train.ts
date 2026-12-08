/**
 * The Brainwave Express: the little steam train between Homework Hub and
 * Brick Town. A 5-second ride past fields, through a tunnel, to a welcome
 * sign (tap to skip after the first ride), and the ticket that prints out
 * when homework is done.
 */
import { sfx, tune } from '../core/audio';
import { avatarIcon } from '../ui/avatarIcon';
import { button, confetti, h, htmlEl } from '../ui/dom';
import type { Child, Ticket } from './family';

const SEEN_KEY = 'learnplay_seen_ride';

const engine = (gold: boolean) => `
<svg class="train-svg" viewBox="0 0 560 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g class="carriage">
    <rect x="8" y="46" width="150" height="70" rx="12" fill="${gold ? '#FFD84D' : '#3BA7E8'}" stroke="#2F3B52" stroke-width="4"/>
    <rect x="22" y="58" width="36" height="30" rx="6" fill="#DFF3FF" stroke="#2F3B52" stroke-width="3"/>
    <rect x="66" y="58" width="36" height="30" rx="6" fill="#DFF3FF" stroke="#2F3B52" stroke-width="3"/>
    <rect x="110" y="58" width="36" height="30" rx="6" fill="#DFF3FF" stroke="#2F3B52" stroke-width="3"/>
    <rect x="0" y="40" width="166" height="12" rx="6" fill="${gold ? '#F5A524' : '#2F3B52'}"/>
    <circle cx="40" cy="122" r="16" fill="#2F3B52"/><circle cx="40" cy="122" r="6" fill="#94A3B8"/>
    <circle cx="126" cy="122" r="16" fill="#2F3B52"/><circle cx="126" cy="122" r="6" fill="#94A3B8"/>
  </g>
  <rect x="158" y="96" width="24" height="8" fill="#2F3B52"/>
  <g class="engine">
    <rect x="182" y="30" width="96" height="86" rx="12" fill="#E5484D" stroke="#2F3B52" stroke-width="4"/>
    <rect x="196" y="44" width="40" height="34" rx="6" fill="#DFF3FF" stroke="#2F3B52" stroke-width="3"/>
    <rect x="176" y="22" width="108" height="14" rx="7" fill="#2F3B52"/>
    <rect x="278" y="60" width="150" height="56" rx="26" fill="#7BC74D" stroke="#2F3B52" stroke-width="4"/>
    <rect x="350" y="20" width="26" height="44" rx="6" fill="#2F3B52"/>
    <rect x="344" y="14" width="38" height="12" rx="6" fill="#2F3B52"/>
    <circle cx="420" cy="88" r="10" fill="#FFD84D" stroke="#2F3B52" stroke-width="3"/>
    <path d="M428 108l22 14h-30z" fill="#2F3B52"/>
    <circle cx="222" cy="122" r="18" fill="#2F3B52"/><circle cx="222" cy="122" r="7" fill="#94A3B8"/>
    <circle cx="300" cy="126" r="14" fill="#2F3B52"/><circle cx="300" cy="126" r="5" fill="#94A3B8"/>
    <circle cx="350" cy="126" r="14" fill="#2F3B52"/><circle cx="350" cy="126" r="5" fill="#94A3B8"/>
    <circle cx="398" cy="126" r="14" fill="#2F3B52"/><circle cx="398" cy="126" r="5" fill="#94A3B8"/>
  </g>
</svg>`;

const hills = `<svg viewBox="0 0 800 200" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><path d="M0 120Q100 40 200 110T400 100T600 90T800 120V200H0z" fill="#9BD67A"/><path d="M0 150Q150 90 300 150T600 140T800 150V200H0z" fill="#7BC74D"/></svg>`;
const fields = `<svg viewBox="0 0 800 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="120" fill="#8FD16A"/>
  ${[60, 250, 470, 650].map((x) => `<g transform="translate(${x} 30)"><rect x="-6" y="20" width="12" height="40" fill="#A86B3C"/><circle cx="0" cy="12" r="28" fill="#4E9A2C"/></g>`).join('')}
  ${[150, 360, 560, 740].map((x) => `<g transform="translate(${x} 70)"><ellipse cx="0" cy="0" rx="22" ry="15" fill="#fff"/><circle cx="20" cy="-6" r="9" fill="#2F3B52"/><rect x="-14" y="10" width="5" height="12" fill="#2F3B52"/><rect x="8" y="10" width="5" height="12" fill="#2F3B52"/></g>`).join('')}
  <path d="M0 108h800" stroke="#C98F5E" stroke-width="10"/></svg>`;

export interface RideOpts {
  to: 'bricktown' | 'homework';
  child?: Child;
  gold?: boolean;
  onDone(): void;
}

/** Plays the ride, then calls onDone (which usually opens the other place). */
export function trainRide(parent: HTMLElement, o: RideOpts): () => void {
  const seen = (() => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; } })();
  const sign = o.to === 'bricktown' ? 'Welcome to Brick Town' : 'Welcome to Homework Hub';
  const box = h('div', { class: `train-ride to-${o.to}`, role: 'dialog', 'aria-label': `Train to ${o.to === 'bricktown' ? 'Brick Town' : 'Homework Hub'}` },
    h('div', { class: 'ride-sky' }, h('i', { class: 'cloud c1' }), h('i', { class: 'cloud c2' }), h('i', { class: 'cloud c3' })),
    h('div', { class: 'ride-layer ride-hills', html: hills + hills }),
    h('div', { class: 'ride-layer ride-fields', html: fields + fields }),
    h('div', { class: 'ride-train' }, htmlEl(engine(!!o.gold)), h('div', { class: 'ride-face', html: o.child ? avatarIcon(o.child.animal, o.child.colour) : '' }), h('i', { class: 'smoke s1' }), h('i', { class: 'smoke s2' }), h('i', { class: 'smoke s3' })),
    h('div', { class: 'ride-tunnel' }),
    h('div', { class: 'ride-sign' }, h('b', {}, sign)),
  );
  if (seen) box.append(h('div', { class: 'ride-skip' }, 'Tap to skip'));
  parent.append(box);
  tune([7, 7, 7, 4, 12], { step: 0.16, type: 'square', volume: 0.05 });
  sfx('whoosh');
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* fine */ }
    o.onDone();
  };
  const t = setTimeout(finish, 5200);
  const whistle = setTimeout(() => tune([12, 16, 12], { step: 0.2, type: 'triangle', volume: 0.06 }), 3600);
  if (seen) box.addEventListener('pointerup', finish);
  return () => { clearTimeout(t); clearTimeout(whistle); box.remove(); };
}

/** The ticket printing out of the machine, with "Go to Brick Town" and "Not now". */
export function ticketCard(parent: HTMLElement, c: Child, t: Ticket, o: { onGo(): void; onLater(): void; gold?: boolean }): () => void {
  const ticket = h('div', { class: `big-ticket ${o.gold ? 'gold' : ''}` },
    h('div', { class: 'ticket-face', html: avatarIcon(c.animal, c.colour) }),
    h('div', { class: 'ticket-words' }, h('b', {}, 'Train ticket'), h('span', {}, 'Brick Town'), h('span', { class: 'ticket-mins' }, `${t.minutes} min`)),
    h('div', { class: 'ticket-clock', html: clockFace(1) }));
  const go = button({ icon: 'play', label: 'Go to Brick Town', colour: 'green', big: true, onClick: () => { box.remove(); o.onGo(); } });
  const later = button({ label: 'Not now', colour: 'white', onClick: () => { box.remove(); o.onLater(); } });
  const box = h('div', { class: 'panel ticket-panel', role: 'dialog', 'aria-label': 'You earned a train ticket' },
    h('div', { class: 'card', style: 'text-align:center' }, h('h2', {}, t.reason === 'grant' ? 'A ticket for you!' : 'You earned a ticket!'), h('div', { class: 'ticket-slot' }, ticket), h('div', { class: 'row' }, later, go)));
  parent.append(box);
  confetti(box, 70);
  sfx('cheer');
  setTimeout(() => go.focus(), 50);
  return () => box.remove();
}

/** A clock face that empties as time runs out (frac 1 = full, 0 = empty). No numbers needed. */
export function clockFace(frac: number): string {
  const f = Math.max(0, Math.min(1, frac));
  const a = f * Math.PI * 2;
  const x = 32 + Math.sin(a) * 26, y = 32 - Math.cos(a) * 26;
  const wedge = f >= 0.999 ? '<circle cx="32" cy="32" r="26" fill="#7BC74D"/>' : f <= 0.001 ? '' : `<path d="M32 32V6A26 26 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}z" fill="${f < 0.2 ? '#F5A524' : '#7BC74D'}"/>`;
  return `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="29" fill="#fff" stroke="#2F3B52" stroke-width="5"/>${wedge}<circle cx="32" cy="32" r="4" fill="#2F3B52"/></svg>`;
}
