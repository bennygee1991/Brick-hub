/**
 * Token Pusher (Mixed Bag): each right answer drops a token in at the top, the shelf pushes, and one
 * thing goes over the edge: a token, or every fourth time a prize worth two. What falls is decided by
 * the count of right answers alone (`pushedOff` in state.ts), never by chance. A miss drops nothing.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { toyPic } from '../art';
import { act, gridOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
const token = (r: number) => toyPic('penny/token', 0, 0, r * 2.150, `<circle r="${r}" fill="${PAL.yellow}" stroke="${INK}" stroke-width="2.5"/><circle r="${r * 0.68}" fill="none" stroke="${PAL.orange}" stroke-width="2"/><path d="M0 ${-r * 0.42}l${r * 0.13} ${r * 0.28} ${r * 0.3} ${r * 0.04}-${r * 0.22} ${r * 0.21} ${r * 0.06} ${r * 0.3}-${r * 0.27}-${r * 0.15}-${r * 0.27} ${r * 0.15} ${r * 0.06}-${r * 0.3}-${r * 0.22}-${r * 0.21} ${r * 0.3}-${r * 0.04}z" fill="${PAL.orange}"/>`);
const coin = (x: number, y: number, r = 14) => `<g transform="translate(${x} ${y}) scale(1 .62)">${token(r)}</g>`;
const PRIZE = toyPic('pusher/gift', 0, 17, 40, `<path d="M-15-8h30l-4 24h-22z" fill="${PAL.pink}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M0-8v24M-16-8h32" stroke="${PAL.butter}" stroke-width="5"/><path d="M0-9c-14-2-15-15-6-15 5 0 6 8 6 15 0-7 1-15 6-15 9 0 8 13-6 15z" fill="${PAL.butter}" stroke="${INK}" stroke-width="2.5"/>`, true);
const TOY_CAR = toyPic('racers/pip', 0, 13, 40, `<path d="M-20 6v-7l8-2 5-8h13l6 8 8 2v7z" fill="${PAL.blue}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="-11" cy="7" r="5" fill="${INK}"/><circle cx="11" cy="7" r="5" fill="${INK}"/>`, true);
const TOY_STAR = toyPic('claw/star', 0, 0, 34, `<path d="M0-16l5 10 11 1.500-8 7.500 2 11-10-5-10 5 2-11-8-7.500 11-1.500z" fill="${PAL.green}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);

const MACHINE = `<svg viewBox="0 0 360 250" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
${toyPic('pusher/machine', 180, 125, 350, `<rect x="6" y="6" width="348" height="238" rx="24" fill="${PAL.red}" stroke="${INK}" stroke-width="5"/><rect x="26" y="42" width="308" height="140" rx="12" fill="${PAL.plum}" stroke="${INK}" stroke-width="4"/>
${Array.from({ length: 11 }, (_, i) => `<circle cx="${38 + i * 28.4}" cy="24" r="6" fill="${i % 2 ? PAL.butter : PAL.yellow}"/>`).join('')}
<rect x="156" y="34" width="48" height="13" rx="6" fill="${INK}"/><rect x="163" y="38" width="34" height="5" rx="2.500" fill="${PAL.butter}"/><rect x="70" y="198" width="220" height="38" rx="14" fill="${INK}"/><rect x="77" y="204" width="206" height="26" rx="10" fill="${PAL.navy}"/>`)}
<g class="shelf">${toyPic('pusher/shelf', 180, 95, 284, `<path d="M52 66h256l12 48H40z" fill="${PAL.lilac}" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M40 114h280v14H40z" fill="${PAL.purple}" stroke="${INK}" stroke-width="3.500"/>`)}${[[82, 90], [112, 102], [146, 86], [214, 100], [252, 88], [286, 102]].map(([x, y]) => coin(x, y)).join('')}</g>
${toyPic('pusher/low', 180, 157, 298, `<path d="M36 128h288v52H36z" fill="${PAL.mint}"/><path d="M34 176h292v10H34z" fill="${PAL.leaf}" stroke="${INK}" stroke-width="3"/>`)}
${[[60, 146], [92, 158], [122, 144], [150, 162], [212, 160], [240, 146], [300, 158], [272, 164], [66, 168]].map(([x, y]) => coin(x, y)).join('')}
<g transform="translate(182 146)">${TOY_CAR}</g><g transform="translate(300 138) scale(.9)">${TOY_STAR}</g><g transform="translate(108 164) scale(.8)">${PRIZE}</g>
<g class="won"></g>
<g class="drop" opacity="0">${token(15)}</g><g class="off" opacity="0">${token(15)}</g><g class="prize" opacity="0">${PRIZE}</g></svg>`;

export function tokenPusher(): CabinetGame {
  let kit: Kit, field: HTMLElement, machine: HTMLElement, won = 0;
  const part = (c: string) => machine.querySelector<SVGGElement>(`.${c}`)!;
  const show = () => {
    part('won').innerHTML = Array.from({ length: Math.min(won, 14) }, (_, i) => `<g transform="translate(${90 + i * 14} 217) scale(.7)">${token(14)}</g>`).join('');
  };

  return {
    id: 'mixed',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('token-pusher');
      machine = toy(MACHINE, 'tp-machine');
      f.append(machine);
    },
    present(q) {
      const pick = q.input === 'choice' && q.choices;
      field.classList.toggle('picking', !!pick);
      if (!pick) return [];
      const slots = gridOf(q.choices!.length, { left: 0.43, right: 0.985, top: 0.05, bottom: 0.95 });
      return q.choices!.map((value, i): Target => ({
        value, slot: slots[i],
        paint(el) { const s = document.createElement('span'); s.className = 'la-card'; const t = document.createElement('b'); t.textContent = value; s.append(t); el.append(s); },
      }));
    },
    async right(_v, o) {
      const bonus = o.bonus ?? 0, quick = kit.timed;
      if (!bonus) { await kit.wait(200); return; }
      sfx('coin');
      const x = 110 + ((won * 53) % 140);
      await act(kit, part('drop'), [{ transform: 'translate(180px, 40px)', opacity: 1 }, { transform: `translate(${x}px, 96px) rotate(200deg) scale(1, .62)`, opacity: 1 }], quick ? 140 : 300, { stay: true, easing: 'ease-in' });
      sfx('block');
      void act(kit, part('shelf'), [{ transform: 'none' }, { transform: 'translateY(12px)' }, { transform: 'none' }], quick ? 150 : 260);
      await kit.wait(quick ? 70 : 130);
      const off = part(bonus > 1 ? 'prize' : 'off');
      await act(kit, off, [{ transform: `translate(${x + 40}px, 166px)`, opacity: 1 }, { transform: `translate(${x + 44}px, 178px)`, opacity: 1 }, { transform: `translate(${Math.min(270, 90 + won * 14)}px, 216px) scale(.8)`, opacity: 1 }], quick ? 180 : 330, { stay: true, easing: 'ease-in' });
      for (const p of ['drop', 'off', 'prize']) part(p).getAnimations?.().forEach((a) => a.cancel());
      won += bonus; show();
      sfx(bonus > 1 ? 'sparkle' : 'ding');
    },
    miss(_v, o) {
      sfx('block');
      if (o.el?.classList.contains('la-target')) void act(kit, o.el.firstElementChild, [{ transform: 'none' }, { transform: 'translateX(-4%)' }, { transform: 'translateX(4%)' }, { transform: 'none' }], 300);
    },
    reveal() { sfx('chirp'); },
    async end() {
      const heap = part('won');
      sfx('coin');
      void act(kit, heap, [{ transform: 'none', opacity: 1 }, { transform: 'translate(150px, -190px)', opacity: 0 }], 900, { stay: true, easing: 'ease-in' });
      for (let i = 0; i < Math.min(won, 6); i++) { sfx('ding', i * 2); await kit.wait(150); }
      await kit.wait(500);
    },
    dispose() { won = 0; },
  };
}
