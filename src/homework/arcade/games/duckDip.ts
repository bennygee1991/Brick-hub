/**
 * Duck Dip (Count & Match): rubber ducks on a toy pond. A picture answer rides on a duck's flag, and
 * the hook lifts the right duck onto the shelf. A number answer is on a lily pad: the right one
 * flowers and a duck hops off it. Wrong ducks quack and paddle back.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { toyPic } from '../art';
import { visualSvg } from '../../visuals';
import type { ArcadeQ } from '../cabinets';
import { act, between, burst, dotsUnder, rowOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
export const HATS = [PAL.red, PAL.blue, PAL.green, PAL.pink, PAL.purple, PAL.orange];
/** A Dabble Duck in one of the hats. */
export const duckSvg = (i: number): string => `<svg viewBox="0 0 120 110" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic(`ducks/duck_${i % 6}`, 62, 94, 104, `<path d="M14 62c8 6 18 6 26 0-6-6-8-14-8-22a23 23 0 0 1 46 0c0 8-3 12-1 16 20 0 33 8 33 22 0 18-20 26-48 26S14 88 14 62z" transform="translate(120 0) scale(-1 1)" fill="${PAL.yellow}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M34 78c10 12 28 12 36 0" fill="none" stroke="${PAL.orange}" stroke-width="5" stroke-linecap="round"/>
  <path d="M88 38l22 5-20 11z" fill="${PAL.orange}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="74" cy="34" r="6" fill="${INK}"/><circle cx="76" cy="32" r="2" fill="#fff"/>
  <path d="M48 20c2-14 32-14 34 0z" fill="${HATS[i % HATS.length]}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M42 21h46" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M43 21h44" stroke="${HATS[i % HATS.length]}" stroke-width="3.5" stroke-linecap="round"/><circle cx="65" cy="7" r="4.5" fill="${PAL.butter}" stroke="${INK}" stroke-width="2.5"/>`, true)}</svg>`;
const PAD = `<svg viewBox="0 0 140 110" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('ducks/pad', 70, 106, 130, `<ellipse cx="70" cy="62" rx="66" ry="44" fill="${PAL.leaf}"/><path d="M70 56m-64 0a64 42 0 1 0 128 0a64 42 0 0 0-52-41l-10 30-12-31a64 42 0 0 0-54 42z" fill="${PAL.grass}" stroke="${PAL.leaf}" stroke-width="3" stroke-linejoin="round"/>`, true)}<g class="bloom">${toyPic('ducks/pad_bloom', 70, 106, 130, `<path d="M112 30c-8-2-14-10-10-15s10-3 12 2c1-8 10-11 14-6s0 11-6 12c7 2 8 11 2 14s-11-2-12-7z" fill="${PAL.pink}" stroke="${INK}" stroke-width="2.5"/>`, true)}</g></svg>`;
const HOOK = `<svg viewBox="0 0 40 200" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('ducks/hook', 14, 100, 200, `<path d="M20 0v160" stroke="${PAL.wood}" stroke-width="9" stroke-linecap="round"/><path d="M20 158v14a11 11 0 1 1-20 4" transform="translate(4 4)" fill="none" stroke="${PAL.steel}" stroke-width="7" stroke-linecap="round"/>`)}</svg>`;

export function duckDip(): CabinetGame {
  let kit: Kit, field: HTMLElement, shelf: HTMLElement, hook: HTMLElement, middle: HTMLElement, q: ArcadeQ, seen = 0;
  const toShelf = () => { if (shelf.children.length < 6) shelf.append(toy(duckSvg(shelf.children.length), 'la-shelf-duck')); };

  return {
    id: 'count',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('duck-dip');
      const pond = document.createElement('div'); pond.className = 'dd-pond';
      pond.append(...[0, 1, 2].map(() => document.createElement('i')));
      shelf = document.createElement('div'); shelf.className = 'dd-shelf';
      middle = document.createElement('div'); middle.className = 'dd-middle';
      hook = toy(HOOK, 'dd-hook');
      f.append(pond, middle, shelf, hook);
    },
    shows: (x) => !!x.visual,
    present(x, index) {
      q = x; seen = index;
      const pics = x.choiceVisuals, n = x.choices!.length;
      middle.innerHTML = x.visual ? visualSvg(x.visual) : '';
      field.classList.toggle('with-middle', !!x.visual);
      const slots = pics ? rowOf(n, { y: 0.62, w: Math.min(0.28, 0.84 / n), h: 0.68 }) : rowOf(n, { y: 0.62, w: 0.15, h: 0.52, from: x.visual ? 0.47 : 0.15, to: x.visual ? 0.98 : 0.85 });
      return x.choices!.map((value, i): Target => ({
        value, slot: slots[i],
        paint(el) {
          if (pics) {
            const d = document.createElement('span'); d.className = 'dd-duck la-drift'; d.style.setProperty('--i', String(i));
            const flag = document.createElement('span'); flag.className = 'dd-flag'; flag.innerHTML = visualSvg(pics[i]);
            d.append(toy(duckSvg(index * 3 + i)), flag); el.append(d);
          } else {
            const p = document.createElement('span'); p.className = 'dd-pad la-drift'; p.style.setProperty('--i', String(i));
            const num = document.createElement('b'); num.textContent = value;
            p.append(toy(PAD), num);
            if (kit.pictures && Number(value) > 0) p.append(toy(dotsUnder(Number(value), INK)));
            el.append(p);
          }
        },
      }));
    },
    async right(_v, o) {
      sfx('squeak');
      const el = o.el;
      if (!el) return;
      burst(kit, field, el, PAL.sky, 8, 60);
      let duck = el.querySelector<HTMLElement>('.dd-duck');
      if (!duck) {
        // The pad flowers, and a duck pops up on it
        el.querySelector('.dd-pad')?.classList.add('blooming');
        duck = document.createElement('span'); duck.className = 'dd-duck small'; duck.append(toy(duckSvg(seen)));
        el.append(duck);
        await act(kit, duck, [{ transform: 'translateY(30%) scale(.3)' }, { transform: 'translateY(-12%) scale(1.1)' }, { transform: 'none' }], 260);
      } else {
        const to = between(hook, el);
        hook.classList.add('down'); hook.style.left = el.style.left;
        await act(kit, hook, [{ transform: 'translate(-50%, -100%)' }, { transform: `translate(-50%, ${Math.min(0, to.y - 40)}px)` }], 220, { stay: true });
      }
      const up = between(duck, shelf);
      await act(kit, duck, [{ transform: 'none' }, { transform: `translate(${up.x * 0.4}px, ${up.y * 0.8}px) rotate(180deg) scale(.7)` }, { transform: `translate(${up.x}px, ${up.y}px) rotate(360deg) scale(.3)`, opacity: 0.4 }], 430, { stay: true });
      hook.classList.remove('down'); hook.getAnimations?.().forEach((a) => a.cancel());
      toShelf();
    },
    miss(_v, o) {
      sfx('quack');
      void act(kit, o.el?.firstElementChild, [{ transform: 'none' }, { transform: 'translateX(-9%) rotate(-5deg)' }, { transform: 'translateX(9%) rotate(5deg)' }, { transform: 'translateX(-5%)' }, { transform: 'none' }], 380);
    },
    reveal(value) {
      const el = [...field.querySelectorAll<HTMLElement>('.la-target')].find((b) => b.getAttribute('aria-label') === value);
      void act(kit, el?.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(-10%) rotate(-4deg)' }, { transform: 'translateY(0) rotate(4deg)' }, { transform: 'translateY(-6%)' }, { transform: 'none' }], 600);
    },
    async end() {
      middle.replaceChildren();
      const ducks = [...shelf.children];
      for (const [i, d] of ducks.entries()) { sfx('squeak', i * 2); await act(kit, d, [{ transform: 'none' }, { transform: 'translateY(-60%) rotate(-10deg)' }, { transform: 'none' }], 210); }
      burst(kit, field, shelf, PAL.sky, 16, 160); sfx('splash');
      await kit.wait(500);
    },
    dispose() { void q; },
  };
}
