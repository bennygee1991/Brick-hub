/**
 * Tilly and Cog as moving pictures (art/blender/homework/sprites). They wait, talk while the reading
 * voice is talking, and do one thing at a time when asked: `tilly.act('wave')`. In calm mode they
 * hold still. The drawings in art.ts stand in if the pictures do not load.
 */
import { isCalm } from '../../core/calm';
import { isSpeaking, onSpeaking } from '../../core/speak';
import { drawSprite, loadAtlas, TILE_PX, type Atlas } from '../../core/sprites';
import { h, htmlEl } from '../../ui/dom';
import type { Actor } from '../worlds/world';
import { COG, TILLY } from './art';

const CAST = {
  // `w`, `h`: one picture. `x`, `y`: where the feet are in it. Both in @2x pixels, as the sprite scripts set them
  tilly: { group: 'workshop_tilly', cls: 'nr-nova tw-actor tilly', w: 256, h: 276, x: 128, y: 259, svg: TILLY },
  cog: { group: 'workshop_cog', cls: 'nr-beep tw-actor cog', w: 224, h: 280, x: 112, y: 258, svg: COG },
} as const;
export type ActorName = keyof typeof CAST;

/** An act asked for before its pictures have come is forgotten after this long. */
const LATE = 1500;

export function actor(who: ActorName, o: { /** Is the reading voice theirs on this screen? */ voice?: boolean; /** Stands still between acts (in a round, where nothing moves between answers). */ still?: boolean } = {}): Actor {
  const me = CAST[who], c = document.createElement('canvas');
  c.width = me.w; c.height = me.h;
  const el = h('span', { class: me.cls, 'aria-hidden': 'true' }, c);
  const sheets: Atlas[] = [];
  let now = '', from = 0, once = false, timer = 0, wasIn = false, shown = '';
  let asked: { name: string; at: number } | null = null;
  const sheetOf = (name: string) => sheets.find((a) => a.anims[`${who}_${name}`]);

  function draw() {
    const atlas = sheetOf(now), g = c.getContext('2d');
    if (!atlas || !g) return;
    const a = atlas.anims[`${who}_${now}`], t = (performance.now() - from) / 1000, i = Math.floor(t * a.fps + 1e-3);
    const f = a.frames[a.loop ? i % a.frames.length : Math.min(i, a.frames.length - 1)];
    if (f === shown) return;
    shown = f;
    g.clearRect(0, 0, c.width, c.height);
    drawSprite(g, atlas, f, 0, me.x, me.y, TILE_PX);
  }
  function rest() {
    once = false;
    now = o.voice && isSpeaking() && !isCalm() ? 'talk' : 'idle';
    from = performance.now();
    tick();
  }
  function tick() {
    clearTimeout(timer);
    if (el.isConnected) wasIn = true; else if (wasIn) { off(); return; }
    const a = sheetOf(now)?.anims[`${who}_${now}`];
    if (!a) return;
    if (once && performance.now() - from >= (a.frames.length / a.fps) * 1000) { rest(); return; }
    draw();
    // Waiting is one still picture in calm mode and in a round
    if (now === 'idle' && (o.still || isCalm())) return;
    timer = window.setTimeout(tick, 1000 / a.fps);
  }
  function act(name: string) {
    if (isCalm()) return;
    if (!sheetOf(name)) { asked = { name, at: performance.now() }; return; }
    now = name; once = true; from = performance.now(); shown = '';
    tick();
  }
  const off = o.voice ? onSpeaking(() => { if (wasIn && !el.isConnected) off(); else if (sheets.length && !once) rest(); }) : () => {};

  const add = (a: Atlas | null) => {
    if (a) sheets.push(a);
    if (asked && sheetOf(asked.name)) { const { name, at } = asked; asked = null; if (performance.now() - at < LATE) act(name); }
  };
  void loadAtlas('homework', me.group).then((a) => {
    if (!a) { el.replaceChildren(htmlEl(me.svg)); el.classList.add('drawn'); return; }
    add(a);
    if (!once) rest();
    void loadAtlas('homework', `${me.group}_more`).then(add);
  });
  return { el, act };
}

/** One still picture as a data address, to put inside a scene drawn as SVG. Null if the pictures did not load. */
export async function actorPicture(who: ActorName, frame: string): Promise<{ href: string; w: number; h: number } | null> {
  const me = CAST[who], atlas = await loadAtlas('homework', me.group);
  const c = document.createElement('canvas');
  c.width = me.w; c.height = me.h;
  const g = atlas && c.getContext('2d');
  if (!g || !drawSprite(g, atlas, frame, 0, me.x, me.y, TILE_PX)) return null;
  return { href: c.toDataURL(), w: me.w, h: me.h };
}
