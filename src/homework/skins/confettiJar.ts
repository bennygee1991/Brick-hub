/** A glass jar that gets a scoop of confetti for each right answer, and bubbles over at the end. */
import { bits } from '../../core/calm';
import { PAL } from '../../core/palette';
import { htmlEl } from '../../ui/dom';
import { play, type RoundSkin } from './skin';

const NS = 'http://www.w3.org/2000/svg';
const COLOURS = [PAL.pink, PAL.yellow, PAL.blue, PAL.green, PAL.lilac, PAL.orange];
/** The inside of the jar, in the drawing's own units. */
const IN = { x: 356, w: 88, top: 58, bottom: 190 };
/** Pieces in one scoop. */
export const SCOOP = 12;

const DRAWING = `<svg viewBox="0 0 800 200" class="skin-jar" aria-hidden="true" xmlns="${NS}">
  <ellipse cx="400" cy="194" rx="92" ry="6" fill="${PAL.ink}" opacity=".12"/>
  <g class="jar">
    <path d="M364 46h72v10q18 6 18 26v88q0 24-24 24h-60q-24 0-24-24V82q0-20 18-26z" fill="${PAL.white}" opacity=".75"/>
    <g class="fill"></g>
    <path d="M364 46h72v10q18 6 18 26v88q0 24-24 24h-60q-24 0-24-24V82q0-20 18-26z" fill="none" stroke="${PAL.sky}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M360 88v64" stroke="${PAL.white}" stroke-width="8" stroke-linecap="round" opacity=".9"/>
    <rect x="356" y="36" width="88" height="14" rx="7" fill="${PAL.sky}"/>
  </g>
  <g class="over"></g>
</svg>`;

export function confettiJar(): RoundSkin {
  let fill: SVGGElement, over: SVGGElement, jar: SVGGElement, total = 1, scoops = 0;
  const piece = (x: number, y: number, k: number): SVGRectElement => {
    const r = document.createElementNS(NS, 'rect');
    for (const [a, v] of Object.entries({ x: x - 5, y: y - 4, width: 10, height: 8, rx: 2.5, fill: COLOURS[k % COLOURS.length], transform: `rotate(${(k * 47) % 180} ${x} ${y})` })) r.setAttribute(a, String(v));
    return r;
  };
  return {
    mount(strip, o) {
      total = Math.max(1, o.total);
      strip.append(htmlEl(DRAWING));
      fill = strip.querySelector('.fill')!; over = strip.querySelector('.over')!; jar = strip.querySelector('.jar')!;
      jar.style.transformBox = 'fill-box'; jar.style.transformOrigin = '50% 100%';
    },
    question() { /* the jar just waits */ },
    right() {
      const n = bits(SCOOP), deep = (IN.bottom - IN.top) / total, base = IN.bottom - scoops * deep;
      const scoop = document.createElementNS(NS, 'g');
      scoop.setAttribute('class', 'scoop');
      for (let i = 0; i < n; i++) {
        // Spread over the whole layer, so the jar fills evenly however many questions there are
        const p = piece(IN.x + 6 + ((i * 0.618 + scoops * 0.31) % 1) * (IN.w - 12), base - 5 - ((i + 0.5) / n) * Math.max(1, deep - 4), i + scoops);
        // Falling is a move of the whole piece, not a new place for it: the jar is right even if nothing animates
        const holder = document.createElementNS(NS, 'g');
        holder.append(p); scoop.append(holder);
        play(holder, [{ transform: `translate(${(i - n / 2) * 2}px, ${-base}px)` }, { transform: 'translate(0, 0)' }], 420, { delay: i * 22, easing: 'cubic-bezier(.4,0,.8,.6)' });
      }
      fill.append(scoop);
      scoops++;
      play(jar, [{ transform: 'scale(1)' }, { transform: 'scale(1.04, .97)', offset: 0.6 }, { transform: 'scale(1)' }], 260, { delay: 420 });
    },
    miss() {
      play(jar, [{ transform: 'rotate(0)' }, { transform: 'rotate(-2.5deg)' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(0)' }], 200);
    },
    end(stars) {
      const n = bits(14 * Math.max(1, stars));
      let last: Animation | null = null;
      for (let i = 0; i < n; i++) {
        const p = document.createElementNS(NS, 'g');
        p.append(piece(400, 44, i));
        over.append(p);
        const side = ((i * 0.618) % 1) * 2 - 1, up = 20 + ((i * 7) % 5) * 5;
        const a = play(p, [
          { transform: 'translate(0, 20px)', opacity: 0 },
          { transform: `translate(${side * 60}px, ${-up}px)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${side * 230}px, ${120 + up}px)`, opacity: 0 },
        ], 900, { delay: i * 16, fill: 'both' });
        if (a) last = a; else p.remove();
      }
      play(jar, [{ transform: 'scale(1)' }, { transform: 'scale(.95, 1.08)', offset: 0.3 }, { transform: 'scale(1)' }], 500);
      return last ? last.finished.then(() => { over.replaceChildren(); }, () => {}) : Promise.resolve();
    },
    dispose() { fill?.replaceChildren(); over?.replaceChildren(); },
  };
}
