/**
 * Coin Garden: a 40-second test game for Milestone 0. It checks the whole
 * pipeline every real game will use: touch/keyboard/gamepad input, sound,
 * coins, a score board, a town event and the results card.
 */
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { buildAvatar } from '../../core/avatar3d';
import { createStage, mesh, toyMaterial, type Stage } from '../../core/engine';
import type { GameContext, GameModule } from '../../core/game';
import { input } from '../../core/input';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { bush, island, sparkleBurst, tree } from '../../hub/props';
import { button, h, iconEl } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';

const STAR_AT = [8, 16, 24];

let stage: Stage | null = null;
let cleanup: (() => void)[] = [];

function coinMesh(): THREE.Group {
  const g = new THREE.Group();
  const gold = toyMaterial('#FFD84D', { rough: 0.25, emissive: '#5A4300' });
  const rim = toyMaterial('#F5A524', { rough: 0.3 });
  const disc = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 32), gold);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  const ring = mesh(new THREE.TorusGeometry(0.34, 0.05, 10, 32), rim);
  g.add(ring);
  const bar = mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 10), rim);
  bar.position.z = 0.06;
  g.add(bar);
  return g;
}

const game: GameModule = {
  start(container: HTMLElement, profile: Profile, ctx: GameContext) {
    const length = ctx.assist ? 50 : 40;
    stage = createStage(container, { sky: '#C9EEFF' });
    const { scene, camera } = stage;
    scene.add(island(7.5));
    for (const [x, z, s] of [[-5, -4, 1], [5.2, -3.6, 1.2], [-5.8, 2.6, 0.9], [5.6, 3, 0.85]]) {
      const t = tree(s); t.position.set(x, 0, z); scene.add(t);
    }
    for (const [x, z] of [[-2.5, -5.6], [2.8, -5.4], [0, 5.8]]) { const b = bush(); b.position.set(x, 0, z); scene.add(b); }

    const av = buildAvatar(profile.animal, profile.colour);
    scene.add(av.group);
    camera.position.set(0, 10, 10.5);
    camera.lookAt(0, 0, 0.6);

    const coins: { g: THREE.Group; phase: number }[] = [];
    const place = () => {
      const g = coinMesh();
      for (let tries = 0; tries < 20; tries++) {
        const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 5.2;
        g.position.set(Math.cos(a) * r, 0.7, Math.sin(a) * r);
        if (g.position.distanceTo(av.group.position) > 2) break;
      }
      // Every fifth coin floats high: hop to get it.
      if (coins.length % 5 === 4) g.position.y = 1.9;
      scene.add(g);
      coins.push({ g, phase: Math.random() * 6 });
    };
    for (let i = 0; i < 4; i++) place();

    // HUD
    let got = 0, left = length, done = false;
    const count = h('span', {}, '0');
    const time = h('span', { class: 'hud-timer' }, String(length));
    const home = button({ icon: 'home', aria: 'Back to town', colour: 'blue', round: true, onClick: () => ctx.exit() });
    const hud = h('div', { class: 'topbar' },
      h('div', { class: 'pill' }, iconEl('coin'), count),
      h('div', { class: 'spacer' }),
      h('div', { class: 'pill', 'aria-label': 'seconds left', style: 'padding-left:18px' }, time),
      home);
    container.append(hud);
    cleanup.push(touchControls(container, [{ button: 'a', label: 'Hop', colour: 'green' }]));

    const effects: ((dt: number) => boolean)[] = [];
    let vy = 0, facing = 0;
    stage.onFrame((dt, t) => {
      input.update();
      if (input.pressed('pause')) { ctx.exit(); return; }
      av.update(dt, t);
      for (const c of coins) {
        c.g.rotation.y += dt * 3;
        c.g.position.y += Math.sin(t * 3 + c.phase) * 0.004;
      }
      for (let i = effects.length - 1; i >= 0; i--) if (!effects[i](dt)) effects.splice(i, 1);
      if (done) return;

      left -= dt;
      time.textContent = String(Math.max(0, Math.ceil(left)));
      const p = av.group.position;
      const { x, y } = input.move;
      if (Math.hypot(x, y) > 0.05) { p.x += x * 4.6 * dt; p.z -= y * 4.6 * dt; facing = Math.atan2(x, -y); }
      const r = Math.hypot(p.x, p.z);
      if (r > 6.8) { p.x *= 6.8 / r; p.z *= 6.8 / r; }
      if (input.pressed('a') && p.y <= 0.001) { vy = 7; sfx('pop'); }
      vy -= 20 * dt;
      p.y = Math.max(0, p.y + vy * dt);
      if (p.y === 0) vy = 0;
      let dr = facing - av.group.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      av.group.rotation.y += dr * Math.min(1, dt * 10);

      // Assist mode: coins drift gently towards the player.
      const reach = ctx.assist ? 1.15 : 0.9;
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        const centre = p.clone().setY(p.y + 0.9);
        if (ctx.assist && c.g.position.distanceTo(centre) < 2.4) c.g.position.lerp(new THREE.Vector3(centre.x, c.g.position.y, centre.z), dt * 1.5);
        if (c.g.position.distanceTo(centre) < reach) {
          scene.remove(c.g);
          coins.splice(i, 1);
          effects.push(sparkleBurst(scene, c.g.position.clone()));
          got += 1;
          count.textContent = String(got);
          sfx('coin');
          if (STAR_AT.includes(got)) sfx('sparkle');
          place();
        }
      }

      if (left <= 0) {
        done = true;
        const stars = STAR_AT.filter((n) => got >= n).length;
        town.report({ game: 'demo', event: 'round_finished', data: { coins: got, stars } }, profile);
        ctx.finish({
          stars,
          coins: got,
          headline: stars === 3 ? 'Super star!' : stars > 0 ? 'Brilliant!' : 'Good try!',
          score: { board: 'coins', value: got, label: `You caught ${got} coins` },
        });
      }
    });
    stage.start();
  },

  stop() {
    cleanup.forEach((f) => f());
    cleanup = [];
    stage?.dispose();
    stage = null;
  },
};

export default game;
