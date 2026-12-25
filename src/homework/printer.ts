/**
 * The ticket printer by the station door: a cardboard machine with a big yellow button. When a
 * ticket is earned it shakes and whirrs, the ticket feeds out, and the child holds it up.
 */
import { kitPiece } from './kit3d';
import * as THREE from 'three';
import { PAL } from '../core/palette';
import { cyl, mat, put, rbox, sphere } from '../hub/toy';
import { DOOR, ROOM, type Spot } from './room';

export const PRINTER: Spot = { x: DOOR.x + 2.35, z: -ROOM.d / 2 + 0.75 };
export const AT_PRINTER: Spot = { x: PRINTER.x, z: PRINTER.z + 1.35 };
/** Seconds: the view turns to it, it shakes, the ticket feeds out, and the child holds it up. */
export const PRINT = { shake: 1, feed: 1.4, up: 2.6, end: 4 } as const;

export interface PrintStep { shake: number; feed: number; held: number; done: boolean }
/** What is happening `t` seconds in. In calm mode nothing shakes. */
export function printStep(t: number, calm: boolean): PrintStep {
  const part = (a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  return { shake: !calm && t >= PRINT.shake && t < PRINT.up ? 1 : 0, feed: part(PRINT.feed, PRINT.up - 0.1), held: t >= PRINT.up ? part(PRINT.up, PRINT.up + 0.4) : 0, done: t >= PRINT.end };
}

export function ticketToy(gold: boolean): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(0.42, 0.72, 0.035, 0.03, 1), mat(gold ? PAL.yellow : PAL.cream, gold ? 0.25 : 0.7, gold ? PAL.orange : undefined), 0, 0, 0);
  put(g, rbox(0.42, 0.13, 0.04, 0.02, 1), mat(gold ? PAL.orange : PAL.red, 0.6), 0, 0.28, 0);
  // A little train on it
  put(g, rbox(0.2, 0.1, 0.045, 0.02, 1), mat(PAL.blue, 0.5), 0, -0.02, 0); put(g, rbox(0.08, 0.1, 0.045, 0.02, 1), mat(PAL.blue, 0.5), -0.06, 0.06, 0);
  for (const x of [-0.06, 0.06]) put(g, cyl(0.03, 0.03, 0.05, 12), mat(PAL.ink, 0.5), x, -0.09, 0).rotation.x = Math.PI / 2;
  if (gold) for (const [x, y] of [[-0.14, -0.24], [0.14, 0.14], [0.12, -0.26], [-0.14, 0.15]]) put(g, sphere(0.022, 8, 6), mat(PAL.white, 0.1, PAL.butter), x, y, 0.02);
  return g;
}

export function ticketPrinter() {
  const group = new THREE.Group(), body = new THREE.Group(), card = mat(PAL.peach, 0.95), tape = mat(PAL.cream, 0.9);
  group.position.set(PRINTER.x, 0, PRINTER.z);
  put(body, rbox(1.25, 1.35, 0.85, 0.05, 1), card, 0, 0.68, 0);
  put(body, rbox(1.29, 0.12, 0.89, 0.03, 1), tape, 0, 1.12, 0); put(body, rbox(0.12, 1.36, 0.88, 0.03, 1), tape, -0.42, 0.68, 0);
  // The slot, a chimney, and the roll of paper on top
  put(body, rbox(0.62, 0.16, 0.08, 0.03, 1), mat(PAL.ink, 0.6), 0.1, 0.86, 0.42);
  put(body, cyl(0.1, 0.12, 0.3, 14), mat(PAL.teal, 0.6), -0.4, 1.48, -0.1);
  const roll = put(body, cyl(0.2, 0.2, 0.5, 20), mat(PAL.white, 0.8), 0.2, 1.46, -0.05); roll.rotation.z = Math.PI / 2;
  for (const x of [-0.1, 0.5]) put(body, rbox(0.06, 0.34, 0.16, 0.02, 1), mat(PAL.wood, 0.7), x, 1.46, -0.05);
  // Its crayon wheels and dials
  for (const [x, c] of [[-0.42, PAL.purple], [0.42, PAL.blue]] as const) { const d = put(body, cyl(0.1, 0.1, 0.04, 18), mat(c, 0.5), x, 0.36, 0.44); d.rotation.x = Math.PI / 2; }
  const knob = put(body, cyl(0.17, 0.19, 0.1, 22), mat(PAL.yellow, 0.3), 0.02, 0.4, 0.45); knob.rotation.x = Math.PI / 2;
  group.add(body);
  let ticket: THREE.Group | null = null;
  // The parts that move: these, or the Blender one's
  let turns: THREE.Object3D[] = [roll], cog: THREE.Object3D | undefined, press: THREE.Object3D = knob, home = 0.45;
  return {
    group,
    /** Change to the Blender printer, if it's here. */
    use() {
      const m = kitPiece('ticket_printer'), node = (n: string) => m?.getObjectByName(n);
      if (!m || !node('roll') || !node('knob')) return;
      for (const o of [...body.children]) if (o !== ticket) body.remove(o);
      body.add(m);
      turns = [node('roll')!]; cog = node('cog'); press = node('knob')!; home = press.position.z;
    },
    /** A new ticket, ready to feed out. */
    load(gold: boolean) { if (ticket) body.remove(ticket); ticket = ticketToy(gold); ticket.position.set(0.1, 0.86, 0.36); ticket.visible = false; body.add(ticket); },
    /** Gives the ticket up, to be held. */
    take(): THREE.Group | null { const t = ticket; ticket = null; t?.removeFromParent(); return t; },
    pose(s: PrintStep, t: number) {
      body.position.x = s.shake * Math.sin(t * 47) * 0.02; body.rotation.z = s.shake * Math.sin(t * 38) * 0.018;
      body.scale.y = 1 + s.shake * Math.sin(t * 25) * 0.02;
      press.position.z = home - (s.shake ? 0.04 : 0);
      if (s.feed > 0 && s.feed < 1) turns.forEach((o) => { o.rotation.x += 0.2; });
      if (cog && (s.shake || (s.feed > 0 && s.feed < 1))) cog.rotation.z -= 0.09;
      if (ticket) { ticket.visible = s.feed > 0; ticket.rotation.x = -0.35; ticket.position.y = 0.86 - s.feed * 0.3; ticket.position.z = 0.36 + s.feed * 0.2; }
    },
  };
}
