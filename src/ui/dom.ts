/** Tiny DOM helpers so screens stay readable without a framework. */
import { sfx } from '../core/audio';
import { bits } from '../core/calm';
import { icons, type IconName } from './icons';

type Attrs = Record<string, string | number | boolean | undefined | ((e: any) => void)>;
type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'class') el.className = String(v);
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

export function iconEl(name: IconName): HTMLElement {
  const span = document.createElement('span');
  span.innerHTML = icons[name];
  return span.firstElementChild as HTMLElement;
}

export function htmlEl(markup: string): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as HTMLElement;
}

export interface ButtonOpts {
  icon?: IconName;
  label?: string;
  /** Spoken-style name for screen readers when the button is icon-only. */
  aria?: string;
  colour?: 'blue' | 'green' | 'orange' | 'pink' | 'grey' | 'red' | 'white';
  big?: boolean;
  round?: boolean;
  onClick?: () => void;
}

export function button(o: ButtonOpts): HTMLButtonElement {
  const cls = ['btn', o.colour ?? 'blue', o.big && 'big', o.round && 'round'].filter(Boolean).join(' ');
  return h('button', {
    class: cls,
    type: 'button',
    'aria-label': o.aria ?? o.label,
    onClick: () => { sfx('tap'); o.onClick?.(); },
  }, o.icon ? iconEl(o.icon) : null, o.label ?? null);
}

export function toast(parent: HTMLElement, text: string, icon?: IconName, ms = 1800): void {
  const t = h('div', { class: 'toast', role: 'status' }, icon ? iconEl(icon) : null, text);
  parent.append(t);
  setTimeout(() => t.remove(), ms);
}

export function confetti(parent: HTMLElement, count = 80): void {
  const box = h('div', { class: 'confetti' });
  const colours = ['#F2729B', '#FFD84D', '#3BA7E8', '#7BC74D', '#C9A7FF', '#F5A524'];
  for (let i = 0; i < bits(count); i++) {
    const piece = h('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colours[i % colours.length];
    piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 200}px`);
    piece.style.setProperty('--r', `${Math.random() * 900 - 450}deg`);
    piece.style.animationDuration = `${1.6 + Math.random() * 1.6}s`;
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    box.append(piece);
  }
  parent.append(box);
  setTimeout(() => box.remove(), 4000);
}

/** A button that only fires after being held for `ms` (grown-ups lock). */
export function holdButton(o: ButtonOpts & { ms?: number; onHold: () => void }): HTMLButtonElement {
  const b = button({ ...o, onClick: undefined });
  b.classList.add('hold');
  b.prepend(h('span', { class: 'fill' }));
  const ms = o.ms ?? 3000;
  let timer = 0;
  const start = (e: Event) => {
    e.preventDefault();
    b.classList.add('holding');
    timer = window.setTimeout(() => { b.classList.remove('holding'); o.onHold(); }, ms);
  };
  const cancel = () => { b.classList.remove('holding'); clearTimeout(timer); };
  b.addEventListener('pointerdown', start);
  b.addEventListener('pointerup', cancel);
  b.addEventListener('pointerleave', cancel);
  b.addEventListener('pointercancel', cancel);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}
