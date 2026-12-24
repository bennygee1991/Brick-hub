/**
 * The "careful!" signs every boss gives before it does anything: an orange
 * glow on the boss, and an orange shape on the floor just where it will land.
 */
import * as THREE from 'three';
import { PAL } from '../../../core/palette';
import { enemyShot } from '../combat';
import { ROOM } from '../room';
import { ringWithGap } from '../rules';
import type { Boss, Session } from '../session';

type Sign =
  | { lane: THREE.Vector3; long: number; wide: number }
  | { fan: THREE.Vector3; spread: number; long: number }
  | { ring: number; gapAt: number; gap: number }
  | { half: number };

/** Which way is into the room, away from the nearest wall. */
export function wayIn(p: { x: number; z: number }): number {
  const { hw, hd } = ROOM;
  const far: [number, number][] = [[p.z + hd, Math.PI / 2], [hd - p.z, -Math.PI / 2], [p.x + hw, 0], [hw - p.x, Math.PI]];
  return far.sort((a, b) => a[0] - b[0])[0][1];
}

/** A flat shape on the floor. Angles go round from +x towards +z, the same as Math.atan2(z, x). */
function shape(sign: Sign): THREE.BufferGeometry {
  let g: THREE.BufferGeometry;
  if ('lane' in sign) {
    g = new THREE.PlaneGeometry(sign.long, sign.wide).translate(sign.long / 2, 0, 0).rotateZ(Math.atan2(sign.lane.z, sign.lane.x));
  } else if ('fan' in sign) g = new THREE.RingGeometry(1.2, sign.long, 20, 1, Math.atan2(sign.fan.z, sign.fan.x) - sign.spread, sign.spread * 2);
  else if ('ring' in sign) g = new THREE.RingGeometry(1.6, sign.ring, 48, 1, sign.gapAt + sign.gap / 2, Math.PI * 2 - sign.gap);
  else g = new THREE.RingGeometry(0.8, sign.half, 32, 1, 0, Math.PI);
  return g.rotateX(Math.PI / 2);
}

/** Shows the sign for `sec` seconds, getting stronger. It goes at once if the boss is calmed or changes its mind. */
export function careful(s: Session, b: Boss, sign: Sign, sec: number, dx = 0, dz = 0) {
  b.warn = sec; b.warnOf = sec;
  const m = new THREE.Mesh(shape(sign), new THREE.MeshBasicMaterial({ color: PAL.orange, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(b.p.x + dx, 0.07, b.p.z + dz);
  m.name = 'careful';
  s.world.add(m);
  let t = 0;
  s.effects.push((dt) => {
    t += dt;
    m.material.opacity = 0.2 + 0.4 * Math.min(1, t / sec) + Math.sin(t * 14) * 0.08;
    if (t < sec && s.boss === b && b.dying <= 0 && b.warn > 0) return true;
    s.world.remove(m); m.geometry.dispose(); m.material.dispose();
    return false;
  });
}

/** A ring of slow bubbles from just round the boss, all but the gap. */
export function ringOfBubbles(s: Session, b: Boss, at: THREE.Vector3, speed: number) {
  for (const a of ringWithGap(12, b.gapAt, b.gap)) {
    const d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    enemyShot(s, 'bubble', at.clone().addScaledVector(d, 1.8), d, speed);
  }
}
