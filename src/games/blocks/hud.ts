/** Block Builder's buttons: Dig, Build (with a block picker), gems, day/night, Snap. */
import { sfx } from '../../core/audio';
import { button, h, htmlEl } from '../../ui/dom';
import { B, BLOCKS, PALETTE, type World } from './world';
import type { Challenge, ChallengeSave } from './challenges';

const S = (b: string, cls = 'icon') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="${cls}">${b}</svg>`;

export const PICK_ICON = S(`<path d="M10 22C20 8 44 8 54 22" fill="none" stroke="#94A3B8" stroke-width="9" stroke-linecap="round"/><path d="M10 22C20 8 44 8 54 22" fill="none" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round"/><rect x="28" y="14" width="8" height="44" rx="4" fill="#A86B3C" transform="rotate(8 32 36)"/>`);
export const GEM_ICON = S(`<path d="M32 6L52 24 32 58 12 24z" fill="#FF6FB5"/><path d="M32 6L42 24H22z" fill="#FFB3DA"/><path d="M12 24h40L32 58z" fill="#E0479A" opacity=".55"/>`);
export const CAMERA_ICON = S(`<rect x="6" y="18" width="52" height="36" rx="8" fill="#2F3B52"/><rect x="20" y="10" width="20" height="12" rx="4" fill="#2F3B52"/><circle cx="32" cy="36" r="12" fill="#BFE6FF" stroke="#fff" stroke-width="4"/><circle cx="48" cy="26" r="3" fill="#FFD84D"/>`);
export const SUN_ICON = S(`${Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<path d="M${32 + Math.cos(a) * 18} ${32 + Math.sin(a) * 18}L${32 + Math.cos(a) * 27} ${32 + Math.sin(a) * 27}" stroke="#F5A524" stroke-width="5" stroke-linecap="round"/>`; }).join('')}<circle cx="32" cy="32" r="13" fill="#FFD84D"/>`);
export const MOON_ICON = S(`<path d="M40 8a24 24 0 1 0 16 38A20 20 0 0 1 40 8z" fill="#F4F1FF"/><circle cx="14" cy="14" r="2" fill="#FFE680"/><circle cx="54" cy="14" r="2.5" fill="#FFE680"/>`);
export const NEW_WORLD_ICON = S(`<ellipse cx="32" cy="46" rx="26" ry="10" fill="#8FD06A"/><rect x="14" y="28" width="12" height="12" rx="3" fill="#E8443A"/><rect x="26" y="28" width="12" height="12" rx="3" fill="#FFD23F"/><rect x="20" y="16" width="12" height="12" rx="3" fill="#3B8DE8"/><path d="M48 10v14M41 17h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
export const CHALLENGE_ICON = S(`<rect x="10" y="8" width="44" height="52" rx="8" fill="#FFF8EC" stroke="#E0AA6A" stroke-width="4"/><rect x="22" y="4" width="20" height="10" rx="4" fill="#E0AA6A"/><path d="M18 26l5 5 9-10" stroke="#4CC38A" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="36" y="24" width="12" height="7" rx="3" fill="#E8443A"/><rect x="18" y="40" width="10" height="10" rx="3" fill="#D6DEE8"/><rect x="36" y="42" width="12" height="7" rx="3" fill="#3B8DE8"/>`);
const TICK = S(`<circle cx="32" cy="32" r="28" fill="#4CC38A"/><path d="M18 33l9 9 19-20" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
export const JUMP_ICON = S(`<path d="M32 10L52 34H40v18H24V34H12z" fill="#fff"/>`);

/** A picture of one kind of block. */
export function blockIcon(k: number): string {
  const c = BLOCKS[k].colour;
  if (k === B.Flower) return S(`<rect x="30" y="30" width="4" height="26" rx="2" fill="#3F9A3A"/><ellipse cx="22" cy="44" rx="8" ry="4" fill="#4FAE3E"/>${[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return `<circle cx="${32 + Math.cos(a) * 9}" cy="${22 + Math.sin(a) * 9}" r="7" fill="#F2729B"/>`; }).join('')}<circle cx="32" cy="22" r="6" fill="#FFD84D"/>`);
  const studs = [B.Red, B.Yellow, B.Blue, B.Green].includes(k as never) ? `<rect x="16" y="6" width="12" height="8" rx="3" fill="${c}" stroke="rgba(0,0,0,.18)" stroke-width="2"/><rect x="36" y="6" width="12" height="8" rx="3" fill="${c}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>` : '';
  let extra = '';
  if (k === B.Tnt) extra = `<rect x="8" y="28" width="48" height="12" fill="#FFF8EC"/><path d="M32 12v-8" stroke="#2F3B52" stroke-width="3"/><circle cx="32" cy="4" r="3" fill="#FFD84D"/>`;
  if (k === B.Lamp) extra = `<circle cx="32" cy="36" r="12" fill="#FFF6C8"/>`;
  if (k === B.Glass) extra = `<path d="M18 20l10-6M18 30l18-12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  if (k === B.Brick) extra = `<path d="M8 25h48M8 41h48M24 12v13M40 25v16M24 41v13" stroke="#B4472F" stroke-width="3"/>`;
  if (k === B.Plank) extra = `<path d="M8 25h48M8 41h48" stroke="#B9824A" stroke-width="3"/>`;
  return S(`${studs}<rect x="8" y="12" width="48" height="44" rx="9" fill="${c}"${k === B.Glass ? ' opacity=".7"' : ''}/><rect x="12" y="15" width="40" height="8" rx="4" fill="#fff" opacity=".25"/>${extra}`);
}

export type Tool = 'dig' | 'build';

export interface BlocksHud {
  setTool(t: Tool): void;
  setBlock(k: number): void;
  setGems(n: number): void;
  setNight(night: boolean): void;
  openPicker(): void;
  pickerOpen(): boolean;
  openChallenges(list: Challenge[], w: World, save: ChallengeSave, onClose: () => void): void;
  challengeDone(c: Challenge, done: number, of: number): void;
  setChallengeCount(n: number): void;
  dispose(): void;
}

export function createBlocksHud(root: HTMLElement, o: {
  onHome(): void; onTool(t: Tool): void; onBlock(k: number): void; onSnap(): void; onNewWorld(): void; onChallenges(): void;
}): BlocksHud {
  const home = button({ icon: 'home', aria: 'Back to town', colour: 'white', round: true, onClick: o.onHome });
  const gemText = h('span', {}, '0');
  const gems = h('div', { class: 'pill', 'aria-label': 'gems found' }, htmlEl(GEM_ICON), gemText);
  const sky = h('div', { class: 'pill blocks-sky', 'aria-hidden': 'true', html: SUN_ICON });

  const digBtn = h('button', { class: 'blocks-tool', type: 'button', 'aria-label': 'Dig', 'aria-pressed': 'true', html: PICK_ICON });
  const buildBtn = h('button', { class: 'blocks-tool', type: 'button', 'aria-label': 'Build', 'aria-pressed': 'false' });
  const moreBtn = h('button', { class: 'blocks-tool more', type: 'button', 'aria-label': 'Choose a block', 'aria-haspopup': 'true' }, h('span', { class: 'grid4' }, ...[B.Red, B.Yellow, B.Blue, B.Green].map((k) => htmlEl(blockIcon(k)))));
  const tools = h('div', { class: 'blocks-tools', role: 'toolbar', 'aria-label': 'Tools' }, digBtn, buildBtn, moreBtn);
  digBtn.addEventListener('click', () => { sfx('tap'); o.onTool('dig'); });
  buildBtn.addEventListener('click', () => { sfx('tap'); o.onTool('build'); });
  moreBtn.addEventListener('click', () => { sfx('tap'); openPicker(); });

  const newWorld = h('button', { class: 'btn white round', type: 'button', 'aria-label': 'New world', html: NEW_WORLD_ICON });
  newWorld.addEventListener('click', () => { sfx('tap'); o.onNewWorld(); });
  const snap = h('button', { class: 'btn green blocks-snap', type: 'button', 'aria-label': 'Snap your build and show the town', html: CAMERA_ICON });
  snap.addEventListener('click', () => { sfx('tap'); o.onSnap(); });

  const chalText = h('span', { class: 'n' }, '');
  const chal = h('button', { class: 'btn white round blocks-chal', type: 'button', 'aria-label': 'Build challenges' }, htmlEl(CHALLENGE_ICON), chalText);
  chal.addEventListener('click', () => { sfx('tap'); o.onChallenges(); });
  const bar = h('div', { class: 'topbar blocks-bar' }, home, gems, sky, h('div', { class: 'spacer' }), tools, h('div', { class: 'spacer' }), chal, newWorld, snap);
  root.append(bar);

  let picker: HTMLElement | null = null;
  let block: number = PALETTE[0];
  function openPicker() {
    if (picker) { picker.remove(); picker = null; return; }
    const grid = h('div', { class: 'blocks-picker', role: 'dialog', 'aria-label': 'Choose a block' });
    for (const k of PALETTE) {
      const t = h('button', { class: `blocks-pick${k === block ? ' on' : ''}`, type: 'button', 'aria-label': BLOCKS[k].name, html: blockIcon(k) });
      t.addEventListener('click', () => { sfx('pop'); o.onBlock(k); picker?.remove(); picker = null; });
      grid.append(t);
    }
    picker = grid;
    root.append(grid);
    (grid.querySelector('.on') as HTMLElement | null)?.focus();
  }

  return {
    setTool(t) {
      digBtn.classList.toggle('on', t === 'dig'); buildBtn.classList.toggle('on', t === 'build');
      digBtn.setAttribute('aria-pressed', String(t === 'dig')); buildBtn.setAttribute('aria-pressed', String(t === 'build'));
    },
    setBlock(k) { block = k; buildBtn.innerHTML = blockIcon(k); buildBtn.setAttribute('aria-label', `Build with ${BLOCKS[k].name}`); },
    setGems(n) { gemText.textContent = String(n); },
    setNight(n) { sky.innerHTML = n ? MOON_ICON : SUN_ICON; sky.classList.toggle('night', n); },
    openPicker,
    pickerOpen: () => !!picker,
    openChallenges(list, w, save, onClose) {
      const card = h('div', { class: 'card blocks-chal-card', role: 'dialog', 'aria-label': 'Build challenges' });
      const panel = h('div', { class: 'panel' }, card);
      const have = new Set(save.challenges ?? []);
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
      const close = () => { panel.remove(); window.removeEventListener('keydown', onKey, true); onClose(); };
      window.addEventListener('keydown', onKey, true);
      const grid = h('div', { class: 'blocks-chal-grid' });
      for (const c of list) {
        const got = have.has(c.id);
        // A picture tile; the words are read out by the screen reader and shown small
        grid.append(h('div', { class: `blocks-chal-tile${got ? ' got' : ''}`, role: 'img', 'aria-label': `${c.text}${got ? ': done' : ''}` },
          h('span', { class: 'pic', html: c.icon }), h('span', { class: 'txt' }, c.text), got ? h('span', { class: 'tick', html: TICK }) : null));
      }
      void w;
      const back = button({ icon: 'play', label: 'Build', aria: 'Back to building', colour: 'green', big: true, onClick: close });
      card.append(h('h2', {}, `Build challenges: ${have.size} of ${list.length}`), grid, h('div', { class: 'row' }, back));
      root.append(panel);
      back.focus();
    },
    setChallengeCount(n) { chalText.textContent = n ? String(n) : ''; },
    challengeDone(c, done, of) {
      chalText.textContent = `${done}`;
      const pop = h('div', { class: 'blocks-chal-pop', role: 'status' }, h('span', { class: 'pic', html: c.icon }), h('b', {}, 'Challenge done!'), h('span', {}, `${done} of ${of}`));
      pop.addEventListener('click', () => pop.remove());
      root.append(pop);
      sfx('cheer');
      setTimeout(() => pop.remove(), 3200);
    },
    dispose() { bar.remove(); picker?.remove(); },
  };
}
