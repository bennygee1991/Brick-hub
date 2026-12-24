/**
 * Shape Parade: a toy parade of wheeled trolleys, with a drum and a trumpet in front. The trolley that
 * comes next rolls into the gap; for "which is taller?" and "find the triangle" the answers ride past
 * on trolleys of their own, and the two crates come off the seesaw float.
 */
import { sfx, tune } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { dress } from '../../../core/spriteImage';
import { toyPic } from '../art';
import { visualSvg } from '../../visuals';
import type { ArcadeQ } from '../cabinets';
import { act, between, burst, rowOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
/** What each skill looks like in the parade. */
export type Layout = 'gap' | 'pick' | 'seesaw';
export const LAYOUT: Record<string, Layout> = { 'nr-pattern': 'gap', 'nr-shape': 'pick', 'nr-size': 'pick', 'nr-heavy': 'seesaw' };

const TROLLEY = `<svg class="sp-trolley" viewBox="0 0 120 36" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('parade/trolley', 60, 18, 117, `<rect x="4" y="3" width="112" height="15" rx="6" fill="${PAL.butter}" stroke="${INK}" stroke-width="3.5"/><path d="M14 10h92" stroke="${PAL.orange}" stroke-width="4" stroke-dasharray="6 8"/><g class="wheels"><circle cx="28" cy="25" r="9" fill="${PAL.red}" stroke="${INK}" stroke-width="3.5"/><circle cx="92" cy="25" r="9" fill="${PAL.red}" stroke="${INK}" stroke-width="3.5"/><circle cx="28" cy="25" r="2.5" fill="#fff"/><circle cx="92" cy="25" r="2.5" fill="#fff"/></g>`)}</svg>`;
const bandsman = (name: string, coat: string, tool: string) => `<svg viewBox="0 0 70 110" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic(`parade/${name}`, 35, 108, 106, `<path d="M25 82v20M45 82v20" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><rect x="17" y="46" width="36" height="42" rx="11" fill="${coat}" stroke="${INK}" stroke-width="3.5"/><path d="M35 50v34" stroke="${PAL.butter}" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/><circle cx="35" cy="32" r="16" fill="${PAL.peach}" stroke="${INK}" stroke-width="3.5"/><circle cx="29" cy="32" r="2.4" fill="${INK}"/><circle cx="41" cy="32" r="2.4" fill="${INK}"/><path d="M30 39q5 4 10 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M21 24V8h28v16z" fill="${coat}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="35" cy="6" r="5" fill="${PAL.yellow}" stroke="${INK}" stroke-width="2.5"/>${tool}`, true)}</svg>`;
const DRUM = bandsman('drummer', PAL.red, `<rect x="14" y="60" width="42" height="24" rx="5" fill="${PAL.butter}" stroke="${INK}" stroke-width="3.5"/><path d="M16 64l10 16 10-16 10 16 9-16" fill="none" stroke="${PAL.blue}" stroke-width="3"/><path d="M8 48l16 12M62 48L46 60" stroke="${PAL.wood}" stroke-width="4.5" stroke-linecap="round"/>`);
const TRUMPET = bandsman('trumpeter', PAL.blue, `<path d="M44 42h14l10-8v22l-10-8H44z" fill="${PAL.yellow}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
const HEX: Record<string, string> = { red: PAL.red, blue: PAL.blue, yellow: PAL.yellow, green: PAL.leaf, purple: PAL.purple, orange: PAL.orange };
const crate = (colour: string) => `<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic(`parade/crate_${colour}`, 50, 95, 92, `<rect x="8" y="10" width="84" height="80" rx="8" fill="${HEX[colour] ?? colour}" stroke="${INK}" stroke-width="5"/><path d="M8 32h84M8 68h84" stroke="${INK}" stroke-width="4" opacity=".55"/><path d="M16 18h68" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`, true)}</svg>`;

export function shapeParade(): CabinetGame {
  let kit: Kit, field: HTMLElement, line: HTMLElement, layout: Layout = 'pick', note = 0;
  const trolley = (inside: string, cls = ''): HTMLElement => {
    const f = document.createElement('span'); f.className = `sp-float ${cls}`;
    const load = document.createElement('span'); load.className = 'sp-load'; load.innerHTML = inside;
    // Loads stand on the trolley, however tall the space is
    load.querySelector('svg')?.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    f.append(load, toy(TROLLEY)); void dress(load); return f;
  };
  const band = () => [toy(DRUM, 'sp-man'), toy(TRUMPET, 'sp-man')];
  const all = () => [...field.querySelectorAll<HTMLElement>('.la-target')];

  return {
    id: 'pattern',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('shape-parade');
      const road = document.createElement('div'); road.className = 'sp-road';
      line = document.createElement('div'); line.className = 'sp-line';
      f.append(road, line);
    },
    shows: (q: ArcadeQ) => !!q.visual,
    present(q) {
      layout = LAYOUT[q.skill] ?? 'pick';
      field.dataset.layout = layout;
      line.replaceChildren();
      const v = q.visual;
      if (v?.kind === 'pattern') {
        // The band leads on the right, so the parade reads left to right with the gap at its end
        line.append(...v.items.map((code) => trolley(visualSvg({ kind: 'shape', code }))), trolley('<b>?</b>', 'gap'), ...band());
      } else if (v) line.append(...(layout === 'seesaw' ? [trolley(visualSvg(v), 'wide')] : [trolley(visualSvg(v), 'wide')]), ...band());
      void act(kit, line, [{ transform: 'translateX(-60%)' }, { transform: 'none' }], kit.calm ? 1 : 520, { easing: 'ease-out' });
      const n = q.choices!.length, big = !v;
      return q.choices!.map((value, i): Target => ({
        value, slot: rowOf(n, big ? { y: 0.52, w: Math.min(0.25, 0.8 / n), h: 0.8 } : { y: 0.77, w: Math.min(0.2, 0.7 / n), h: 0.44, from: 0.12, to: 0.88 })[i],
        paint(el) {
          const pic = q.choiceVisuals?.[i], f = trolley(pic ? visualSvg(pic) : crate(value.split(' ')[0]), 'sp-pick');
          el.append(f);
        },
      }));
    },
    async right(_v, o) {
      const f = o.el?.firstElementChild, gap = line.querySelector('.gap');
      tune([12 + [0, 2, 4, 5, 7, 9, 11, 12][note++ % 8]], { type: 'square', volume: 0.05 });
      if (f && gap && layout === 'gap') {
        const to = between(f, gap);
        await act(kit, f, [{ transform: 'none' }, { transform: `translate(${to.x}px, ${to.y * 0.2}px) scale(.9)` }, { transform: `translate(${to.x}px, ${to.y}px) scale(.72)` }], 430, { stay: true });
      } else await act(kit, f, [{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], 320);
      if (o.el) burst(kit, field, gap && layout === 'gap' ? gap : o.el, PAL.yellow, 8, 60);
      for (const x of line.children) void act(kit, x, [{ transform: 'none' }, { transform: 'translateY(-12%)' }, { transform: 'none' }], 260);
      await kit.wait(330);
    },
    miss(_v, o) {
      sfx('horn');
      void act(kit, o.el?.firstElementChild, [{ transform: 'none' }, { transform: 'translateX(-12%)' }, { transform: 'translateX(6%)' }, { transform: 'none' }], 390);
    },
    reveal(value) {
      const el = all().find((b) => b.getAttribute('aria-label') === value);
      void act(kit, el?.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(-10%)' }, { transform: 'none' }], 500);
    },
    async end() {
      field.dataset.layout = 'march';
      line.replaceChildren(...['red-circle', 'blue-square', 'yellow-star', 'green-triangle'].map((code) => trolley(visualSvg({ kind: 'shape', code }))), ...band());
      tune([12, 12, 16, 19, 16, 19, 24], { step: 0.16, type: 'square', volume: 0.05 });
      burst(kit, field, line, PAL.pink, 14, 160);
      await act(kit, line, [{ transform: 'translateX(-110%)' }, { transform: 'translateX(110%)' }], 1900, { stay: true, easing: 'linear' });
    },
    dispose() { note = 0; },
  };
}
