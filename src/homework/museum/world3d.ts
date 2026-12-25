/**
 * The Discovery Museum as a place to walk round: a round hall under a glass
 * roof with a door to each gallery, and a glass case for every exhibit. The
 * child is their own Brick Town animal. The panels (stages, passport, crates
 * and the rest) open over the top, and while one is up nothing is drawn.
 * Without 3D, or in Battery saver, the flat hall in screens/hall.ts is used.
 */
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { buildAvatar, profileAvatar } from '../../core/avatar3d';
import { pickRay } from '../../core/bake';
import { isCalm } from '../../core/calm';
import { createStage } from '../../core/engine';
import { input } from '../../core/input';
import { setMusic } from '../../core/music';
import { loadSome } from '../../core/models';
import { getSave } from '../../core/state';
import { exhibitFor, GALLERIES, type GalleryId } from '../../discovery/exhibits';
import type { DiscoveryPack } from '../../discovery/types';
import { settingsFor, type Child } from '../../family/family';
import { freeOwn } from '../../hub/toy';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import { confettiBurst } from '../celebrate';
import { isSpeaking } from '../../core/speak';
import { hush } from '../speech';
import { walker, type Block } from '../walk';
import type { MuseumApp } from './app';
import { CURIO } from './curio';
import { DOOR_PICS } from './doorPics';
import { packsFor, packState } from './packs';
import { PIP } from './pip';
import { cratesToday, RANKS, rankOf, starCount } from './records';
import { fewShadows, paintTogether, atrium, crate3d, piece, PIECES, piecesReady, ATRIUM_R, curio3d, gallery, plate, ROOM_D, ROOM_W, svgMaterial, type Case3D, type DoorSpot, type Room3D } from './rooms3d';
import { pickSilly, type SillyId } from './silly';

export interface MuseumWorld {
  /** Back in the hall: everything is brought up to date, and the child can walk again. */
  enter(): void;
  /** A panel is over the top: nothing is drawn until the next `enter`. */
  cover(panel: HTMLElement): void;
  /** Back one step: out of a gallery, or home from the hall. */
  back(): void;
  dispose(): void;
}

/** Can this device draw it, and does it want to? */
export function canWalk(c?: Child): boolean {
  // Phones and tablets save battery without being asked, and still get the real museum (at a gentle rate, as in the
  // classroom). Only a grown-up asking for Battery saver means the flat one.
  if (getSave().settings.saver === true || (c && settingsFor(c.key).simpleMuseum) || typeof WebGL2RenderingContext === 'undefined') return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

const HOME_PIC = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M6 26L32 8l26 18z" fill="#2EC4B6" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/><path d="M8 52h48v6H8z" fill="#D9A066" stroke="#23324A" stroke-width="3"/><path d="M13 28h8v24h-8zM28 28h8v24h-8zM43 28h8v24h-8z" fill="#FFF8EC" stroke="#23324A" stroke-width="3"/></svg>`;
const MINE_PIC = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect x="7" y="8" width="50" height="40" rx="4" fill="#D9A066" stroke="#23324A" stroke-width="3"/><rect x="14" y="15" width="36" height="26" fill="#BFE6FF"/><path d="M32 17l3.5 7.5 8 1-6 5.5 1.5 8-7-4-7 4 1.5-8-6-5.5 8-1z" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/><path d="M22 56h20M32 48v8" stroke="#23324A" stroke-width="4" stroke-linecap="round"/></svg>`;

type RoomId = 'atrium' | 'new' | GalleryId;
type Thing = { kind: 'door'; door: DoorSpot } | { kind: 'case'; c: Case3D } | { kind: 'crate'; k: number };

export function openMuseumWorld(parent: HTMLElement, app: MuseumApp, on: { exhibit(p: DiscoveryPack): void; leave(): void }): MuseumWorld {
  const { child: c, young } = app;
  const root = h('div', { class: `mu3${young ? ' young' : ''}`, role: 'dialog', 'aria-label': 'Discovery Museum', tabindex: '-1' });
  parent.append(root);
  let covered = false;
  const stage = createStage(root, { sky: '#D6EEFF', fov: 48, hidden: () => covered, rest: () => false, bake: false });
  const { scene, camera, sun } = stage;
  sun.position.set(-5, 14, 9);
  sun.shadow.camera.left = -11; sun.shadow.camera.right = 11; sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11;

  // ---------------------------------------------------------------- who is here
  const pl = getSave().players.find((p) => p.child === c.key);
  const av = pl ? profileAvatar(pl) : buildAvatar(c.animal, c.colour);
  scene.add(av.group);
  fewShadows(av.group, 0.4);
  av.parts.hands.forEach(paintTogether);
  let ribbon: THREE.Sprite | null = null, ribbonRank = -1;
  const pos = new THREE.Vector3(0, 0, 6), vel = new THREE.Vector3();
  let facing = Math.PI;
  const curio = curio3d();
  scene.add(curio.group);

  // ---------------------------------------------------------------- the room we are in
  let roomId: RoomId = 'atrium';
  let room: (Room3D & { cases?: Case3D[]; globe?: THREE.Group; toy?: THREE.Object3D | null }) | null = null;
  let ground = walker({ bounds: { x0: -1, x1: 1, z0: -1, z1: 1 }, blocks: [] });
  const crates: { group: THREE.Group; pack: DiscoveryPack; stand: THREE.Vector3 }[] = [];
  let path: { x: number; z: number }[] = [];
  let goal: Thing | null = null, near: Thing | null = null, sleepDoor = '';
  /** A case being opened: nothing else happens until its panel is up. */
  let waking: Case3D | null = null;
  const greeted = new Set<string>(), sillySeen = new Set<SillyId>();
  let busyUntil = 0, sillyAt = Infinity, now = 0, closed = false;
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); if (!closed) fn(); }, ms); timers.add(t); };

  const packs = () => packsFor(c);
  const roomOf = (p: DiscoveryPack): RoomId => exhibitFor(p.id)?.gallery ?? 'new';
  const inRoom = (id: RoomId) => packs().filter((p) => roomOf(p) === id);
  const nameOf = (id: RoomId) => { const g = GALLERIES.find((x) => x.id === id); return g ? (young ? g.young : g.older) : id === 'new' ? 'New Arrivals' : 'Discovery Museum'; };
  const colourOf = (id: RoomId) => GALLERIES.find((x) => x.id === id)?.colour ?? (id === 'new' ? '#C9A7FF' : '#2EC4B6');

  function dropRoom() {
    if (!room) return;
    scene.remove(room.group); freeOwn(room.group); room = null; crates.length = 0;
  }
  function build(id: RoomId, from?: RoomId) {
    dropRoom();
    roomId = id; curioPath = []; seenCase = false; path = []; goal = null; near = null; waking = null; vel.set(0, 0, 0);
    if (id === 'atrium') {
      room = atrium({ galleries: GALLERIES.map((g) => g.id).filter((g) => inRoom(g).length), arrivals: inRoom('new').length > 0, young, mine: MINE_PIC });
      const blocks: Block[] = [...room.blocks];
      const dock = cratesToday(c).length ? piece('crate_dock') : null;
      if (dock) { paintTogether(dock); dock.position.set(3.95, 0.03, 4.1); room.group.add(dock); }
      cratesToday(c).forEach((p, k) => {
        const g = crate3d(colourOf(roomOf(p))), x = 3.1 + k * 1.6, z = 4.1;
        g.position.set(x, dock ? 0.13 : 0, z); g.rotation.y = k ? -0.15 : 0.1; g.userData.crate = k;
        room!.group.add(g);
        blocks.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.55, z1: z + 0.55 });
        crates.push({ group: g, pack: p, stand: new THREE.Vector3(x, 0, z + 1.15) });
      });
      if (crates.length) {
        const pip = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.15), svgMaterial(PIP, 300, 192, { cut: true }));
        pip.position.set(1.6, 0.6, 4.3); room.group.add(pip);
        blocks.push({ x0: 0.9, x1: 2.4, z0: 4.1, z1: 4.5 });
      }
      ground = walker({ bounds: { x0: -8, x1: 8, z0: -8.4, z1: 7.4 }, round: ATRIUM_R - 0.45, blocks });
      curio.group.position.set(-5.15, 0.25, 2.35); curio.group.rotation.y = 0.35;
      const d = room.doors.find((x) => x.id === from);
      pos.copy(d ? d.back : new THREE.Vector3(0, 0, 5.2)); facing = d ? Math.atan2(-d.back.x, -d.back.z) : Math.PI;
    } else {
      const g = gallery(id, { title: nameOf(id), colour: colourOf(id), packs: inRoom(id), home: HOME_PIC });
      room = g;
      ground = walker({ bounds: { x0: -ROOM_W / 2 + 0.6, x1: ROOM_W / 2 - 0.5, z0: -ROOM_D / 2 + 0.5, z1: ROOM_D / 2 - 0.4 }, blocks: room.blocks });
      curio.group.position.set(-5.7, 0, -1.1); curio.group.rotation.y = 0.5;
      pos.copy(room.doors[0].back); facing = Math.PI / 2;
      sillyAt = now + 5 + app.rng() * 4;
    }
    sleepDoor = from ?? '';
    if (id !== 'atrium') { sleepDoor = 'atrium'; }
    scene.add(room.group);
    states();
    snap = true;
    drawHud();
  }
  function states() {
    for (const k of room?.cases ?? []) k.setState({ done: app.stagesOf(k.pack).length === 6 ? app.stagesOf(k.pack).map((st) => app.stageDone(k.pack, st)) : [0, 1, 2, 3, 4, 5].map((n) => n < app.doneCount(k.pack) * 2), gold: ['gold', 'review'].includes(packState(c, k.pack)), fresh: packState(c, k.pack) === 'new' });
    const r = rankOf(c);
    if (r !== ribbonRank) {
      if (ribbon) { scene.remove(ribbon); freeOwn(ribbon); }
      ribbonRank = r;
      ribbon = r > 0 ? plate(RANKS[r].name, '#FFD84D', 0.55) : null;
      if (ribbon) scene.add(ribbon);
    }
  }

  // ---------------------------------------------------------------- the words and buttons over it
  const fade = h('div', { class: 'mu3-fade', 'aria-hidden': 'true' });
  const homeBtn = button({ icon: 'back', aria: 'Back', colour: 'white', round: true, onClick: () => back() });
  const sayBtn = button({ icon: 'soundOn', aria: 'What do I do?', colour: 'white', round: true, onClick: () => explain() });
  const title = h('div', { class: 'pill mu3-title' });
  const passBtn = h('button', { class: 'btn white mu3-pass', type: 'button' }, iconEl('star'), h('b', {}, ''));
  passBtn.addEventListener('click', () => { sfx('tap'); app.go('passport'); });
  const goBtn = h('button', { class: 'btn green big mu3-go', type: 'button' });
  goBtn.addEventListener('click', () => { if (near) use(near); });
  const dock = h('div', { class: 'mu3-dock', role: 'group', 'aria-label': 'Places to go' });
  const bubble = h('div', { class: 'mu3-says', role: 'status' }, h('span', { html: CURIO }), h('p', {}));
  bubble.addEventListener('click', () => bubble.classList.remove('on'));
  root.append(h('div', { class: 'mu3-top' }, homeBtn, title, h('div', { class: 'spacer' }), passBtn, sayBtn), dock, goBtn, bubble, fade);
  const offTouch = touchControls(root, [], { onTap: (e) => tapAt(e) });

  let bubbleT = 0;
  function says(text: string, spoken = text) {
    bubble.querySelector('p')!.textContent = text;
    bubble.classList.add('on');
    clearTimeout(bubbleT);
    bubbleT = window.setTimeout(() => bubble.classList.remove('on'), 7000);
    busyUntil = now + 0.6;
    return app.say(spoken);
  }
  function drawHud() {
    title.replaceChildren(htmlEl(roomId === 'atrium' ? HOME_PIC : DOOR_PICS[roomId]), h('span', {}, nameOf(roomId)));
    title.style.setProperty('--g', colourOf(roomId));
    const n = packs().filter((p) => app.rec(p).stamped).length;
    passBtn.querySelector('b')!.textContent = `${n}/${packs().length}`;
    passBtn.setAttribute('aria-label', `Explorer Passport. ${n} of ${packs().length} stamps. ${RANKS[rankOf(c)].name}`);
    homeBtn.setAttribute('aria-label', roomId === 'atrium' ? 'Back to the classroom' : 'Back to the big hall');
    const item = (o: { pic: string; label: string; colour: string; gold?: boolean; tap(): void; id: string }) => {
      const b = h('button', { class: `mu3-dock-btn${o.gold ? ' gold' : ''}`, type: 'button', 'data-to': o.id, 'aria-label': o.label, style: `--c:${o.colour}` }, htmlEl(o.pic));
      b.addEventListener('click', () => { sfx('tap'); o.tap(); });
      return b;
    };
    dock.replaceChildren(...(roomId === 'atrium'
      ? [...room!.doors.map((d) => item({ id: d.id, pic: d.id === 'mine' ? MINE_PIC : DOOR_PICS[d.id], label: d.id === 'mine' ? 'My Museum' : nameOf(d.id as RoomId), colour: d.id === 'mine' ? '#FFD84D' : colourOf(d.id as RoomId), tap: () => walkTo({ kind: 'door', door: d }) }))]
      : [...(room!.cases ?? []).map((k) => item({ id: k.pack.id, pic: k.pack.icon, label: k.pack.title, colour: k.pack.colour, gold: !!app.rec(k.pack).passed, tap: () => walkTo({ kind: 'case', c: k }) })), item({ id: 'atrium', pic: HOME_PIC, label: 'Back to the big hall', colour: '#2EC4B6', tap: () => walkTo({ kind: 'door', door: room!.doors[0] }) })]));
    drawNear();
  }
  function drawNear() {
    const t = near && !waking && near.kind !== 'door' ? near : null;
    goBtn.hidden = !t;
    if (!t) return;
    if (t.kind === 'case') { goBtn.replaceChildren(h('span', { class: 'mu3-go-pic', html: t.c.pack.icon }), h('span', {}, young ? 'Open!' : `Visit ${t.c.pack.title}`)); goBtn.setAttribute('aria-label', `Visit ${t.c.pack.title}`); }
    else { goBtn.replaceChildren(h('span', { class: 'mu3-go-pic q' }, '?'), h('span', {}, 'Open!')); goBtn.setAttribute('aria-label', 'Open a Mystery Crate'); }
  }
  const nextCase = () => (room?.cases ?? []).find((k) => !app.rec(k.pack).passed && starCount(app.rec(k.pack)) < 3);
  /** Curio hops along to a case, and waits beside it. */
  let curioPath: { x: number; z: number }[] = [], seenCase = false;
  const curioTo = (k: Case3D) => { curioPath = ground.route(curio.group.position, { x: k.stand.x + (k.stand.x > 0 ? -1.2 : 1.2), z: k.stand.z + 0.1 }); };
  function explain() {
    if (roomId === 'atrium') {
      const n = crates.length;
      if (!packs().length) return says('The museum is closed today. A grown-up can open the exhibits.');
      const line = app.curio.line('hello', { name: c.displayName });
      return says(n ? `${line} ${app.curio.line(n > 1 ? 'cratesArrive' : 'crateArrives')}` : line);
    }
    const next = nextCase();
    if (next && seenCase) { curioTo(next); return says(app.curio.line('followMe', { pack: next.pack.title })); }
    return says(young ? (next ? `${nameOf(roomId)}! Tap a glass case!` : 'You did them all! Play again!') : next ? `${nameOf(roomId)}. ${next.pack.title} ${app.doneCount(next.pack) ? 'is waiting for you to come back' : 'would love a visit'}.` : `${nameOf(roomId)}. You have finished everything in here. Visit any case again.`);
  }

  // ---------------------------------------------------------------- going places
  const spotOf = (t: Thing) => (t.kind === 'door' ? t.door.at : t.kind === 'case' ? t.c.stand : crates[t.k].stand);
  function walkTo(t: Thing) {
    if (waking || covered) return;
    goal = t; path = ground.route(pos, spotOf(t));
    if (t.kind === 'door') sleepDoor = '';
  }
  function use(t: Thing) {
    path = []; goal = null; vel.set(0, 0, 0); input.reset();
    if (t.kind === 'door') return through(t.door.id);
    if (t.kind === 'crate') { sfx('tap'); app.go('crate', crates[t.k].pack); return; }
    openCase(t.c);
  }
  function through(id: string) {
    if (id === 'mine') { sleepDoor = 'mine'; app.go('mine'); return; }
    const from = roomId;
    sfx('whoosh');
    bubble.classList.remove('on');
    const swap = () => { build(id as RoomId, from === 'atrium' ? undefined : from); void explain(); };
    if (isCalm()) { swap(); return; }
    waking = waking ?? ({} as Case3D);
    fade.classList.add('on');
    later(() => { swap(); fade.classList.remove('on'); }, 260);
  }
  /** Ding-dong: up goes the glass, the toy hops out and says hello, and then its panel opens. */
  function openCase(k: Case3D) {
    if (waking) return;
    const e = exhibitFor(k.pack.id), hello = e && !greeted.has(k.pack.id) ? (young ? e.greet.young : e.greet.older) : '';
    facing = Math.atan2(k.group.position.x - pos.x, k.group.position.z - pos.z);
    if (isCalm()) { on.exhibit(k.pack); return; }
    waking = k; near = null; seenCase = true; drawNear();
    hush(); sfx('chime'); k.wake();
    const life = app.alive;
    const t0 = performance.now(), go = () => { if (waking === k && life() && !covered) { waking = null; on.exhibit(k.pack); } };
    if (!hello) { later(go, 1000); return; }
    greeted.add(k.pack.id);
    later(() => { void says(hello).then(() => later(go, Math.max(200, 1700 - (performance.now() - t0)))); }, 450);
    // A voice that never finishes doesn't keep anybody waiting
    later(go, 8000);
  }
  function back() { if (roomId !== 'atrium') { if (!waking) through('atrium'); } else on.leave(); }

  // ---------------------------------------------------------------- taps
  const ray = pickRay(), ndc = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function thingAt(ob: THREE.Object3D | null): Thing | 'globe' | null {
    for (let o = ob; o; o = o.parent) {
      if (o.userData.door) return { kind: 'door', door: room!.doors.find((d) => d.id === o!.userData.door)! };
      if (o.userData.pack) return { kind: 'case', c: room!.cases!.find((k) => k.pack.id === o!.userData.pack)! };
      if (o.userData.crate !== undefined) return { kind: 'crate', k: o.userData.crate as number };
      if (o.userData.globe) return 'globe';
    }
    return null;
  }
  function tapAt(ev: PointerEvent) {
    if (covered || !room) return;
    const r = stage.renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const hit of ray.intersectObjects([room.group, curio.group], true)) {
      if (waking) { const t = thingAt(hit.object); if (t && t !== 'globe' && t.kind === 'case' && t.c === waking && t.c.play()) sfx('squeak'); return; }
      let o: THREE.Object3D | null = hit.object;
      while (o && o !== curio.group) o = o.parent;
      if (o) { sfx('hoot'); if (looked) curio.cheer(); else curio.look(); looked = !looked; void explain(); return; }
      const t = thingAt(hit.object);
      if (t === 'globe') { globeFact(); return; }
      if (t) { sfx('tap'); walkTo(t); return; }
    }
    const p = new THREE.Vector3();
    if (!waking && ray.ray.intersectPlane(floor, p)) { goal = null; path = ground.route(pos, p); }
  }
  stage.renderer.domElement.addEventListener('pointerup', (ev) => tapAt(ev));
  let looked = false;
  let spin = 0, lastFact = '';
  /** The globe tells something from an exhibit that is already finished. */
  function globeFact() {
    sfx('sparkle'); spin = 1;
    const done = packs().filter((p) => app.rec(p).passed);
    if (!done.length) { void says(young ? 'Whee! Finish an exhibit, and I will tell you a secret!' : 'Whee! Finish an exhibit, and the globe will remember a fact for you.'); return; }
    const facts = done.flatMap((p) => p.cards.map((k) => (young ? k.young : k.older).wow.replaceAll('**', ''))).filter((f) => f !== lastFact);
    lastFact = facts[Math.floor(app.rng() * facts.length) % facts.length] ?? lastFact;
    void says(`Ooh! ${lastFact}`);
  }

  // ---------------------------------------------------------------- every frame
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  let snap = true, shifted = '';
  const same = (a: Thing | null, b: Thing | null) => a === b || (!!a && !!b && a.kind === b.kind && (a.kind === 'door' ? a.door === (b as typeof a).door : a.kind === 'case' ? a.c === (b as typeof a).c : a.k === (b as typeof a).k));
  stage.onFrame((dt, t) => {
    if (!room) return;
    now = t;
    input.update();
    const calm = isCalm();
    let mx = 0, mz = 0;
    if (!waking) {
      mx = input.move.x; mz = -input.move.y;
      if (Math.hypot(mx, mz) > 0.1) { path = []; goal = null; }
      else if (path.length) {
        const dx = path[0].x - pos.x, dz = path[0].z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.22) { path.shift(); mx = mz = 0; if (!path.length && goal) { const g = goal; goal = null; use(g); if (covered || !room) return; } }
        else { mx = dx / d; mz = dz / d; }
      }
      if (input.pressed('a') && near) { use(near); if (covered) return; }
    }
    const size = Math.min(1, Math.hypot(mx, mz)), speed = young ? 4 : 4.6, k = Math.min(1, dt * (size > 0.05 ? 10 : 14)), len = Math.hypot(mx, mz) || 1;
    vel.x += ((size > 0.05 ? (mx / len) * size * speed : 0) - vel.x) * k;
    vel.z += ((size > 0.05 ? (mz / len) * size * speed : 0) - vel.z) * k;
    pos.x += vel.x * dt; pos.z += vel.z * dt;
    if (size > 0.05) facing = Math.atan2(mx, mz);
    ground.collide(pos);
    // Doors open by walking up to them; the one just come through waits until the child has stepped away
    let best: Thing | null = null, bd = 1.35;
    for (const d of room.doors) {
      const n = Math.hypot(d.at.x - pos.x, d.at.z - pos.z);
      if (sleepDoor === d.id) { if (n > 1.5) sleepDoor = ''; } else if (n < 0.75 && !waking && !goal) { use({ kind: 'door', door: d }); return; }
    }
    for (const x of room.cases ?? []) { const n = Math.hypot(x.stand.x - pos.x, x.stand.z - pos.z); if (n < bd) { bd = n; best = { kind: 'case', c: x }; } }
    crates.forEach((x, n) => { const d = Math.hypot(x.stand.x - pos.x, x.stand.z - pos.z); if (d < bd) { bd = d; best = { kind: 'crate', k: n }; } });
    if (!waking && !same(best, near)) { near = best; drawNear(); }
    // Now and then something silly, but never over the top of somebody talking
    if (roomId !== 'atrium' && t > sillyAt && !waking && !isSpeaking() && t > busyUntil) {
      sillyAt = t + 14;
      const s = pickSilly(roomId as GalleryId, sillySeen, app.rng);
      if (s) {
        if (s.id === 'cap') { curio.capOff(); sfx('whoosh'); }
        if (s.id === 'dizzy') { curio.twirl(); sfx('whoosh'); }
        if (s.id === 'mobile') { curio.bonk(); sfx('block'); }
        if (s.id === 'snore' || s.id === 'ink') { room.cases?.find((x) => x.pack.id === (s.id === 'ink' ? 'octopuses' : 'hamsters'))?.play(); sfx(s.id === 'ink' ? 'gloop' : 'hoot'); if (s.id === 'ink') confettiBurst(root, { amount: 24 }); }
        void says(young ? s.say.young : s.say.older);
      }
    }
    room.update(dt, t, calm);
    if (room.globe && spin > 0) { spin = Math.max(0, spin - dt * 0.7); if (!calm) room.globe.rotation.y += dt * 7 * spin; }
    if (curioPath.length && !waking) {
      const g = curio.group.position, dx = curioPath[0].x - g.x, dz = curioPath[0].z - g.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { curioPath.shift(); if (!curioPath.length) { curio.wave(); curio.group.rotation.y = 0; } }
      else { const v = Math.min(d, dt * 3.4); g.x += (dx / d) * v; g.z += (dz / d) * v; g.y = calm ? 0 : Math.abs(Math.sin(t * 9)) * 0.22; curio.group.rotation.y = Math.atan2(dx, dz); }
    } else if (roomId !== 'atrium') curio.group.position.y = 0;
    curio.talk = isSpeaking();
    curio.update(dt, t, calm);
    av.group.position.set(pos.x, 0.05, pos.z);
    av.speed = Math.hypot(vel.x, vel.z) > 0.4 ? 1 : 0;
    const turn = facing - av.group.rotation.y;
    av.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
    av.update(dt, t);
    if (ribbon) ribbon.position.set(pos.x, 2.35, pos.z);
    // High and a little back, looking down about forty degrees. Wide, short screens go further back
    const wide = Math.min(1, Math.max(0, (camera.aspect - 1.4) / 0.8)), hall = roomId === 'atrium';
    const tx = THREE.MathUtils.clamp(pos.x * (hall ? 0.62 : 0.5), hall ? -4 : -2.4, hall ? 4 : 2.4), tz = THREE.MathUtils.clamp(pos.z, hall ? -4 : -1.2, hall ? 4.2 : 1);
    const reach = hall ? 10.4 + wide * 0.4 : 8.8 - wide * 1.6;
    wantPos.set(tx, reach * 0.78, tz + reach); wantLook.set(tx, hall ? 1.7 : 1.4, tz - (hall ? 2.6 - wide * 1.3 : 1.4 - wide * 0.5));
    if (waking?.group) { const g = waking.group.position; wantPos.lerp(new THREE.Vector3(g.x + Math.sin(waking.group.rotation.y) * 6, 4, g.z + Math.cos(waking.group.rotation.y) * 6), 0.6); wantLook.lerp(new THREE.Vector3(g.x, 1.6, g.z), 0.7); }
    const f = snap ? 1 : Math.min(1, dt * (young || calm ? 2.4 : 4));
    snap = false;
    camPos.lerp(wantPos, f); camLook.lerp(wantLook, f);
    camera.position.copy(camPos); camera.lookAt(camLook);
    // On a phone the row of doors covers the bottom of the screen, so everything is drawn a little smaller, above it
    const vw = root.clientWidth, vh = root.clientHeight, low = vh > 0 && vh <= 480 ? `${vw} ${vh}` : '';
    if (low !== shifted) { shifted = low; if (low) camera.setViewOffset(vw, vh, -vw * 0.09, 0, vw * 1.18, vh * 1.18); else camera.clearViewOffset(); }
  });

  build('atrium');
  // The rooms made in Blender: drawn in code until they come, then changed over between one step and the next
  const redress = () => {
    if (closed || !piecesReady()) return;
    if (waking || covered || near) { later(redress, 700); return; }
    const p = pos.clone(), f = facing, s = sleepDoor;
    build(roomId); pos.copy(p); facing = f; sleepDoor = s;
  };
  if (!piecesReady()) void loadSome('museum', PIECES, 60_000).then(redress);
  const world: MuseumWorld = {
    enter() {
      if (closed) return;
      covered = false; root.classList.remove('off');
      waking = null; input.reset(); fade.classList.remove('on');
      setMusic('museum');
      // The crates may have changed, and everything else is only a new colour
      const today = cratesToday(c).map((p) => p.id).join();
      if (roomId === 'atrium' && today !== crates.map((x) => x.pack.id).join()) { const p = pos.clone(); build('atrium'); pos.copy(p); sleepDoor = 'mine'; } else { states(); drawHud(); }
      root.focus();
      void explain();
    },
    cover(panel) {
      if (covered) return;
      // A last look at the room, small and blurred, goes behind the panel
      try {
        stage.renderer.render(scene, camera);
        const src = stage.renderer.domElement, cv = document.createElement('canvas'), g = cv.getContext('2d')!;
        cv.width = 512; cv.height = Math.max(1, Math.round((512 * src.height) / src.width));
        g.filter = 'blur(6px)'; g.drawImage(src, -8, -8, cv.width + 16, cv.height + 16);
        panel.style.setProperty('--behind', `url(${cv.toDataURL('image/jpeg', 0.7)})`); panel.classList.add('mu3-over');
      } catch { /* the plain background does just as well */ }
      covered = true; root.classList.add('off');
      bubble.classList.remove('on');
      path = []; goal = null; vel.set(0, 0, 0); input.reset();
      setMusic(null);
    },
    back,
    dispose() {
      if (closed) return;
      closed = true;
      timers.forEach(clearTimeout); clearTimeout(bubbleT);
      setMusic(null);
      offTouch(); input.reset();
      dropRoom();
      stage.dispose(); root.remove();
    },
  };
  stage.start();

  if (location.search.includes('test')) {
    (window as any).__mu3 = {
      state: () => ({ room: roomId, x: pos.x, z: pos.z, near: near?.kind ?? null, waking: !!waking, covered, crates: crates.length, path: path.length, says: bubble.querySelector('p')!.textContent }),
      to: (id: string) => { const d = room!.doors.find((x) => x.id === id), k = room!.cases?.find((x) => x.pack.id === id); if (d) walkTo({ kind: 'door', door: d }); else if (k) walkTo({ kind: 'case', c: k }); else if (id === 'crate') walkTo({ kind: 'crate', k: 0 }); },
      room: (id: RoomId) => build(id, roomId), at: (x: number, z: number) => { pos.set(x, 0, z); snap = true; }, wake: (id: string) => room!.cases!.find((k) => k.pack.id === id)!.wake(),
      silly: (id: SillyId) => { if (id === 'cap') curio.capOff(); else if (id === 'dizzy') curio.twirl(); else curio.bonk(); }, curio,
      stats: () => { const i = stage.renderer.info; i.autoReset = false; i.reset(); stage.renderer.render(scene, camera); const out = { triangles: i.render.triangles, calls: i.render.calls, geometries: i.memory.geometries, textures: i.memory.textures }; i.autoReset = true; return out; },
    };
  }
  return world;
}
