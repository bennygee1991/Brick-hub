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
import { dropPickup, hurtWick, spawnBaddie } from '../combat';
import type { BossModel } from '../models';
import type { BaddieKind } from '../rules';
import { clearRoom } from '../run';
import { clock, helped, speedK, WICK_R, type Boss, type Session } from '../session';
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
  /** One frame of moving and throwing. `angry` is the second half. */
  update(s: Session, b: Boss, dt: number, o: { k: number; angry: boolean; toWick: THREE.Vector3 }): void;
}

export const BOSSES: Record<BossKind, BossDef> = { mop, ticktock };

export function startBoss(s: Session, kind: BossKind) {
  const d = BOSSES[kind];
  const model = d.make();
  const gentle = !!s.run?.little;
  const max = Math.round((helped(s) ? d.calm[0] : d.calm[1] * s.ctx.tune.pace) * (gentle ? 0.5 : 1));
  const p = new THREE.Vector3(0, 0, d.z);
  model.group.position.copy(p);
  model.group.scale.setScalar(d.scale);
  model.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  s.world.add(model.group);
  s.boss = { kind, model, p, v: new THREE.Vector3(), hp: max, max, r: d.r, state: 'intro', st: 2.4, t: 0, summoned: false, gentle, flash: 0, dying: 0 };
  s.hud.boss(kind, 1);
  s.hud.say(kind, d.lines.hello, 3800);
  sfx(d.noise);
}

export function hitBoss(s: Session, dmg: number) {
  const b = s.boss;
  if (!b || b.dying > 0 || b.state === 'intro') return;
  const d = BOSSES[b.kind];
  b.hp -= dmg;
  b.flash = 0.15;
  sfx('bonk');
  s.hud.boss(b.kind, b.hp / b.max);
  if (b.hp > 0) return;
  b.dying = 2.2;
  s.baddies.forEach((x) => { x.hp = 0; s.world.remove(x.model.group); });
  s.baddies = [];
  for (const sh of s.shots.filter((x) => !x.mine)) s.world.remove(sh.g);
  s.shots = s.shots.filter((x) => x.mine);
  sfx('cheer');
  s.hud.say(b.kind, d.lines.calm, 4600);
  for (let i = 0; i < 12; i++) dropPickup(s, 'ember', b.p);
  s.run!.bossesBeaten += 1;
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
    b.dying -= dt;
    g.rotation.y += dt * 6 * (1 - b.dying / 2.2);
    g.scale.setScalar(d.scale * Math.max(0.01, b.dying / 2.2));
    if (Math.random() < dt * 8) s.effects.push(sparkleBurst(s.stage.scene, b.p.clone().setY(1 + Math.random() * 2), '#FFF1A8'));
    if (b.dying <= 0) { s.world.remove(g); s.boss = null; s.hud.boss(null, 0); clearRoom(s); }
    return;
  }
  const angry = !b.gentle && b.hp < b.max * 0.5;
  if (angry && !b.summoned) {
    b.summoned = true;
    for (let i = 0; i < 2; i++) spawnBaddie(s, d.helper);
    s.hud.say(b.kind, d.lines.help, 2600);
  }
  if (b.state === 'intro') { if (b.st <= 0) { b.state = d.first; b.st = 2.4; } }
  d.update(s, b, dt, { k: speedK(s), angry, toWick });
  g.position.set(b.p.x, 0, b.p.z);
  if (b.flash > 0) g.position.y = b.flash * 1.2;
  if (b.state !== 'intro' && dist < b.r + WICK_R) hurtWick(s, b.p);
}
