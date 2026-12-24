/**
 * Bubble Pop (Sound Pop): Bubbles the toy frog blows a bubble for each spelling of a sound. The right
 * one pops and paints a stripe of the rainbow; a wrong one boings and floats on.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { toyPic } from '../art';
import { act, burst, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
export const FROG = `<svg viewBox="0 0 150 150" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><ellipse cx="75" cy="140" rx="60" ry="8" fill="${INK}" opacity=".18"/>${toyPic('frog/frog', 78, 145, 146, `<path d="M14 128c-8-10 4-24 18-18M136 128c8-10-4-24-18-18" fill="${PAL.green}" stroke="${INK}" stroke-width="4"/><ellipse cx="75" cy="94" rx="54" ry="46" fill="${PAL.green}" stroke="${INK}" stroke-width="4"/><ellipse cx="75" cy="108" rx="34" ry="28" fill="${PAL.butter}"/><circle cx="48" cy="44" r="20" fill="${PAL.green}" stroke="${INK}" stroke-width="4"/><circle cx="102" cy="44" r="20" fill="${PAL.green}" stroke="${INK}" stroke-width="4"/><circle cx="48" cy="43" r="12" fill="#fff"/><circle cx="102" cy="43" r="12" fill="#fff"/><circle cx="51" cy="42" r="7" fill="${INK}"/><circle cx="105" cy="42" r="7" fill="${INK}"/><circle cx="53" cy="39" r="2.4" fill="#fff"/><circle cx="107" cy="39" r="2.4" fill="#fff"/><circle cx="34" cy="76" r="6" fill="${PAL.pink}" opacity=".6"/><circle cx="116" cy="76" r="6" fill="${PAL.pink}" opacity=".6"/><circle class="mouth" cx="75" cy="78" r="11" fill="${PAL.red}" stroke="${INK}" stroke-width="4"/><g class="wand"><path d="M86 82l34 22" stroke="${PAL.wood}" stroke-width="6" stroke-linecap="round"/><circle cx="130" cy="110" r="12" fill="${PAL.sky}" fill-opacity=".5" stroke="${PAL.orange}" stroke-width="5"/></g>`, true)}</svg>`;
const RAINBOW = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.teal, PAL.blue, PAL.purple, PAL.pink];
const SKY = `<svg class="la-back" viewBox="0 0 820 300" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="bp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.lilac}"/><stop offset="1" stop-color="${PAL.butter}"/></linearGradient></defs>
  <rect width="820" height="300" fill="url(#bp-sky)"/>
  <g class="rainbow" transform="translate(0 32)" fill="none" stroke-width="13">${RAINBOW.map((c, i) => `<path d="M${40 + i * 13} 270a${370 - i * 13} ${244 - i * 13} 0 0 1 ${740 - i * 26} 0" stroke="${c}" stroke-dasharray="1100" stroke-dashoffset="1100"/>`).join('')}</g>
  <g fill="#fff" opacity=".85" transform="translate(0 40)"><path d="M90 74c-22 0-26-26-4-28 4-20 34-20 38-4 18-4 26 20 8 30z"/><path d="M690 58c-20 0-22-22-4-24 4-18 30-18 34-4 16-4 22 18 6 28z"/><path d="M-10 270c0-40 60-50 80-24 20-26 70-20 74 24zM640 270c4-36 60-44 80-18 26-26 100-20 110 18z"/></g>
</svg>`;
/** Slots spread out over the sky, clear of Bubbles in his corner. */
const SLOTS: Record<number, [number, number][]> = { 2: [[0.42, 0.44], [0.78, 0.44]], 3: [[0.34, 0.42], [0.6, 0.52], [0.86, 0.42]], 4: [[0.31, 0.44], [0.51, 0.54], [0.71, 0.44], [0.9, 0.54]] };

export function bubblePop(): CabinetGame {
  let kit: Kit, field: HTMLElement, frog: HTMLElement, stripes: SVGPathElement[] = [], painted = 0;
  const bubbles = () => [...field.querySelectorAll<HTMLElement>('.la-target')];
  const puff = () => act(kit, frog, [{ transform: 'none' }, { transform: 'scale(1.08, .92)' }, { transform: 'scale(.96, 1.05)' }, { transform: 'none' }], 320);

  return {
    id: 'sounds',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('bubble-pop');
      const sky = toy(SKY);
      stripes = [...sky.querySelectorAll<SVGPathElement>('.rainbow path')];
      frog = toy(FROG, 'bp-frog');
      f.append(sky, frog);
    },
    present(q) {
      const n = q.choices!.length, at = SLOTS[n] ?? SLOTS[4];
      void puff();
      return q.choices!.map((value, i): Target => ({
        value, slot: { x: at[i][0], y: at[i][1], w: 0.19, h: 0.74 },
        paint(el) {
          const b = document.createElement('span'); b.className = 'bp-bubble la-drift'; b.style.setProperty('--i', String(i));
          const t = document.createElement('b'); t.textContent = value; b.append(t); el.append(b);
          const from = frog.getBoundingClientRect(), to = el.getBoundingClientRect();
          if (!kit.calm) el.animate?.([{ transform: `translate(calc(-50% + ${from.right - to.left - to.width / 2}px), calc(-50% + ${from.top - to.top}px)) scale(.15)` }, { transform: 'translate(-50%, -50%) scale(1)' }], { duration: 480, delay: i * 90, easing: 'ease-out', fill: 'backwards' });
        },
      }));
    },
    async right(_v, o) {
      sfx('pop');
      const b = o.el?.firstElementChild;
      if (o.el) burst(kit, field, o.el, PAL.sky, 10, 90);
      const s = stripes[painted++ % stripes.length];
      s.style.strokeDashoffset = '0';
      await act(kit, b, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }], 160, { stay: true });
      await kit.wait(480);
    },
    miss(_v, o) {
      sfx('boing');
      void act(kit, o.el?.firstElementChild, [{ transform: 'none' }, { transform: 'scale(.86, 1.12)' }, { transform: 'scale(1.12, .88) translateX(6%)' }, { transform: 'none' }], 380);
    },
    reveal(value) {
      const el = bubbles().find((b) => b.getAttribute('aria-label') === value);
      void act(kit, el?.firstElementChild, [{ transform: 'none' }, { transform: 'scale(1.1)' }, { transform: 'none' }], 500);
      void act(kit, frog.querySelector('.wand'), [{ transform: 'none' }, { transform: 'rotate(-28deg)' }, { transform: 'none' }], 700);
    },
    async end(o) {
      field.classList.toggle('sparkling', o.right === o.total);
      for (let i = 0; i < 4; i++) { sfx('pop', i * 3); void puff(); burst(kit, field, frog, PAL.sky, 7, 120); await kit.wait(330); }
      await kit.wait(500);
    },
    dispose() { stripes = []; },
  };
}
