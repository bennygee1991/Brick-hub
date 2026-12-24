/** What the hub, the Train Yard and Paint and Fix share: colours, round buttons, the Copper tin and counting out coins. */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import type { SceneTimers } from '../../../core/timers';
import { speak } from '../../../homework/speech';
import type { CjProgress } from '../core/progress';
import type { Bank } from '../economy/bank';
import { COIN } from './jobs';

export interface PlaceOptions {
  child: 'ezra' | 'ebony';
  /** The child's own name, for their plate. */
  name: string;
  progress: CjProgress;
  bank: Bank;
  save(): void;
  timers: SceneTimers;
  reduced: boolean;
  onBack(): void;
  onPause(): void;
}
export interface Place { close(): void }

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
/** A button with a picture. `label` is what a screen reader says. */
export function btn(cls: string, html: string, label: string, onTap: () => void): HTMLButtonElement {
  const b = el('button', cls, html);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.onclick = onTap;
  return b;
}
export const svg = (vb: string, body: string) => `<svg viewBox="${vb}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export const PIC = {
  pause: svg('0 0 48 48', `<rect x="12" y="9" width="9" height="30" rx="4" fill="${PAL.ink}"/><rect x="27" y="9" width="9" height="30" rx="4" fill="${PAL.ink}"/>`),
  back: svg('0 0 48 48', `<path d="M30 9L15 24l15 15" stroke="${PAL.white}" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  go: svg('0 0 48 48', `<path d="M14 7l28 17-28 17z" fill="${PAL.white}"/>`),
  puff: (on: string) => svg('0 0 48 36', `<path d="M13 32a10 10 0 0 1-2-19.800A12 12 0 0 1 34 9a9.500 9.500 0 0 1 3 23z" fill="${on}"/>`),
  weight: svg('0 0 48 48', `<path d="M17 15a7 7 0 1 1 14 0" stroke="${PAL.slate}" stroke-width="5" fill="none"/><path d="M11 17h26l5 25H6z" fill="${PAL.slate}"/>`),
  tick: svg('0 0 48 48', `<path d="M10 25l10 10 19-22" stroke="${PAL.white}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  close: svg('0 0 48 48', `<path d="M13 13l22 22M35 13L13 35" stroke="${PAL.white}" stroke-width="7" stroke-linecap="round"/>`),
  turnL: svg('0 0 48 48', `<path d="M14 15a14 14 0 1 1-3 14" stroke="${PAL.ink}" stroke-width="5.500" fill="none" stroke-linecap="round"/><path d="M8 7l3 13 12-5z" fill="${PAL.ink}"/>`),
  turnR: svg('0 0 48 48', `<path d="M34 15a14 14 0 1 0 3 14" stroke="${PAL.ink}" stroke-width="5.500" fill="none" stroke-linecap="round"/><path d="M40 7l-3 13-12-5z" fill="${PAL.ink}"/>`),
  star: svg('0 0 48 48', `<path d="M24 4l6 13 14 1.500-10.500 9.500 3 14L24 35l-12.500 7 3-14L4 18.500 18 17z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="2.500" stroke-linejoin="round"/>`),
  padlock: svg('0 0 48 48', `<path d="M15 22v-6a9 9 0 0 1 18 0v6" stroke="${PAL.silver}" stroke-width="5" fill="none"/><rect x="9" y="21" width="30" height="22" rx="6" fill="${PAL.yellow}"/><circle cx="24" cy="30" r="4" fill="${PAL.ink}"/><path d="M24 30v7" stroke="${PAL.ink}" stroke-width="3.500" stroke-linecap="round"/>`),
};

export const KIT_CSS = `
.cjk{position:absolute;inset:0;overflow:hidden;font-family:Fredoka,system-ui,sans-serif;font-weight:600;color:${PAL.ink};user-select:none;-webkit-user-select:none;touch-action:manipulation;--edge:max(18px,env(safe-area-inset-left));--edger:max(18px,env(safe-area-inset-right));--topp:max(16px,env(safe-area-inset-top));--bot:max(16px,env(safe-area-inset-bottom))}
.cjk .view{position:absolute;inset:0}.cjk .view canvas{position:absolute;inset:0;width:100%!important;height:100%!important}
.cjk button{border:0;font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.cjk button:focus-visible{outline:6px solid ${PAL.blue};outline-offset:3px}
.cjk button:active{transform:translateY(3px)}
.cjk .round{width:76px;height:76px;border-radius:50%;background:${PAL.white};box-shadow:0 5px 0 ${PAL.silver};padding:14px;flex:none}
.cjk .round.back{background:${PAL.red};box-shadow:0 5px 0 ${PAL.brick_dark}}
.cjk .round svg{width:100%;height:100%;display:block}
.cjk .topl{position:absolute;left:var(--edge);top:var(--topp);display:flex;gap:14px;z-index:4}
.cjk .topr{position:absolute;right:var(--edger);top:var(--topp);display:flex;flex-direction:column;align-items:flex-end;gap:10px;z-index:4}
.cjk .tin{display:flex;align-items:center;gap:8px;background:${PAL.cream};border-radius:26px;box-shadow:0 5px 0 ${PAL.silver};padding:6px 20px 6px 10px;font-size:36px;font-weight:700;min-height:60px}
.cjk .tin.bump{animation:cjkbump .3s}
.cjk .say{position:absolute;left:50%;transform:translateX(-50%);max-width:min(560px,70vw);background:${PAL.white};border-radius:24px;padding:10px 22px;font-size:24px;text-align:center;box-shadow:0 5px 0 ${PAL.silver};z-index:5;pointer-events:none;opacity:0;transition:opacity .2s}
.cjk .say.on{opacity:1}
.cjk .big{display:flex;align-items:center;justify-content:center;gap:10px;min-height:72px;border-radius:26px;padding:8px 22px;font-size:26px;font-weight:700;background:${PAL.leaf};color:${PAL.white};box-shadow:0 6px 0 #4E9A2E}
.cjk .big svg{width:36px;height:36px;flex:none}
.cjk .big.off{background:${PAL.silver};color:${PAL.slate};box-shadow:0 6px 0 ${PAL.steel}}
.cjk .big.sell{background:${PAL.cream};color:${PAL.ink};box-shadow:0 6px 0 ${PAL.silver}}
.cjk-coin{position:fixed;width:44px;height:44px;z-index:60;pointer-events:none;transition:transform .55s cubic-bezier(.4,0,.6,1),opacity .55s}
.cjk-count{position:fixed;z-index:61;left:50%;top:38%;transform:translate(-50%,-50%);font:700 120px Fredoka,system-ui,sans-serif;color:${PAL.white};-webkit-text-stroke:12px ${PAL.ink};paint-order:stroke fill;pointer-events:none}
@keyframes cjkbump{40%{transform:scale(1.14)}}
@media (max-height:520px){.cjk{--topp:max(8px,env(safe-area-inset-top));--bot:max(8px,env(safe-area-inset-bottom));--edge:max(10px,env(safe-area-inset-left));--edger:max(10px,env(safe-area-inset-right))}.cjk .round{width:72px;height:72px;padding:13px}.cjk .tin{font-size:28px;min-height:56px;padding:4px 14px 4px 8px}.cjk .say{font-size:19px;padding:7px 16px}.cjk .big{font-size:21px;min-height:64px;padding:6px 14px}.cjk .topl{gap:10px}}
@media (prefers-reduced-motion:reduce){.cjk .tin.bump{animation:none}.cjk-coin{transition:none}}
`;

/** The page every place is built on: its own style, the 3D view behind, pause and back at the left, the tin at the right. */
export function page(parent: HTMLElement, cls: string, css: string, o: { onPause(): void; onBack?(): void }) {
  const root = el('div', `cjk ${cls}`);
  const style = el('style'); style.textContent = KIT_CSS + css;
  const view = el('div', 'view'), topl = el('div', 'topl'), topr = el('div', 'topr'), tin = el('div', 'tin');
  tin.setAttribute('role', 'status');
  topl.append(btn('round', PIC.pause, 'Pause', () => { sfx('tap'); o.onPause(); }));
  if (o.onBack) topl.append(btn('round back', PIC.back, 'Back to the Engine Shed', () => { sfx('tap'); o.onBack!(); }));
  topr.append(tin);
  const bubble = el('div', 'say');
  root.append(style, view, topl, topr, bubble);
  parent.append(root);
  let quiet = 0;
  return {
    root, view, topl, topr, tin, bubble,
    /** Say it and show it. */
    say(words: string, show = true) {
      void speak(words);
      if (!show) return;
      bubble.textContent = words; bubble.classList.add('on');
      clearTimeout(quiet); quiet = window.setTimeout(() => bubble.classList.remove('on'), 2400 + words.length * 45);
    },
    showTin(n: number) { tin.innerHTML = `${COIN(44)}<span>${n}</span>`; tin.setAttribute('aria-label', `${n} Coppers`); },
    close() { clearTimeout(quiet); root.remove(); },
  };
}
export type Page = ReturnType<typeof page>;

/** How to count an amount out loud: in ones, fives, tens and so on, never more than ten counts. */
export function countBy(n: number): number[] {
  if (n <= 0) return [];
  const by = [1, 5, 10, 20, 50, 100].find((b) => n / b <= 10) ?? Math.ceil(n / 10);
  const out: number[] = [];
  for (let k = by; k < n; k += by) out.push(k);
  return [...out, n];
}

/** Coins leave the tin one after another for what was bought, counted out loud, and then `done`. */
export function countOut(p: Page, from: number, price: number, to: HTMLElement, timers: SceneTimers, reduced: boolean, done: () => void) {
  const steps = countBy(price), big = el('div', 'cjk-count');
  document.body.append(big);
  const a = p.tin.getBoundingClientRect(), b = to.getBoundingClientRect();
  let i = 0;
  const next = () => {
    if (i >= steps.length || !p.root.isConnected) { big.remove(); done(); return; }
    const n = steps[i++];
    big.textContent = String(n);
    p.showTin(from - n);
    p.tin.classList.remove('bump'); void p.tin.offsetWidth; p.tin.classList.add('bump');
    sfx('coin');
    void speak(String(n));
    if (!reduced) {
      const c = el('div', 'cjk-coin', COIN(44));
      c.style.left = `${a.left + 10}px`; c.style.top = `${a.top + 8}px`;
      document.body.append(c);
      requestAnimationFrame(() => { c.style.transform = `translate(${b.left + b.width / 2 - a.left - 32}px,${b.top + b.height / 2 - a.top - 30}px)`; c.style.opacity = '0.2'; });
      setTimeout(() => c.remove(), 620);
    }
    timers.after(0.62, next);
  };
  next();
}
