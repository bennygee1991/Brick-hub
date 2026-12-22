/**
 * The child's robot as Blender pictures (art/blender/homework/sprites/_robot.py). While it is being
 * built it is its parts laid on top of each other, with cream templates for the ones to come. Finished,
 * it moves: `robot.act('wave')`. The face is laid on the screen, so every robot keeps its own.
 * In calm mode it holds still. The drawing in art.ts stands in if the pictures do not load.
 */
import { isCalm } from '../../core/calm';
import { drawSprite, loadAtlas, TILE_PX, type Atlas, type SpriteFrame } from '../../core/sprites';
import { h, htmlEl } from '../../ui/dom';
import { robotSvg, ROBOT_ORDER } from './art';

const KIT = 'workshop_robot', FACES = 'workshop_robot_faces', EVERY = 'workshop_robot_everyday';
/** Which picture has each movement. */
const FILMS = {
  idle: EVERY, wave: EVERY, happy_shake: EVERY, spin: EVERY, roll: 'workshop_robot_work', carry_crate: 'workshop_robot_work', climb: 'workshop_robot_work',
  dance_1: 'workshop_robot_dance_a', dance_2: 'workshop_robot_dance_a', dance_3: 'workshop_robot_dance_a', dance_4: 'workshop_robot_dance_b', dance_5: 'workshop_robot_dance_b', dance_6: 'workshop_robot_dance_b',
} as const;
export type RobotAct = keyof typeof FILMS;
export const DANCES: RobotAct[] = ['dance_1', 'dance_2', 'dance_3', 'dance_4', 'dance_5', 'dance_6'];

/** The parts from back to front. */
const LAYERS = ['jetpack', 'legs', 'wheels', 'antenna', 'body', 'head', 'arms', 'heart'];
/** One picture of a movement, and where the feet are in it, in @2x pixels. The parts are drawn bigger, so they are laid at `small`. */
const FRAME = { w: 384, h: 400, x: 192, y: 367, small: (384 / 2.6) / (480 / 2.4) };
/** Just the head, for choosing a name: at full size. */
const HEAD = { w: 230, h: 180, x: 112, y: 384 };
/** A face picture is one screen wide: 160 pixels for 0.56 of a unit. */
const FACE = 0.56 / 160;
/** Something asked for before its pictures have come is forgotten after this long. */
const LATE = 2000;

export interface RobotOpts { parts: Set<string>; /** Which of the eight faces. */ face: number; /** A part that has just been won: it flies on. */ glow?: string; /** Only its head. */ head?: boolean }
export interface RobotFigure {
  el: HTMLElement;
  /** Is every part on, so that it can move by itself? */
  whole: boolean;
  /** Does something `times` times, or until told otherwise, then waits. Returns false if it can't: not finished yet, or calm. */
  act(name: RobotAct, times?: number): boolean;
}

/** Lays its face on the screen of a picture drawn with its feet at (x, y). */
function drawFace(g: CanvasRenderingContext2D, faces: Atlas, face: number, f: SpriteFrame, x: number, y: number, k: number): void {
  const at = f.at?.face, name = `face_own_${face}`, pic = faces.frames[name];
  // Not when it is turned away
  if (!at || !pic || at[6] < 0.12) return;
  const [px, py, rx, ry, ux, uy] = at, q = FACE * k;
  g.save();
  g.transform(rx * q, ry * q, -ux * q, -uy * q, x + px * k, y + py * k);
  drawSprite(g, faces, name, 0, 0, 0, TILE_PX);
  g.restore();
}

function drawParts(g: CanvasRenderingContext2D, kit: Atlas, faces: Atlas | null, o: RobotOpts, x: number, y: number, k: number, which: (id: string) => boolean): void {
  for (const id of LAYERS) {
    if (!which(id)) continue;
    const on = o.parts.has(id), name = `robot_${on ? '' : 'template_'}${id}`;
    drawSprite(g, kit, name, 0, x, y, TILE_PX * k);
    if (id === 'head' && on && faces) drawFace(g, faces, o.face, kit.frames[name], x, y, k);
  }
}

const canvas = (cls: string, w: number, hh: number) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; c.className = cls; return c; };
const label = (parts: Set<string>) => `The robot: ${ROBOT_ORDER.filter((id) => parts.has(id)).length} of ${ROBOT_ORDER.length} parts built`;

export function robotFigure(o: RobotOpts): RobotFigure {
  const F = o.head ? HEAD : FRAME, k = o.head ? 1 : FRAME.small;
  const whole = !o.head && ROBOT_ORDER.every((id) => o.parts.has(id));
  const c = canvas('', F.w, F.h);
  const el = h('span', { class: `nr-rocket tw-robot pic${o.head ? ' head' : ''}${whole ? ' whole' : ''}`, role: 'img', 'aria-label': label(o.parts) }, c);
  if (o.head) { el.removeAttribute('role'); el.removeAttribute('aria-label'); el.setAttribute('aria-hidden', 'true'); }
  const films = new Map<string, Atlas>();
  let kit: Atlas | null = null, faces: Atlas | null = null;
  let now: RobotAct = 'idle', left = 0, from = 0, timer = 0, wasIn = false, shown = '', flying = !!o.glow && !o.head;
  let asked: { name: RobotAct; times: number; at: number } | null = null;

  function still() {
    const g = c.getContext('2d');
    if (!kit || !g) return;
    shown = '';
    g.clearRect(0, 0, F.w, F.h);
    drawParts(g, kit, faces, o, F.x, F.y, k, (id) => (o.head ? id === 'head' || id === 'antenna' : !(flying && id === o.glow)));
  }
  function tick() {
    clearTimeout(timer);
    if (el.isConnected) wasIn = true; else if (wasIn) return;
    const film = films.get(FILMS[now]), a = film?.anims[`robot_${now}`], g = c.getContext('2d');
    if (!film || !a || !g || flying) return;
    const i = Math.floor(((performance.now() - from) / 1000) * a.fps + 1e-3);
    // A pose at the end is held for a moment
    const long = a.frames.length + (a.loop ? 0 : 6);
    if (now !== 'idle' && i >= long * left) { wait(); return; }
    const n = a.frames[Math.min(i % long, a.frames.length - 1)];
    if (n !== shown) {
      shown = n;
      g.clearRect(0, 0, F.w, F.h);
      drawSprite(g, film, n, 0, F.x, F.y, TILE_PX);
      if (faces) drawFace(g, faces, o.face, film.frames[n], F.x, F.y, 1);
    }
    timer = window.setTimeout(tick, 1000 / a.fps);
  }
  function wait() {
    now = 'idle'; from = performance.now();
    if (whole && !isCalm() && films.has(FILMS.idle)) tick(); else still();
  }
  function act(name: RobotAct, times = 1): boolean {
    if (!whole || isCalm() || el.classList.contains('drawn')) return false;
    if (!films.has(FILMS[name]) || flying) {
      asked = { name, times, at: performance.now() };
      fetchFilm(FILMS[name]);
      return true;
    }
    now = name; left = times; from = performance.now();
    tick();
    return true;
  }
  function fetchFilm(group: string) {
    if (films.has(group)) { ready(); return; }
    void loadAtlas('homework', group).then((a) => { if (a) { films.set(group, a); ready(); } });
  }
  function ready() {
    if (flying) return;
    if (asked && films.has(FILMS[asked.name])) {
      const { name, times, at } = asked;
      asked = null;
      if (performance.now() - at < LATE) { act(name, times); return; }
    }
    if (now === 'idle') wait();
  }

  void Promise.all([loadAtlas('homework', KIT), loadAtlas('homework', FACES)]).then(([a, b]) => {
    if (!a) {
      el.classList.add('drawn');
      const svg = robotSvg(o.parts, o.glow, o.face).replace('class="nr-rocket tw-robot"', 'aria-hidden="true"').replace(/ role="img" aria-label="[^"]*"/, '');
      el.replaceChildren(htmlEl(o.head ? svg.replace('viewBox="0 -4 160 230"', 'viewBox="34 -4 92 88"') : svg));
      return;
    }
    kit = a; faces = b;
    still();
    if (flying) {
      // The new part flies on by itself, and then belongs to the robot
      const top = canvas('nr-glow', F.w, F.h), g = top.getContext('2d');
      if (g) drawParts(g, kit, faces, o, F.x, F.y, k, (id) => id === o.glow);
      el.append(top);
      window.setTimeout(() => {
        flying = false;
        still();
        top.remove();
        if (asked) asked.at = performance.now();
        ready();
      }, isCalm() ? 0 : 3800);
    }
    if (whole && !isCalm()) fetchFilm(EVERY);
  });
  return { el, whole, act };
}

/** Its face by itself, clear all round, for the screen of the 3D robot. Null if the pictures did not load. */
export async function robotFaceCanvas(face: number): Promise<HTMLCanvasElement | null> {
  const faces = await loadAtlas('homework', FACES), f = faces?.frames[`face_own_${face}`];
  const c = canvas('', 320, 180), g = faces && f && c.getContext('2d');
  if (!g) return null;
  drawSprite(g, faces, `face_own_${face}`, 0, 160, 90, TILE_PX * 2);
  return c;
}

/** One still picture of it as a data address, to put inside a scene drawn as SVG. Null if the pictures did not load. */
export async function robotPicture(parts: Set<string>, face: number): Promise<{ href: string; w: number; h: number } | null> {
  const [kit, faces] = await Promise.all([loadAtlas('homework', KIT), loadAtlas('homework', FACES)]);
  const c = canvas('', FRAME.w, FRAME.h), g = kit && c.getContext('2d');
  if (!g) return null;
  drawParts(g, kit, faces, { parts, face }, FRAME.x, FRAME.y, FRAME.small, () => true);
  return { href: c.toDataURL(), w: FRAME.w, h: FRAME.h };
}
