/**
 * Roll-a-Ball (Mental Maths): a toy lane with a backboard of five rings. A right answer rolls the ball
 * up into one: a high ring first time, the 50 on a run, a lower ring on the second try. The ring points
 * are only for fun: nothing here is a score.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { colourName, toyPic } from '../art';
import { act, between, rowOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
const RINGS: [ring: number, x: number, y: number, r: number, colour: string][] = [[50, 160, 30, 21, PAL.red], [40, 98, 48, 23, PAL.yellow], [30, 222, 48, 23, PAL.blue], [20, 48, 96, 27, PAL.green], [10, 272, 96, 27, PAL.orange]];
const BOARD = `<svg viewBox="0 0 320 136" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('ball/board', 160, 68, 316, `<rect x="4" y="4" width="312" height="128" rx="22" fill="${PAL.cream}" stroke="${PAL.wood}" stroke-width="7"/>`)}
${RINGS.map(([n, x, y, r, c]) => `<g class="ring" data-ring="${n}">${toyPic(`ball/ring_${colourName(c)}`, x, y, r * 2.150, `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${INK}" stroke-width="3"/>`)}<circle class="hole" cx="${x}" cy="${y}" r="${r * 0.66}" fill="${PAL.navy}"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#fff" font-family="inherit">${n}</text></g>`).join('')}
<rect x="112" y="78" width="96" height="42" rx="12" fill="${INK}"/><text class="drum" x="160" y="107" text-anchor="middle" font-size="25" font-weight="800" fill="${PAL.butter}" font-family="inherit">0</text></svg>`;
const BALL = `<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('ball/ball', 50, 50, 94, `<circle cx="50" cy="50" r="45" fill="${PAL.red}" stroke="${INK}" stroke-width="5"/><ellipse cx="34" cy="28" rx="13" ry="8" fill="#fff" opacity=".75" transform="rotate(-32 34 28)"/>`)}</svg>`;

/** Which ring the ball drops into. It never misses the board. */
export function ringFor(o: { firstTry: boolean; streak: number }, turn: number): number {
  if (o.firstTry) return o.streak >= 3 ? 50 : 40;
  return [10, 20, 30][turn % 3];
}

export function rollABall(): CabinetGame {
  let kit: Kit, field: HTMLElement, board: HTMLElement, ball: HTMLElement, points = 0, turn = 0;
  const hit = new Set<number>();
  const ringEl = (n: number) => board.querySelector(`[data-ring="${n}"]`)!;
  const drum = (n: number) => { board.querySelector('.drum')!.textContent = String(n); };

  return {
    id: 'mental',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('roll-a-ball');
      const lane = document.createElement('div'); lane.className = 'rb-lane';
      board = toy(BOARD, 'rb-board');
      ball = toy(BALL, 'rb-ball');
      f.append(lane, board, ball);
    },
    present(q) {
      const pick = q.input === 'choice' && q.choices;
      field.classList.toggle('picking', !!pick);
      ball.getAnimations?.().forEach((a) => a.cancel());
      if (!pick) { void act(kit, ball, [{ transform: 'translate(-50%, 90%)' }, { transform: 'translate(-50%, 0)' }], 220); return []; }
      const n = q.choices!.length, slots = rowOf(n, { y: 0.76, w: 0.15, h: 0.44, from: 0.18, to: 0.82 });
      return q.choices!.map((value, i): Target => ({
        value, slot: slots[i],
        paint(el) {
          const s = document.createElement('span'); s.className = 'rb-pick';
          const t = document.createElement('b'); t.textContent = value; if (value.length > 3) t.className = 'long';
          s.append(toy(BALL), t); el.append(s);
        },
      }));
    },
    async right(_v, o) {
      const ring = ringFor(o, turn++), hole = ringEl(ring).querySelector('.hole')!;
      const b = field.classList.contains('picking') && o.el ? o.el.firstElementChild! : ball, base = b === ball ? 'translate(-50%, 0) ' : '';
      const to = between(b, hole), ms = kit.timed ? 330 : 700;
      sfx('whoosh');
      await act(kit, b, [{ transform: `${base}scale(1)` }, { transform: `${base}translate(${to.x * 0.25}px, ${to.y * 0.55}px) scale(.62) rotate(360deg)`, offset: 0.55 }, { transform: `${base}translate(${to.x}px, ${to.y - 18}px) scale(.42) rotate(520deg)`, offset: 0.85 }, { transform: `${base}translate(${to.x}px, ${to.y}px) scale(.2) rotate(600deg)`, opacity: 0.2 }], ms, { stay: true });
      hit.add(ring); points += ring;
      board.querySelectorAll('.lit').forEach((x) => x.classList.remove('lit'));
      ringEl(ring).classList.add('lit');
      sfx('ding', ring / 10);
      drum(points);
      await kit.wait(kit.timed ? 30 : 160);
    },
    miss(_v, o) {
      sfx('block');
      void act(kit, o.el?.classList.contains('la-target') ? o.el.firstElementChild : ball, field.classList.contains('picking') ? [{ transform: 'none' }, { transform: 'translateX(-8%)' }, { transform: 'translateX(8%)' }, { transform: 'none' }] : [{ transform: 'translate(-50%, 0)' }, { transform: 'translate(-60%, 0)' }, { transform: 'translate(-40%, 0)' }, { transform: 'translate(-50%, 0)' }], 320);
    },
    reveal() { sfx('chirp'); },
    async end() {
      for (const [n] of [...RINGS].reverse()) if (hit.size === RINGS.length || hit.has(n)) { ringEl(n).classList.add('lit'); sfx('ding', n / 10); await kit.wait(170); }
      if (hit.size === RINGS.length) board.classList.add('all');
      for (let i = 1; i <= 8; i++) { drum(Math.round((points * i) / 8)); await kit.wait(70); }
      sfx('sparkle');
      await kit.wait(500);
    },
    dispose() { hit.clear(); },
  };
}
