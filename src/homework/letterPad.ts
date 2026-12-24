/** The big letter pad: the Word Workshop's dictation and Word Detectives' secret notes both type on it. */
import { h, iconEl } from '../ui/dom';

/** The letter keys, with rub out and check. `key` gets a letter, "del" or "ok". */
export function letterKeys(key: (k: string) => void): HTMLElement {
  const pad = h('div', { class: 'hw-letters ww-keys' });
  for (const row of ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']) {
    const rr = h('div', { class: 'hw-letter-row' });
    for (const ch of row) { const b = h('button', { class: 'hw-letter', type: 'button' }, ch); b.addEventListener('click', () => key(ch)); rr.append(b); }
    pad.append(rr);
  }
  const del = h('button', { class: 'hw-letter wide del', type: 'button', 'aria-label': 'Rub out' }, iconEl('back'));
  del.addEventListener('click', () => key('del'));
  const ok = h('button', { class: 'hw-letter wide ok', type: 'button', 'aria-label': 'Check' }, iconEl('tick'));
  ok.addEventListener('click', () => key('ok'));
  pad.lastElementChild!.append(del, ok);
  return pad;
}

/** The same from a real keyboard. */
export function typed(e: KeyboardEvent, key: (k: string) => void): void {
  if (e.target instanceof HTMLInputElement) return;
  if (/^[a-zA-Z]$/.test(e.key)) { key(e.key.toLowerCase()); e.preventDefault(); }
  else if (e.key === 'Backspace') { key('del'); e.preventDefault(); }
  else if (e.key === 'Enter' && !(document.activeElement instanceof HTMLButtonElement && !document.activeElement.classList.contains('hw-letter'))) { key('ok'); e.preventDefault(); }
}
