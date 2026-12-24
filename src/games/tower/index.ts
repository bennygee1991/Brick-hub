/**
 * Tumbledown Tower v1. Wick, a small candle with a brave flame, climbs a
 * tower that rearranges itself every night to relight the Great Lantern.
 * Cellar Camp is home (Mrs Teacup's shop, Bramble's anvil, the Charm Book).
 * Each run: 4 floors of shuffled rooms (FLOORS in rules.ts), clear
 * a room, pick 1 of 3 charms, choose the next door. Big Mop guards the
 * Library stairs, Tick-Tock the Clock Loft. Puffing out just floats Wick
 * home, keeping every ember. The Daily Tower is the same for the family.
 */
import * as THREE from 'three';
import { createStage } from '../../core/engine';
import type { GameModule } from '../../core/game';
import { input } from '../../core/input';
import { commit } from '../../core/state';
import { h } from '../../ui/dom';
import { createTowerHud, type TowerHud } from './hud';
import { loadFloors, tick } from './art';
import { wick } from './models';
import { towerSave, type CharmId } from './rules';
import { hitBoss, updateBoss } from './bosses';
import { toCamp, updateCamp } from './camp';
import { hurtWick, updateWick, hitBaddie, updateBaddies, updateShots, updatePickups, updateHelpers } from './combat';
import { autoPick } from './autopilot';
import { updateStar } from './stars';
import { tapWalk, walkTo } from './walk';
import { shopPanel, anvilPanel } from './panels';
import { bookPanel } from './book';
import { newRun, enterFloor, enterRoom, topRoom, takeCharm, updateRoom, updateTop } from './run';
import { type Session, clock, little, TEST, placeCamera } from './session';

let S: Session | null = null;

// ---------------------------------------------------------------- the module

const tower: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'screen game-tower', style: 'position:absolute;inset:0' });
    container.append(root);
    const stage = createStage(root, { sky: '#2B2F6B', fov: 42, action: true, saverFps: 30 });
    stage.scene.fog = null;
    stage.sun.color.set('#F5A524');
    stage.sun.intensity = 1.5;
    stage.sun.position.set(5, 16, 9);
    stage.scene.traverse((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight) { const hl = o as THREE.HemisphereLight; hl.color.set('#C9A7FF'); hl.groundColor.set('#A86B3C'); hl.intensity = 1.0; } });
    const save = towerSave(profile);
    commit();
    const world = new THREE.Group();
    stage.scene.add(world);
    const w = wick();
    w.group.scale.setScalar(1.3);
    w.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    stage.scene.add(w.group);
    w.setHat(save.hat);
    const light = new THREE.PointLight('#F5A524', 7, 8, 1.4);
    stage.scene.add(light);
    document.body.classList.add('tower-play');
    const sess: Session = {
      root, profile, ctx, save, stage, hud: null as unknown as TowerHud, world, room: null, theme: 'camp',
      wick: w, pos: new THREE.Vector3(), face: new THREE.Vector3(0, 0, -1), vel: new THREE.Vector3(),
      dashT: 0, dashCd: 0, dashLeft: 1, invuln: 0, puffCd: 0, puffing: 0,
      hearts: 3, maxHearts: 3, shield: false, secondWind: false, powerCd: 0, held: [],
      baddies: [], shots: [], pickups: [], sparks: [], boss: null, wave: [], waveT: 0,
      stairs: null, lantern: null, lanternT: -1, friends: [], helpers: [], run: null,
      state: 'camp', t: 0, later: [], effects: [], camX: 0, camZ: 0, light, walk: null, walkT: 0, star: null, freeze: 0, squash: 0, pops: 0, popAt: 0, tucks: [], doorTips: 0, campAt: 0, campNag: 0,
    };
    S = sess;
    sess.hud = createTowerHud(root, { onHome: () => ctx.menu(), onTap: (e) => { if (little(sess)) tapWalk(sess, e); } });
    // A quick tap on the picture itself (the stick passes on the taps on its own side)
    let downAt = 0, dx = 0, dy = 0;
    const cv = stage.renderer.domElement;
    cv.addEventListener('pointerdown', (e) => { downAt = e.timeStamp; dx = e.clientX; dy = e.clientY; });
    cv.addEventListener('pointerup', (e) => { if (little(sess) && e.timeStamp - downAt < 600 && Math.hypot(e.clientX - dx, e.clientY - dy) < 24) tapWalk(sess, e); });
    toCamp(sess);
    void loadFloors();

    const frame = (dt: number, t: number) => {
      sess.t = t;
      input.update();
      if (input.pressed('pause')) { ctx.menu(); return; }
      for (let i = sess.later.length - 1; i >= 0; i--) if (sess.later[i].at <= t) { const f = sess.later[i].fn; sess.later.splice(i, 1); f(); if (S !== sess) return; }
      // A tiny pause when somebody is tucked out: everything holds its breath
      if (sess.freeze > 0) { sess.freeze -= dt; placeCamera(sess, dt); return; }
      for (let i = sess.effects.length - 1; i >= 0; i--) if (!sess.effects[i](dt)) sess.effects.splice(i, 1);
      sess.room?.update(dt, t);
      tick(sess.helpers, t); for (const f of sess.friends) f.g.userData.tick?.(t);
      if (sess.state === 'pick') { if (TEST.autopilot) autoPick(); sess.wick.update(dt, t, false, 0); placeCamera(sess, dt); return; }
      if (sess.state === 'over') { if (sess.lantern) updateTop(sess, dt); placeCamera(sess, dt); return; }
      const exit = sess.state === 'room' || sess.state === 'camp' ? updateWick(sess, dt) : null;
      if (sess.state === 'camp') updateCamp(sess, exit);
      else if (sess.state === 'room' && sess.run) {
        updateBaddies(sess, dt);
        updateBoss(sess, dt);
        updateShots(sess, dt);
        updateHelpers(sess, dt);
        if (sess.lantern) updateTop(sess, dt);
        else { updateStar(sess); updateRoom(sess, dt, exit); if (sess.room) stage.sun.intensity = 1.2 + 0.35 * sess.room.warm(); }
      }
      updatePickups(sess, dt);
      if (sess.run) sess.hud.hearts(sess.hearts, sess.maxHearts, sess.shield);
      sess.hud.embers(sess.save.embers);
      placeCamera(sess, dt);
      stage.sun.target.position.set(sess.camX, 0, sess.camZ);
      stage.sun.position.set(sess.camX + 5, 16, sess.camZ + 9);
      stage.sun.target.updateMatrixWorld();
    };
    // Tests can climb faster: the same small steps, but several to a picture
    let ahead = 0;
    stage.onFrame((dt, t) => {
      for (let i = 1; i < TEST.speed && S === sess; i++) { ahead += dt; frame(dt, t + ahead); }
      if (S === sess) frame(dt, t + ahead);
    });
    stage.start();

    if (new URLSearchParams(location.search).has('test')) {
      (window as unknown as { __tower: unknown }).__tower = {
        state: () => ({
          state: sess.state, x: sess.pos.x, z: sess.pos.z, hearts: sess.hearts, maxHearts: sess.maxHearts, held: [...sess.held], embers: sess.save.embers,
          baddies: sess.baddies.length, boss: sess.boss ? { kind: sess.boss.kind, hp: sess.boss.hp, max: sess.boss.max, phase: sess.boss.phase, state: sess.boss.state, soft: sess.boss.soft } : null, star: sess.star ? { ...sess.star.at, on: sess.star.on } : null, wave: sess.wave.length,
          run: sess.run ? { floor: sess.run.floorIndex, room: sess.run.roomId, kind: sess.run.floor.rooms[sess.run.roomId]?.kind, rooms: sess.run.floor.rooms.length, cleared: sess.run.roomsCleared, daily: sess.run.daily, seed: sess.run.seed } : null,
          save: JSON.parse(JSON.stringify(sess.save)),
        }),
        start: (daily = false, littleClimb = false) => { document.querySelectorAll('.tower-shop').forEach((x) => x.remove()); newRun(sess, daily, littleClimb); sess.state = 'room'; },
        floor: (i: number) => { if (!sess.run) { newRun(sess, false); sess.state = 'room'; } enterFloor(sess, i); },
        room: (kind: string) => { const r = sess.run!.floor.rooms.find((x) => x.kind === kind); if (r) enterRoom(sess, r.id, null); },
        top: () => { if (!sess.run) { newRun(sess, false); sess.state = 'room'; } topRoom(sess); },
        clear: () => { sess.wave = []; for (const b of [...sess.baddies]) hitBaddie(sess, b, 99, new THREE.Vector3()); if (sess.boss) { if (sess.boss.state === 'intro') sess.boss.state = sess.boss.kind === 'mop' ? 'walk' : 'tick'; hitBoss(sess, 999, true); } },
        charm: (id: CharmId) => takeCharm(sess, id),
        embers: (n: number) => { sess.save.embers += n; commit(); },
        teleport: (x: number, z: number) => { sess.pos.set(x, 0, z); },
        hurt: () => { sess.invuln = 0; hurtWick(sess, sess.pos.clone().add(new THREE.Vector3(1, 0, 0))); },
        camp: () => toCamp(sess),
        littleFlame: (on: boolean) => { sess.save.littleFlame = on; commit(); },
        tap: (x: number, z: number) => walkTo(sess, { x, z }, true),
        bossHits: (n: number) => { for (let i = 0; i < n; i++) hitBoss(sess, 1); },
        panel: (id: 'teacup' | 'bramble' | 'book') => (id === 'teacup' ? shopPanel(sess) : id === 'bramble' ? anvilPanel(sess) : bookPanel(sess)),
        gpu: () => ({ ...stage.renderer.info.memory, calls: stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles }),
        test: TEST,
      };
    }
  },
  stop() {
    document.body.classList.remove('tower-play');
    clock.timer?.dispose(); clock.timer = null;
    if (!S) return;
    S.hud.dispose();
    S.stage.dispose();
    document.querySelectorAll('.tower-shop, .tower-pick').forEach((x) => x.remove());
    TEST.autopilot = false; TEST.god = false; TEST.taps = false; TEST.speed = 1;
    S = null;
  },
};

export default tower;
