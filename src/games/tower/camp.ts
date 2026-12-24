/** Tumbledown Tower: Cellar Camp, Wick's home between climbs. */
import * as THREE from 'three';
import { commit } from '../../core/state';
import { bramble, glowSprite, mrsTeacup, prop, shuffle } from './models';
import { ROOM } from './room';
import type { Dir } from './rules';
import { shopPanel, anvilPanel, bookPanel } from './panels';
import { setRoom, newRun, refreshCharmBits } from './run';
import { type Session, clock, later, placeCamera } from './session';

// ---------------------------------------------------------------- Cellar Camp

export function toCamp(s: Session, quiet = false) {
  clock.timer?.dispose(); clock.timer = null;
  document.querySelectorAll('.tower-pick, .tower-shop').forEach((x) => x.remove());
  s.run = null;
  s.held = [];
  refreshCharmBits(s);
  s.state = 'camp';
  s.wick.flame.scale.setScalar(1);
  s.wick.group.rotation.set(0, 0, 0);
  s.wick.setHat(s.save.hat);
  s.hud.showRunBits(false);
  s.hud.power(null, 0);
  s.hud.embers(s.save.embers);
  setRoom(s, 'camp', [['rug', 0, 1], ['barrel', -8.3, 4.9], ['sack', 8.2, 4.9], ['crate', 7.9, -5.1], ['jar', -8.4, -2.4]], false, { n: true, e: true });
  s.room!.setOpen(true);
  s.pos.set(0, 0, 3.4);
  s.vel.set(0, 0, 0);
  s.face.set(0, 0, -1);
  placeCamera(s, 0, true);
  const add = (id: 'teacup' | 'bramble' | 'book', g: THREE.Object3D, x: number, z: number, r: number) => {
    g.position.set(x, 0, z); s.world.add(g);
    s.room!.solids.push({ kind: 'circle', x, z, hx: 0, hz: 0, r });
    s.friends.push({ id, at: new THREE.Vector3(x, 0, z), armed: true, g });
  };
  const tc = mrsTeacup(); tc.scale.setScalar(1.25); add('teacup', tc, -5.4, -3.6, 1.1);
  const kettle = prop('kettle', 'camp'); kettle.position.set(-7.8, 0, -4.6); s.world.add(kettle); s.helpers.push(kettle);
  s.room!.solids.push({ kind: 'box', x: -7.8, z: -4.6, hx: 0.75, hz: 0.55, r: 0 });
  const br = bramble(); br.scale.setScalar(1.3); add('bramble', br, 5.2, -3.4, 0.7);
  const anvil = prop('anvil', 'camp'); anvil.position.set(6.8, 0, -3.8); s.world.add(anvil); s.helpers.push(anvil);
  s.room!.solids.push({ kind: 'box', x: 6.8, z: -3.8, hx: 0.65, hz: 0.3, r: 0 });
  const book = new THREE.Group();
  book.add(prop('pedestal', 'camp'));
  const bk = prop('books', 'camp'); bk.position.y = 0.9; bk.scale.set(1, 0.5, 1); book.add(bk);
  const bg = glowSprite('#FFD84D', 2, 0.45); bg.position.y = 1.4; book.add(bg);
  add('book', book, -5.6, 3.0, 0.75);
  const sh = shuffle(); sh.position.set(2.4, 1.7, -4.4); s.world.add(sh); s.helpers.push(sh);
  sh.name = 'shuffle';
  // Signs over the two ways out: a flame for the climb, a gold sun for the Daily Tower
  const climbSign = glowSprite('#F5A524', 3, 0.7); climbSign.position.set(0, 3.9, -ROOM.hd - 0.3); s.world.add(climbSign); s.helpers.push(climbSign);
  // The way to climb, shown on the floor: glowing dots and a bouncing arrow to the top door
  const guide = new THREE.Group(); guide.name = 'campGuide';
  const dotMat = new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, opacity: 0.9 });
  for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), dotMat.clone()); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.04, 1.6 - i * 1.3); d.name = 'dot'; guide.add(d); }
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4), new THREE.MeshStandardMaterial({ color: '#FFD84D', emissive: '#F5A524', emissiveIntensity: 0.9 }));
  arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.7, -ROOM.hd + 1.3); arrow.name = 'arrow'; guide.add(arrow);
  s.world.add(guide); s.helpers.push(guide);
  s.campAt = s.t;
  s.campNag = 0;
  const daily = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 20), new THREE.MeshStandardMaterial({ color: '#FFD84D', emissive: '#F5A524', emissiveIntensity: 0.8 }));
  sun.rotation.z = Math.PI / 2; daily.add(sun);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const r = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6), sun.material); r.position.set(0, Math.sin(a) * 0.85, Math.cos(a) * 0.85); r.rotation.x = a; daily.add(r); }
  daily.add(glowSprite('#FFF1A8', 3, 0.5));
  daily.position.set(ROOM.hw - 0.6, 2.6, 0); daily.name = 'dailySun';
  s.world.add(daily); s.helpers.push(daily);
  s.hud.map(null, 0, new Set(), new Set());
  if (!quiet) {
    if (!s.save.introSeen) {
      s.save.introSeen = true; commit();
      later(s, 0.6, () => s.hud.say('shuffle', 'Hello, Wick! The Great Lantern went out. Climb up and relight it!', 4800));
      later(s, 5.6, () => s.hud.say('shuffle', 'Go through the top door to climb. The sunny door is the Daily Tower!', 4800));
    } else later(s, 0.5, () => s.hud.say('shuffle', s.save.lanternLit ? 'The Lantern shines! Fancy another climb? Walk through the top door.' : 'Ready to climb, little flame? Walk through the top door!', 3400));
  }
}

export function updateCamp(s: Session, exit: Dir | null) {
  const sun = s.world.getObjectByName('dailySun');
  if (sun) sun.rotation.x = s.t * 0.8;
  const guide = s.world.getObjectByName('campGuide');
  if (guide) {
    // Dots light up one after another towards the door, and the arrow bobs
    guide.children.forEach((c, i) => {
      if (c.name === 'dot') ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.6 * Math.max(0, Math.sin(s.t * 3 - i * 0.7));
      else c.position.z = -ROOM.hd + 1.3 - Math.abs(Math.sin(s.t * 3)) * 0.4;
    });
    // Not climbed yet? Shuffle says where to go, now and then (never while a shop is open)
    const waited = s.t - s.campAt;
    if (s.state === 'camp' && waited > 12 + s.campNag * 20 && !document.querySelector('.tower-shop')) {
      s.campNag += 1;
      s.hud.say('shuffle', s.campNag % 2 ? 'Follow the glowing dots! Walk through the top door to climb the tower.' : 'The sunny door on the right is the Daily Tower. The top door is the big climb!', 4600);
    }
  }
  const sh = s.world.getObjectByName('shuffle');
  if (sh) { sh.position.y = 1.7 + Math.sin(s.t * 2) * 0.15; sh.rotation.y = Math.sin(s.t * 0.8) * 0.4; }
  for (const f of s.friends) {
    const d = Math.hypot(s.pos.x - f.at.x, s.pos.z - f.at.z);
    if (f.id === 'teacup') { f.g.children.filter((c) => c.name === 'steam').forEach((st, i) => { st.position.y = 1.4 + ((s.t * 0.5 + i * 0.5) % 1) * 0.8; }); }
    if (f.id === 'bramble') { const hm = f.g.getObjectByName('hammer'); if (hm) hm.rotation.z = Math.max(0, Math.sin(s.t * 3)) * -1.2; }
    if (d > 2.6) f.armed = true;
    if (f.armed && d < 2.0 && s.state === 'camp' && !document.querySelector('.tower-shop')) {
      f.armed = false;
      if (f.id === 'teacup') shopPanel(s);
      else if (f.id === 'bramble') anvilPanel(s);
      else bookPanel(s);
    }
  }
  if (exit === 'n') { s.state = 'busy'; s.hud.fade(true); later(s, 0.3, () => { newRun(s, false); s.hud.fade(false); s.state = 'room'; }); }
  if (exit === 'e') { s.state = 'busy'; s.hud.fade(true); later(s, 0.3, () => { newRun(s, true); s.hud.fade(false); s.state = 'room'; s.hud.say('shuffle', 'The Daily Tower! Everyone gets this same tower today.', 4000); }); }
}
