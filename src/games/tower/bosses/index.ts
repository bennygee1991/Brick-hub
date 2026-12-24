/**
 * Tumbledown Tower bosses: what every boss shares. Each one is a single file
 * with a BossDef, so a new boss is one new file and one line in BOSSES here.
 */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { addScore } from '../../../core/rewards';
import { commit } from '../../../core/state';
import { town } from '../../../core/town';
import { sparkleBurst } from '../../../hub/props';
import { freeOwn } from '../../../hub/toy';
import { dropPickup, hurtWick, spawnBaddie } from '../combat';
import { glowSprite, heartMesh, type BossModel } from '../models';
import { calmAfter, phaseAt, pipsLeft, type BaddieKind } from '../rules';
import { popUp } from '../feel';
import { clearRoom } from '../run';
import { bin, clock, clone, helped, later, little, speedK, WICK_R, type Boss, type Session } from '../session';
import { mop } from './mop';
import { ticktock } from './ticktock';

export type BossKind = 'mop' | 'ticktock';

export interface BossDef {
  id: BossKind;
  /** The id in saves, scoreboards and the town. Never change it. */
  save: string;
  make(): BossModel;
  /** How many puffs it takes, with assist and without. */
  calm: [assist: number, usual: number];
  z: number; scale: number; r: number;
  /** The noise it arrives with, and the state after its hello. */
  noise: 'gloop' | 'gear'; first: string;
  helper: BaddieKind;
  lines: { hello: string; help: string; calm: string };
  /** A puff has just landed. */
  hit(s: Session, b: Boss): void;
  /** One frame of moving and throwing. */
  update(s: Session, b: Boss, dt: number, o: { k: number; toWick: THREE.Vector3 }): void;
}

/** How long the hug lasts. */
const DYING = 3.6;

export const BOSSES: Record<BossKind, BossDef> = { mop, ticktock };

export function startBoss(s: Session, kind: BossKind) {
  const d = BOSSES[kind];
  const model = d.make();
  const gentle = !!s.run?.little;
  const tries = s.save.bossTries[d.save] ?? 0;
  const max = calmAfter((helped(s) ? d.calm[0] : d.calm[1] * s.ctx.tune.pace) * (gentle ? 0.5 : 1), tries);
  const p = new THREE.Vector3(0, 0, d.z);
  model.group.position.copy(p);
  model.group.scale.setScalar(d.scale);
  model.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  if (model.spot) model.spot.visible = false;
  const glow = glowSprite('#F5A524', 7, 0); glow.position.y = 2.4; model.group.add(glow);
  s.world.add(model.group);
  s.boss = { kind, model, p, v: new THREE.Vector3(), hp: max, max, r: d.r, state: 'intro', st: 2.4, t: 0, gentle, flash: 0, dying: 0, phase: 1, shown: false, turn: 0, soft: false, warn: 0, warnOf: 1, aim: new THREE.Vector3(0, 0, 1), gapAt: Math.PI / 2, gap: little(s) ? 2 : 1.6, sit: 1, glow };
  s.hud.boss(kind, 1);
  if (tries) later(s, 4.2, () => s.hud.say('shuffle', kind === 'mop' ? 'Big Mop looks sleepier this time!' : 'Tick-Tock looks sleepier this time!', 3000));
  s.hud.say(kind, d.lines.hello, 3800);
  sfx(d.noise);
}

/** `all` calms it straight away (for checking things). */
export function hitBoss(s: Session, dmg: number, all = false) {
  const b = s.boss;
  if (!b || b.dying > 0 || b.state === 'intro') return;
  const d = BOSSES[b.kind];
  // Double on the ticklish spot, on the key, or (in the last phase) from behind Tick-Tock
  const twice = b.soft || (b.phase === 3 && b.kind === 'ticktock' && s.pos.z < b.p.z - 0.4);
  b.hp -= dmg * (twice ? 2 : 1);
  b.flash = 0.15;
  popUp(s);
  if (twice) sfx('chirp');
  d.hit(s, b);
  if (!all) {
    // A phase never ends before its new idea has been seen, however strong the puffs
    if (!b.shown) b.hp = Math.max(b.hp, b.max * (b.gentle ? 0 : [0, 0.6, 0.4, 0][b.phase]) + 0.01);
    const phase = b.gentle ? 1 : phaseAt(pipsLeft(b.hp, b.max));
    if (phase > b.phase) {
      b.phase = Math.min(phase, b.phase + 1) as 2 | 3; b.shown = false; b.turn = 0;
      if (b.phase === 2) {
        while (s.baddies.length < 2) spawnBaddie(s, d.helper);
        s.hud.say(b.kind, d.lines.help, 2600);
      }
    }
  }
  s.hud.boss(b.kind, b.hp / b.max);
  if (b.hp > 0) return;
  b.dying = DYING; b.soft = false; b.warn = 0;
  s.freeze = Math.max(s.freeze, 0.12);
  b.model.happy?.();
  s.save.bossTries[d.save] = 0;
  s.baddies.forEach((x) => { x.hp = 0; s.world.remove(x.model.group); freeOwn(x.model.group); });
  s.baddies = [];
  for (const sh of s.shots.filter((x) => !x.mine)) bin(s, sh.g);
  s.shots = s.shots.filter((x) => x.mine);
  sfx('cheer');
  s.hud.say(b.kind, d.lines.calm, 4600);
  for (let i = 0; i < 12; i++) dropPickup(s, 'ember', b.p);
  s.run!.bossesBeaten += 1;
  if (!s.save.stickers.includes(d.save)) s.save.stickers.push(d.save);
  if (!s.run!.daily && !b.gentle) addScore({ game: 'tower', board: `${d.save}-time`, value: Math.round(clock.t * 10) / 10, lowerIsBetter: true, assist: helped(s) }, s.profile);
  if (!s.save.bosses.includes(d.save)) { s.save.bosses.push(d.save); town.report({ game: 'tower', event: 'boss_beaten', data: { boss: d.save } }, s.profile); }
  commit();
}

export function updateBoss(s: Session, dt: number) {
  const b = s.boss;
  if (!b) return;
  const d = BOSSES[b.kind];
  b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt);
  const g = b.model.group;
  const toWick = s.pos.clone().sub(b.p).setY(0);
  const dist = toWick.length();
  toWick.normalize();
  if (b.dying > 0) {
    // Calm at last: over for a hug, and then off home with a sparkle
    b.dying -= dt;
    const t = DYING - b.dying, near = b.r + 0.75;
    if (dist > near && b.dying > 0.7) b.p.addScaledVector(toWick, Math.min(dist - near, dt * 6));
    let turn = Math.atan2(toWick.x, toWick.z) - g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    g.rotation.y += turn * Math.min(1, dt * 6);
    g.rotation.z = Math.sin(t * 5) * 0.08;
    if (b.model.door) b.model.door.rotation.y += (-1.9 - b.model.door.rotation.y) * Math.min(1, dt * 6);
    if (b.model.pendulum) { b.model.pendulum.scale.setScalar(1); b.model.pendulum.rotation.set(0, 0, Math.sin(t * 6) * 0.45); }
    const squeeze = Math.max(0, Math.sin(t * 7)) * 0.08;
    g.scale.set(d.scale * (1 + squeeze), d.scale * (1 - squeeze), d.scale * (1 + squeeze)).multiplyScalar(Math.max(0.01, Math.min(1, b.dying / 0.6)));
    g.position.set(b.p.x, Math.max(0, 0.6 - b.dying) * 4, b.p.z);
    b.glow.material.opacity = 0;
    if (Math.random() < dt * 5) { const h = clone('love', heartMesh); h.scale.setScalar(0.7); h.position.set(b.p.x + (Math.random() - 0.5) * 2, 2 + Math.random(), b.p.z + 0.8); s.world.add(h); let k = 0; s.effects.push((x) => { k += x; h.position.y += x * 1.5; if (k > 1) { bin(s, h); return false; } return true; }); }
    if (Math.random() < dt * 4) s.effects.push(sparkleBurst(s.stage.scene, b.p.clone().setY(1 + Math.random() * 2), '#FFF1A8'));
    if (b.dying <= 0) { s.world.remove(g); freeOwn(g); s.boss = null; s.hud.boss(null, 0); clearRoom(s); }
    return;
  }
  b.warn = Math.max(0, b.warn - dt);
  if (b.state === 'intro') { if (b.st <= 0) { b.state = d.first; b.st = 2.4; } }
  d.update(s, b, dt, { k: speedK(s), toWick });
  g.position.set(b.p.x, 0, b.p.z);
  // A squash for every puff that lands, and the orange "careful" glow, or a pink one while it is ticklish
  const f = b.flash / 0.15;
  g.scale.set(d.scale * (1 + f * 0.07) * (2 - b.sit), d.scale * (1 - f * 0.09) * b.sit, d.scale * (1 + f * 0.07) * (2 - b.sit));
  b.glow.material.color.set(b.soft ? '#F2729B' : '#F5A524');
  b.glow.material.opacity = b.soft ? 0.45 + Math.sin(s.t * 8) * 0.15 : b.warn > 0 ? 0.35 + 0.5 * (1 - b.warn / b.warnOf) : 0;
  if (b.model.spot) { b.model.spot.visible = b.soft || (b.phase === 3 && b.kind === 'ticktock'); b.model.spot.scale.setScalar(1 + (b.soft ? Math.sin(s.t * 9) * 0.15 : 0)); }
  if (b.state !== 'intro' && !b.soft && b.state !== 'hic' && dist < b.r + WICK_R) hurtWick(s, b.p);
}
