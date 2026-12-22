/**
 * The machines as Blender pictures (art/blender/homework/sprites). The drawings in art.ts stand in
 * if the pictures do not load.
 */
import { isCalm } from '../../core/calm';
import { drawSprite, loadAtlas, TILE_PX, type Atlas } from '../../core/sprites';
import { h, htmlEl } from '../../ui/dom';
import { machineSvg } from './art';
import { shelfEl } from './mapArt';
import type { Machine } from './machines';

const REST = 'workshop_machines', WORK = 'workshop_machines_work';
/** Every machine stands in the same frame, so none of them jumps when it starts to work: its size, and where its feet are, in @2x pixels. */
const FRAME = { w: 292, h: 312, x: 144, y: 290 };
/** How long a machine runs for: twice round its four pictures. */
const RUN = 1;

/** A machine for the map (`run` false) or its own page, where it runs when it appears and when it's tapped. */
export function machineEl(m: Machine, locked: boolean, run = false): HTMLElement {
  const c = document.createElement('canvas');
  c.width = FRAME.w; c.height = FRAME.h;
  const box = h('span', { class: 'nr-planet-art tw-pic', 'aria-hidden': 'true' }, c);
  const draw = (atlas: Atlas, name: string, t = 0) => {
    const g = c.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, c.width, c.height);
    drawSprite(g, atlas, name, t, FRAME.x, FRAME.y, TILE_PX);
  };
  void loadAtlas('homework', REST).then((rest) => {
    const name = `${m.id}_${locked ? 'locked' : 'open'}`;
    if (!rest?.frames[name]) { box.replaceChildren(htmlEl(machineSvg(m, locked))); return; }
    draw(rest, name);
    if (!run) box.prepend(shelfEl());
    if (!run || locked) return;
    void loadAtlas('homework', WORK).then((work) => {
      if (!work?.anims[`${m.id}_work`]) return;
      let raf = 0;
      const go = () => {
        if (raf || isCalm()) return;
        let start = 0;
        const tick = (now: number) => {
          start ||= now;
          const t = (now - start) / 1000;
          raf = t < RUN && box.isConnected ? requestAnimationFrame(tick) : 0;
          if (raf) draw(work, `${m.id}_work`, t); else draw(rest, name);
        };
        raf = requestAnimationFrame(tick);
      };
      box.addEventListener('click', go);
      go();
    });
  });
  return box;
}
