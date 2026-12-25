/** Granny Sprocket's Gadget Bench: five big cards. Tap one to make it, then to switch it on or off. */
import { sfx } from '../../core/audio';
import { fanfare } from '../../ui/celebrate';
import { hush, speak } from '../../core/speak';
import type { Profile } from '../../core/types';
import { h } from '../../ui/dom';
import { build, canBuild, GADGETS, isBuilt, switchGadget, type Gadget, type GadgetId } from './gadgets';
import { gearIcon, lockIcon, robotHead } from './hud';
import { gearsTotal, progress } from './progress';
import { openSheet } from './sheet';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const line = 'stroke="#23324A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
export const GADGET_ICONS: Record<GadgetId, string> = {
  magnet: svg(`<path d="M12 10h13v22a7 7 0 0 0 14 0V10h13v22a20 20 0 0 1-40 0z" fill="#E5484D" ${line}/><path d="M12 10h13v10H12zM39 10h13v10H39z" fill="#FFF8EC" ${line}/>`),
  brolly: svg(`<path d="M32 12v36a6 6 0 0 1-12 0" fill="none" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/><path d="M6 34a26 26 0 0 1 52 0q-6-6-13 0-6-6-13 0-6-6-13 0-7-6-13 0z" fill="#F2729B" ${line}/><path d="M19 34q0-18 13-26 13 8 13 26-6-6-13 0-6-6-13 0z" fill="#FFF8EC" ${line}/>`),
  boots: svg(`<path d="M22 6h18v22q14 2 16 14H22z" fill="#2EC4B6" ${line}/><path d="M22 42h34v6H22z" fill="#FFD84D" ${line}/><path d="M26 50l26 3-26 3 26 3" fill="none" stroke="#23324A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`),
  shield: svg(`<circle cx="32" cy="32" r="25" fill="#BFE6FF" stroke="#3BA7E8" stroke-width="4"/><path d="M16 27a18 18 0 0 1 12-12" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/><rect x="22" y="26" width="20" height="17" rx="6" fill="#3BA7E8"/><rect x="25" y="30" width="14" height="8" rx="4" fill="#23324A"/>`),
  spinner: svg(`<g fill="none" stroke-width="7" stroke-linecap="round"><path d="M32 8a24 24 0 0 1 24 24" stroke="#E5484D"/><path d="M56 34a24 24 0 0 1-22 22" stroke="#FFD84D"/><path d="M30 56A24 24 0 0 1 8 34" stroke="#7BC74D"/><path d="M8 30A24 24 0 0 1 28 8" stroke="#3BA7E8"/></g><circle cx="32" cy="32" r="10" fill="#8B5CF6" ${line}/>`),
};
const TINTS: Record<GadgetId, string> = { magnet: '#FFC2A1', brolly: '#FFF1A8', boots: '#9EE6C9', shield: '#C9A7FF', spinner: '#FFF1A8' };

export function openBench(parent: HTMLElement, p: Profile, onClose: (changed: boolean) => void): () => void {
  let changed = false;
  const s = openSheet(parent, { cls: 'bt-bench', title: 'Granny Sprocket\'s Gadget Bench', onClose: () => onClose(changed) });
  const gears = gearsTotal(p);
  s.corner.append(h('div', { class: 'pill', 'aria-label': `${gears} Golden Gears found` }, h('span', { html: gearIcon(gears > 0) }), String(gears)));
  const words = h('span', {}), bubble = h('div', { class: 'bt-says' }, h('span', { html: robotHead('#D9A066', true) }), words);
  const say = (t: string) => { words.textContent = t; hush(); void speak(t); };
  const row = h('div', { class: 'bt-gadgets' });
  s.body.append(row, bubble);

  const card = (g: Gadget) => {
    const more = g.gears - gears, built = isBuilt(p, g.id), on = built && progress(p).gadgets.on.includes(g.id), open = built || canBuild(p, g.id);
    const c = h('button', { type: 'button', class: `bt-gadget${open ? '' : ' shut'}${open && !built ? ' ready' : ''}`, 'aria-label': `${g.name}. ${built ? (on ? 'On' : 'Off') : open ? 'Ready to make' : `${more} more Golden Gears`}`, ...(built && { 'aria-pressed': String(on) }) },
      h('span', { class: 'pic', style: `background:${TINTS[g.id]}`, html: GADGET_ICONS[g.id] }),
      h('b', {}, g.name),
      built ? h('i', { class: `bt-toggle${on ? ' on' : ''}` }, h('i', {}))
        : open ? h('span', { class: 'bt-make' }, 'Make it!')
          : h('span', { class: 'bt-need' }, h('span', { html: lockIcon }), `${more} more`, h('span', { html: gearIcon(true) })));
    c.addEventListener('click', () => {
      if (!open) { sfx('land'); say(`${more} more Golden Gear${more === 1 ? '' : 's'} for the ${g.name}!`); return; }
      changed = true;
      if (!built) { build(p, g.id); fanfare('part'); say(g.says); }
      else { switchGadget(p, g.id, !on); sfx(on ? 'pop' : 'chirp'); say(`${g.name} ${on ? 'off' : 'on'}!`); }
      draw();
      (row.children[GADGETS.indexOf(g)] as HTMLElement).focus({ preventScroll: true });
    });
    return c;
  };
  const draw = () => row.replaceChildren(...GADGETS.map(card));
  draw();
  const ready = GADGETS.find((g) => canBuild(p, g.id));
  say(ready ? `Ooh, Golden Gears! Tap to make the ${ready.name}!` : GADGETS.some((g) => isBuilt(p, g.id)) ? 'Tap a gadget to switch it on or off!' : 'Find Golden Gears, and I\'ll make you gadgets!');
  return s.close;
}
