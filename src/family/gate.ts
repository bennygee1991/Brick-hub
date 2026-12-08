/**
 * The grown-ups lock used by all three pages: hold a button for 3 seconds,
 * then type the 4-digit PIN if one is set.
 */
import { button, h, holdButton, iconEl } from '../ui/dom';
import { fam, pinMatches } from './family';

export function grownupsGate(parent: HTMLElement, onOpen: () => void, onCancel: () => void = () => {}): void {
  const card = h('div', { class: 'card', style: 'text-align:center' },
    h('h2', {}, 'Grown-ups'),
    h('p', { style: 'font-size:20px;margin:0 0 18px' }, 'Hold the button for 3 seconds'));
  const panel = h('div', { class: 'panel grownups-area' }, card);
  const close = button({ icon: 'cross', aria: 'Close', colour: 'grey', round: true, onClick: () => { panel.remove(); onCancel(); } });
  const hold = holdButton({ icon: 'grownups', label: 'Hold me', colour: 'orange', big: true, onHold: () => {
    if (!fam().family.pin) { panel.remove(); onOpen(); return; }
    askPin(card, () => { panel.remove(); onOpen(); }, () => { panel.remove(); onCancel(); });
  } });
  card.append(h('div', { class: 'row' }, close, hold));
  parent.append(panel);
}

/** A number pad for the PIN. `title` lets the same pad set a new PIN. */
export function askPin(card: HTMLElement, onOk: (pin: string) => void, onCancel: () => void, title = 'Grown-ups PIN', check = true): void {
  let typed = '';
  const dots = h('div', { class: 'pin-dots', 'aria-live': 'polite' });
  const draw = () => dots.replaceChildren(...[0, 1, 2, 3].map((i) => h('i', { class: i < typed.length ? 'on' : '' })));
  const msg = h('p', { class: 'pin-msg' }, ' ');
  const grid = h('div', { class: 'hw-pad pin-pad' });
  const press = (k: string) => {
    if (k === 'del') typed = typed.slice(0, -1);
    else if (typed.length < 4) typed += k;
    draw();
    if (typed.length === 4) {
      if (!check || pinMatches(typed)) { cleanup(); onOk(typed); return; }
      msg.textContent = 'Not quite. Try again.';
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      typed = ''; setTimeout(draw, 250);
    }
  };
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'x']) {
    if (k === 'x') { grid.append(button({ icon: 'cross', aria: 'Cancel', colour: 'grey', onClick: () => { cleanup(); onCancel(); } })); continue; }
    const b = h('button', { class: 'hw-key', type: 'button', 'aria-label': k === 'del' ? 'Rub out' : k }, k === 'del' ? iconEl('back') : k);
    b.addEventListener('click', () => press(k));
    grid.append(b);
  }
  const onKey = (e: KeyboardEvent) => {
    if (/^\d$/.test(e.key)) { press(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
    else if (e.key === 'Escape') { cleanup(); onCancel(); }
  };
  const cleanup = () => window.removeEventListener('keydown', onKey);
  window.addEventListener('keydown', onKey);
  draw();
  card.replaceChildren(h('h2', {}, title), dots, msg, grid);
}
