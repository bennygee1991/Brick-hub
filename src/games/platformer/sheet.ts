/** A full screen that opens from a stall on the island: a coloured page with a back button, a title, and what's in it. */
import { sfx } from '../../core/audio';
import { hush } from '../../core/speak';
import { button, h } from '../../ui/dom';

export interface Sheet { root: HTMLElement; body: HTMLElement; /** Along the top, on the right. */ corner: HTMLElement; close(): void }

export function openSheet(parent: HTMLElement, o: { cls: string; title: string; onClose?: () => void }): Sheet {
  const corner = h('div', { class: 'bt-corner' }), body = h('div', { class: 'bt-body' });
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    window.removeEventListener('keydown', onKey, true);
    root.remove(); hush();
    o.onClose?.();
  };
  const back = button({ icon: 'back', aria: 'Back', colour: 'blue', round: true, onClick: () => { sfx('pop'); close(); } });
  const root = h('div', { class: `panel bt-sheet ${o.cls}`, role: 'dialog', 'aria-label': o.title }, h('div', { class: 'bt-top' }, back, h('h2', {}, o.title), corner), body);
  // The game behind doesn't hear the keys
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Escape') { e.preventDefault(); close(); }
    if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space') e.stopPropagation();
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(root);
  back.focus({ preventScroll: true });
  return { root, body, corner, close };
}
