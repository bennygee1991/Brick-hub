/**
 * Block Builder's buttons. Along the top, out of the way: pause, the job being done, gems and the sky. Along the
 * bottom, by the thumbs: the tool belt (Dig, the blocks used last, More, Undo) and Snap above the jump button.
 */
import { sfx } from '../../core/audio';
import { button, h, htmlEl } from '../../ui/dom';
import type { Challenge, ChallengeSave } from './challenges';
import { type Blueprint } from './blueprints';
import { blockIcon, blueprintPic, CAMERA_ICON, GEM_ICON, MAGIC_ICON, MOON_ICON, MORE_ICON, PICK_ICON, SHOW_ICON, SUN_ICON, TICK, UNDO_ICON } from './icons';
import { B, BLOCKS, PALETTE } from './world';

export { JUMP_ICON } from './icons';
export type Tool = 'dig' | 'build';
/** How many of the last blocks the belt shows (three on a phone: the rest are hidden by the page). */
export const ON_BELT = 5;

/** The belt after picking `k`: the latest first, and never twice. */
export function onBelt(recent: number[] | undefined, k?: number): number[] {
  const have = (recent ?? []).filter((x) => PALETTE.includes(x as B));
  // A block that is on the belt already stays where it is, so nothing jumps about under a thumb
  const list = k === undefined || have.slice(0, ON_BELT).includes(k) ? have : [k, ...have.filter((x) => x !== k)];
  return [...list, ...PALETTE.filter((x) => !list.includes(x))].slice(0, ON_BELT);
}

export interface BlocksHud {
  setTool(t: Tool): void;
  setBlock(k: number, recent: number[]): void;
  setGems(n: number): void;
  setNight(night: boolean): void;
  setUndo(can: boolean): void;
  openPicker(): void;
  pickerOpen(): boolean;
  /** The blueprint being built, or null. `auto`: the right block goes in by itself. */
  setJob(j: { b: Blueprint; auto: boolean; show: boolean } | null): void;
  /** 0 to 1, what it says, and whether it may be called finished. */
  setProgress(k: number, words: string, ready: boolean): void;
  /** Digby's idea when the child is stuck at a wall: a ladder button. */
  offer(on: boolean): void;
  openChallenges(list: Challenge[], save: ChallengeSave, onClose: () => void): void;
  challengeDone(c: Challenge, done: number, of: number): void;
  dispose(): void;
}

export interface HudActions {
  onHome(): void; onTool(t: Tool): void; onBlock(k: number): void; onSnap(): void; onUndo(): void; onSky(): void;
  onShowMe(): void; onFinished(): void; onLadder(): void;
}

export function createBlocksHud(root: HTMLElement, o: HudActions): BlocksHud {
  const tap = (f: () => void) => () => { sfx('tap'); f(); };
  const tool = (cls: string, label: string, html: string, f: () => void) => { const b = h('button', { class: `blocks-tool ${cls}`, type: 'button', 'aria-label': label, html }); b.addEventListener('click', tap(f)); return b; };

  // ---- along the top
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'white', round: true, onClick: o.onHome });
  const gemText = h('span', {}, '0');
  const gems = h('div', { class: 'pill blocks-gems', 'aria-label': 'gems' }, htmlEl(GEM_ICON), gemText);
  const sky = h('button', { class: 'pill blocks-sky', type: 'button', 'aria-label': 'Make it night', html: SUN_ICON });
  sky.addEventListener('click', tap(o.onSky));
  const goal = h('div', { class: 'blocks-goal' });
  goal.hidden = true;
  const bar = h('div', { class: 'topbar blocks-bar' }, home, h('div', { class: 'spacer' }), sky, gems);

  // ---- along the bottom
  const dig = tool('dig', 'Dig', PICK_ICON, () => o.onTool('dig'));
  const magic = tool('magic', 'Build the glowing blocks', MAGIC_ICON, () => o.onTool('build'));
  const recent = h('div', { class: 'blocks-recent' });
  const more = tool('more', 'More blocks', MORE_ICON, () => openPicker());
  more.setAttribute('aria-haspopup', 'true');
  const undo = tool('undo', 'Undo', UNDO_ICON, () => { if (!undo.classList.contains('none')) o.onUndo(); else { undo.classList.remove('no'); void undo.offsetWidth; undo.classList.add('no'); } });
  const belt = h('div', { class: 'blocks-belt', role: 'toolbar', 'aria-label': 'Tools' }, dig, magic, recent, more, undo);
  const snap = h('button', { class: 'btn green round blocks-snap', type: 'button', 'aria-label': 'Snap your build and show the town', html: CAMERA_ICON });
  snap.addEventListener('click', tap(o.onSnap));
  const ladder = h('button', { class: 'blocks-offer', type: 'button', 'aria-label': 'Build a ladder', html: blockIcon(B.Ladder) });
  ladder.addEventListener('click', tap(o.onLadder)); ladder.hidden = true;
  root.append(bar, goal, belt, snap, ladder);

  let picker: HTMLElement | null = null, block: number = PALETTE[0], now: Tool = 'dig', auto = false, ring: SVGCircleElement | null = null;
  const closePicker = () => { picker?.remove(); picker = null; more.setAttribute('aria-expanded', 'false'); };
  function openPicker() {
    if (picker) { closePicker(); return; }
    const grid = h('div', { class: 'grid' }), sheet = h('div', { class: 'blocks-picker', role: 'dialog', 'aria-label': 'Choose a block' }, grid);
    for (const k of PALETTE) {
      const t = h('button', { class: `blocks-pick${k === block ? ' on' : ''}`, type: 'button', 'aria-label': BLOCKS[k].name, html: blockIcon(k) });
      t.addEventListener('click', () => { sfx('pop'); closePicker(); o.onBlock(k); });
      grid.append(t);
    }
    sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePicker(); more.focus(); } });
    picker = sheet; more.setAttribute('aria-expanded', 'true');
    root.append(sheet);
    (sheet.querySelector('.on') as HTMLElement | null)?.focus();
  }
  const light = () => {
    const set = (b: Element, on: boolean) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
    set(dig, now === 'dig'); set(magic, now === 'build');
    for (const b of recent.children) set(b, now === 'build' && !auto && Number((b as HTMLElement).dataset.k) === block);
  };

  return {
    setTool(t) { now = t; light(); },
    setBlock(k, list) {
      block = k;
      const ks = onBelt(list);
      if ([...recent.children].map((b) => (b as HTMLElement).dataset.k).join() !== ks.join()) recent.replaceChildren(...ks.map((x) => { const b = tool('block', `Build with ${BLOCKS[x].name}`, blockIcon(x), () => o.onBlock(x)); b.dataset.k = String(x); return b; }));
      light();
    },
    setGems(n) { gemText.textContent = String(n); },
    setNight(n) { sky.innerHTML = n ? MOON_ICON : SUN_ICON; sky.classList.toggle('night', n); sky.setAttribute('aria-label', n ? 'Make it day' : 'Make it night'); },
    setUndo(can) { undo.classList.toggle('none', !can); undo.setAttribute('aria-disabled', String(!can)); },
    openPicker,
    pickerOpen: () => !!picker,
    setJob(j) {
      auto = !!j?.auto; belt.classList.toggle('auto', auto); light();
      goal.hidden = !j; goal.replaceChildren(); ring = null;
      if (!j) return;
      const pic = h('button', { class: 'pic', type: 'button', 'aria-label': `${j.b.name}: see it bigger`, html: blueprintPic(j.b) });
      pic.addEventListener('click', tap(() => {
        const big = h('div', { class: 'panel blocks-big', role: 'dialog', 'aria-label': j.b.name }, h('div', { class: 'card', html: blueprintPic(j.b) }));
        big.addEventListener('click', () => { big.remove(); pic.focus(); });
        root.append(big);
      }));
      const wheel = h('div', { class: 'wheel', role: 'status' }, htmlEl(`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="t"/><circle cx="32" cy="32" r="26" class="p" pathLength="100" stroke-dasharray="0 100"/></svg>`), h('b', {}, ''));
      ring = wheel.querySelector('.p');
      goal.append(h('div', { class: 'card' }, pic, wheel));
      const side = h('div', { class: 'side' });
      if (j.show) { const b = h('button', { class: 'btn white blocks-show', type: 'button', 'aria-label': 'Show me where the blocks go', html: SHOW_ICON }); b.addEventListener('click', tap(o.onShowMe)); side.append(b); }
      const fin = h('button', { class: 'btn green blocks-fin', type: 'button', 'aria-label': 'Finished', html: TICK }); fin.addEventListener('click', tap(o.onFinished)); fin.hidden = true;
      side.append(fin); goal.append(side);
    },
    setProgress(k, words, ready) {
      ring?.setAttribute('stroke-dasharray', `${Math.round(k * 100)} 100`);
      const t = goal.querySelector('.wheel b'); if (t) t.textContent = words;
      const fin = goal.querySelector<HTMLElement>('.blocks-fin'); if (fin) fin.hidden = !ready;
    },
    offer(on) { ladder.hidden = !on; },
    openChallenges(list, save, onClose) {
      const card = h('div', { class: 'card blocks-chal-card', role: 'dialog', 'aria-label': 'Build challenges' });
      const panel = h('div', { class: 'panel' }, card);
      const have = new Set(save.challenges ?? []);
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
      const close = () => { panel.remove(); window.removeEventListener('keydown', onKey, true); onClose(); };
      window.addEventListener('keydown', onKey, true);
      const grid = h('div', { class: 'blocks-chal-grid' });
      for (const c of list) {
        const got = have.has(c.id);
        const tile = h('button', { class: `blocks-chal-tile${got ? ' got' : ''}`, type: 'button', 'aria-label': `${c.text}${got ? ': done' : ''}` },
          h('span', { class: 'pic', html: c.icon }), h('span', { class: 'txt' }, c.text), got ? h('span', { class: 'tick', html: TICK }) : null);
        tile.addEventListener('click', tap(() => void import('../../core/speak').then((m) => m.speak(c.text))));
        grid.append(tile);
      }
      const back = button({ icon: 'back', label: 'Back', colour: 'blue', big: true, onClick: close });
      card.append(h('h2', {}, `Build challenges: ${have.size} of ${list.length}`), grid, h('div', { class: 'row' }, back));
      root.append(panel);
      back.focus();
    },
    challengeDone(c, done, of) {
      root.querySelector('.blocks-chal-pop')?.remove();
      const pop = h('div', { class: 'blocks-chal-pop', role: 'status' }, h('span', { class: 'pic', html: c.icon }), h('b', {}, 'Challenge done!'), h('span', {}, `${done} of ${of}`));
      pop.addEventListener('click', () => pop.remove());
      root.append(pop);
      sfx('cheer');
      setTimeout(() => pop.remove(), 3200);
    },
    dispose() { [bar, goal, belt, snap, ladder, picker].forEach((x) => x?.remove()); },
  };
}
