/**
 * Digby the Mole, the quarry's foreman. He pops up out of the ground by the child, says one line in a bubble (spoken as
 * well), and goes back down. Kind, a bit clumsy, never cross. He comes from art/blender/blocks/digby.py; the simple one
 * made here in code stands in if his model did not load.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { animate } from '../../core/animate';
import { isCalm } from '../../core/calm';
import { clipsOf, cloneModel } from '../../core/models';
import { PAL } from '../../core/palette';
import { hush, sayAgainButton, speak } from '../../core/speak';
import type { SceneTimers } from '../../core/timers';
import { h, htmlEl } from '../../ui/dom';
import { DIGBY } from './icons';

/** What he says the first time something happens. Each is said once, ever. */
export const TIPS = {
  dig: 'Ooh, nice digging!',
  gem: 'A gem! Brick-tastic!',
  tnt: 'Tap it to go boom! Stand back a bit!',
  night: 'Lamps make it glow!',
  water: 'Tap water to scoop it.',
  wall: 'Try a ladder!',
} as const;
export type Tip = keyof typeof TIPS;
export const LINES = {
  gate: 'Hello! What shall we build?',
  spot: 'Tap where you want it!',
  ghosts: 'Tap the glowy ones!',
  copy: 'Can you build this one?',
  done: ['Brick-tastic!', "Ooh, that's a corker!", 'You built it! What a beauty!'],
  capped: "That's all the coins today. Gems still count!",
};

export interface Digby {
  /** `cheer`: he jumps for joy as he says it. */
  say(line: string, cheer?: boolean): void;
  /** Says a tip, unless he has said it before. */
  tip(id: Tip): void;
  quiet(): void;
  /** Something went bang: he holds on to his hat. */
  boom(): void;
  update(dt: number, t: number, near: { x: number; y: number; ground: (x: number) => number }): void;
  dispose(): void;
}

function placeholder(): THREE.Group {
  const g = new THREE.Group(), mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const ink = mat(PAL.ink), white = mat(PAL.white), peach = mat(PAL.peach), yellow = mat(PAL.yellow);
  put(new THREE.CapsuleGeometry(0.36, 0.42, 6, 18), mat(PAL.wood), 0, 0.57, 0);
  put(new THREE.CylinderGeometry(0.375, 0.375, 0.3, 18), mat(PAL.orange), 0, 0.36, 0);
  for (const s of [-1, 1]) {
    put(new THREE.SphereGeometry(0.1, 12, 10), white, s * 0.13, 0.82, 0.3); put(new THREE.SphereGeometry(0.05, 10, 8), ink, s * 0.12, 0.82, 0.39);
    put(new THREE.TorusGeometry(0.11, 0.022, 8, 18), ink, s * 0.13, 0.82, 0.35);
    put(new THREE.SphereGeometry(0.11, 12, 8), peach, s * 0.4, 0.48, 0.14);
  }
  put(new THREE.SphereGeometry(0.13, 14, 10), peach, 0, 0.67, 0.34).scale.y = 0.75;
  put(new THREE.SphereGeometry(0.06, 10, 8), mat(PAL.pink), 0, 0.71, 0.46);
  const dome = put(new THREE.SphereGeometry(0.38, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), yellow, 0, 0.94, 0); dome.scale.y = 0.85;
  put(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 20), yellow, 0, 0.94, 0.03);
  put(new RoundedBoxGeometry(0.16, 0.14, 0.1, 2, 0.03), new THREE.MeshStandardMaterial({ color: PAL.butter, emissive: PAL.butter, emissiveIntensity: 0.6 }), 0, 1.08, 0.33);
  return g;
}

export function createDigby(scene: THREE.Scene, root: HTMLElement, timers: SceneTimers, given: string[], onTip: () => void): Digby {
  const body = new THREE.Group();
  body.userData.live = true; body.visible = false; scene.add(body);
  const model = cloneModel('blocks', 'digby', { lod: false }), stand = model ?? placeholder(), moves = animate(stand, clipsOf('blocks', 'digby'));
  body.add(stand);
  /** What he does after a movement that is played once. */
  let then = 0;
  const once = (name: string, secs: number) => { moves.play(name, { loop: false }); then = secs; };
  const words = h('b', {}), bubble = h('div', { class: 'blocks-digby', role: 'status', 'aria-live': 'polite' }, htmlEl(DIGBY), h('div', { class: 'bubble' }, words, sayAgainButton()));
  bubble.hidden = true; root.append(bubble);
  bubble.addEventListener('click', (e) => { if (!(e.target as Element).closest('button')) quiet(); });
  /** 0: under the ground, 1: up. */
  let up = 0, want = 0, at: { x: number; y: number } | null = null, stop = () => {};
  const quiet = () => { bubble.hidden = true; want = 0; stop(); };
  const say = (line: string, cheer = false) => {
    stop();
    words.textContent = line; bubble.hidden = false; bubble.classList.remove('in'); void bubble.offsetWidth; bubble.classList.add('in');
    if (cheer) once('cheer', 1.5); else if (up < 0.05) once('peek', 0.7); else { then = 0; moves.play('talk'); }
    if (up < 0.05) at = null;
    want = 1;
    void speak(line, { voice: 'big', priority: 'next', key: `digby:${line}` });
    stop = timers.after(4.5, quiet);
  };
  return {
    say, quiet,
    boom() { if (up > 0.5) once('hold_hat', 0.8); },
    tip(id) { if (given.includes(id) || want) return; /* busy talking: this tip waits for next time */ given.push(id); say(TIPS[id]); onTip(); },
    update(dt, t, near) {
      if (want && !at) { const x = near.x + (near.x > 34 ? -2.2 : 2.2); at = { x, y: near.ground(x) }; }
      up += (want - up) * Math.min(1, dt * (isCalm() ? 4 : 9));
      body.visible = up > 0.02 && !!at;
      if (!at || !body.visible) return;
      if (then > 0 && (then -= dt) <= 0) moves.play(want ? 'talk' : 'idle');
      moves.update(dt);
      body.position.set(at.x, at.y - 1.35 * (1 - up), -0.02);
      body.rotation.set(0, near.x > at.x ? 0.35 : -0.35, isCalm() ? 0 : Math.sin(t * 6) * 0.06 * up);
    },
    dispose() { stop(); hush(); bubble.remove(); scene.remove(body); if (!model) body.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); },
  };
}
