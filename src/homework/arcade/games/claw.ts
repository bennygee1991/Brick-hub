/**
 * The Second-Go Claw (Try Again): a capsule for every question waiting. A right answer first time and
 * the claw lifts a capsule out, always, and a tiny toy hops from it. A right answer after a miss and it
 * is put gently back for another day. The claw never slips, and the toys come in turn, not by chance.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { dress } from '../../../core/spriteImage';
import { colourName, toyPic } from '../art';
import { visualSvg } from '../../visuals';
import { act, burst, gridOf, rowOf, toy, type CabinetGame, type Kit, type Target } from './game';
import { duckSvg } from './duckDip';

const INK = PAL.ink, COLOURS = [PAL.blue, PAL.pink, PAL.green, PAL.yellow, PAL.orange, PAL.purple];
export const MAX_CAPSULES = 20;
const R = 15;
/** Where each capsule lies in the heap, the bottom row first. */
export const HEAP: [number, number][] = [7, 6, 4, 3].flatMap((n, row) => Array.from({ length: n }, (_, i): [number, number] => [124 + (i - (n - 1) / 2) * 29, 206 - row * 25]));
const capsule = (i: number): string => toyPic(`claw/cap_${colourName(COLOURS[i % COLOURS.length])}`, 0, 0, 32, `<path d="M${-R} 0a${R} ${R} 0 0 1 ${R * 2} 0z" fill="#fff" fill-opacity=".85" stroke="${INK}" stroke-width="2.500"/><path d="M${-R} 0a${R} ${R} 0 0 0 ${R * 2} 0z" fill="${COLOURS[i % COLOURS.length]}" stroke="${INK}" stroke-width="2.500"/><path d="M-8-6q3-5 8-5" fill="none" stroke="${PAL.sky}" stroke-width="2.500" stroke-linecap="round"/>`);

/** The machine's little picture on the arcade floor, with a capsule for each question waiting (in a 64 x 48 box). */
export const clawScreen = (n: number): string => {
  const at = [7, 6, 4, 3].flatMap((k, row) => Array.from({ length: k }, (_, i) => [32 + (i - (k - 1) / 2) * 8, 43 - row * 7]));
  return `<path d="M32 1v7M26 14c0-8 12-8 12 0M26 13l2 4M38 13l-2 4" fill="none" stroke="${PAL.slate}" stroke-width="2.600" stroke-linecap="round"/>${at.slice(0, Math.min(n, MAX_CAPSULES)).map(([x, y], i) => `<g class="cap" transform="translate(${x} ${y})"><circle r="3.900" fill="#fff" stroke="${INK}" stroke-width="1.200"/><path d="M-3.900 0a3.900 3.900 0 0 0 7.800 0z" fill="${COLOURS[i % COLOURS.length]}" stroke="${INK}" stroke-width="1.200"/></g>`).join('')}`;
};

const MACHINE = `<svg viewBox="0 0 270 270" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
${toyPic('claw/machine', 135, 135, 264, `<rect x="5" y="5" width="260" height="260" rx="24" fill="${PAL.red}" stroke="${INK}" stroke-width="5"/><rect x="19" y="33" width="232" height="190" rx="10" fill="${PAL.sky}" stroke="${INK}" stroke-width="4"/><rect x="21" y="35" width="228" height="8" fill="${PAL.steel}"/><path d="M36 60l22-14M34 92l52-38" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M227 160h22v61h-22z" fill="${PAL.navy}"/><path d="M225 156v65" stroke="${INK}" stroke-width="4"/><rect x="24" y="232" width="150" height="24" rx="10" fill="${INK}"/><circle cx="46" cy="244" r="7" fill="${PAL.yellow}"/><circle cx="70" cy="244" r="7" fill="${PAL.blue}"/><path d="M110 249v-13" stroke="${PAL.silver}" stroke-width="5"/><circle cx="110" cy="233" r="7" fill="${PAL.pink}" stroke="${INK}" stroke-width="2"/><rect x="192" y="230" width="60" height="28" rx="8" fill="${PAL.navy}" stroke="${INK}" stroke-width="3"/>`)}
<g class="bulbs" stroke="${PAL.orange}" stroke-width="1.500">${Array.from({ length: 9 }, (_, i) => `<circle cx="${23 + i * 28}" cy="19" r="6" fill="${PAL.butter}" style="--i:${i}"/>`).join('')}</g>
<g class="caps"></g>
<g class="arm"><path d="M0-190V-28" stroke="${PAL.slate}" stroke-width="5"/><g class="held"></g>${toyPic('claw/claw', 0, -9, 48, `<rect x="-13" y="-32" width="26" height="15" rx="6" fill="${PAL.steel}" stroke="${INK}" stroke-width="3"/><path class="prong a" d="M-9-18c-16 4-18 20-9 30" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path class="prong a" d="M-9-18c-16 4-18 20-9 30" fill="none" stroke="${PAL.silver}" stroke-width="5" stroke-linecap="round"/><path d="M9-18c16 4 18 20 9 30" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M9-18c16 4 18 20 9 30" fill="none" stroke="${PAL.silver}" stroke-width="5" stroke-linecap="round"/>`)}</g></svg>`;
const S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
/** The toys in the capsules, always in this order. They are only for fun. */
export const TOYS: { name: string; art: string }[] = [
  { name: 'duck', art: duckSvg(0) },
  { name: 'star', art: `<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('claw/star', 50, 50, 96, `<path d="M50 8l12 26 29 4-21 20 5 29-25-14-25 14 5-29L9 38l29-4z" fill="${PAL.yellow}" ${S}/>`)}</svg>` },
  { name: 'ball', art: `<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('claw/ball', 50, 50, 90, `<circle cx="50" cy="50" r="40" fill="${PAL.red}" ${S}/><path d="M12 40q38 20 76 0v20q-38 20-76 0z" fill="${PAL.butter}" ${S}/>`)}</svg>` },
  { name: 'car', art: `<svg viewBox="0 0 100 70" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('racers/pip', 50, 68, 88, `<path d="M6 52V34l16-4 10-18h30l14 18 18 4v18z" fill="${PAL.blue}" ${S}/><circle cx="26" cy="54" r="11" fill="${INK}"/><circle cx="74" cy="54" r="11" fill="${INK}"/>`, true)}</svg>` },
  { name: 'frog', art: `<svg viewBox="0 0 100 90" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('frog/frog', 50, 88, 98, `<ellipse cx="50" cy="56" rx="38" ry="28" fill="${PAL.green}" ${S}/><circle cx="30" cy="26" r="13" fill="${PAL.green}" ${S}/><circle cx="70" cy="26" r="13" fill="${PAL.green}" ${S}/><circle cx="30" cy="26" r="5" fill="${INK}"/><circle cx="70" cy="26" r="5" fill="${INK}"/><path d="M34 58q16 12 32 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`, true)}</svg>` },
];

export function claw(): CabinetGame {
  let kit: Kit, field: HTMLElement, machine: HTMLElement, left: number[] = [], asked = new Set<number>(), at = 0, freed = 0;
  const caps = () => machine.querySelector('.caps')!, arm = () => machine.querySelector<SVGGElement>('.arm')!;
  const draw = () => { caps().innerHTML = left.map((i) => `<g class="cap" data-c="${i}" transform="translate(${HEAP[i][0]} ${HEAP[i][1]})">${capsule(i)}</g>`).join(''); void dress(caps()); };
  const spot = (x: number, y: number) => `translate(${x}px, ${y}px)`;
  const HOVER = 84;
  const over = () => HEAP[at]?.[0] ?? 124;

  return {
    id: 'review',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('second-go-claw');
      machine = toy(MACHINE, 'sc-machine');
      f.append(machine);
      left = Array.from({ length: Math.min(MAX_CAPSULES, k.waiting?.() ?? 6) }, (_, i) => i);
      draw();
      arm().style.transform = spot(124, HOVER);
    },
    present(q) {
      const pick = q.input === 'choice' && q.choices, was = over();
      field.classList.toggle('picking', !!pick);
      // The highest capsule not asked about yet
      at = [...left].reverse().find((i) => !asked.has(i)) ?? left[left.length - 1] ?? 0;
      asked.add(at);
      machine.querySelectorAll('.next').forEach((x) => x.classList.remove('next'));
      machine.querySelector(`[data-c="${at}"]`)?.classList.add('next');
      arm().style.transform = spot(over(), HOVER);
      void act(kit, arm(), [{ transform: spot(was, HOVER) }, { transform: spot(over(), HOVER) }], 360);
      if (!pick) return [];
      // Ezra's stand side by side, with room round each
      const n = q.choices!.length, slots = kit.young ? rowOf(n, { y: 0.5, w: 0.54 / n, h: 0.74, from: 0.4, to: 0.985 }) : gridOf(n, { left: 0.4, right: 0.985, top: 0.05, bottom: 0.95 });
      return q.choices!.map((value, i): Target => ({
        value, slot: slots[i],
        paint(el) {
          const s = document.createElement('span'); s.className = 'la-card';
          const pic = q.choiceVisuals?.[i];
          if (pic) s.innerHTML = visualSvg(pic);
          else { const t = document.createElement('b'); t.textContent = value; if (value.length < 4) t.className = 'short'; s.append(t); }
          el.append(s);
        },
      }));
    },
    async right(_v, o) {
      const x = over(), y = HEAP[at]?.[1] ?? 200, held = machine.querySelector('.held')!, cap = machine.querySelector(`[data-c="${at}"]`), quick = o.firstTry ? 1 : 0.9;
      sfx('gear');
      await act(kit, arm(), [{ transform: spot(x, HOVER) }, { transform: spot(x, y) }], 230 * quick, { stay: true });
      cap?.remove(); held.innerHTML = capsule(at); void dress(held); sfx('block');
      await act(kit, arm(), [{ transform: spot(x, y) }, { transform: spot(x, HOVER) }], 190 * quick, { stay: true });
      if (o.firstTry) {
        await act(kit, arm(), [{ transform: spot(x, HOVER) }, { transform: spot(222, HOVER) }], 200, { stay: true });
        held.innerHTML = ''; sfx('pop');
        left = left.filter((i) => i !== at);
        const t = toy(TOYS[freed++ % TOYS.length].art, 'sc-toy'); field.append(t);
        void act(kit, t, [{ transform: 'translateY(0) scale(.2)' }, { transform: 'translateY(-70%) scale(1.15) rotate(-14deg)' }, { transform: 'translateY(0) scale(1) rotate(8deg)' }, { transform: 'translateY(-16%)' }, { transform: 'none' }], 620);
        burst(kit, field, t, PAL.yellow, 6, 50);
        void kit.wait(1500).then(() => t.remove());
        await kit.wait(220);
      } else {
        // Put gently back, for another day
        await act(kit, arm(), [{ transform: spot(x, HOVER) }, { transform: spot(x, y) }], 260, { stay: true });
        held.innerHTML = '';
      }
      arm().getAnimations?.().forEach((a) => a.cancel());
      arm().style.transform = spot(x, HOVER);
      draw();
    },
    miss(_v, o) {
      sfx('block');
      const x = over();
      void act(kit, arm(), [{ transform: spot(x, HOVER) }, { transform: spot(x - 7, HOVER) }, { transform: spot(x + 7, HOVER) }, { transform: spot(x, HOVER) }], 340);
      if (o.el?.classList.contains('la-target')) void act(kit, o.el.firstElementChild, [{ transform: 'none' }, { transform: 'translateX(-4%)' }, { transform: 'translateX(4%)' }, { transform: 'none' }], 300);
    },
    reveal() { sfx('chirp'); },
    async end() {
      if (kit.waiting?.()) { await kit.wait(500); return; }
      // The machine is empty: every bulb chases
      machine.classList.add('chasing');
      sfx('cheer');
      for (const c of [PAL.yellow, PAL.pink, PAL.blue]) { burst(kit, field, machine, c, 10, 170); await kit.wait(450); }
      await kit.wait(700);
    },
    dispose() { left = []; asked = new Set(); },
  };
}
