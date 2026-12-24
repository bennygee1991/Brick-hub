/**
 * Spelling Racers (the spelling cabinet): each toy slot car carries a spelling on its flag. The right
 * one does a lap, and its number goes up. All three are hers, so whichever wins at the end, she does.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { toyPic } from '../art';
import type { ArcadeQ } from '../cabinets';
import { act, burst, rowOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
export const RACERS = [{ name: 'Zippy', colour: PAL.red }, { name: 'Pip', colour: PAL.blue }, { name: 'Dash', colour: PAL.green }, { name: 'Scoot', colour: PAL.orange }];
/** A slot car. Never a face; its number is how many laps it has done. */
/** How wide each one is drawn: the short, tall ones are made to fit. */
const WIDE: Record<string, number> = { Zippy: 184, Pip: 146, Dash: 188, Scoot: 156 };
export const carSvg = ({ name, colour }: { name: string; colour: string }): string => `<svg viewBox="0 0 200 92" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><ellipse cx="100" cy="86" rx="88" ry="6" fill="${INK}" opacity=".25"/>${toyPic(`racers/${name.toLowerCase()}`, 100, 89, WIDE[name], `<path d="M8 34h16v26H8z" fill="${INK}"/><path d="M4 26h28v11H4z" fill="${colour}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M18 70V46c14-2 32-4 44-20 18-10 48-10 62 4l14 12c24 2 46 8 54 20v8z" fill="${colour}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M74 42c8-12 34-12 44 0z" fill="${PAL.sky}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M140 54h46" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/><circle cx="46" cy="70" r="17" fill="${INK}"/><circle cx="46" cy="70" r="7" fill="${PAL.silver}"/><circle cx="158" cy="70" r="17" fill="${INK}"/><circle cx="158" cy="70" r="7" fill="${PAL.silver}"/><circle cx="98" cy="60" r="15" fill="#fff" stroke="${INK}" stroke-width="3"/>`, true)}</svg>`;

export function spellingRacers(): CabinetGame {
  let kit: Kit, field: HTMLElement, laps: number[] = [], q: ArcadeQ;
  const racer = (i: number): HTMLElement => {
    const s = document.createElement('span'); s.className = 'sr-car';
    const n = document.createElement('i'); n.textContent = String(laps[i] ?? 0);
    s.append(toy(carSvg(RACERS[i])), n); return s;
  };
  const lap = async (el: Element | null | undefined, ms: number) => {
    const w = field.clientWidth || 800;
    await act(kit, el, [{ transform: 'none' }, { transform: `translateX(${w}px)` }], ms * 0.5, { stay: true, easing: 'ease-in' });
    await act(kit, el, [{ transform: `translateX(${-w}px)` }, { transform: 'none' }], ms * 0.5, { stay: true, easing: 'ease-out' });
  };

  return {
    id: 'spell',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('spelling-racers');
      const track = document.createElement('div'); track.className = 'sr-track'; track.append(document.createElement('i'));
      f.append(track);
      laps = RACERS.map(() => 0);
    },
    present(x) {
      q = x;
      const n = x.choices!.length, slots = rowOf(n, { y: 0.52, w: Math.min(0.31, 0.92 / n), h: 0.94, from: 0.02, to: 0.98 });
      return x.choices!.map((value, i): Target => ({
        value, slot: slots[i],
        paint(el) {
          el.dataset.racer = String(i);
          const s = document.createElement('span'); s.className = 'sr-racer';
          const flag = document.createElement('span'); flag.className = 'sr-flag';
          const t = document.createElement('b'); t.textContent = value; if (value.length > 8) t.className = 'long';
          flag.append(t); s.append(flag, racer(i)); el.append(s);
        },
      }));
    },
    async right(_v, o) {
      const el = o.el, i = Number(el?.dataset.racer ?? 0);
      if (!el) return;
      sfx('nitro');
      await lap(el.firstElementChild, kit.timed ? 380 : 880);
      laps[i]++;
      const n = el.querySelector('.sr-car i')!; n.textContent = String(laps[i]);
      void act(kit, n, [{ scale: 1 }, { scale: 1.6 }, { scale: 1 }], 260);
      sfx('ding', laps[i]);
    },
    // Then the word is spelt out, one letter at a time, on the flag
    after() {
      const t = field.querySelector<HTMLElement>('.la-target[data-right="true"] .sr-flag b');
      if (!t) return null;
      const letters = q.answer.split('');
      t.replaceChildren(...letters.map((ch, i) => { const l = document.createElement('span'); l.textContent = ch; l.style.setProperty('--i', String(i)); return l; }));
      t.classList.add('spelt');
      return { say: `${q.answer}. ${letters.join(', ')}.` };
    },
    miss(_v, o) {
      sfx('skid');
      void act(kit, o.el?.querySelector('.sr-car'), [{ transform: 'none' }, { transform: 'translateY(-14%) rotate(-3deg)' }, { transform: 'none' }, { transform: 'translateX(2%)' }, { transform: 'none' }], 380);
    },
    reveal(value) {
      const el = [...field.querySelectorAll('.la-target')].find((b) => b.getAttribute('aria-label') === value);
      void act(kit, el?.querySelector('.sr-flag'), [{ transform: 'none' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }], 600);
    },
    async end() {
      // The car that carried the most right spellings goes round again
      const best = laps.indexOf(Math.max(...laps)), s = racer(best);
      s.classList.add('sr-winner'); field.append(s);
      sfx('nitro');
      burst(kit, field, s, PAL.yellow, 14, 170);
      await lap(s, 1500);
      burst(kit, field, s, PAL.pink, 14, 170); sfx('cheer');
      await kit.wait(600);
    },
    dispose() { laps = []; },
  };
}
