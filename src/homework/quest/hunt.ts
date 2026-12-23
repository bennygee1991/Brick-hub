/**
 * The Great Treasure Hunt, once every discovery is found. The whole box lid is
 * one board: a clue leads to a place, the pawn walks there along the path, and
 * a friend has one short Quest. After the last stop Fidget digs up the chest.
 *
 * A Hunt comes from one seed, so leaving at any stop and coming back is the
 * same Hunt. There is no clock, and a wrong place only gets the clue again.
 */
import { sfx, tune } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { PAL } from '../../core/palette';
import { sceneTimers, type SceneTimers } from '../../core/timers';
import { progressFor, touchProgress, type Child, type HuntSave, type Ticket } from '../../family/family';
import { button, h, htmlEl } from '../../ui/dom';
import { ACTIVITY_ICONS } from '../activities';
import { confettiBurst, fanfare } from '../celebrate';
import { shell, type Shell } from '../practice';
import { seeded } from '../questions';
import { openRound } from '../round';
import { play } from '../skins/skin';
import { hush, speak } from '../speech';
import { starRow, starsFor } from '../stars';
import { award } from '../stickers';
import type { Track } from '../worlds/world';
import { boxLid, findSvg, regionSvg } from './art';
import { friendActor, questActor } from './actors';
import type { FriendId } from './friends';
import { FIDGET_PAWN, pawnSvg } from './pawns';
import { int, pick, shuffle, type QuestTemplate } from './questKit';
import { chestPic, shutChestPic } from './blender';
import { REGIONS, type Region } from './regions';
import { HUNT_STICKERS } from './stickers';
import { questsFor, storySource } from './story';

export const HUNT_STOPS: Record<Track, number> = { R: 5, '3': 8 };
export interface Stop { region: Region; template: QuestTemplate; seed: number }
export const placesOf = (track: Track): Region[] => REGIONS.filter((r) => r[track]);

/** The whole Hunt, from its seed: which places, in which order, and which Quest at each. */
export function huntStops(seed: number, track: Track, n = HUNT_STOPS[track]): Stop[] {
  const r = seeded(seed);
  return shuffle(r, [...placesOf(track)]).slice(0, n).map((region) => ({ region, template: pick(r, questsFor(region.id, track)), seed: int(r, 1, 2 ** 30) }));
}

const CLUES: Record<string, string> = {
  meadow: 'Look where the flowers grow, and the squirrels sort.',
  village: 'Look where the beavers build houses.',
  pwoods: 'Look in between the tall, tall trees.',
  sfalls: 'Look where the water falls. Tick, tock!',
  mmountain: 'Look up high, right at the pointy top.',
  market: 'Look where Mrs Bustle has a stripy stall.',
  valley: 'I have two hands but no fingers. Find the tower where I keep the time.',
  harbour: 'Count your pennies where the little boats are tied up.',
  mwoods: 'One piece fits another. Find where they hide among the trees.',
  ffalls: 'Fill me up to the line! Find where the water pours from jug to jug.',
  mountain: 'Centimetres, then metres, all the way up. Find the tallest place there is.',
  city: 'Flat faces, straight edges and lots of corners. Find the streets made of shapes.',
  cove: 'North, south, east or west? Find the bay where a needle points the way.',
  island: 'Bars, tables and tallies. Find the palm trees where all the facts are kept.',
};
export const clueFor = (rg: Region): string => CLUES[rg.id];

type Key = 'questHunt' | 'questTogether';
/** What is saved. Looking never writes anything. */
export const huntOf = (c: Child, key: Key = 'questHunt'): HuntSave => progressFor(c.key)[key] ?? { stop: 0, right: 0, asked: 0, runs: 0 };
export const hunting = (c: Child, key: Key = 'questHunt'): boolean => huntOf(c, key).seed !== undefined;
export function saveHunt(c: Child, s: HuntSave, key: Key = 'questHunt'): void { progressFor(c.key)[key] = { ...s }; touchProgress(c.key); }
export const newSeed = () => 1 + Math.floor(Math.random() * 2 ** 30);
/** The end of a Hunt: one more finished, and nothing half-way. */
export const over = (s: HuntSave): HuntSave => ({ stop: 0, right: 0, asked: 0, runs: s.runs + 1, ...(s.told ? { told: true } : {}) });

// ---------------------------------------------------------------- the board
export interface Lid {
  el: HTMLElement;
  places: HTMLButtonElement[];
  /** Walks the pawn along the path to a place, then calls back. */
  walk(to: number, then: () => void): void;
  /** Hops where it stands: that isn't the place. */
  shake(): void;
  /** Once round on the spot, pleased. */
  cheer(): void;
  at(): number;
  mark(i: number): void;
}
/** One map as a board, with its pawn standing at `from`. */
export function huntLid(track: Track, spots: [number, number][], o: { from: number; pawn: string; timers: SceneTimers; tap?(i: number): void }): Lid {
  const el = h('div', { class: 'nr-map' }), all = placesOf(track);
  let at = o.from;
  boxLid(el, spots, all.map(() => true));
  const places = all.map((rg, i) => {
    const b = h('button', { class: 'nr-planet', type: 'button', 'data-planet': rg.id, 'aria-label': rg.name, style: `left:${spots[i][0]}%;top:${spots[i][1]}%`, ...(o.tap ? {} : { tabindex: '-1' }) }, htmlEl(regionSvg(rg)), h('span', { class: 'nr-pname' }, rg.short));
    if (o.tap) b.addEventListener('click', () => o.tap!(i)); else b.disabled = true;
    return b;
  });
  const pawn = h('div', { class: 'hunt-pawn', 'aria-hidden': 'true' }, htmlEl(pawnSvg(o.pawn)));
  const stand = (i: number) => ({ left: `${spots[i][0]}%`, top: `${spots[i][1]}%` });
  Object.assign(pawn.style, stand(at));
  el.append(...places, pawn);
  return {
    el, places,
    at: () => at,
    mark(i) { if (!places[i].querySelector('.hunt-flag')) places[i].append(h('i', { class: 'hunt-flag', 'aria-hidden': 'true' })); },
    walk(to, then) {
      const calm = isCalm(), way = [at], step = Math.sign(to - at);
      while (way[way.length - 1] !== to) way.push(way[way.length - 1] + step);
      const legs = way.length - 1, ms = calm ? 500 : legs ? Math.min(2600, Math.max(700, legs * 520)) : 350;
      at = to;
      Object.assign(pawn.style, stand(to));
      if (calm) play(pawn, [{ opacity: 0 }, { opacity: 1 }], ms);
      else if (legs) {
        play(pawn, way.map((i) => stand(i)), ms, { easing: 'linear' });
        play(pawn.firstElementChild!, [{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-5deg)' }, { transform: 'none' }, { transform: 'translateY(-16px) rotate(5deg)' }, { transform: 'none' }], ms / legs, { iterations: legs });
        tune(Array.from({ length: Math.min(10, legs * 2) }, (_, i) => [0, 4, 7, 4][i % 4]), { step: ms / 1000 / (legs * 2), type: 'triangle', volume: 0.05 });
      } else play(pawn.firstElementChild!, [{ transform: 'none' }, { transform: 'translateY(-18px)' }, { transform: 'none' }], ms);
      o.timers.after(ms / 1000 + 0.25, then);
    },
    cheer() { pawn.classList.add('cheer'); o.timers.after(0.8, () => pawn.classList.remove('cheer')); },
    shake() { play(pawn.firstElementChild!, [0, -9, 8, -5, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 420); },
  };
}

// ---------------------------------------------------------------- the finale
const CHEST = `<g stroke="${PAL.ink}" stroke-width="4" stroke-linejoin="round"><g class="lid"><path d="M-46 -40c0-42 92-42 92 0z" fill="${PAL.oak}"/><path d="M-32 -42v-24M32 -42v-24" stroke="${PAL.yellow}" stroke-width="9"/></g><rect x="-46" y="-42" width="92" height="46" rx="6" fill="${PAL.wood}"/><path d="M-32 -40v42M32 -40v42" stroke="${PAL.yellow}" stroke-width="9"/><rect x="-10" y="-48" width="20" height="22" rx="5" fill="${PAL.yellow}"/></g>`;
const chestSvg = (cls: string, art: string) => `<svg class="${cls}" viewBox="-60 -84 120 96" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
export const HUNT_ICON = chestSvg('hunt-icon', shutChestPic(4, 104, CHEST));
const PACK = `<svg class="hunt-pack" viewBox="0 0 90 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g stroke="${PAL.ink}" stroke-width="4" stroke-linejoin="round"><path d="M32 20c0-20 26-20 26 0" fill="none" stroke-width="6"/><rect x="12" y="18" width="66" height="76" rx="20" fill="${PAL.teal}"/><path d="M12 44c0-34 66-34 66 0v6H12z" fill="${PAL.leaf}"/><rect x="24" y="60" width="42" height="26" rx="8" fill="${PAL.oak}"/><rect x="38" y="44" width="14" height="14" rx="3" fill="${PAL.yellow}"/></g></svg>`;

/** Fidget digs, the chest opens, everybody cheers, and the treasures settle into the backpack. A tap goes straight to the end. Returns a way to stop it. */
export function finale(s: Shell, o: { finds: string[]; friends: FriendId[]; timers: SceneTimers; say: string; then(): void }): () => void {
  const calm = isCalm(), n = o.friends.length;
  const fidget = questActor('fidget', { still: true }), pals = o.friends.map((f) => friendActor(f, { still: true }));
  const pile = h('div', { class: 'hunt-earth', 'aria-hidden': 'true' }), chest = htmlEl(chestSvg('hunt-chest', chestPic(4, 104, CHEST))), pack = htmlEl(PACK), dog = h('div', { class: 'hunt-digger', 'aria-hidden': 'true' }, fidget.el);
  const crowd = pals.map((p, i) => h('div', { class: 'hunt-friend', style: `left:${7 + (86 * i) / Math.max(1, n - 1)}%;bottom:${37 - 4 * Math.abs((i / Math.max(1, n - 1)) * 2 - 1)}%` }, p.el));
  const finds = o.finds.map((f) => h('i', { class: 'hunt-find', 'aria-hidden': 'true' }, htmlEl(findSvg(f))));
  const stage = h('div', { class: 'hunt-finale' }, ...crowd, h('div', { class: 'hunt-hole', 'aria-hidden': 'true' }), chest, pile, dog, pack, ...finds);
  s.main.className = 'hw-main hunt-end-main';
  s.main.replaceChildren(stage);
  let ended = false;
  const stops: (() => void)[] = [], later = (t: number, fn: () => void) => { stops.push(o.timers.after(t, fn)); };
  const stop = () => { ended = true; stops.forEach((x) => x()); removeEventListener('keydown', key, true); };
  const end = () => { if (ended) return; stop(); o.then(); };
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); end(); } };
  speak('Dig, Fidget, dig!');
  if (!calm) play(dog, Array.from({ length: 9 }, (_, i) => ({ transform: i % 2 ? 'translateY(10px) rotate(12deg)' : 'none' })), 1700);
  for (let i = 0; i < 4; i++) later(0.2 + i * 0.4, () => sfx('block'));
  later(1.8, () => {
    stage.classList.add('up');
    play(chest, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translate(-50%, 60%)' }, { transform: 'translate(-50%, -12%)', offset: 0.8 }, { transform: 'translate(-50%, 0)' }], 700);
  });
  later(2.7, () => {
    stage.classList.add('open');
    fanfare('world'); confettiBurst(s.box, { amount: 120, ms: 4500 });
    speak(o.say);
    fidget.act('cheer'); pals.forEach((p) => p.act('react'));
    crowd.forEach((f, i) => play(f, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translate(-50%, 60px) scale(.3)', opacity: 0 }, { transform: 'translate(-50%, -14px) scale(1.1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, 0)' }], 500, { delay: i * 90, fill: 'backwards' }));
    // Up out of the chest, then across into the backpack
    finds.forEach((f, i) => {
      const x = 50 + (i - (finds.length - 1) / 2) * Math.min(7, 60 / finds.length), late = { delay: 500 + i * 150, fill: 'both' as const };
      play(f, calm ? [{ left: `${x}%`, top: '42%', opacity: 0 }, { left: `${x}%`, top: '42%', opacity: 1, offset: 0.3 }, { left: `${x}%`, top: '42%', opacity: 1, offset: 0.8 }, { left: `${x}%`, top: '42%', opacity: 0 }]
        : [{ left: '50%', top: '70%', opacity: 0, transform: 'translate(-50%, -50%) scale(.3)' }, { left: `${x}%`, top: '40%', opacity: 1, transform: 'translate(-50%, -50%) scale(1.1)', offset: 0.35 }, { left: `${x}%`, top: '43%', opacity: 1, transform: 'translate(-50%, -50%)', offset: 0.65 }, { left: '88%', top: '72%', opacity: 1, transform: 'translate(-50%, -50%) scale(.4)', offset: 0.98 }, { left: '88%', top: '72%', opacity: 0, transform: 'translate(-50%, -50%) scale(.3)' }], 2400, late);
    });
  });
  later(5 + finds.length * 0.15, () => { if (!calm) play(pack, [{ transform: 'none' }, { transform: 'scale(1.15, .9)' }, { transform: 'none' }], 300); sfx('land'); });
  later(6 + finds.length * 0.15, end);
  later(0.4, () => { stage.addEventListener('pointerdown', end); addEventListener('keydown', key, true); });
  return stop;
}

export const friendsAt = (tracks: Track[]): FriendId[] => [...new Set(tracks.flatMap((t) => placesOf(t).map((r) => questsFor(r.id, t)[0].friend)))];
export const findsOf = (track: Track): string[] => placesOf(track).map((r) => r.part.id);
export const HUNT_LOOK = { colour: PAL.purple, icon: ACTIVITY_ICONS.maths3, cls: 'mq-round' };

// ---------------------------------------------------------------- alone
export function openHunt(parent: HTMLElement, o: { child: Child; track: Track; spots: [number, number][]; onClose(sum: { ticket: Ticket | null; again?: boolean }): void }): () => void {
  const c = o.child, young = o.track === 'R', all = placesOf(o.track), timers = sceneTimers();
  let save: HuntSave = huntOf(c), stops: Stop[], lid: Lid, at = 0, ticket: Ticket | null = null, round: (() => void) | null = null, busy = false, misses = 0, show: (() => void) | null = null;
  const s = shell(parent, { title: 'The Great Treasure Hunt', icon: HUNT_LOOK.icon, colour: HUNT_LOOK.colour, cls: `nr-world mq-land hunt${isCalm() ? ' calm' : ''}`, young, onClose: () => leave() });
  const shut = () => { timers.close(); show?.(); round?.(); hush(); s.close(); };
  const leave = () => { shut(); o.onClose({ ticket }); };
  const keep = (x: HuntSave) => { save = x; saveHunt(c, x); };
  const idx = (rg: Region) => all.indexOf(rg);
  const say = (t: string) => { s.setAgain(() => speak(t)); speak(t); };

  function begin() {
    if (save.seed === undefined) keep({ ...save, seed: newSeed(), stop: 0, right: 0, asked: 0, told: true });
    stops = huntStops(save.seed!, o.track);
    at = save.stop ? idx(stops[save.stop - 1].region) : 0;
    board(true);
  }

  function board(first = false) {
    // Every stop done, but the app was closed before the chest
    if (save.stop >= stops.length) return finish();
    const stop = stops[save.stop], clue = clueFor(stop.region), to = idx(stop.region);
    misses = 0; busy = false;
    lid = huntLid(o.track, o.spots, { from: at, pawn: FIDGET_PAWN, timers, tap });
    stops.slice(0, save.stop).forEach((x) => lid.mark(idx(x.region)));
    // The youngest one's clue has the place's picture on it
    const rowan = questActor('rowan', { voice: true });
    const card = h('div', { class: 'hunt-clue' }, young ? htmlEl(regionSvg(stop.region)) : rowan.el,
      h('span', {}, h('small', {}, `Clue ${save.stop + 1} of ${stops.length}`), h('b', { 'aria-live': 'polite' }, clue)),
      h('div', { class: 'hunt-pips', 'aria-hidden': 'true' }, ...stops.map((_, i) => h('i', { class: i < save.stop ? 'got' : i === save.stop ? 'now' : '' }))));
    s.main.className = 'hw-main hunt-main';
    s.main.replaceChildren(lid.el, card);
    say(`${first && save.stop === 0 ? 'The Great Treasure Hunt! Follow the clues. ' : ''}${clue}`);
    lid.places[0].focus({ preventScroll: true });
    function tap(i: number) {
      if (busy) return;
      if (i !== to) {
        misses++;
        sfx('boing'); lid.shake(); rowan.act('think');
        say(`That's ${all[i].name}. ${misses > 1 ? 'Look for the place with the gold ring.' : clue}`);
        if (misses > 1) lid.places[to].classList.add('next');
        return;
      }
      busy = true;
      sfx('ding'); hush();
      lid.places.forEach((p) => p.classList.remove('next'));
      lid.walk(to, () => { at = to; quest(stop); });
    }
  }

  function quest(stop: Stop) {
    s.box.hidden = true;
    round = openRound(parent, { child: c, activity: 'maths3',
      source: storySource([stop], HUNT_LOOK, { name: `Treasure Hunt: ${stop.region.short}`, place: stop.region.id, heading: () => `Stop ${save.stop + 1} of ${stops.length}` }),
      onClose(sum) {
        round = null; s.box.hidden = false;
        if (sum.ticket) ticket = sum.ticket;
        if (!sum.early) keep({ ...save, stop: save.stop + 1, right: save.right + sum.right, asked: save.asked + (sum.total ?? 0) });
        board();
      } });
  }

  function finish() {
    // Everything is won and saved before the show starts
    const { right, asked } = save, clean = right === asked;
    keep(over(save));
    award(c, HUNT_STICKERS.first.id, { art: HUNT_STICKERS.first.art, kind: 'special' });
    if (clean) award(c, HUNT_STICKERS.gold.id, { art: HUNT_STICKERS.gold.art, kind: 'special' });
    s.setAgain(null);
    show = finale(s, { finds: findsOf(o.track), friends: friendsAt([o.track]), timers, say: 'You found the treasure! Hooray!', then() {
      const headline = clean ? 'A golden Treasure Hunt!' : 'You found the treasure!', line = clean ? 'Every answer right first time!' : 'Every treasure is safe in your backpack.';
      const done = button({ icon: 'play', label: 'Map', colour: 'green', big: true, onClick: leave });
      const more = button({ icon: 'again', label: 'New Hunt', colour: 'white', big: true, onClick: () => begin() });
      s.main.className = 'hw-main nr-end-main';
      s.main.replaceChildren(h('div', { class: 'hw-end nr-end' }, h('div', { class: 'hunt-haul' }, ...findsOf(o.track).map((f) => htmlEl(findSvg(f)))), h('div', { class: 'hw-big' }, headline), starRow(starsFor(right, asked, young)), h('p', { class: 'nr-end-line' }, line), h('div', { class: 'row' }, more, done)));
      say(`${headline} ${line}`);
      done.focus();
    } });
  }

  if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__hunt = { save: () => ({ ...save }), stops: () => stops.map((x) => x.region.id) };
  begin();
  return shut;
}
