/** The Puzzle Lane map: a road through the six neighbourhoods. Ones not open yet are wrapped up like a present. */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { h, htmlEl } from '../../ui/dom';
import { speak } from '../speech';
import type { Desk } from './agency';
import { layeredSvg } from '../spell/sprites';
import * as A from './art';
import { steps } from './sounds';
import { openCase } from './case';
import { friendById, friendPic, FRIENDS } from './friends';
import { detectiveOf, isOpen, nextStory, solvedIn } from './save';
import { thing } from './scenes';
import { HOODS, hoodOf, storiesIn } from './stories';

/** The middle of each neighbourhood on the road, in a strip 1500 by 300. */
const AT: [number, number][] = [[140, 120], [390, 178], [640, 116], [890, 180], [1130, 118], [1370, 170]];
const ROAD = `M-20 ${AT[0][1] + 60}` + AT.map(([x, y]) => ` S${x - 70} ${y + 74} ${x} ${y + 74}`).join('') + ' S1480 250 1530 230';
const ROOFS = ['#E5484D', '#2EC4B6', '#8B5CF6'];

function houses(i: number): string {
  const hood = HOODS[i], ink = `stroke="${A.INK}" stroke-width="3" stroke-linejoin="round"`;
  const one = (x: number, w: number, t: number, k: number) => `<path d="M${x} 92V${t}h${w}v${92 - t}z" fill="${hood.colour}" ${ink}/><path d="M${x - 6} ${t}l${w / 2 + 6}-26 ${w / 2 + 6} 26z" fill="${ROOFS[(i + k) % 3]}" ${ink}/><path d="M${x + w / 2 - 7} 92V${t + 18}h14v${74 - t}z" fill="#FFF8EC" ${ink}/>`;
  return layeredSvg(`<svg viewBox="0 0 160 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${one(12, 36, 50, 0)}${one(110, 36, 54, 1)}${one(54, 50, 40, 2)}</svg>`, 'dt_bits', hood.scene.replace('scene', 'bit_hood'), 80, 48, 0.42);
}
const present = layeredSvg(`<svg viewBox="0 0 160 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M24 30h112v64H24z" fill="#FFF8EC" stroke="#D9C9A8" stroke-width="4"/><path d="M80 30v64M24 60h112" stroke="#F2729B" stroke-width="12"/><path d="M80 30Q50 0 48 18t32 12Q110 0 112 18T80 30z" fill="#F2729B" stroke="#B5523B" stroke-width="3" stroke-linejoin="round"/></svg>`, 'dt_bits', 'bit_hood_wrapped', 80, 48, 0.42);

export function openMap(d: Desk, justOpened?: number): void {
  const live = d.go('map'), { c, s } = d, save = detectiveOf(c), next = nextStory(save), here = hoodOf(next);
  let busy = false;
  const token = h('span', { class: 'dt-token', html: A.DOT, style: `left:${AT[save.hood][0]}px;top:${AT[save.hood][1]}px` });
  const walkTo = (i: number, then: () => void) => {
    if (busy) return;
    busy = true; if (i === save.hood) sfx('tap'); else steps(Math.min(6, 2 + Math.abs(i - save.hood))); token.classList.add('walk');
    token.style.left = `${AT[i][0]}px`; token.style.top = `${AT[i][1]}px`;
    save.hood = i;
    d.later(() => { if (live()) then(); }, isCalm() ? 0 : 620);
  };
  const hoods = HOODS.map((hood, i) => {
    const open = isOpen(save, i), n = solvedIn(save, i);
    const faces = FRIENDS.filter((f) => f.hood === hood.id).map((f) => h('i', { class: save.friends.includes(f.id) ? '' : 'grey', html: friendPic(f.id) }));
    const b = h('button', { class: `dt-hood${open ? '' : ' wrapped'}${i === here ? ' here' : ''}${i === justOpened ? ' new' : ''}`, type: 'button', 'data-hood': hood.id, style: `left:${AT[i][0]}px;top:${AT[i][1]}px;--hood:${hood.colour};--done:${n / 7}`, 'aria-label': open ? `${hood.name}, ${n} of 7 solved` : `${hood.name}, not open yet` },
      h('span', { class: 'dt-houses', html: open ? houses(i) + thing(hood.hotspots[2].name) : present }), h('b', {}, hood.name),
      h('span', { class: 'dt-hood-row' }, open ? h('span', { class: 'dt-ring' }, h('em', {}, String(n))) : null, h('span', { class: 'dt-faces' }, ...faces)));
    b.addEventListener('click', () => {
      if (!open) { sfx('boing'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); void speak('Solve the cases before it to open this one!'); return; }
      walkTo(i, () => (n < 7 ? openCase(d, nextStory(save, i).id) : files(d, i)));
    });
    return b;
  });
  const lens = h('span', { class: 'dt-next', 'aria-hidden': 'true', html: A.LENS, style: `left:${AT[here][0] + 74}px;top:${AT[here][1] - 66}px` });
  const strip = h('div', { class: 'dt-lane' }, h('div', { class: 'dt-lane-in' }, htmlEl(`<svg class="dt-road" viewBox="0 0 1500 300" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="${ROAD}" fill="none" stroke="#D9C9A8" stroke-width="46" stroke-linecap="round"/><path d="${ROAD}" fill="none" stroke="#FFF8EC" stroke-width="5" stroke-dasharray="18 16"/></svg>`), ...hoods, lens, token));
  s.main.replaceChildren(strip);
  const see = justOpened ?? here, target = AT[see][0];
  strip.scrollLeft = Math.max(0, target - strip.clientWidth / 2);
  const line = justOpened !== undefined ? `Look! ${HOODS[justOpened].name} is open now!` : 'This is Puzzle Lane. Tap the magnifier for the next mystery.';
  s.setAgain(() => void speak(line)); void speak(line);
  hoods[here].focus({ preventScroll: true });
}

/** A neighbourhood that is all solved: its seven files, to play any of them again. */
function files(d: Desk, i: number): void {
  d.go('map');
  const { c, s } = d, save = detectiveOf(c), line = 'Pick a mystery to solve again!';
  s.main.replaceChildren(h('div', { class: 'dt-files', style: `--hood:${HOODS[i].colour}` }, h('h2', {}, HOODS[i].name), h('div', { class: 'dt-files-row' }, ...storiesIn(i).map((st) => {
    const b = h('button', { class: `dt-filecard${save.solved.includes(st.id) ? '' : ' new'}`, type: 'button', 'data-story': st.id }, h('span', { html: friendPic(st.friend) }), h('b', {}, st.title));
    b.setAttribute('aria-label', `${st.title}, with ${friendById(st.friend)!.name}`);
    b.addEventListener('click', () => { sfx('tap'); openCase(d, st.id); });
    return b;
  }))));
  s.setAgain(() => void speak(line)); void speak(line);
  (s.main.querySelector('.dt-filecard') as HTMLElement).focus({ preventScroll: true });
}
