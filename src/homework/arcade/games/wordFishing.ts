/**
 * Word Fishing (Word Pop): magnet fish with a word on their sides swim round a toy tub. The rod clicks
 * up the right one and drops it in the aquarium, which keeps it (arcade.ts writes it down).
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { colourName, toyPic } from '../art';
import { act, between, burst, rowOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
export const FISH = [PAL.red, PAL.yellow, PAL.green, PAL.pink, PAL.orange, PAL.lilac];
/** A magnet fish. The word goes on its side as real text. */
export const fishSvg = (colour: string): string => `<svg viewBox="0 0 200 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic(`fish/fish_${colourName(colour)}`, 98, 60, 194, `<path d="M150 60l40-34c8 18 8 50 0 68z" fill="${colour}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M76 18c12-18 34-16 44 2M80 104c10 12 28 12 36 0" fill="${colour}" stroke="${INK}" stroke-width="4.5"/><ellipse cx="90" cy="60" rx="78" ry="46" fill="${colour}" stroke="${INK}" stroke-width="4.5"/><ellipse cx="98" cy="62" rx="56" ry="28" fill="#fff" opacity=".8"/><circle cx="36" cy="44" r="9" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="34" cy="45" r="4.5" fill="${INK}"/><circle cx="12" cy="60" r="10" fill="${PAL.silver}" stroke="${INK}" stroke-width="3.5"/><path d="M26 74q8 7 15 2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)}</svg>`;
const ROD = `<svg viewBox="0 0 40 200" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('fish/magnet', 20, 100, 200, `<path d="M20 0v166" stroke="${PAL.navy}" stroke-width="3"/><path d="M6 200v-18a14 14 0 0 1 28 0v18h-9v-17a5 5 0 0 0-10 0v17z" fill="${PAL.red}" stroke="${INK}" stroke-width="3"/><path d="M6 192h9M25 192h9" stroke="${PAL.silver}" stroke-width="9"/>`)}</svg>`;
export const TANK = `<svg viewBox="0 0 120 90" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('fish/tank', 60, 46, 118, `<rect x="6" y="10" width="108" height="72" rx="10" fill="${PAL.sky}" stroke="${INK}" stroke-width="4"/><path d="M8 24q14-8 26 0t26 0 26 0 26 0" fill="none" stroke="#fff" stroke-width="4"/><path d="M10 76q50-10 100 0v2a6 6 0 0 1-6 4H16a6 6 0 0 1-6-4z" fill="${PAL.sand}"/><path d="M96 78c-8-14 6-16 0-30M88 78c-5-8 3-11 0-18" fill="none" stroke="${PAL.leaf}" stroke-width="5" stroke-linecap="round"/><rect x="2" y="4" width="116" height="10" rx="5" fill="${PAL.wood}" stroke="${INK}" stroke-width="3"/>`)}</svg>`;

export function wordFishing(): CabinetGame {
  let kit: Kit, field: HTMLElement, rod: HTMLElement, tank: HTMLElement, caught = 0, look = 0;
  const fishes = () => [...field.querySelectorAll<HTMLElement>('.la-target')];

  return {
    id: 'words',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('word-fishing');
      const tub = document.createElement('div'); tub.className = 'wf-tub'; tub.append(document.createElement('i'), document.createElement('i'));
      rod = toy(ROD, 'wf-rod');
      tank = document.createElement('div'); tank.className = 'wf-tank';
      const count = document.createElement('div'); count.className = 'wf-in';
      tank.append(toy(TANK), count);
      f.append(tub, rod, tank);
    },
    present(q) {
      const n = q.choices!.length, slots = rowOf(n, { y: 0.6, w: Math.min(0.29, 0.84 / n), h: 0.62, from: 0.03, to: 0.85 });
      return q.choices!.map((value, i): Target => {
        const colour = FISH[look++ % FISH.length];
        return {
          value, slot: { ...slots[i], y: slots[i].y + (i % 2 ? 0.05 : -0.03) },
          paint(el) {
            const s = document.createElement('span'); s.className = 'wf-fish la-drift'; s.style.setProperty('--i', String(i));
            const t = document.createElement('b'); t.textContent = value; if (value.length > 5) t.className = 'long';
            s.append(toy(fishSvg(colour)), t); el.append(s); el.dataset.colour = colour;
          },
        };
      });
    },
    async right(_v, o) {
      const el = o.el, fish = el?.firstElementChild;
      if (!el || !fish) return;
      rod.style.left = `calc(${el.style.left} - ${el.offsetWidth * 0.42}px)`;
      const to = between(rod, el);
      await act(kit, rod, [{ transform: 'translate(-50%, -100%)' }, { transform: `translate(-50%, ${Math.min(0, to.y - rod.offsetHeight * 0.5)}px)` }], 240, { stay: true });
      sfx('block');
      burst(kit, field, el, PAL.sky, 7, 60);
      const up = between(fish, tank);
      void act(kit, rod, [{ transform: `translate(-50%, ${Math.min(0, to.y - rod.offsetHeight * 0.5)}px)` }, { transform: 'translate(-50%, -100%)' }], 300, { stay: true });
      await act(kit, fish, [{ transform: 'none' }, { transform: `translate(${up.x * 0.3}px, ${Math.min(-60, up.y * 1.1)}px) rotate(-18deg)` }, { transform: `translate(${up.x}px, ${up.y}px) scale(.22)`, opacity: 0.6 }], 480, { stay: true });
      sfx('splash');
      const small = toy(fishSvg(el.dataset.colour ?? PAL.red)); small.style.setProperty('--i', String(caught++));
      tank.lastElementChild!.append(small);
    },
    miss(_v, o) {
      sfx('gloop');
      if (o.el) burst(kit, field, o.el, '#FFFFFF', 4, 60);
      void act(kit, o.el?.firstElementChild, [{ transform: 'none' }, { transform: 'translate(-8%, 8%) rotate(-10deg)' }, { transform: 'translate(8%, -6%) rotate(8deg)' }, { transform: 'none' }], 390);
    },
    reveal(value) {
      const el = fishes().find((b) => b.getAttribute('aria-label') === value);
      if (el) burst(kit, field, el, PAL.sky, 8, 70);
      void act(kit, el?.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(-16%) rotate(-8deg)' }, { transform: 'none' }], 600);
    },
    async end() {
      // Everything caught swims past
      const all = [...tank.lastElementChild!.children];
      sfx('splash');
      all.forEach((x, i) => {
        const big = x.cloneNode(true) as HTMLElement; big.classList.add('wf-past'); big.style.top = `${30 + (i % 3) * 22}%`;
        field.append(big);
        void act(kit, big, [{ left: '110%' }, { left: '-20%' }], 1500, { stay: true, delay: i * 140, easing: 'linear' });
      });
      await kit.wait(all.length ? 1500 + all.length * 140 : 300);
    },
    dispose() { caught = 0; },
  };
}
