/** Pom-Pom, whoever is calling today, what they would love to see, and the Cosy Hearts they leave behind. */
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { speak } from '../../core/speak';
import { ukDay } from '../../family/purse';
import { button, confetti, h, htmlEl, iconEl } from '../../ui/dom';
import { COLOURS, FLOOR_ICON, FLOORS, item, PAINT_ICON, PAINTS, ROOMS, RX } from './catalog';
import { pomPom, portraits, visitorBody, type Body } from './friends';
import type { Fx } from './fx';
import { openPresent } from './present';
import { addHearts, nextPresent, presentWaiting, type DreamSave, type PetKind } from './progress';
import { bestRoom, checkRequest, describe, goodbye, invite, pickRequest, request, visitor, visitorDue, type Ask, type Need, type VisitorId } from './visitors';
import { ARCH } from './layout';
import { Walker, type Box } from './walk';

export interface House {
  root: HTMLElement; scene: THREE.Object3D; save: DreamSave; fx: Fx;
  /** One small thing at a time, in the room they are in. */
  easy: boolean;
  /** The room they are in, or the last one. */
  room(): number;
  /** Really in that room, and not on the stairs. */
  inside(i: number): boolean;
  /** Your animal walks there. */
  goRoom(i: number): void;
  /** Your animal. */
  me: { x: number; z: number };
  /** Moves something in the hall to where the hall is now. */
  hall(at: THREE.Vector3): THREE.Vector3;
  /** What is in the way here. */
  around(): Box[];
  /** Which side the way in is: -1 or 1. */
  side(): number;
  /** In the middle of something, so don't interrupt. */
  busy(): boolean;
  /** Everything else waits while a card is up. */
  hold(on: boolean): void;
  /** Back to walking. */
  tidy(): void;
  persist(): void;
  piece(k: string, colour?: number): THREE.Object3D;
  /** Marks the room somebody is asking about, or none (-1). */
  want(i: number): void;
  finish(r: { stars: number; coins: number; headline: string }, again: () => void): void;
  levels(ls: number[]): void;
  pet(kind: PetKind): void;
}
export interface Guests {
  /** Somebody may ring the bell. */
  arrive(): void;
  /** Something in the house has changed. */
  changed(): void;
  update(dt: number, t: number): void;
  /** The house has moved round, or everyone is on a new floor (`at`). */
  moved(dx: number, at: { x: number; z: number } | null): void;
  tapped(ray: THREE.Raycaster): boolean;
  ready(): void;
  readonly state: { ask: string | null; met: boolean[]; card: boolean; party: boolean; leading: boolean; hearts: number };
  /** Puts a card away, because something else is coming up. */
  quiet(): void;
  dispose(): void;
}

const HEART = '<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><path d="M32 56C8 38 6 24 14 15c6-6 14-4 18 4 4-8 12-10 18-4 8 9 6 23-18 41z" fill="#F2729B" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/></svg>';
const GIFT = '<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><rect x="10" y="28" width="44" height="30" rx="4" fill="#F2729B" stroke="#23324A" stroke-width="4"/><rect x="6" y="18" width="52" height="13" rx="4" fill="#FFC2A1" stroke="#23324A" stroke-width="4"/><path d="M28 18h8v40h-8z" fill="#9EE6C9"/><path d="M32 18C22 2 12 8 17 15c3 3 9 4 15 3 6 1 12 0 15-3 5-7-5-13-15 3z" fill="#9EE6C9" stroke="#23324A" stroke-width="3.5" stroke-linejoin="round"/></svg>';
/** Callers wait in the hall, by the front door. */
const STEP = new THREE.Vector3(1.0, 0, 1.9);

export function makeGuests(H: House): Guests {
  const group = new THREE.Group(), pom = pomPom(), d = H.save;
  const pp = { x: -0.95, z: 1.9, dir: 0.2, go: false };
  group.add(pom.group);
  H.scene.add(group);

  let body: Body | null = null, req: Ask | null = null, met: boolean[] = [], pics: (string | undefined)[] = [], face: string | undefined;
  let card: HTMLElement | null = null, closePresent: (() => void) | null = null, allFor = 0, gone = false, wave = 0, hop = 0, leading = false, lead = 0;
  let party: { t: number; danced: number; w: Walker; room: number; there: boolean } | null = null;

  const list = h('div', { class: 'dream-list', role: 'group', 'aria-label': 'What your visitor would like' });
  list.hidden = true;
  const bar = h('i', {}), hearts = h('div', { class: 'dream-hearts walk-only', role: 'img' }, htmlEl(HEART), h('span', { class: 'n' }, '0'), h('span', { class: 'track' }, bar), htmlEl(GIFT));
  H.root.append(list);
  H.root.querySelector('.dream-bar .spacer')?.before(hearts);
  const showHearts = () => {
    const n = nextPresent(d), wait = presentWaiting(d);
    hearts.querySelector('.n')!.textContent = `${d.hearts}`;
    hearts.classList.toggle('all', !n && !wait);
    bar.style.width = `${wait ? 100 : Math.round((n?.share ?? 1) * 100)}%`;
    hearts.setAttribute('aria-label', `${d.hearts} Cosy Hearts${n ? `, ${n.left} more for a present` : ''}`);
  };
  showHearts();

  const roomOf = () => { const r = ROOMS.findIndex((x) => x.id === (req?.room ?? d.visitor?.room)); return r >= 0 ? r : bestRoom(d, req!, H.room()); };
  const needPic = (n: Need, i: number) => {
    const el = h('span', { class: `need${met[i] ? ' met' : ''}` });
    if ('item' in n) {
      if (pics[i]) el.append(h('img', { src: pics[i]!, alt: '' })); else el.append(h('small', {}, item(n.item)!.name));
      if (n.colour !== undefined) { const c = h('i', { class: 'dot' }); c.style.background = COLOURS[n.colour]; el.append(c); }
    } else if ('wall' in n) { el.style.background = PAINTS[n.wall]; el.append(htmlEl(PAINT_ICON)); } else {
      const f = FLOORS.find((x) => x.id === n.floor)!;
      el.style.background = `repeating-conic-gradient(${f.a} 0 25%, ${f.b} 0 50%) 0 0 / 28px 28px`;
      el.append(htmlEl(FLOOR_ICON));
    }
    el.append(h('span', { class: 'tick' }, iconEl('tick')));
    return el;
  };
  const faceEl = () => { const f = h('span', { class: 'face' }); f.style.background = visitor(req!.visitor)!.colour; if (face) f.append(h('img', { src: face, alt: '' })); return f; };
  const tellIt = () => { if (req) void speak(describe(req)); };

  const closeCard = () => { if (!card) return; card.remove(); card = null; H.hold(false); showList(); };
  const openCard = (first = false) => {
    if (card || party || !req || H.busy()) return;
    pom.hop();
    wave = 1.5;
    const v = visitor(req.visitor)!, some = met.some(Boolean);
    const ok = button({ icon: first ? 'tick' : 'brush', label: first ? 'OK!' : 'Not yet', colour: 'green', big: true, onClick: () => { sfx('pop'); closeCard(); } });
    const row = h('div', { class: 'row' }, ok);
    // Whenever the child says so, it is ready. Nothing has to be finished
    if (!first) row.append(button({ icon: 'star', label: "It's ready!", colour: 'orange', big: true, onClick: () => { closeCard(); start(); } }));
    card = h('div', { class: 'dream-ask', role: 'dialog', 'aria-label': describe(req) }, h('div', { class: 'who' }, faceEl(), h('b', {}, v.name), button({ icon: 'soundOn', aria: 'Hear it again', colour: 'blue', round: true, onClick: tellIt })),
      h('div', { class: 'needs' }, ...req.needs.map(needPic)), row);
    card.classList.toggle('some', some);
    H.root.append(card);
    H.hold(true);
    list.hidden = true;
    (first ? ok : row.lastElementChild as HTMLElement).focus({ preventScroll: true });
    tellIt();
  };
  const showList = () => {
    H.want(req && !party ? ((r) => (r.room || d.visitor?.room ? roomOf() : -1))(req) : -1);
    if (!req || party) { list.hidden = true; return; }
    const who = h('button', { class: 'who', type: 'button', 'aria-label': `${visitor(req.visitor)!.short} is waiting. ${describe(req)}` }, faceEl());
    who.addEventListener('click', () => openCard());
    list.replaceChildren(who, ...req.needs.map(needPic));
    list.hidden = !!card;
  };
  const check = () => (req ? checkRequest(d.rooms[roomOf()], req).met : []);

  /** The visitor comes in to see their room. */
  function start() {
    if (!req || !body || party) return;
    H.tidy();
    const room = roomOf();
    // Your animal shows the way
    if (!H.inside(room)) { if (!leading) { leading = true; lead = 0; H.goRoom(room); } return; }
    leading = false;
    const w = new Walker(), side = H.side();
    w.put(side * (RX - 0.4), ARCH.z, H.around());
    w.go({ x: side * 0.7, z: 1.5 }, H.around());
    party = { t: 0, danced: 0, w, room, there: !w.way.length };
    showList();
    sfx('ding');
    void speak(`Ooh! ${visitor(req.visitor)!.short} is coming in to see!`);
  }
  function end() {
    const p = party!, now = Date.now(), today = ukDay(new Date());
    party = null;
    const r = goodbye(d, p.room, now, today), ls = addHearts(d, r.stars);
    req = null; met = []; pics = []; face = undefined;
    if (body) group.remove(body.group);
    body = null;
    H.persist();
    showList(); showHearts();
    if (ls.length) H.levels(ls);
    H.finish({ stars: r.stars, coins: r.coins, headline: r.all ? `${r.name} loves it!` : 'Thank you! I love it!' }, () => present());
  }
  /** After the results card: a present, if enough hearts have come. */
  function present(then?: () => void) {
    const what = presentWaiting(d);
    if (!what || gone) return false;
    H.hold(true);
    closePresent = openPresent(H.root, what, (pet) => { closePresent = null; if (pet) H.pet(pet); H.persist(); showHearts(); H.hold(false); then?.(); });
    return true;
  }

  async function bring(id: VisitorId, first: boolean) {
    const b = await visitorBody(id);
    if (gone || !d.visitor || body) return;
    body = b;
    b.group.position.copy(H.hall(STEP));
    b.group.rotation.y = 0.2;
    b.animate(0.016, 1, { walking: false, speed: 0, wave: 0, hop: 0 });
    group.add(b.group);
    const needs = req!.needs, shots = needs.map((n) => ('item' in n ? H.piece(n.item, n.colour) : null));
    const got = portraits([{ o: b.group, face: true }, ...shots.filter((o): o is THREE.Object3D => !!o).map((o) => ({ o }))]);
    face = got.shift();
    pics = shots.map((o) => (o ? got.shift() : undefined));
    met = check();
    if (first) { sfx('ding'); setTimeout(() => sfx('ding'), 260); hop = 1; }
    openCard(first);
    if (!card) showList();
  }

  const arrive = () => {
    if (gone || card || party || req) return;
    if (present(() => arrive())) return;
    const today = ukDay(new Date()), was = !!d.visitor;
    if (!was) { if (!visitorDue(d, Date.now(), today)) return; invite(d, pickRequest(d, H.easy, H.room(), Math.random), H.room(), today, H.easy); H.persist(); }
    req = request(d.visitor!.ask) ?? null;
    if (req) void bring(req.visitor, !was);
  };

  /** Pom-Pom bounces along behind your animal. */
  const follow = (dt: number) => {
    // Beside you, on the other side from whoever is calling
    const near = !!body && Math.hypot(body.group.position.x - H.me.x, body.group.position.z - H.me.z) < 1.8 && body.group.position.x > H.me.x;
    const dx = H.me.x + (near ? -0.95 : 0.9) - pp.x, dz = H.me.z + (near ? -0.1 : 0.25) - pp.z, far = Math.hypot(dx, dz);
    pp.go = far > (pp.go ? 0.15 : 0.9);
    if (pp.go) { const v = Math.min(3.2, far * 1.8) * dt; pp.x += (dx / far) * v; pp.z += (dz / far) * v; if (hopIn <= 0) { pom.hop(); hopIn = 0.7; } }
    hopIn -= dt;
    pom.group.position.set(pp.x, 0, pp.z);
    pom.group.rotation.y = pp.go ? Math.atan2(dx, dz) * 0.5 : 0.2;
  };
  let hopIn = 0;

  return {
    arrive,
    moved(dx, at) { if (at) { pp.x = at.x + 0.6; pp.z = at.z + 0.5; } else pp.x += dx; },
    changed() {
      if (!req || party) return;
      const now = check(), news = now.some((m, i) => m && !met[i]);
      if (now.join() === met.join()) return;
      met = now;
      showList();
      if (news) { sfx('sparkle'); tune([7, 12], { step: 0.1, volume: 0.07 }); pom.hop(); hop = 1; }
      allFor = 0;
    },
    update(dt, t) {
      follow(dt);
      pom.update(dt, t);
      if (!body) return;
      if (leading) { lead += dt; if (H.inside(roomOf())) start(); else if (lead > 25) leading = false; }
      wave = Math.max(0, wave - dt); hop = Math.max(0, hop - dt * 1.5);
      const up = hop ? Math.abs(Math.sin(hop * Math.PI * 2)) * 0.35 : 0;
      if (!party) {
        body.group.position.copy(H.hall(STEP));
        body.animate(dt, t, { walking: false, speed: 0, wave, hop: up });
        // Everything is there: in they come, once nobody is in the middle of something
        if (met.length && met.every(Boolean) && !card && !leading && !H.busy()) { allFor += dt; if (allFor > 1.4) start(); }
        return;
      }
      party.t += dt;
      const w = party.w, g = body.group, step = party.there ? { speed: 0, arrived: false } : w.step(dt, { x: 0, y: 0 }, H.around());
      if (step.arrived || party.t > 5) party.there = true;
      if (!party.there) { body.animate(dt, t, { walking: true, speed: 0.7, wave: 0, hop: 0 }); g.position.set(w.x, 0, w.z); g.rotation.y = w.dir; return; }
      if (!party.danced) { tune([0, 4, 7, 4, 7, 12, 7, 12, 16], { step: 0.2, volume: 0.07 }); confetti(H.root, 40); pom.hop(); void speak(met.every(Boolean) ? 'Wow! I love it!' : 'Thank you! I love it!'); }
      const was = party.danced;
      party.danced += dt;
      g.position.set(w.x, 0, w.z); g.rotation.y = w.dir + party.danced * 4;
      body.animate(dt, t, { walking: false, speed: 0, wave: 1, hop: Math.abs(Math.sin(party.danced * 7)) * 0.4 });
      if (Math.floor(party.danced * 4) !== Math.floor(was * 4)) H.fx.puff('heart', new THREE.Vector3(w.x, 1.4, w.z), 2, { spread: 0.6 });
      if (party.danced > 2.6) end();
    },
    tapped(ray) {
      const hit = ray.intersectObject(group, true)[0];
      if (!hit || party) return false;
      pom.hop();
      if (req) openCard(); else { sfx('chirp'); void speak('Hee hee! That tickles!'); }
      return true;
    },
    ready: start,
    get state() { return { ask: req?.id ?? null, met: [...met], card: !!card, party: !!party, leading, hearts: d.hearts }; },
    quiet() { closeCard(); },
    dispose() { gone = true; closePresent?.(); card?.remove(); list.remove(); hearts.remove(); group.removeFromParent(); },
  };
}
