/**
 * Tumbledown Tower: Wick moving and puffing, the mischief-makers, and the
 * puffs, bubbles, embers and helpers flying about.
 */
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { input } from '../../core/input';
import { sparkleBurst } from '../../hub/props';
import { baddie, bubbleMesh, emberMesh, featherMesh, heartMesh, puffMesh } from './models';
import { blocked, collideRoom, ROOM } from './room';
import { charm, type BaddieKind } from './rules';
import { autopilot } from './autopilot';
import { hitBoss } from './bosses';
import { popUp, tucked, waveGoodbye } from './feel';
import { lightStar } from './stars';
import { puffOut } from './run';
import { WICK_R, BAD_SCALE, STATS, type Baddie, type Session, clock, TEST, has, helped, little, shotK, speedK, bin, clone } from './session';
import { canPuff, stepWalk } from './walk';

// ---------------------------------------------------------------- Wick

export function hurtWick(s: Session, from: THREE.Vector3) {
  if (s.invuln > 0 || s.dashT > 0 || s.state !== 'room' || TEST.god) return;
  if (has(s, 'jelly')) for (const b of s.baddies) { const d = b.p.distanceTo(s.pos); if (d < 3.2) b.v.add(b.p.clone().sub(s.pos).setY(0).normalize().multiplyScalar(9)); }
  if (s.shield) {
    s.shield = false; s.invuln = 1.0; sfx('boing');
    s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(0.8), '#E5484D'));
    return;
  }
  s.hearts -= 1;
  s.invuln = 1.3;
  sfx('bonk');
  const push = s.pos.clone().sub(from).setY(0);
  if (push.lengthSq() > 1e-4) s.vel.add(push.normalize().multiplyScalar(7));
  if (s.hearts <= 0) {
    if (has(s, 'secondwind') && !s.secondWind) {
      s.secondWind = true; s.hearts = 2; s.invuln = 2.2;
      s.hud.say('wick', 'Not yet! Whoosh, back alight!', 2600);
      s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(1), '#FFF8EC'));
      sfx('sparkle');
      return;
    }
    puffOut(s);
  }
}

export function firePuff(s: Session, dir: THREE.Vector3, speed = 12, small = false) {
  const big = has(s, 'bigpuff');
  const size = small ? 0.6 : big ? 1.5 : 1;
  const g = clone(`puff${has(s, 'blue')}${size}`, () => puffMesh(has(s, 'blue'), size));
  const p = s.pos.clone().addScaledVector(dir, 0.6); p.y = 0.9;
  g.position.copy(p);
  s.world.add(g);
  s.shots.push({
    g, p, v: dir.clone().multiplyScalar(speed), life: has(s, 'longpuff') ? 0.85 : 0.55,
    dmg: small ? 1 : 1 + s.save.upgrades.puff * 0.5 + (big ? 1 : 0), r: 0.3 * size + 0.15,
    pierce: has(s, 'blue'), bounces: has(s, 'bouncy') ? 2 : 0, hit: new Set(), mine: true,
  });
}

export function aimFrom(s: Session, from: THREE.Vector3, facing: THREE.Vector3 | null, range: number, cone: number): THREE.Vector3 | null {
  let best: THREE.Vector3 | null = null, bestD = range;
  const targets: THREE.Vector3[] = s.baddies.filter((b) => b.spawn <= 0).map((b) => b.p);
  if (s.boss && s.boss.dying <= 0) targets.push(s.boss.p);
  for (const p of targets) {
    const d = p.distanceTo(from);
    if (d > bestD) continue;
    const to = p.clone().sub(from).setY(0).normalize();
    if (facing && to.dot(facing) < Math.cos(cone)) continue;
    best = to; bestD = d;
  }
  return best;
}

/** Somebody within reach who a puff would get to. */
const near = (s: Session, range: number) => (s.boss && s.boss.dying <= 0 && s.boss.p.distanceTo(s.pos) < range) || s.baddies.some((b) => b.spawn <= 0 && b.p.distanceTo(s.pos) < range && canPuff(s, b.p));

export function updateWick(s: Session, dt: number) {
  if (s.run && s.state !== 'over') { clock.t += dt; clock.timer?.set(clock.t); }
  let mx = input.move.x, mz = -input.move.y;
  let auto = false;
  let puff = input.held('a'), dash = input.pressed('b'), power = input.pressed('c');
  if (TEST.autopilot) { const a = autopilot(s); mx = a.mx; mz = a.mz; puff = a.puff; dash = false; power = a.power; }
  // A push on the stick ends a walk to where a finger tapped
  if (Math.hypot(mx, mz) > 0.1) { if (!TEST.autopilot) s.walk = null; } else { const w = stepWalk(s, dt); if (w) { mx = w.x; mz = w.z; } }
  // Little Flame: Wick puffs by himself at anyone near
  if (little(s) && !puff && s.state === 'room' && s.puffCd <= dt && near(s, 7)) { puff = true; auto = true; }
  const len = Math.hypot(mx, mz);
  const moving = len > 0.08;
  if (moving) s.face.set(mx / Math.max(len, 1e-6), 0, mz / Math.max(len, 1e-6));
  const speed = 5.4 + (has(s, 'boots') ? 1.3 : 0);
  s.dashCd -= dt;
  if (s.dashCd <= 0) s.dashLeft = has(s, 'socks') ? 2 : 1;
  if (dash && s.dashLeft > 0 && s.dashT <= 0) {
    s.dashLeft -= 1; s.dashCd = 0.7;
    s.dashT = 0.2 + s.save.upgrades.dash * 0.07;
    s.squash = 1;
    sfx('whoosh');
  }
  if (s.dashT > 0) {
    s.dashT -= dt;
    if (s.dashT <= 0) s.squash = 1;
    s.vel.copy(s.face).multiplyScalar(16);
    if (has(s, 'toasty') && Math.random() < dt * 40) {
      const g = clone('spark', () => puffMesh(false, 0.55)); g.position.copy(s.pos).setY(0.3); s.world.add(g);
      s.sparks.push({ g, p: s.pos.clone(), life: 1.1 });
    }
  } else {
    const want = new THREE.Vector3(mx, 0, mz).multiplyScalar(speed * Math.min(1, len));
    s.vel.lerp(want, Math.min(1, dt * 14));
  }
  s.pos.addScaledVector(s.vel, dt);
  const exit = s.room ? collideRoom(s.pos, WICK_R, s.room, (s.state === 'room' || s.state === 'camp') && (s.run ? s.run.cleared.has(s.run.roomId) : true)) : null;
  // Puffs
  s.puffCd -= dt;
  if (puff && s.puffCd <= 0 && s.state === 'room') {
    s.puffCd = auto ? (has(s, 'quickpuff') ? 0.34 : 0.5) : has(s, 'quickpuff') ? 0.27 : 0.42;
    s.puffing = 1;
    s.squash = 1;
    let dir = s.face.clone();
    // Friendly aim: puffs curve to a baddie roughly in front (or anyone near when standing still)
    const aim = helped(s) ? aimFrom(s, s.pos, moving && !little(s) ? s.face : null, 9, 0.9) : aimFrom(s, s.pos, s.face, 7, 0.35);
    if (aim) dir = aim;
    s.face.copy(dir);
    firePuff(s, dir);
    if (has(s, 'triple')) for (const a of [-0.3, 0.3]) firePuff(s, dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a));
    sfx('pop');
  }
  s.puffing = Math.max(0, s.puffing - dt * 5);
  // Charm powers
  const powerId = [...s.held].reverse().find((id) => charm(id).power) ?? null;
  s.powerCd -= dt;
  const powerMax = powerId === 'sleepy' ? 12 : 7;
  s.hud.power(powerId, powerId ? 1 - Math.max(0, s.powerCd) / powerMax : 0);
  if (power && powerId && s.powerCd <= 0 && s.state === 'room') {
    s.powerCd = powerMax;
    if (powerId === 'sleepy') {
      for (const b of s.baddies) b.sleep = 4;
      if (s.boss) s.boss.st = Math.max(s.boss.st, 2.5);
      s.hud.say('wick', 'Shh... night night!', 1800);
      tune([12, 7, 4, 0], { step: 0.18, type: 'sine', volume: 0.08 });
    } else {
      sfx('nitro');
      const ring = clone('burst', () => { const g = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 8, 40), new THREE.MeshBasicMaterial({ color: '#F5A524', transparent: true })); g.rotation.x = -Math.PI / 2; return g; });
      ring.position.copy(s.pos).setY(0.5); s.world.add(ring);
      let k = 0;
      s.effects.push((d) => { k += d * 3; ring.scale.setScalar(1 + k * 4); ((ring as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 1 - k; if (k >= 1) { s.world.remove(ring); return false; } return true; });
      for (const b of [...s.baddies]) if (b.p.distanceTo(s.pos) < 5) hitBaddie(s, b, 3, b.p.clone().sub(s.pos));
      if (s.boss && s.boss.p.distanceTo(s.pos) < 5.5) hitBoss(s, 3);
    }
  }
  s.invuln = Math.max(0, s.invuln - dt);
  // Model, with a squash for every puff and at each end of a whoosh
  s.squash = Math.max(0, s.squash - dt * 6);
  const sq = Math.sin(s.squash * Math.PI) * 0.1;
  s.wick.group.scale.set(1 + sq, 1 - sq, 1 + sq);
  s.wick.group.position.copy(s.pos);
  if (s.face.lengthSq() > 0.01) {
    const want = Math.atan2(s.face.x, s.face.z);
    let d = want - s.wick.group.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    s.wick.group.rotation.y += d * Math.min(1, dt * 14);
  }
  s.wick.group.visible = s.invuln <= 0 || Math.floor(s.t * 14) % 2 === 0;
  s.wick.update(dt, s.t, moving, s.puffing);
  s.light.position.set(s.pos.x, 3.2, s.pos.z + 0.8);
  return exit;
}

// ---------------------------------------------------------------- baddies

export function spawnBaddie(s: Session, kind: BaddieKind, at?: THREE.Vector3, small = false) {
  const st = STATS[kind];
  const p = at?.clone() ?? new THREE.Vector3();
  if (!at) {
    for (let i = 0; i < 30; i++) {
      p.set((Math.random() - 0.5) * (ROOM.hw * 2 - 3), 0, (Math.random() - 0.5) * (ROOM.hd * 2 - 3));
      if (kind === 'cuckoo') p.z = -ROOM.hd + 1.4 + Math.random() * 2;
      if (p.distanceTo(s.pos) > 4.5 && !blocked(p.x, p.z, s.room!).hit) break;
    }
  }
  const model = baddie(kind, small);
  model.group.position.copy(p);
  model.group.scale.setScalar(0.01);
  s.world.add(model.group);
  const b: Baddie = {
    kind, model, p, v: new THREE.Vector3(), hp: small ? 1 : st.hp, r: (small ? 0.7 : 1) * st.r * BAD_SCALE, y: st.y,
    t: 1 + Math.random() * 1.5, state: 0, dir: new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(),
    sleep: 0, spawn: 0.6, flash: 0, small, seed: Math.random() * 10, mothCd: 0, toastCd: 0,
  };
  s.baddies.push(b);
  s.effects.push(sparkleBurst(s.stage.scene, p.clone().setY(0.5), '#D9C9A8'));
  return b;
}

export function enemyShot(s: Session, kind: 'bubble' | 'feather' | 'ink', from: THREE.Vector3, dir: THREE.Vector3, speed: number) {
  const g = kind === 'feather' ? clone('feather', featherMesh) : clone(`bubble${kind}`, () => bubbleMesh(kind === 'ink' ? '#5B3FA8' : '#BFE6FF', 0.28));
  const p = from.clone(); p.y = 0.8;
  g.position.copy(p);
  g.rotation.y = Math.atan2(dir.x, dir.z);
  s.world.add(g);
  s.shots.push({ g, p, v: dir.clone().setY(0).normalize().multiplyScalar(speed * shotK(s)), life: 4, dmg: 1, r: 0.3, pierce: false, bounces: 0, hit: new Set(), mine: false });
}

export function hitBaddie(s: Session, b: Baddie, dmg: number, push: THREE.Vector3) {
  if (b.spawn > 0 || b.hp <= 0) return;
  b.hp -= dmg;
  b.flash = 0.15;
  if (push.lengthSq() > 1e-4) b.v.add(push.setY(0).normalize().multiplyScalar(4));
  popUp(s);
  if (b.hp > 0) return;
  s.baddies.splice(s.baddies.indexOf(b), 1);
  sfx('sparkle');
  tucked(s);
  waveGoodbye(s, b);
  if (!s.save.stickers.includes(b.kind)) s.save.stickers.push(b.kind);
  const n = (b.small ? 0 : 1) + (Math.random() < 0.45 ? 1 : 0) + (has(s, 'penny') ? 1 : 0);
  for (let i = 0; i < n; i++) dropPickup(s, 'ember', b.p);
  if (Math.random() < (helped(s) ? 0.12 : 0.07 / s.ctx.tune.pace) && s.hearts < s.maxHearts) dropPickup(s, 'heart', b.p);
  if (b.kind === 'ink' && !b.small) for (const sd of [-1, 1]) { const c = spawnBaddie(s, 'ink', b.p.clone().add(new THREE.Vector3(sd * 0.6, 0, 0)), true); c.spawn = 0.2; }
}

export function dropPickup(s: Session, kind: 'ember' | 'heart', at: THREE.Vector3) {
  const g = kind === 'ember' ? clone('ember', emberMesh) : clone('heart', heartMesh);
  const p = at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2));
  collideRoom(p, 0.2, s.room!, false);
  g.position.copy(p);
  s.world.add(g);
  s.pickups.push({ g, p, kind, t: 0, vy: 3 + Math.random() * 2, y: 0.4 });
}

export function updateBaddies(s: Session, dt: number) {
  const k = speedK(s);
  const toWick = new THREE.Vector3();
  for (const b of [...s.baddies]) {
    b.t -= dt; b.flash = Math.max(0, b.flash - dt); b.mothCd -= dt; b.toastCd -= dt;
    if (b.spawn > 0) {
      b.spawn -= dt;
      b.model.group.scale.setScalar((b.small ? 0.7 : 1) * BAD_SCALE * Math.min(1, 1 - b.spawn / 0.6 + 0.02));
      continue;
    }
    toWick.copy(s.pos).sub(b.p).setY(0);
    const dist = toWick.length();
    toWick.normalize();
    let want = new THREE.Vector3();
    const sp = STATS[b.kind].speed * k;
    if (b.sleep > 0) {
      b.sleep -= dt;
    } else switch (b.kind) {
      case 'bunny': {
        const wob = Math.sin(s.t * 2.2 + b.seed) * 0.7;
        want.copy(toWick).applyAxisAngle(new THREE.Vector3(0, 1, 0), wob).multiplyScalar(sp);
        break;
      }
      case 'pot':
        if (dist > 3) want.copy(toWick).multiplyScalar(sp);
        if (b.t <= 0) { b.t = 2.8; enemyShot(s, 'bubble', b.p, toWick, 4.2); sfx('gloop'); }
        break;
      case 'sock':
        if (b.state === 0) { want.copy(toWick).multiplyScalar(sp); if (b.t <= 0) { b.state = 1; b.t = 0.45; b.dir.copy(toWick); } }
        else { want.copy(b.dir).multiplyScalar(7 * k); if (b.t <= 0) { b.state = 0; b.t = 1.4 + Math.random(); } }
        break;
      case 'book': {
        if (b.state === 0) {
          const side = new THREE.Vector3(-toWick.z, 0, toWick.x);
          want.copy(side).multiplyScalar(sp).addScaledVector(toWick, (dist - 3.5) * 0.8);
          if (b.t <= 0) { b.state = 1; b.t = 0.6; b.dir.copy(toWick); }
        } else { want.copy(b.dir).multiplyScalar(6.5 * k); if (b.t <= 0) { b.state = 0; b.t = 2.6 + Math.random(); } }
        break;
      }
      case 'ink':
        want.copy(toWick).multiplyScalar(sp * (b.small ? 1.5 : 1));
        if (!b.small && b.t <= 0) { b.t = 3.4; enemyShot(s, 'ink', b.p, toWick, 3.6); }
        break;
      case 'gear':
        want.copy(b.dir).multiplyScalar(sp);
        break;
      case 'cuckoo':
        if (b.t <= 0) {
          b.t = 3.2;
          for (const a of [-0.35, 0, 0.35]) enemyShot(s, 'feather', b.p, toWick.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a), 4.6);
          sfx('beep');
        }
        want.set(Math.sin(s.t * 0.7 + b.seed), 0, 0).multiplyScalar(sp);
        break;
      case 'windup':
        if (b.state === 0) { b.model.group.rotation.y += dt * 10; if (b.t <= 0) { b.state = 1; b.t = 1.1; b.dir.copy(toWick); sfx('spin'); } }
        else { want.copy(b.dir).multiplyScalar(6.5 * k); if (b.t <= 0) { b.state = 0; b.t = 1.2; } }
        break;
    }
    b.v.lerp(want, Math.min(1, dt * 6));
    const before = b.p.clone();
    b.p.addScaledVector(b.v, dt);
    collideRoom(b.p, b.r, s.room!, false);
    // Gears and charging toys bounce off walls and furniture
    if (b.kind === 'gear' || ((b.kind === 'windup' || b.kind === 'sock') && b.state === 1)) {
      const moved = b.p.clone().sub(before);
      const expect = b.v.clone().multiplyScalar(dt);
      if (Math.abs(moved.x - expect.x) > 1e-3) b.dir.x = -b.dir.x;
      if (Math.abs(moved.z - expect.z) > 1e-3) b.dir.z = -b.dir.z;
    }
    // Baddies don't stack up on each other
    for (const o of s.baddies) {
      if (o === b) continue;
      const dx = b.p.x - o.p.x, dz = b.p.z - o.p.z, d = Math.hypot(dx, dz), min = b.r + o.r;
      if (d < min && d > 1e-4) { b.p.x += (dx / d) * (min - d) * 0.5; b.p.z += (dz / d) * (min - d) * 0.5; }
    }
    const g = b.model.group;
    g.position.set(b.p.x, b.y + (b.y > 0 ? Math.sin(s.t * 3 + b.seed) * 0.15 : 0), b.p.z);
    if (b.kind !== 'windup' || b.state === 1) {
      const face = b.v.lengthSq() > 0.05 ? Math.atan2(b.v.x, b.v.z) : Math.atan2(toWick.x, toWick.z);
      let d = face - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      g.rotation.y += d * Math.min(1, dt * 8);
    }
    // Squashes flat and springs back when a puff lands
    const sc = (b.small ? 0.7 : 1) * BAD_SCALE, f = b.flash / 0.15;
    g.scale.set(sc * (1 + f * 0.25), sc * (1 - f * 0.3), sc * (1 + f * 0.25));
    b.model.update(dt, s.t, b.sleep > 0 ? 0 : b.v.length());
    if (b.sleep > 0) g.rotation.z = Math.sin(s.t * 2) * 0.1;
    // Bumping into Wick
    if (b.sleep <= 0 && b.p.distanceTo(s.pos) < b.r + WICK_R) hurtWick(s, b.p);
  }
}

// ---------------------------------------------------------------- shots, pickups, helpers

export function updateShots(s: Session, dt: number) {
  for (const x of [...s.shots]) {
    x.life -= dt;
    x.p.addScaledVector(x.v, dt);
    x.g.position.copy(x.p);
    if (!x.mine) x.g.rotation.y += dt * 3;
    let dead = x.life <= 0;
    const bl = blocked(x.p.x, x.p.z, s.room!);
    if (bl.hit) {
      if (x.mine && x.bounces > 0) {
        x.bounces -= 1;
        if (bl.nx) x.v.x = Math.abs(x.v.x) * Math.sign(bl.nx);
        if (bl.nz) x.v.z = Math.abs(x.v.z) * Math.sign(bl.nz);
        x.life += 0.25;
      } else dead = true;
    }
    if (!dead && x.mine) {
      for (const b of [...s.baddies]) {
        if (b.spawn > 0 || x.hit.has(b)) continue;
        if (Math.hypot(b.p.x - x.p.x, b.p.z - x.p.z) < b.r + x.r) {
          hitBaddie(s, b, x.dmg, x.v.clone());
          x.hit.add(b);
          if (!x.pierce) { dead = true; break; }
        }
      }
      const bo = s.boss;
      if (!dead && bo && !x.hit.has(bo) && Math.hypot(bo.p.x - x.p.x, bo.p.z - x.p.z) < bo.r + x.r) {
        hitBoss(s, x.dmg); x.hit.add(bo);
        if (!x.pierce) dead = true;
      }
      const star = s.star;
      if (star && !star.on && Math.hypot(star.at.x - x.p.x, star.at.z - x.p.z) < 0.7 + x.r) lightStar(s);
    } else if (!dead && Math.hypot(s.pos.x - x.p.x, s.pos.z - x.p.z) < WICK_R + x.r) {
      if (s.dashT <= 0 && s.invuln <= 0) { hurtWick(s, x.p); dead = true; }
    }
    if (dead) {
      bin(s, x.g);
      s.shots.splice(s.shots.indexOf(x), 1);
    }
  }
  // Toasty sparks
  for (const sp of [...s.sparks]) {
    sp.life -= dt;
    sp.g.scale.setScalar(Math.max(0.01, sp.life));
    for (const b of [...s.baddies]) if (b.toastCd <= 0 && b.p.distanceTo(sp.p) < b.r + 0.4) { b.toastCd = 0.5; hitBaddie(s, b, 1, b.p.clone().sub(sp.p)); }
    if (sp.life <= 0) { bin(s, sp.g); s.sparks.splice(s.sparks.indexOf(sp), 1); }
  }
}

const at = new THREE.Vector3();
/** An ember hops up to the ember pill. */
function flyEmber(s: Session, from: THREE.Vector3) {
  const r = s.stage.renderer.domElement;
  at.copy(from).project(s.stage.camera);
  s.hud.flyEmber(((at.x + 1) / 2) * r.clientWidth, ((1 - at.y) / 2) * r.clientHeight);
}

export function updatePickups(s: Session, dt: number) {
  const pull = has(s, 'magnet') ? 6 : 1.8;
  for (const p of [...s.pickups]) {
    p.t += dt;
    p.vy -= 14 * dt; p.y += p.vy * dt;
    if (p.y < 0.4) { p.y = 0.4; p.vy = Math.abs(p.vy) * 0.35; }
    const d = Math.hypot(s.pos.x - p.p.x, s.pos.z - p.p.z);
    if (p.t > 0.4 && d < pull && (p.kind === 'ember' || s.hearts < s.maxHearts)) {
      p.p.x += ((s.pos.x - p.p.x) / d) * dt * 9; p.p.z += ((s.pos.z - p.p.z) / d) * dt * 9;
    }
    p.g.position.set(p.p.x, p.y + Math.sin(p.t * 4) * 0.06, p.p.z);
    p.g.rotation.y += dt * 3;
    if (p.t > 0.3 && d < WICK_R + 0.35) {
      if (p.kind === 'heart') { if (s.hearts >= s.maxHearts) continue; s.hearts += 1; sfx('sparkle'); }
      else { s.save.embers += 1; if (s.run) s.run.embers += 1; flyEmber(s, p.g.position); }
      bin(s, p.g);
      s.pickups.splice(s.pickups.indexOf(p), 1);
    }
  }
}

export function updateHelpers(s: Session, dt: number) {
  const ff = s.stage.scene.getObjectByName('firefly');
  if (ff) {
    const a = s.t * 2.2;
    ff.position.set(s.pos.x + Math.cos(a) * 1.3, 1.6 + Math.sin(s.t * 5) * 0.15, s.pos.z + Math.sin(a) * 1.3);
    const ud = ff.userData as { cd?: number };
    ud.cd = (ud.cd ?? 1.4) - dt;
    if (ud.cd <= 0 && s.state === 'room') {
      const aim = aimFrom(s, ff.position.clone().setY(0), null, 8, Math.PI);
      if (aim) {
        ud.cd = 1.4;
        const keep = s.pos.clone();
        s.pos.set(ff.position.x, 0, ff.position.z);
        firePuff(s, aim, 10, true);
        s.pos.copy(keep);
      }
    }
  }
  const moths = s.stage.scene.getObjectByName('moths');
  if (moths) {
    moths.children.forEach((m, i) => {
      const a = s.t * 3 + (i / 3) * Math.PI * 2;
      m.position.set(s.pos.x + Math.cos(a) * 1.6, 0.9 + Math.sin(s.t * 6 + i) * 0.15, s.pos.z + Math.sin(a) * 1.6);
      m.rotation.y = -a;
      m.children.forEach((w, j) => (w.rotation.z = (j ? 1 : -1) * Math.sin(s.t * 20) * 0.6));
      if (s.state !== 'room') return;
      for (const b of [...s.baddies]) if (b.mothCd <= 0 && Math.hypot(b.p.x - m.position.x, b.p.z - m.position.z) < b.r + 0.3) { b.mothCd = 0.7; hitBaddie(s, b, 1, b.p.clone().sub(s.pos)); }
      if (s.boss && Math.hypot(s.boss.p.x - m.position.x, s.boss.p.z - m.position.z) < s.boss.r + 0.3 && (moths.userData.bossCd ?? 0) <= 0) { moths.userData.bossCd = 0.7; hitBoss(s, 1); }
    });
    moths.userData.bossCd = (moths.userData.bossCd ?? 0) - dt;
  }
}
