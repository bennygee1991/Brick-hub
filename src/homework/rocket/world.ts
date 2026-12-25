/**
 * Number Rocket: the maths universe. A space map of eight planets with Captain
 * Nova and Beep. Each planet follows the shared world journey (Watch Beep,
 * Together, On my own, Extra); every planet done mends a rocket part and
 * opens the next. Free flight mixes every open planet.
 */
import { sfx } from '../../core/audio';
import { PAL } from '../../core/palette';
import { settingsFor, type Child, type Ticket } from '../../family/family';
import { h, htmlEl } from '../../ui/dom';
import { ACTIVITY_ICONS } from '../activities';
import { openPlay } from '../play/play';
import { openRound } from '../round';
import { openWorld, stationOpen, stationRecord, type Station, type Track, type WorldConfig } from '../worlds/world';
import { crew, mapBeep } from './actors';
import { skyPic, watchRocket, wholePic } from './blender';
import { BEEP, NOVA, planetSvg, rocketSvg } from './art';
import { partsMended } from './mended';
import { PLANETS, type Planet, type PlanetRecord } from './planets';
import { bigLaunch, LAUNCH_ICON } from './play/bigLaunch';
import { starCatcher } from './play/starCatcher';
import { planetSticker, rocketEarned, rocketSpecials } from './stickers';
import '../quest/skills';
import './skills';

const SHIP = `<svg viewBox="0 0 64 64" aria-hidden="true">${wholePic(32, 33, 0.22, `<path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#FFFFFF" stroke="#23324A" stroke-width="3"/><circle cx="32" cy="22" r="6" fill="#7DD3FC" stroke="#23324A" stroke-width="3"/><path d="M20 30l-9 12h10zM44 30l9 12H43z" fill="#E5484D" stroke="#23324A" stroke-width="3"/><path d="M25 40c0 8 3 14 7 18 4-4 7-10 7-18z" fill="#F5A524"/>`)}</svg>`;

const STAR = `<svg viewBox="0 0 24 24">${skyPic('small', 12, 13, 12, '<path d="M12 1.5l3.2 6.8 7.3.9-5.400 5 1.5 7.3L12 17.900l-6.600 3.600 1.5-7.3-5.400-5 7.3-.9z" fill="#FFF1A8"/>')}</svg>`;
const MOON = `<svg class="nr-moon" viewBox="0 0 100 100">${skyPic('moon', 50, 50, 45, '<path d="M64 8a43 43 0 1 0 28 62A36 36 0 0 1 64 8z" fill="#FFF1A8"/><g fill="none" stroke="#FFD84D" stroke-width="4" stroke-linecap="round"><path d="M24 40l22-22M18 56l34-34M20 70l30-31M30 80l24-25M44 85l19-19M59 86l15-13"/></g>')}</svg>`;

export const ROCKET: WorldConfig<Planet> = {
  id: 'rocket',
  title: 'Number Rocket',
  icon: ACTIVITY_ICONS.rocket,
  colour: '#3BA7E8',
  theme: 'nr-space',
  roundCls: 'nr-round',
  skin: 'launch',
  games: [starCatcher],
  activity: 'rocket',
  stations: PLANETS,
  spots: [[8, 66], [20, 30], [33, 64], [46, 28], [58, 64], [70, 28], [82, 62], [93, 26]],
  art: (p, locked) => planetSvg(p, locked),
  stickerArt: planetSticker,
  specials: rocketSpecials,
  earned: rocketEarned,
  actors: {
    guide: (_, voice) => crew('nova', { voice }),
    helper: (screen, voice) => mapBeep({ voice }, screen === 'map'),
  },
  colourOf: (p) => p.look[1],
  guide: NOVA,
  helper: BEEP,
  helperName: 'Beep',
  reward: (parts, glow) => rocketSvg(parts, glow),
  marker: SHIP,
  backdrop(box) {
    // Butter star stickers and a crayon moon on a painted paper sky
    const stars = h('div', { class: 'nr-stars', 'aria-hidden': 'true' }, htmlEl(MOON));
    for (let i = 0; i < 34; i++) { const st = h('i'); st.append(htmlEl(STAR)); st.style.left = `${(i * 37.3) % 100}%`; st.style.top = `${(i * 61.7) % 100}%`; st.style.opacity = String(0.5 + ((i * 13) % 6) / 10); st.style.rotate = `${(i * 47) % 72}deg`; if (i % 9 === 0) st.classList.add('big'); stars.append(st); }
    box.prepend(stars);
  },
  // The planets hang on threads from a wooden bar, like the mobile in the classroom
  mapArt(area, spots) {
    const line = spots.map(([x, y]) => `${x},${y}`).join(' '), hang = spots.map(([x, y]) => `M${x} 1V${y - 8}`).join('');
    area.append(
      htmlEl(`<svg class="nr-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="nr-thread" d="${hang}" fill="none" vector-effect="non-scaling-stroke"/><polyline points="${line}" fill="none" stroke="currentColor" stroke-dasharray="1.5 2.2" vector-effect="non-scaling-stroke" style="stroke-width:5px"/></svg>`),
      htmlEl(`<svg class="nr-bar" viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true">${skyPic('bar', 500, 12, 84, `<rect x="4" y="4" width="992" height="16" rx="8" fill="${PAL.oak}"/>`)}</svg>`),
    );
  },
  allOpen: (c) => !!settingsFor(c.key).rocketOpen,
  words: {
    welcome: (young, first) => (young ? `Hello! I'm Captain Nova, and this is Beep. Our rocket is broken! Tap ${first.name} to start.` : `Captain Nova here, with Beep. Our rocket is in pieces. Mend it planet by planet: start with ${first.name}!`),
    next: (young, st, left) => (young ? `Let's fly to ${st.name}!` : `Next stop: ${st.name}. ${left} parts to go!`),
    allDone: (young) => (young ? 'The rocket is ready, Captain! Shall we fly?' : 'The rocket is ready, Captain! Shall we fly? Tap Big Launch, or visit any planet.'),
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
    // The finale waits here once every part is mended
    if (partsMended(ctx.child, ctx.track).size < PLANETS.length) return [fly];
    const launch = h('button', { class: 'nr-fly nr-launch', type: 'button', 'aria-label': 'The Big Launch' }, htmlEl(LAUNCH_ICON), h('span', {}, 'Big Launch'));
    launch.addEventListener('click', () => {
      sfx('tap');
      ctx.cover((done) => openPlay(ctx.parent, { child: ctx.child, world: 'rocket', activity: 'rocket', game: bigLaunch, ctx, onClose: done }));
    });
    return [fly, launch];
  },
};
const R = ROCKET as unknown as WorldConfig<Station>;

export const recordFor = (c: Child, track: Track, id: string): PlanetRecord => stationRecord(c, 'rocket', track, id);
/** A planet is open when it is the first, the one before has been mended, or a grown-up opened them all. */
export const planetOpen = (c: Child, track: Track, i: number): boolean => stationOpen(R, c, track, i);
export { partsMended };

export function openNumberRocket(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const still = watchRocket(parent), shut = openWorld(ROCKET, parent, { ...o, onClose(sum) { still(); o.onClose(sum); } });
  return () => { still(); shut(); };
}
