/**
 * Turbo Town race HUD, as the brief lays it out: along the top the race
 * position, lap, race clock and the pause button; in the middle the start
 * lights, big words ("Lap 2", "Final lap") and a turn-round sign; a "back on
 * the track" button that only shows when a driver is stuck. The driving
 * controls themselves are in driveControls.ts.
 */
import { button, h, iconEl } from '../../../ui/dom';
import './drive.css';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true">${b}</svg>`;
export const FLAG = svg(`<rect x="12" y="8" width="4" height="50" rx="2" fill="#2F3B52"/>${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => (r + c) % 2 ? '' : `<rect x="${16 + c * 8}" y="${10 + r * 6}" width="8" height="6" fill="#1F2430"/>`).join('')).join('')}<rect x="16" y="10" width="40" height="24" fill="none" stroke="#1F2430" stroke-width="2"/>`);
/** A U-turn arrow. */
const TURN = svg(`<path d="M46 54V26a14 14 0 0 0-28 0v6" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M6 28l12 16 12-16z" fill="#fff"/>`);
/** A car with a hook lifting it back onto the road. */
const RESCUE = svg(`<path d="M32 4v14" stroke="#23324A" stroke-width="4"/><path d="M32 18q-6 0-6 6" fill="none" stroke="#23324A" stroke-width="4" stroke-linecap="round"/><rect x="12" y="30" width="40" height="16" rx="6" fill="#F0473D"/><rect x="20" y="22" width="22" height="11" rx="4" fill="#F0473D"/><circle cx="21" cy="48" r="6" fill="#23324A"/><circle cx="43" cy="48" r="6" fill="#23324A"/><path d="M6 60h52" stroke="#4B5470" stroke-width="4" stroke-linecap="round"/>`);
const KEYS = `<kbd>&larr; &rarr;</kbd>steer <kbd>&uarr;</kbd>go <kbd>&darr;</kbd>brake <kbd>Space</kbd>drift <kbd>Shift</kbd>boost`;

export const fmtTime = (t: number) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
};
const ordinal = (n: number) => `${n}<sup>${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}</sup>`;

export interface RaceHud {
  show(o: { place?: number; of?: number; lap: number; laps: number; time: number; best?: number }): void;
  lights(n: number, green?: boolean): void;
  big(text: string, colour?: string): void;
  wrongWay(on: boolean): void;
  help(on: boolean): void;
  dispose(): void;
}

export function createRaceHud(parent: HTMLElement, o: { onPause: () => void; onRescue: () => void }): RaceHud {
  const top = h('div', { class: 'topbar' });
  const race = h('div', { class: 'pill tt-race', role: 'status', 'aria-live': 'off' });
  const pause = button({ icon: 'pause', aria: 'Pause', colour: 'blue', round: true, onClick: o.onPause });
  top.append(race, h('div', { class: 'spacer' }), pause);
  const lights = h('div', { class: 'tt-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  lights.style.display = 'none';
  const big = h('div', { class: 'tt-big', role: 'status' });
  const wrong = h('div', { class: 'tt-wrong', role: 'alert', html: `${TURN}<span>Turn round</span>` });
  const help = h('button', { class: 'btn white tt-help', type: 'button', 'aria-label': 'Back on the track', html: `${RESCUE}Back on track` });
  help.addEventListener('click', () => o.onRescue());
  const keys = h('div', { class: 'pill tt-keys', 'aria-hidden': 'true', html: KEYS });
  parent.append(top, lights, big, wrong, help, keys);
  void iconEl;

  let last = '';
  return {
    show(s) {
      const place = s.place && s.of && s.of > 1 ? `<b class="place p${s.place}">${ordinal(s.place)}</b>` : '';
      const html = `${place}<span class="lap">${FLAG}<span>${Math.max(1, Math.min(s.lap, s.laps))}/${s.laps}</span></span><span class="time">${fmtTime(s.time)}</span>${s.best ? `<span class="best">Best ${fmtTime(s.best)}</span>` : ''}`;
      if (html !== last) { race.innerHTML = html; last = html; }
    },
    lights(n, green = false) {
      lights.style.display = n > 0 || green ? '' : 'none';
      lights.querySelectorAll('i').forEach((l, i) => { l.className = green ? 'green' : i < n ? 'red' : ''; });
    },
    big(text, colour = '#fff') {
      big.textContent = text; big.style.color = colour;
      big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop');
    },
    wrongWay(on) { wrong.classList.toggle('on', on); },
    help(on) { help.classList.toggle('on', on); },
    dispose() { top.remove(); lights.remove(); big.remove(); wrong.remove(); help.remove(); keys.remove(); },
  };
}
