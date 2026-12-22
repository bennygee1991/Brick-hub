/**
 * The child's own robot: its name, the parts it has so far, and what it does.
 * It says hello when tapped, dances when a part goes on, and rolls round the
 * workshop when it is finished. It never talks: it beeps, and the reader says
 * its name.
 */
import { sfx, tune } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { progressFor, touchProgress, type Child } from '../../family/family';
import { button, h } from '../../ui/dom';
import { NAME_MAX, nameAllowed, ROBOT_NAMES, tidyName } from '../names';
import { speak } from '../speech';
import { award, showStickers } from '../stickers';
import { partsGot, type Station, type Track, type WorldConfig, type WorldCtx } from '../worlds/world';
import { DANCES, robotFigure } from './robotArt';
import { MACHINES } from './machines';
import { NAMED_STICKER } from './stickers';

const PARTS = { id: 'workshop', stations: MACHINES } as unknown as WorldConfig<Station>;
export const robotParts = (c: Child, track: Track): Set<string> => partsGot(PARTS, c, track);

export const robotName = (c: Child): string | undefined => progressFor(c.key).robot?.name;
/** Its name, or `other` until it has one. */
export const called = (c: Child, other = 'your robot'): string => robotName(c) ?? other;
/** Each picture name has its own face; a typed name has the first one. */
export const robotFace = (name?: string): number => Math.max(0, ROBOT_NAMES.indexOf(name ?? ''));
/** "Rivet's arms", or "the robot arms" until it has a name. */
export const robotPart = (c: Child, st: Station): string => { const n = robotName(c); return n ? st.part.name.replace(/^the robot /, `${n}'s `) : st.part.name; };

export function nameRobot(c: Child, name: string): void {
  progressFor(c.key).robot = { name, colour: 'orange' };
  touchProgress(c.key);
}

const beeps = () => tune([12, 19, 16, 24], { step: 0.09, type: 'square', volume: 0.035 });
const ALL = new Set(MACHINES.map((m) => m.part.id));
const MOVES = ['wave', DANCES[2], 'spin', DANCES[3], 'happy_shake', DANCES[5], DANCES[0], DANCES[1], DANCES[4]] as const;
let turn = 0;
const introduced = new Set<string>();

/** The robot in the dock: tap it for a happy spin. */
export function robotButton(ctx: WorldCtx, parts: Set<string>): HTMLElement {
  const name = robotName(ctx.child);
  const bot = robotFigure({ parts, face: robotFace(name) }), pic = bot.el;
  const b = h('button', { class: 'nr-rocket-box tw-myrobot', type: 'button', 'aria-label': `${called(ctx.child, 'The robot')}, ${parts.size} of ${MACHINES.length} parts built` }, pic, h('b', {}, `${name ? `${name} ` : ''}${parts.size} / ${MACHINES.length}`));
  b.addEventListener('click', () => {
    beeps();
    // Finished, it has moves of its own: a different one each time
    if (!bot.act(MOVES[turn++ % MOVES.length], 2)) pic.animate?.(isCalm() ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }] : [{ transform: 'rotateY(0) translateY(0)' }, { transform: 'rotateY(360deg) translateY(-12px)' }, { transform: 'rotateY(720deg) translateY(0)' }], { duration: 900, easing: 'ease-in-out' });
    if (!name) ctx.say(parts.size ? 'Our robot needs a name!' : 'Our robot will stand here. Visit the machines to build it!');
    else if (!introduced.has(ctx.child.key)) { introduced.add(ctx.child.key); ctx.say(`Hello, I'm ${name}!`); }
  });
  return b;
}

/** Once the first part is on, the robot needs a name. Returns true while the card is up. */
export function nameCard(ctx: WorldCtx, parts: Set<string>): boolean {
  const c = ctx.child;
  if (!parts.size || robotName(c)) return false;
  const main = ctx.shell.main;
  main.className = 'hw-main tw-name-main';
  let picked = '';
  const ok = button({ icon: 'tick', label: 'Yes!', colour: 'green', big: true, onClick: () => { if (!picked) return; nameRobot(c, picked); beeps(); introduced.add(c.key); award(c, NAMED_STICKER.id, { art: NAMED_STICKER.art, kind: 'special' }); ctx.map(); ctx.say(`Hello, I'm ${picked}!`); showStickers(ctx.shell.box, c); } });
  ok.disabled = true;
  const cards = ROBOT_NAMES.map((name, i) => {
    const b = h('button', { class: 'tw-name', type: 'button', 'aria-pressed': 'false', 'data-name': name }, robotFigure({ parts: ALL, face: i, head: true }).el, h('b', {}, name));
    b.addEventListener('click', () => { sfx('tap'); choose(name); if (field) field.value = ''; });
    return b;
  });
  function choose(name: string, aloud = true) {
    picked = name; ok.disabled = !name;
    for (const b of cards) { const on = b.dataset.name === name; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    if (aloud && name) void speak(`${name}!`);
  }
  // Readers can type one of their own
  const field = ctx.young ? null : h('input', { class: 'tw-name-field', type: 'text', maxlength: String(NAME_MAX), placeholder: 'Type a name', 'aria-label': 'Type a name for the robot', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' }) as HTMLInputElement;
  const note = h('p', { class: 'tw-name-note', 'aria-live': 'polite' });
  if (field) {
    const read = () => {
      field.value = tidyName(field.value);
      const good = nameAllowed(field.value);
      choose(good ? field.value : '', false);
      note.textContent = field.value.length < 2 || good ? '' : 'Let\'s pick a different name.';
    };
    field.addEventListener('input', read);
    field.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { read(); ok.click(); } });
  }
  main.replaceChildren(h('div', { class: 'tw-name-card' }, h('h2', {}, 'Our robot needs a name!'), h('div', { class: 'tw-names', role: 'group', 'aria-label': 'Names for the robot' }, ...cards), h('div', { class: 'row' }, field, ok), note));
  ctx.say(ctx.young ? 'Our robot needs a name! Tap a robot to hear its name. Then tap the green tick.' : 'Our robot needs a name! Pick one, or type your own.');
  cards[0].focus({ preventScroll: true });
  return true;
}

/** Finished: once round the workshop map, along the belt, and a wave at the end. */
export function robotParade(ctx: WorldCtx, area: HTMLElement, spots: [number, number][]): void {
  const name = called(ctx.child, 'The robot'), calm = isCalm();
  const bot = robotFigure({ parts: ALL, face: robotFace(robotName(ctx.child)) }), pic = bot.el;
  bot.act('roll', Infinity);
  const el = h('div', { class: 'tw-parade', 'aria-hidden': 'true' }, pic);
  area.append(el);
  const at = ([x, y]: [number, number]) => ({ left: `${x}%`, top: `${y}%` });
  const last = spots[spots.length - 1];
  Object.assign(el.style, at(last));
  const roll = el.animate?.(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ left: '-6%', top: `${spots[0][1]}%` }, ...spots.map(at)], { duration: calm ? 900 : 6500, easing: 'linear', fill: 'backwards' });
  const wave = () => {
    beeps();
    bot.act('wave', 3);
    const w = pic.animate?.([0, -9, 9, -9, 9, 0].map((d) => ({ transform: `rotate(${calm ? d / 3 : bot.el.classList.contains('drawn') ? d : 0}deg)` })), { duration: 2400 });
    const bye = () => { const f = el.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 500 }); if (f) f.onfinish = () => el.remove(); else el.remove(); };
    if (w) w.onfinish = bye; else bye();
  };
  if (roll) roll.onfinish = wave; else wave();
  ctx.say(`${name} is finished! Look at ${robotName(ctx.child) ?? 'it'} go!`);
}
