/**
 * Milestone 0 town square: a small 3D island the child's animal can walk
 * around (stick, keys or gamepad), with the test game and the sparkle reveal
 * for anything new the games unlocked. The full village replaces this in
 * Milestone 2.
 */
import * as THREE from 'three';
import { sfx } from '../core/audio';
import { buildAvatar } from '../core/avatar3d';
import { createStage } from '../core/engine';
import { input } from '../core/input';
import { requirePlayer } from '../core/state';
import { town } from '../core/town';
import { UNLOCKS } from '../town/unlocks';
import type { GameId } from '../core/types';
import { balloon, bunting, bush, fountain, island, sparkleBurst, tree } from '../hub/props';
import { button, h, toast } from '../ui/dom';
import { touchControls } from '../ui/touchControls';
import { topbar } from '../ui/topbar';

export interface SquareOpts {
  onPlay: (game: GameId) => void;
  onPlayer: () => void;
  onGrownups: () => void;
}

const SPOTS: Record<string, THREE.Vector3> = {
  square_corner: new THREE.Vector3(3.6, 0, -2.6),
  square_edge: new THREE.Vector3(0, 0, -5.2),
};

function spawnModel(spawn: string): THREE.Object3D | null {
  if (spawn === 'balloon') return balloon();
  if (spawn === 'bunting') return bunting(6);
  return null;
}

export function townSquare(root: HTMLElement, o: SquareOpts): () => void {
  const player = requirePlayer();
  const screen = h('div', { class: 'screen' });
  root.replaceChildren(screen);

  const stage = createStage(screen, { sky: '#AEE0FF' });
  const { scene, camera } = stage;
  scene.add(island(9));
  const f = fountain();
  f.position.set(0, 0, -1.2);
  scene.add(f);
  const placed: [number, number, number][] = [[-5.5, -3.5, 1.1], [5.8, -4, 1.3], [-6.5, 2, 0.9], [6.4, 2.6, 1], [-3, -6.5, 1.2], [3.4, -6.6, 0.95], [0, -7.4, 1.1]];
  for (const [x, z, s] of placed) { const t = tree(s); t.position.set(x, 0, z); t.rotation.y = x; scene.add(t); }
  for (const [x, z] of [[-3.2, 1.8], [3.4, 2.2], [-7, -1], [7.3, -1.2], [-1.8, -5.8]]) { const b = bush(); b.position.set(x, 0, z); scene.add(b); }

  // Already-unlocked things stand in their spots.
  for (const id of player.town.unlocked) {
    const u = UNLOCKS.find((x) => x.id === id);
    const m = u && spawnModel(u.spawn);
    if (m && SPOTS[u.spot]) { m.position.copy(SPOTS[u.spot]); scene.add(m); }
  }

  const av = buildAvatar(player.animal, player.colour);
  av.group.position.set(0, 0, 2.6);
  scene.add(av.group);

  const camOffset = new THREE.Vector3(0, 7.5, 11);
  const camTarget = new THREE.Vector3();
  camera.position.copy(av.group.position).add(camOffset);

  const effects: ((dt: number) => boolean)[] = [];
  const reveals: { obj: THREE.Object3D; t: number }[] = [];
  let vy = 0;
  let facing = 0;

  stage.onFrame((dt, t) => {
    input.update();
    const { x, y } = input.move;
    const speed = 4.2;
    const p = av.group.position;
    if (Math.hypot(x, y) > 0.05) {
      p.x += x * speed * dt;
      p.z -= y * speed * dt;
      facing = Math.atan2(x, -y);
    }
    // Stay on the island and out of the fountain
    const r = Math.hypot(p.x, p.z);
    if (r > 8.2) { p.x *= 8.2 / r; p.z *= 8.2 / r; }
    const fx = p.x - f.position.x, fz = p.z - f.position.z, fr = Math.hypot(fx, fz);
    if (fr < 1.6) { p.x = f.position.x + (fx / fr) * 1.6; p.z = f.position.z + (fz / fr) * 1.6; }
    // Hop on A
    if (input.pressed('a') && p.y <= 0.001) { vy = 6; sfx('pop'); }
    vy -= 20 * dt;
    p.y = Math.max(0, p.y + vy * dt);
    if (p.y === 0) vy = 0;

    let dr = facing - av.group.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    av.group.rotation.y += dr * Math.min(1, dt * 10);
    av.update(dt, t);

    // Gentle lagging follow camera
    camTarget.lerp(new THREE.Vector3(p.x * 0.6, 0.8, p.z * 0.6 - 1), Math.min(1, dt * 3));
    camera.position.lerp(new THREE.Vector3(camTarget.x, 0, camTarget.z).add(camOffset), Math.min(1, dt * 3));
    camera.lookAt(camTarget);

    const jet = f.getObjectByName('jet');
    if (jet) jet.scale.setScalar(1 + Math.sin(t * 6) * 0.12);

    for (let i = effects.length - 1; i >= 0; i--) if (!effects[i](dt)) effects.splice(i, 1);
    for (const r2 of reveals) {
      r2.t = Math.min(1, r2.t + dt * 1.6);
      const k = r2.t;
      const s = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.35 - (1 - k) : 1;
      r2.obj.scale.setScalar(Math.max(0.01, s));
    }
    scene.traverse((ob) => { if (ob.name === 'balloon') ob.children[0].position.y = 2.2 + Math.sin(t * 1.5 + ob.position.x) * 0.08; });
  });
  stage.start();

  // HUD
  const tb = topbar({ player, onPlayer: () => { dispose(); o.onPlayer(); } });
  const play = button({ icon: 'play', label: "Bolt's Big Rescue", colour: 'blue', big: true, onClick: () => { dispose(); o.onPlay('bolt'); } });
  const test = button({ icon: 'play', label: 'Coin Garden', colour: 'green', onClick: () => { dispose(); o.onPlay('demo'); } });
  test.style.alignSelf = 'center';
  const grown = button({ icon: 'grownups', aria: 'Grown-ups', colour: 'white', round: true, onClick: o.onGrownups });
  const dock = h('div', { class: 'dock' }, play, test);
  grown.classList.add('above-touch');
  grown.style.left = '16px'; grown.style.bottom = '22px';
  const tagline = h('div', { style: 'position:absolute;top:88px;left:0;right:0;text-align:center;pointer-events:none' },
    h('span', { class: 'pill', style: 'font-size:18px;padding:6px 18px' }, 'Test town · the real village comes in Milestone 2'));
  screen.append(tb.el, tagline, dock, grown);
  const offTouch = touchControls(screen, [{ button: 'a', label: 'Hop', colour: 'green' }]);

  // Sparkle reveal for anything earned while away
  town.checkUnlocks(player);
  const pending = town.pending(player);
  if (pending.length) {
    setTimeout(() => {
      pending.forEach((u, i) => {
        setTimeout(() => {
          const m = spawnModel(u.spawn);
          const at = SPOTS[u.spot];
          if (m && at) {
            m.position.copy(at);
            m.scale.setScalar(0.01);
            scene.add(m);
            reveals.push({ obj: m, t: 0 });
            effects.push(sparkleBurst(scene, at.clone().setY(1.2)));
          }
          sfx('sparkle');
          toast(screen, `Look what's new! ${u.label}`, 'star', 2600);
        }, i * 1400);
      });
      town.markRevealed(pending.map((u) => u.id), player);
    }, 700);
  }

  function dispose() { offTouch(); tb.dispose(); stage.dispose(); }
  return dispose;
}
