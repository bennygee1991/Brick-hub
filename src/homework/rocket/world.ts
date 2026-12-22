/**
 * Number Rocket: the maths universe. A space map of six planets with Captain
 * Nova and Beep. Each planet follows the shared world journey (Watch Beep,
 * Together, On my own, Extra); every planet done mends a rocket part and
 * opens the next. Free flight mixes every open planet.
 */
import { sfx } from '../../core/audio';
import { settingsFor, type Child, type Ticket } from '../../family/family';
import { h, htmlEl } from '../../ui/dom';
import { ACTIVITY_ICONS } from '../activities';
import { openRound } from '../round';
import { openWorld, partsGot, stationOpen, stationRecord, type Station, type Track, type WorldConfig } from '../worlds/world';
import { BEEP, NOVA, planetSvg, rocketSvg } from './art';
import { PLANETS, type Planet, type PlanetRecord } from './planets';
import './skills';

const SHIP = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#FFFFFF" stroke="#23324A" stroke-width="3"/><circle cx="32" cy="22" r="6" fill="#7DD3FC" stroke="#23324A" stroke-width="3"/><path d="M20 30l-9 12h10zM44 30l9 12H43z" fill="#E5484D" stroke="#23324A" stroke-width="3"/><path d="M25 40c0 8 3 14 7 18 4-4 7-10 7-18z" fill="#F5A524"/></svg>`;

export const ROCKET: WorldConfig<Planet> = {
  id: 'rocket',
  title: 'Number Rocket',
  icon: ACTIVITY_ICONS.rocket,
  colour: '#3BA7E8',
  theme: 'nr-space',
  roundCls: 'nr-round',
  skin: 'confetti-jar',
  activity: 'rocket',
  stations: PLANETS,
  spots: [[12, 66], [28, 30], [45, 64], [61, 26], [77, 58], [90, 22]],
  art: (p, locked) => planetSvg(p, locked),
  colourOf: (p) => p.look[1],
  guide: NOVA,
  helper: BEEP,
  helperName: 'Beep',
  reward: rocketSvg,
  marker: SHIP,
  backdrop(box) {
    const stars = h('div', { class: 'nr-stars', 'aria-hidden': 'true' });
    for (let i = 0; i < 70; i++) { const st = h('i'); st.style.left = `${(i * 37.3) % 100}%`; st.style.top = `${(i * 61.7) % 100}%`; st.style.opacity = String(0.35 + ((i * 13) % 6) / 10); if (i % 9 === 0) st.classList.add('big'); stars.append(st); }
    box.prepend(stars);
  },
  allOpen: (c) => !!settingsFor(c.key).rocketOpen,
  words: {
    welcome: (young, first) => (young ? `Hello! I'm Captain Nova, and this is Beep. Our rocket is broken! Tap ${first.name} to start.` : `Captain Nova here, with Beep. Our rocket is in pieces. Mend it planet by planet: start with ${first.name}!`),
    next: (young, st, left) => (young ? `Let's fly to ${st.name}!` : `Next stop: ${st.name}. ${left} parts to go!`),
    allDone: (young) => (young ? 'The rocket is mended! Visit any planet, or try a free flight.' : 'Every part is mended! Replay any planet, try Extra missions, or go on a free flight.'),
    locked: (young, prev) => (young ? 'That planet is locked. Mend the rocket on the planet before it first!' : `Locked! Finish "On my own" on ${prev.name} to fly here.`),
    got: 'mended',
    ready: 'The rocket is ready! Every planet is mended. Blast off!',
    ownIntro: 'Your turn, Captain! Get most of them right to mend the rocket.',
  },
  dock(ctx) {
    const fly = h('button', { class: 'nr-fly', type: 'button', 'aria-label': 'Free flight: a mix of every open planet' }, htmlEl(SHIP), h('span', {}, 'Free flight'));
    fly.addEventListener('click', () => {
      sfx('tap');
      // Year R's free flight is the long Number Rocket journey (stages to Deep Space); Year 3 mixes the open planets
      if (ctx.young) ctx.cover((done) => openRound(ctx.parent, { child: ctx.child, activity: 'rocket', onClose: done }));
      else ctx.round({ activity: 'rocket', source: ctx.mixSource(8, 'Free flight', 'Free flight! A mix from every planet.') });
    });
    return [fly];
  },
};
const R = ROCKET as unknown as WorldConfig<Station>;

export const recordFor = (c: Child, track: Track, id: string): PlanetRecord => stationRecord(c, 'rocket', track, id);
/** A planet is open when it is the first, the one before has been mended, or a grown-up opened them all. */
export const planetOpen = (c: Child, track: Track, i: number): boolean => stationOpen(R, c, track, i);
export const partsMended = (c: Child, track: Track): Set<string> => partsGot(R, c, track);

export function openNumberRocket(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  return openWorld(ROCKET, parent, o);
}
