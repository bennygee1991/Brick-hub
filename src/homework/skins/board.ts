/** A slice of the region's wooden board: Fidget's pawn hops one space for each right answer, towards a little chest. It never goes back. */
import { sfx, tune } from '../../core/audio';
import { PAL } from '../../core/palette';
import { htmlEl } from '../../ui/dom';
import { FIDGET_PAWN as PAWN } from '../quest/pawns';
import { chestPic, dicePic, dustPic, spacePic, stripPic } from '../quest/blender';
import { pawnMoments, type PawnMoments } from '../quest/pawnComesAlive';
import { REGIONS } from '../quest/regions';
import { play, type RoundSkin } from './skin';

const NS = 'http://www.w3.org/2000/svg', INK = PAL.ink;
/** The middle of the path, and how many spaces fit across the strip at once (fewer and bigger for the youngest). */
const PATH = 138, FIT = { young: 6, older: 9 };

const CHEST = chestPic(0, 50, `<rect x="-22" y="-26" width="44" height="26" rx="4" fill="${PAL.wood}" stroke="${INK}" stroke-width="3.5"/><path d="M-22 -13h44" stroke="${PAL.oak}" stroke-width="4"/><g class="chest-lid"><path d="M-24 -25c0-22 48-22 48 0z" fill="${PAL.oak}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></g><rect x="-5" y="-30" width="10" height="11" rx="3" fill="${PAL.yellow}" stroke="${INK}" stroke-width="2.5"/>`);
const STAR = `<path d="M0 -22l6.5 14 15 2-11 10.500 3 15L0 12l-13.500 7.500 3-15-11-10.500 15-2z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="3.5" stroke-linejoin="round"/>`;

export function board(): RoundSkin {
  let root: SVGSVGElement, world: SVGGElement, pawn: SVGGElement, spaces: SVGGElement[] = [];
  let moments: PawnMoments | null = null;
  let at = 0, last = 0, fit = FIT.older, calm = false, big = 1;
  const gap = () => 800 / fit;
  const xAt = (i: number) => gap() * (i + 0.5);
  /** The path slides along so the pawn always has spaces ahead of it. */
  const slide = (i: number) => -gap() * Math.max(0, Math.min(last + 1 - fit, i - fit + 3));
  const pivot = (e: SVGElement, origin: string) => { e.style.transformBox = 'fill-box'; e.style.transformOrigin = origin; };
  /** On the last space it stands beside the chest. */
  const x = (i: number) => xAt(i) - (i === last ? 30 * big : 0);
  const stand = (i: number) => `translate(${x(i)}px, ${PATH}px)`;
  /** One dot for every step so far, for a child who doesn't read numbers yet. */
  const dots = (n: number) => { const r = 3.3, per = n <= 3 ? 3 : Math.ceil(n / 2); return Array.from({ length: n }, (_, k) => { const row = Math.floor(k / per), inRow = row ? n - per : Math.min(n, per); return `<circle cx="${((k % per) - (inRow - 1) / 2) * 9}" cy="${n > per ? row * 10 - 5 : 0}" r="${r}" fill="${INK}"/>`; }).join(''); };

  return {
    mount(strip, o) {
      calm = o.calm; last = Math.max(1, o.total); fit = Math.min(last + 1, o.young ? FIT.young : FIT.older); big = o.young ? 1.25 : 1;
      const rg = REGIONS.find((x) => x.id === o.place), [land, accent] = rg?.look ?? [PAL.grass, PAL.leaf];
      const R = o.young ? 34 : 27;
      const hill = (x: number, w: number, t: number) => `<ellipse cx="${x}" cy="104" rx="${w}" ry="${t}" fill="${accent}" opacity=".45"/>`;
      const drawn = `<rect width="800" height="200" fill="${land === PAL.sky ? PAL.glass : PAL.sky}"/>${hill(150, 190, 46)}${hill(560, 260, 62)}<rect y="92" width="800" height="110" fill="${land}"/>${o.art ? o.art.replace('<svg ', '<svg x="345" y="2" width="110" height="100" ') : ''}`;
      strip.append(htmlEl(`<svg viewBox="0 0 800 200" class="skin-board" aria-hidden="true" xmlns="${NS}">
        <defs><clipPath id="mq-board"><rect x="8" y="8" width="784" height="184" rx="18"/></clipPath></defs>
        <rect x="2" y="2" width="796" height="196" rx="24" fill="${PAL.oak}" stroke="${PAL.wood}" stroke-width="4"/>
        <g clip-path="url(#mq-board)">${rg ? stripPic(rg.id, PATH, drawn) : drawn}
          ${calm ? '' : dicePic()}
          <g class="along"><path d="M${xAt(0)} ${PATH}H${xAt(last)}" stroke="${PAL.cream}" stroke-width="10" stroke-dasharray="2 16" stroke-linecap="round" opacity=".9"/>
            ${Array.from({ length: last + 1 }, (_, i) => `<g class="space${i ? '' : ' lit'}" fill="${i ? PAL.cream : PAL.butter}">${spacePic(xAt(i), PATH, R, i === last, `<circle cx="${xAt(i)}" cy="${PATH}" r="${R}" stroke="${INK}" stroke-width="4"/>`)}</g>${o.young && i ? `<g transform="translate(${xAt(i)} ${PATH})">${dots(i)}</g>` : ''}`).join('')}
            <g class="chest" transform="translate(${xAt(last) + 24} ${PATH + 4})">${CHEST}</g>
            ${calm ? '' : `<g class="puff">${dustPic()}</g>`}
            <g class="pawn"><g class="lean"><g transform="scale(${big})">${PAWN}</g></g></g>
          </g></g><rect x="8" y="8" width="784" height="184" rx="18" fill="none" stroke="${INK}" stroke-width="3"/>
      </svg>`));
      root = strip.querySelector('svg.skin-board')!;
      world = root.querySelector('.along')!; pawn = root.querySelector('.pawn')!; spaces = [...root.querySelectorAll<SVGGElement>('.space')];
      pawn.style.transform = stand(0);
      if (!calm && !o.story) moments = pawnMoments(strip, root, pawn);
      pivot(root.querySelector('.lean')!, '50% 100%'); const lid = root.querySelector<SVGGElement>('.chest-lid'); if (lid) pivot(lid, '0% 100%');
      root.querySelectorAll<SVGGElement>('.ear').forEach((e, i) => pivot(e, i ? '0% 100%' : '100% 100%'));
    },
    // The pawn waits where it is
    question() { moments?.stop(); },
    right() {
      moments?.stop();
      if (at >= last) return;
      const from = at, to = ++at, ms = calm ? 467 : 400;
      sfx('block'); tune([0, 5, 2, 7, 4], { step: 0.045, type: 'triangle', volume: 0.05 });
      pawn.style.transform = stand(to); pawn.dataset.at = String(to);
      const mid = `translate(${(x(from) + x(to)) / 2}px, ${PATH - (big > 1 ? 24 : 44)}px)`;
      play(pawn, [{ transform: stand(from), easing: 'ease-out' }, { transform: mid, easing: 'ease-in' }, { transform: stand(to) }], ms);
      if (!calm) play(root.querySelector('.lean')!, [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.18, .78)' }, { transform: 'scale(1, 1)' }], 180, { delay: ms });
      world.style.transform = `translateX(${slide(to)}px)`;
      if (slide(to) !== slide(from)) play(world, [{ transform: `translateX(${slide(from)}px)` }, { transform: `translateX(${slide(to)}px)` }], ms);
      const s = spaces[to];
      const puff = root.querySelector<SVGGElement>('.puff');
      if (puff) { puff.classList.remove('go'); void puff.getBoundingClientRect(); puff.style.transform = stand(to); puff.classList.add('go'); }
      s.classList.add('lit'); s.setAttribute('fill', PAL.butter);
      play(s, [{ fill: PAL.cream }, { fill: PAL.cream, offset: 0.9 }, { fill: PAL.butter }], ms);
      // Not on the first answer, nor the last, when the chest opens
      if (to > 1 && to < last) return moments?.maybe(x(to) + slide(to), PATH);
    },
    miss() {
      play(root.querySelector('.lean')!, [0, -7, 6, -3, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 420);
      root.querySelectorAll('.ear').forEach((e, i) => play(e, [0, 1, 1, 0].map((k) => ({ transform: `rotate(${(i ? 1 : -1) * k * 55}deg)` })), 1000));
    },
    end() {
      moments?.stop();
      // The chest is always opened, wherever the pawn has got to
      const lid = root.querySelector<SVGGElement>('.chest-lid'), chest = root.querySelector<SVGGElement>('.chest')!;
      const home = slide(last), was = slide(at);
      world.style.transform = `translateX(${home}px)`;
      if (home !== was) play(world, [{ transform: `translateX(${was}px)` }, { transform: `translateX(${home}px)` }], 350);
      const star = document.createElementNS(NS, 'g');
      star.setAttribute('class', 'prize'); star.innerHTML = STAR;
      star.style.transform = 'translate(0, -72px)';
      chest.insertBefore(star, chest.firstChild);
      // The picture's lid goes up by itself (style sheet); the drawing's is turned here
      setTimeout(() => chest.classList.add('open'), 400);
      if (!calm) pawn.classList.add('cheer');
      if (lid) lid.style.transform = 'rotate(-38deg)';
      if (lid) play(lid, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-38deg)' }], 300, { delay: 400 });
      tune([0, 4, 7, 12], { step: 0.1, volume: 0.08 });
      const a = play(star, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translate(0, -14px) scale(.2)' }, { transform: 'translate(0, -80px) scale(1.25)', offset: 0.7 }, { transform: 'translate(0, -72px) scale(1)' }], 600, { delay: 550 });
      return a ? a.finished.then(() => new Promise<void>((ok) => { setTimeout(ok, 500); }), () => {}) : Promise.resolve();
    },
    dispose() { moments?.stop(); root?.remove(); },
  };
}
