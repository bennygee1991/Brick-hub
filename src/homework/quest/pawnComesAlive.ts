/**
 * Fidget's silly moments in a round. In about one round in five his wooden pawn turns into the real fox for two
 * seconds after a right answer: his tail trips him up, he sneezes leaves, or he follows a butterfly off the board
 * and comes back with it on his nose. The next question waits for him, and a tap moves it on. `silly` sees to it
 * that this never happens in calm mode, with reduced motion, or over the reading voice.
 */
import { sfx, tune } from '../../core/audio';
import { loadAtlas } from '../../core/sprites';
import { silly } from '../workshop/silly';
import { questActor } from './actors';

const CHANCE = 0.2;
/** The hop comes first. */
const HOP = 450, POP = 180;
/** His picture, in the board's own units: how wide, and where his feet are in it. */
const W = 150, H = (W * 253) / 224, FOOT = { x: (W * 107.5) / 224, y: (H * 230) / 253 };

type Name = 'tail_chase' | 'sneeze_leaf' | 'butterfly_chase';
const notes = (n: number[], step: number) => tune(n, { step, type: 'sine', volume: 0.05 });
/** `ms`: how long he is there. `at`: sounds, and when. */
export const PAWN_MOMENTS: { act: Name; ms: number; at: [number, () => void][] }[] = [
  { act: 'tail_chase', ms: 2450, at: [[0, () => notes([0, 4, 7, 12, 7, 4], 0.2)], [1750, () => sfx('land')]] },
  { act: 'sneeze_leaf', ms: 1650, at: [[550, () => sfx('pop')]] },
  { act: 'butterfly_chase', ms: 2050, at: [[0, () => notes([12, 16, 19, 16, 12, 7], 0.2)]] },
];

export interface PawnMoments {
  /** Perhaps a silly moment, with the pawn at `x`, `y` on the board. Says how long the next question should wait (0: nothing is happening). */
  maybe(x: number, y: number): number;
  /** Puts the pawn straight back. */
  stop(): void;
}

export function pawnMoments(strip: HTMLElement, root: SVGSVGElement, pawn: SVGElement): PawnMoments {
  let due = Math.random() < CHANCE, ready = false, timers: number[] = [];
  if (!due) return { maybe: () => 0, stop: () => {} };
  const fidget = questActor('fidget', { still: true }), el = fidget.el as HTMLElement;
  el.classList.add('bd-fidget');
  // No pictures, no moment: the pawn just carries on
  void Promise.all(['quest_fidget', 'quest_fidget_more'].map((s) => loadAtlas('homework', s))).then((a) => { ready = a.every(Boolean); });
  const later = (ms: number, fn: () => void) => { timers.push(window.setTimeout(fn, ms)); };
  const stop = () => { timers.forEach(clearTimeout); timers = []; el.remove(); pawn.style.opacity = ''; };

  function start(m: (typeof PAWN_MOMENTS)[number], x: number, y: number) {
    const ctm = root.getScreenCTM?.(), box = strip.getBoundingClientRect(), k = ctm?.a ?? 1;
    el.style.cssText = `left:${(ctm?.e ?? 0) + k * (x - FOOT.x) - box.left}px;top:${(ctm?.f ?? 0) + k * (y - FOOT.y) - box.top}px;width:${k * W}px`;
    strip.append(el);
    pawn.style.opacity = '0';
    fidget.act(m.act);
    el.animate?.([{ transform: 'scale(.45)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], POP);
    // All that spinning: over he goes, softly, towards the middle of the board, and up again
    if (m.act === 'tail_chase') {
      const to = x > 400 ? -1 : 1, turn = (deg: number, offset: number, easing = 'ease-in-out') => ({ transform: `rotate(${to * deg}deg)`, offset, easing });
      el.animate?.([turn(0, 0), turn(-8, 0.15), turn(74, 0.4, 'ease-out'), turn(66, 0.5), turn(72, 0.6), turn(72, 0.72), turn(-5, 0.92), turn(0, 1)], { duration: 980, delay: 1430 });
    }
    for (const [ms, sound] of m.at) later(ms, sound);
    later(m.ms, stop);
  }

  return {
    maybe(x, y) {
      if (!due || !ready) return 0;
      const m = PAWN_MOMENTS[Math.floor(Math.random() * PAWN_MOMENTS.length)];
      if (!silly({ el, act: () => later(HOP, () => start(m, x, y)) }, [{ act: m.act, sound: () => {} }])) return 0;
      due = false;
      return HOP + m.ms + 100;
    },
    stop,
  };
}
