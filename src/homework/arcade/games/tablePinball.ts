/**
 * Table Pinball (the tables cabinet): the answer is the plunger. There is nothing to aim: a right
 * answer sends the ball round one of the ready-made ways, over the mega ramp on a run of three, and two
 * balls on a run of five. Every way ends back in the plunger lane.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { colourName, toyPic } from '../art';
import { act, rowOf, toy, type CabinetGame, type Kit, type Target } from './game';

const INK = PAL.ink;
export const TABLE = { w: 480, h: 280, left: 26, right: 462, top: 22, bottom: 262 };
const BUMPERS: [number, number, string][] = [[150, 104, PAL.red], [252, 78, PAL.yellow], [304, 168, PAL.blue]];
/** A stop on the ball's way; `b` is the bumper it bounces off there. */
export type Stop = [x: number, y: number, b?: number];
const START: Stop = [443, 236], UP: Stop[] = [START, [443, 60], [424, 40]], HOME: Stop[] = [[262, 246], [380, 250], START];
export const WAYS: Stop[][] = [
  [[290, 66, 1], [186, 100, 0], [104, 164], [200, 214], ...HOME],
  [[310, 130, 2], [286, 90, 1], [190, 120, 0], [150, 210], ...HOME],
  [[270, 46, 1], [130, 70, 0], [70, 150], [268, 172, 2], ...HOME],
  [[214, 78, 1], [168, 140, 0], [270, 182, 2], [230, 226], ...HOME],
  [[338, 150, 2], [186, 116, 0], [228, 104, 1], [330, 200, 2], ...HOME],
  [[200, 44], [112, 98, 0], [218, 92, 1], [270, 152, 2], ...HOME],
].map((w) => [...UP, ...w] as Stop[]);
/** A short, gentle one, for a second-try answer or the clock. */
export const SHORT: Stop[] = [...UP, [288, 70, 1], [312, 132, 2], ...HOME];
/** Up the ramp round the left-hand side, and down off the top. */
export const MEGA: Stop[] = [...UP, [330, 34], [190, 116, 0], [72, 210], [44, 130], [72, 56], [140, 36], [226, 60, 1], [288, 150, 2], ...HOME];

const TABLE_SVG = `<svg viewBox="0 0 ${TABLE.w} ${TABLE.h}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
${toyPic('pinball/table', 240, 140, 470, `<rect x="6" y="4" width="468" height="272" rx="30" fill="${PAL.oak}" stroke="${INK}" stroke-width="4"/><rect x="18" y="14" width="444" height="252" rx="22" fill="${PAL.plum}"/>
${Array.from({ length: 9 }, (_, i) => `<circle cx="${42 + i * 49}" cy="9" r="3.4" fill="${PAL.butter}"/>`).join('')}
<g fill="none" stroke="${PAL.lilac}" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M424 76v176M110 246l80 14M214 26q-20 22-14 40M340 26q16 20 4 40"/></g>`)}
<path class="ramp" d="M88 224C40 196 34 60 146 36" fill="none" stroke="${PAL.teal}" stroke-width="30" stroke-linecap="round"/><path class="ramp-line" d="M88 224C40 196 34 60 146 36" fill="none" stroke="${PAL.peach}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 17"/>
${BUMPERS.map(([x, y, c], i) => `<g class="bumper" data-b="${i}">${toyPic(`pinball/bumper_${colourName(c)}`, x, y, 56, `<circle cx="${x}" cy="${y + 5}" r="27" fill="${INK}" opacity=".35"/><circle cx="${x}" cy="${y}" r="26" fill="${c}" stroke="${INK}" stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="15" fill="#fff" opacity=".92"/><path d="M${x} ${y - 9}l2.8 5.8 6.2.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2-4.6-4.3 6.2-.8z" fill="${c}"/>`)}</g>`).join('')}
<g class="plunger"><path d="M443 244v26" stroke="${PAL.steel}" stroke-width="8"/><rect x="430" y="256" width="26" height="14" rx="5" fill="${PAL.red}" stroke="${INK}" stroke-width="3"/></g>
<g class="ball two">${toyPic('pinball/steel', 0, 0, 22, `<circle r="10" fill="${PAL.silver}" stroke="${INK}" stroke-width="2.5"/><circle cx="-3" cy="-4" r="2.6" fill="#fff"/>`)}</g><g class="ball">${toyPic('pinball/steel', 0, 0, 24, `<circle r="11" fill="${PAL.silver}" stroke="${INK}" stroke-width="2.5"/><circle cx="-3" cy="-4" r="3" fill="#fff"/>`)}</g></svg>`;
const KNOB = `<svg viewBox="0 0 100 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic('pinball/knob', 50, 119, 118, `<path d="M50 84v32" stroke="${PAL.steel}" stroke-width="13" stroke-linecap="round"/><circle cx="50" cy="48" r="44" fill="${PAL.red}" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="48" r="33" fill="${PAL.cream}"/>`, true)}</svg>`;

export function wayFor(o: { firstTry: boolean; streak: number }, turn: number, timed: boolean): Stop[] {
  if (o.firstTry && o.streak >= 3 && !timed) return MEGA;
  return o.firstTry && !timed ? WAYS[turn % WAYS.length] : SHORT;
}

export function tablePinball(): CabinetGame {
  let kit: Kit, field: HTMLElement, table: HTMLElement, turn = 0, ramps = 0;
  const bumper = (i: number) => {
    const b = table.querySelector(`[data-b="${i}"]`)!;
    b.classList.add('lit'); sfx('ding', i * 4);
    void kit.wait(200).then(() => b.classList.remove('lit'));
  };
  const at = ([x, y]: Stop) => `translate(${x}px, ${y}px)`;
  /** Sends a ball along its way, lighting each bumper as it gets there. */
  function run(ball: Element, way: Stop[], ms: number, delay = 0): Promise<void> {
    const steps = way.map((p, i) => (i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0)), all = steps.reduce((a, b) => a + b, 0);
    let gone = 0;
    const frames = way.map((p, i) => { gone += steps[i]; return { transform: at(p), offset: gone / all }; });
    way.forEach((p, i) => { if (p[2] !== undefined) void kit.wait(delay + frames[i].offset * ms).then(() => bumper(p[2]!)); });
    // Every stop matters here, calm or not, but in calm mode the ball just goes home
    if (kit.calm) return kit.wait(ms);
    ball.animate?.(frames, { duration: ms, delay, easing: 'linear' });
    return kit.wait(ms + delay);
  }

  return {
    id: 'tables',
    mount(f, k) {
      field = f; kit = k;
      f.classList.add('table-pinball');
      table = toy(TABLE_SVG, 'pb-table');
      table.querySelectorAll<SVGElement>('.ball').forEach((b) => { b.style.transform = at(START); });
      f.append(table);
    },
    present(q) {
      const pick = q.input === 'choice' && q.choices;
      field.classList.toggle('picking', !!pick);
      if (!pick) return [];
      const n = q.choices!.length, slots = rowOf(n, { y: 0.5, w: 0.125, h: 0.56, from: 0.56, to: 0.99 });
      return q.choices!.map((value, i): Target => ({
        value, slot: slots[i],
        paint(el) { const s = document.createElement('span'); s.className = 'pb-knob'; const t = document.createElement('b'); t.textContent = value; s.append(toy(KNOB), t); el.append(s); },
      }));
    },
    async right(_v, o) {
      const way = wayFor(o, turn++, kit.timed), ms = kit.timed ? 340 : way === SHORT ? 620 : 860, [two, one] = table.querySelectorAll('.ball');
      if (way === MEGA) { ramps++; table.classList.add('mega'); }
      void act(kit, table.querySelector('.plunger'), [{ transform: 'translateY(8px)' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], 160);
      if (o.el?.classList.contains('la-target')) void act(kit, o.el.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(12%)' }, { transform: 'none' }], 200);
      sfx('boing');
      if (o.streak >= 5 && o.firstTry && !kit.timed) { two.classList.add('on'); void run(two, WAYS[turn % WAYS.length], 760, 90); }
      await run(one, way, ms);
      two.classList.remove('on'); table.classList.remove('mega');
    },
    miss(_v, o) {
      sfx('block');
      void act(kit, table.querySelector('.plunger'), [{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 300);
      if (o.el?.classList.contains('la-target')) void act(kit, o.el.firstElementChild, [{ transform: 'none' }, { transform: 'translateX(-7%)' }, { transform: 'translateX(7%)' }, { transform: 'none' }], 300);
    },
    reveal() { sfx('chirp'); },
    async end() {
      for (let i = 0; i < 6; i++) { bumper(i % 3); await kit.wait(190); }
      for (let i = 0; i < Math.min(4, ramps); i++) { table.classList.add('mega'); sfx('sparkle', i * 2); await kit.wait(200); table.classList.remove('mega'); await kit.wait(120); }
      await kit.wait(400);
    },
    dispose() { turn = ramps = 0; },
  };
}
