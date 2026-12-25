/**
 * The Riddle Box (the meanings cabinet): Professor Puzzlebox, a jack-in-the-box, asks what a word means.
 * The right card brings him up on his spring, slowly, to tell a joke about it. He never jumps out.
 */
import { sfx, tune } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { toyPic } from '../art';
import { speak } from '../../speech';
import { jokeFor } from '../puzzlebox';
import { act, burst, gridOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
export const BOX = `<svg viewBox="0 0 260 260" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="rb-in"><path d="M-40-60h340v205H-40z"/></clipPath></defs>
<ellipse cx="125" cy="250" rx="94" ry="8" fill="${INK}" opacity=".22"/>
<g class="lid">${toyPic('riddle/lid', 125, 134, 148, `<path d="M56 146l14-26h110l14 26z" fill="${PAL.teal}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="125" cy="116" r="7" fill="${PAL.butter}" stroke="${INK}" stroke-width="3"/>`)}</g>
<g clip-path="url(#rb-in)"><g class="prof">${toyPic('riddle/prof', 145, 131, 209, `
  <path d="M100 210q50-9 50-18t-50-6 0-14 50-8-50-8 0-12 50-8-50-6" fill="none" stroke="${PAL.pink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M94 124h62l-10 18h-42z" fill="${PAL.lilac}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <g class="glove"><path d="M158 128q22-4 34-20" stroke="${PAL.plum}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M186 112c-6-12 6-22 16-16l22-6c8 0 8 9 0 10l-14 5c6 10-12 20-24 7z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></g>
  <circle cx="125" cy="84" r="46" fill="${PAL.peach}" stroke="${INK}" stroke-width="4.5"/>
  <circle cx="88" cy="98" r="7" fill="${PAL.pink}" opacity=".55"/><circle cx="162" cy="98" r="7" fill="${PAL.pink}" opacity=".55"/>
  <circle cx="107" cy="80" r="15" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="143" cy="80" r="15" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M121 78h8" stroke="${INK}" stroke-width="4"/><circle cx="109" cy="81" r="5" fill="${INK}"/><circle cx="141" cy="81" r="5" fill="${INK}"/>
  <path d="M125 98c-9-6-22-3-28 5-6-3-10 2-7 7 8 8 25 7 35-4 10 11 27 12 35 4 3-5-1-10-7-7-6-8-19-11-28-5z" fill="${PAL.lilac}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M118 114q7 6 14 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M92 50v-14h66v14c-14 9-52 9-66 0z" fill="${PAL.plum}" stroke="${INK}" stroke-width="4"/><path d="M66 34l59-20 59 20-59 18z" fill="${PAL.plum}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M125 33l46 8v18" fill="none" stroke="${PAL.yellow}" stroke-width="4"/><circle cx="171" cy="62" r="5" fill="${PAL.yellow}" stroke="${INK}" stroke-width="2.5"/>
`)}</g></g>
${toyPic('riddle/box', 125, 196, 152, `<rect x="52" y="145" width="146" height="102" rx="10" fill="${PAL.teal}" stroke="${INK}" stroke-width="5"/><path d="M54 164v-8a10 10 0 0 1 10-10h14zM196 164v-8a10 10 0 0 0-10-10h-14zM54 226v10a10 10 0 0 0 10 10h14zM196 226v10a10 10 0 0 1-10 10h-14z" fill="${PAL.butter}"/>`)}<text x="125" y="213" text-anchor="middle" font-size="50" font-weight="800" fill="${PAL.butter}" font-family="inherit">?</text>
<g class="crank">${toyPic('riddle/crank', 211, 181, 46, `<path d="M200 196h22v-24" fill="none" stroke="${PAL.steel}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="222" cy="166" r="11" fill="${PAL.orange}" stroke="${INK}" stroke-width="4"/>`)}</g></svg>`;

export function riddleBox(): CabinetGame {
  let kit: Kit, field: HTMLElement, box: HTMLElement, bubble: HTMLButtonElement, turn = 0;
  const prof = () => box.querySelector('.prof')!;
  const up = (yes: boolean) => box.classList.toggle('up', yes);

  return {
    id: 'meaning',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('riddle-box');
      box = toy(BOX, 'rx-box');
      bubble = document.createElement('button'); bubble.type = 'button'; bubble.className = 'rx-joke'; bubble.hidden = true;
      bubble.addEventListener('click', () => { void speak(bubble.lastElementChild!.textContent ?? ''); });
      f.append(box, bubble);
    },
    present(q) {
      up(false); box.classList.remove('point'); field.classList.remove('telling');
      if (!kit.timed) tune([0, 4, 7, 12, 7, 4], { step: 0.13, type: 'sine', volume: 0.05 });
      void act(kit, box.querySelector('.crank'), [{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }], 900, { easing: 'linear' });
      void act(kit, box.querySelector('.lid'), [{ transform: 'none' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }], 700);
      const slots = gridOf(q.choices!.length, { left: 0.36, right: 0.985, top: 0.05, bottom: 0.95 });
      return q.choices!.map((value, i): Target => ({
        value, slot: slots[i],
        paint(el) { const s = document.createElement('span'); s.className = 'la-card'; const t = document.createElement('b'); t.textContent = value; s.append(t); el.append(s); },
      }));
    },
    async right() {
      up(true);
      await kit.wait(kit.timed ? 260 : 420);
      sfx('horn');
      burst(kit, field, box, PAL.yellow, 6, 90);
      await kit.wait(kit.timed ? 60 : 260);
    },
    after(value) {
      const joke = jokeFor(value, turn++);
      const t = document.createElement('span'); t.textContent = joke;
      const ear = toy(`<svg viewBox="0 0 40 40" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M5 15h7l10-8v26l-10-8H5z" fill="${PAL.orange}"/><path d="M27 13q6 7 0 14M32 9q10 11 0 22" fill="none" stroke="${PAL.orange}" stroke-width="3.5" stroke-linecap="round"/></svg>`);
      bubble.replaceChildren(ear, t); bubble.hidden = false;
      field.classList.add('telling');
      return { say: joke };
    },
    miss() {
      sfx('wobble');
      void act(kit, box.querySelector('.lid'), [{ transform: 'none' }, { transform: 'rotate(-12deg)' }, { transform: 'none' }], 390);
      if (!kit.calm) void act(kit, prof(), [{ transform: 'translateY(158px)' }, { transform: 'translateY(92px)' }, { transform: 'translateY(158px)' }], 390);
    },
    reveal() { up(true); box.classList.add('point'); },
    async end() {
      field.classList.remove('telling'); bubble.hidden = true;
      up(true);
      await kit.wait(450);
      void act(kit, prof(), [{ transform: 'none' }, { transform: 'rotate(14deg) translateY(12px)' }, { transform: 'none' }], 900);
      sfx('horn');
      for (const c of [PAL.yellow, PAL.pink, PAL.blue]) { burst(kit, field, box, c, 9, 190); await kit.wait(240); }
      await kit.wait(700);
    },
    dispose() { turn = 0; },
  };
}
