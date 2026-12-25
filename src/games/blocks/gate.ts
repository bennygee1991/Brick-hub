/**
 * The Quarry gate, which opens first: three world crates on a shelf, Digby's blueprint board and the challenges.
 * A world is only ever cleared on purpose: hold its crate until the ring fills, then say yes twice.
 */
import { sfx } from '../../core/audio';
import { speak } from '../../core/speak';
import type { SceneTimers } from '../../core/timers';
import { button, h, htmlEl } from '../../ui/dom';
import { blueprint, BLUEPRINTS, type Blueprint, BOARD_NAMES, boardOpen, onBoard, type Stars, starsOn, TO_OPEN } from './blueprints';
import { CHALLENGES } from './challenges';
import { BOARD_ICON, blueprintPic, CHALLENGE_ICON, DIGBY, GEM_ICON, LOCK_ICON, PLUS_ICON, worldPic } from './icons';
import { type BlocksSave, openSlot } from './save';

export const HOLD = 1.5, AGAIN = 3;
const STAR = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z"/></svg>';
export const starRow = (n: number) => `<span class="stars">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;

export interface GateActions {
  onWorld(slot: 0 | 1 | 2): void;
  /** Puts a new world in a place on the shelf. */
  onNew(slot: 0 | 1 | 2): void;
  onBlueprint(b: Blueprint): void;
  onChallenges(): void;
  onHome(): void;
}

export function openGate(root: HTMLElement, save: BlocksSave, timers: SceneTimers, o: GateActions, startAt: 'worlds' | 'board' = 'worlds'): { close(): void } {
  const el = h('div', { class: 'blocks-gate', role: 'dialog', 'aria-label': 'The Quarry gate' });
  root.append(el);
  const close = () => el.remove();
  const total = BLUEPRINTS.reduce((n, b) => n + (save.blueprints[b.id] ?? 0), 0);

  function top(title: string, back?: () => void) {
    return h('div', { class: 'gate-top' }, button(back ? { icon: 'back', aria: 'Back', colour: 'white', round: true, onClick: back } : { icon: 'pause', aria: 'Pause', colour: 'white', round: true, onClick: o.onHome }),
      h('h2', {}, title), h('div', { class: 'pill blocks-gems', 'aria-label': 'gems' }, htmlEl(GEM_ICON), h('span', {}, String(save.gems))));
  }

  function worlds() {
    const shelf = h('div', { class: 'gate-shelf' });
    save.worlds.forEach((w, i) => {
      const slot = i as 0 | 1 | 2, world = openSlot(w);
      const b = h('button', { class: `gate-crate${world ? '' : ' empty'}${world && slot === save.slot ? ' now' : ''}`, type: 'button', 'data-slot': String(i), 'aria-label': world ? `World ${i + 1}. Hold to make a new world here` : `World ${i + 1}: a new world` });
      b.append(world ? worldPic(world) : htmlEl(PLUS_ICON), h('b', {}, String(i + 1)), h('i', { class: 'ring' }));
      if (!world) { b.addEventListener('click', () => { sfx('sparkle'); o.onNew(slot); }); shelf.append(b); return; }
      let stop: (() => void) | null = null, held = false;
      const end = () => { stop?.(); stop = null; b.classList.remove('holding'); };
      b.addEventListener('pointerdown', () => { held = false; end(); b.classList.add('holding'); stop = timers.after(HOLD, () => { held = true; end(); clear(slot); }); });
      for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, end);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.addEventListener('keydown', (e) => { if (e.key === 'Delete') { e.preventDefault(); clear(slot); } });
      b.addEventListener('click', () => { if (held) { held = false; return; } sfx('go'); o.onWorld(slot); });
      shelf.append(b);
    });
    const big = (cls: string, icon: string, label: string, sub: string, f: () => void) => { const b = h('button', { class: `gate-big ${cls}`, type: 'button', 'aria-label': `${label}: ${sub}` }, htmlEl(icon), h('span', {}, h('b', {}, label), h('small', {}, sub))); b.addEventListener('click', () => { sfx('tap'); f(); }); return b; };
    el.replaceChildren(top('My Worlds'), h('div', { class: 'gate-main' },
      h('div', { class: 'gate-digby', html: DIGBY }),
      h('div', { class: 'gate-right' }, shelf, h('div', { class: 'gate-row' },
        big('blue', BOARD_ICON, "Digby's board", `${total} of ${BLUEPRINTS.length * 3} stars`, () => board()),
        big('cream', CHALLENGE_ICON, 'Challenges', `${save.challenges.length} of ${CHALLENGES.length}`, o.onChallenges)))));
    el.querySelector<HTMLElement>('.gate-crate.now')?.focus();
  }

  /** Are you sure? The safe answer is on the left and ready to press; the other needs two taps. */
  function clear(slot: 0 | 1 | 2) {
    sfx('tap');
    void speak('Make a new world here?');
    const card = h('div', { class: 'card gate-sure', role: 'dialog', 'aria-label': 'Make a new world here?' });
    const panel = h('div', { class: 'panel' }, card);
    let armed = false, stop = () => {};
    const shut = () => { stop(); panel.remove(); el.querySelector<HTMLElement>(`[data-slot="${slot}"]`)?.focus(); };
    const no = button({ icon: 'cross', label: 'No, keep it', colour: 'green', big: true, onClick: shut });
    const yes = button({ icon: 'plus', label: 'Yes', colour: 'orange', big: true, onClick: () => {
      if (armed) { panel.remove(); sfx('sparkle'); o.onNew(slot); return; }
      armed = true; yes.classList.add('armed'); yes.lastChild!.textContent = 'Tap again'; void speak('Tap again to make a new world.');
      stop = timers.after(AGAIN, () => { armed = false; yes.classList.remove('armed'); yes.lastChild!.textContent = 'Yes'; });
    } });
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } });
    card.append(h('h2', {}, 'Make a new world here?'), worldPic(openSlot(save.worlds[slot])!), h('p', {}, 'You keep your gems, stars and snaps.'), h('div', { class: 'row' }, no, yes));
    el.append(panel); no.focus();
  }

  function board(n?: number) {
    const s: Stars = save.blueprints;
    const open = [1, 2, 3, 4, 5].filter((i) => boardOpen(i, s));
    n ??= open.find((i) => onBoard(i).some((b) => !s[b.id])) ?? open[open.length - 1];
    const tabs = h('div', { class: 'gate-tabs', role: 'tablist' });
    for (let i = 1; i <= 5; i++) {
      const ok = open.includes(i), t = h('button', { class: `gate-tab${i === n ? ' on' : ''}${ok ? '' : ' shut'}`, type: 'button', role: 'tab', 'aria-selected': String(i === n), 'aria-label': `${BOARD_NAMES[i - 1]}${ok ? '' : ': opens after four stars'}` }, ok ? h('b', {}, String(i)) : htmlEl(LOCK_ICON), h('span', { html: STAR }), h('small', {}, ok ? `${starsOn(i, s)}` : `${starsOn(i - 1, s)}/${TO_OPEN}`));
      t.addEventListener('click', () => { sfx('tap'); if (ok) { void speak(BOARD_NAMES[i - 1]); board(i); } else { sfx('oops'); void speak(`Win ${TO_OPEN} stars on the board before this one, and it opens.`); } });
      tabs.append(t);
    }
    const grid = h('div', { class: 'gate-cards' });
    for (const b of onBoard(n)) {
      const c = h('button', { class: 'gate-card', type: 'button', 'data-bp': b.id, 'aria-label': `${b.name}, ${s[b.id] ?? 0} of 3 stars`, html: `${blueprintPic(b)}<b>${b.name}</b>${starRow(s[b.id] ?? 0)}` });
      c.addEventListener('click', () => { sfx('go'); void speak(b.name); o.onBlueprint(b); });
      grid.append(c);
    }
    el.replaceChildren(top(BOARD_NAMES[n - 1], () => { sfx('tap'); worlds(); }), tabs, grid);
    grid.querySelector<HTMLElement>('button')?.focus();
  }

  if (startAt === 'board') board(); else worlds();
  return { close };
}
export { blueprint };
