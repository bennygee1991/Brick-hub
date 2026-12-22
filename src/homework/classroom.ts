/**
 * A child's own classroom: walk (thumb stick, keys, or tap) to a table to
 * start its practice, see today's goal fill up on the whiteboard, and go out
 * of the station door to catch the train to Brick Town once a ticket is earned.
 */
import { openNumberRocket } from './rocket/world';
import * as THREE from 'three';
import { pickRay } from '../core/bake';
import { sfx, tune } from '../core/audio';
import { buildAvatar } from '../core/avatar3d';
import { createStage } from '../core/engine';
import { input } from '../core/input';
import { getSave } from '../core/state';
import type { AnimalId } from '../core/types';
import { signSprite } from '../hub/signs';
import { cyl, mat, put, rbox, sphere } from '../hub/toy';
import { avatarIcon } from '../ui/avatarIcon';
import { button, h, htmlEl, toast } from '../ui/dom';
import { touchControls } from '../ui/touchControls';
import { PADLOCK, TICKET_ICON, progressRing } from '../family/art';
import { activeTickets, goalProgress, goldCarriage, onFamily, ruleNow, ticketSeconds, type Child } from '../family/family';
import { clockFace, ticketCard, trainRide } from '../family/train';
import { ACTIVITIES, tablesFor, type ActivityId } from './activities';
import { openRound } from './round';
import { openTimesTables } from './workshop/world';
import { openMathsQuest } from './quest/world';
import { openAgency as openTricky } from './detective/agency';
import { openWordWorkshop } from './spell/workshop';
import { openArcade } from './arcade/arcade';
import { openFrench } from './french';
import { openDiscovery } from './discovery';
import { testSoon } from '../family/wordLists';
import { speak } from './speech';

export interface ClassroomOpts {
  child: Child;
  arrived: boolean;
  onLeave(to: 'launcher' | 'bricktown'): void;
  onGrownups(): void;
}

interface TableSpot { id: ActivityId; x: number; z: number; group: THREE.Group; near: boolean }

const ROOM = { w: 18, d: 12 };
const DOOR = { x: 6.2, z: -ROOM.d / 2 + 0.6 };

/** The avatar: the child's Brick Town animal if a player is linked to them. */
function avatarFor(c: Child): { animal: AnimalId; colour: string } {
  const p = getSave().players.find((x) => x.child === c.key);
  return p ? { animal: p.animal, colour: p.colour } : { animal: c.animal, colour: c.colour };
}

export function classroom(root: HTMLElement, o: ClassroomOpts): () => void {
  const c = o.child;
  const young = c.yearGroup === 'R' || c.yearGroup === '1';
  const rocket = c.track === 'rocket';
  const screen = h('div', { class: 'screen classroom', 'data-child': c.key });
  root.replaceChildren(screen);
  const stage = createStage(screen, { sky: rocket ? '#CFE8FF' : '#F1E6FF', fov: 40, hidden: () => !!screen.querySelector(':scope > .hw-round, :scope > .ft') });
  const { scene, camera, sun } = stage;
  scene.fog = null;
  sun.position.set(4, 14, 8);

  // ---------------------------------------------------------------- the room
  const wall = rocket ? '#9FD2F5' : '#D9C6F5';
  const trim = rocket ? '#3BA7E8' : '#8B5CF6';
  put(scene, rbox(ROOM.w, 0.4, ROOM.d, 0.1, 1), mat('#E8C99B', 0.8), 0, -0.2, 0, false);
  for (let i = 0; i < 9; i++) put(scene, rbox(0.04, 0.02, ROOM.d - 0.2, 0.01, 1), mat('#D7B27F', 0.8), -ROOM.w / 2 + 2 * i + 1, 0.01, 0, false);
  const back = put(scene, rbox(ROOM.w, 5, 0.4, 0.1, 1), mat(wall, 0.9), 0, 2.5, -ROOM.d / 2, false);
  back.receiveShadow = true;
  for (const s of [-1, 1]) put(scene, rbox(0.4, 3.2, ROOM.d, 0.1, 1), mat(wall, 0.9), s * ROOM.w / 2, 1.6, 0, false);
  put(scene, rbox(ROOM.w, 0.3, 0.5, 0.1, 1), mat(trim, 0.6), 0, 0.15, -ROOM.d / 2 + 0.1, false);
  // Windows with sky
  for (const x of [-7, -3.2]) {
    put(scene, rbox(2.6, 2, 0.2, 0.08, 1), mat('#FFFFFF', 0.5), x, 3, -ROOM.d / 2 + 0.25, false);
    put(scene, rbox(2.3, 1.7, 0.22, 0.06, 1), mat('#BFE6FF', 0.15, '#7FC6F2'), x, 3, -ROOM.d / 2 + 0.27, false);
    put(scene, rbox(0.08, 1.7, 0.25, 0.02, 1), mat('#FFFFFF', 0.5), x, 3, -ROOM.d / 2 + 0.3, false);
  }
  // Whiteboard with today's goal
  const board = document.createElement('canvas');
  board.width = 512; board.height = 256;
  const boardTex = new THREE.CanvasTexture(board);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  put(scene, rbox(4.4, 2.4, 0.16, 0.06, 1), mat('#94A3B8', 0.4), 1.2, 2.9, -ROOM.d / 2 + 0.26, false);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.05), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardFace.position.set(1.2, 2.9, -ROOM.d / 2 + 0.36);
  scene.add(boardFace);
  // Posters: planets for the rocket room, a treasure map for the quest room
  const poster = (x: number, y: number, colours: string[]) => {
    put(scene, rbox(1.3, 1.6, 0.06, 0.03, 1), mat('#FFFFFF', 0.6), x, y, -ROOM.d / 2 + 0.24, false);
    colours.forEach((col, i) => put(scene, sphere(0.2 + i * 0.05, 16, 12), mat(col, 0.5), x - 0.35 + i * 0.35, y - 0.3 + (i % 2) * 0.5, -ROOM.d / 2 + 0.3, false));
  };
  poster(-7.9 + 0.2, 1.2, rocket ? ['#F5A524', '#E5484D', '#3BA7E8'] : ['#7BC74D', '#F2729B', '#FFD84D']);
  // Rug
  const rug = put(scene, cyl(2.4, 2.4, 0.04, 40), mat(rocket ? '#FFD84D' : '#FFB4C8', 0.9), 0, 0.02, 3.4, false);
  rug.receiveShadow = true;

  // Station door, with a train sign over it
  const doorGroup = new THREE.Group();
  doorGroup.position.set(DOOR.x, 0, -ROOM.d / 2 + 0.22);
  put(doorGroup, rbox(2.2, 3.4, 0.3, 0.08, 1), mat('#FFFFFF', 0.5), 0, 1.7, 0, false);
  const doorLeaf = new THREE.Group();
  doorLeaf.position.set(-0.9, 0, 0.1);
  put(doorLeaf, rbox(1.8, 3, 0.16, 0.08, 1), mat('#E5484D', 0.5), 0.9, 1.5, 0);
  put(doorLeaf, sphere(0.1, 12, 10), mat('#FFD84D', 0.3), 1.55, 1.5, 0.12);
  put(doorLeaf, rbox(1.1, 0.9, 0.18, 0.06, 1), mat('#BFE6FF', 0.15), 0.9, 2.3, 0.02);
  doorGroup.add(doorLeaf);
  scene.add(doorGroup);
  const TRAIN_SIGN = `<svg viewBox="0 0 64 64" width="200" height="200" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="14" width="34" height="30" rx="6" fill="#E5484D" stroke="#2F3B52" stroke-width="3"/><rect x="40" y="26" width="18" height="18" rx="6" fill="#7BC74D" stroke="#2F3B52" stroke-width="3"/><rect x="14" y="20" width="14" height="12" rx="3" fill="#DFF3FF"/><rect x="46" y="12" width="7" height="14" rx="2" fill="#2F3B52"/><circle cx="18" cy="48" r="6" fill="#2F3B52"/><circle cx="34" cy="48" r="6" fill="#2F3B52"/><circle cx="50" cy="48" r="6" fill="#2F3B52"/><circle cx="54" cy="6" r="4" fill="#E2E8F0"/></svg>`;
  const doorSign = signSprite(TRAIN_SIGN, 'Train', '#E5484D');
  doorSign.position.set(DOOR.x, 4.25, -ROOM.d / 2 + 0.9);
  doorSign.scale.set(2.2, 1.95, 1);
  scene.add(doorSign);

  // ---------------------------------------------------------------- tables
  // The front row; the Discovery Table and the Learning Arcade stand further back
  const ids = tablesFor(c).filter((id) => id !== 'arcade');
  const gap = ids.length >= 5 ? 3.3 : ids.length >= 4 ? 3.9 : 4.6;
  const spots: { id: ActivityId; x: number; z: number }[] = ids.map((id, i) => ({ id, x: (i - (ids.length - 1) / 2) * gap, z: 0.4 }));
  // The Discovery Table stands further back, in the gap between the first two tables
  spots.push({ id: 'discover', x: spots.length >= 2 ? (spots[0].x + spots[1].x) / 2 : -4, z: -3.3 });
  if (tablesFor(c).includes('arcade')) { const n = spots.length - 1; spots.push({ id: 'arcade', x: n >= 5 ? (spots[3].x + spots[4].x) / 2 : n >= 2 ? (spots[n - 1].x + spots[n - 2].x) / 2 : 4, z: -3.3 }); }
  const tables: TableSpot[] = spots.map(({ id, x, z }) => {
    const a = ACTIVITIES[id];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    put(g, cyl(1.15, 1.15, 0.16, 32), mat(a.colour, 0.45), 0, 0.82, 0);
    put(g, cyl(0.12, 0.18, 0.8, 12), mat('#2F3B52', 0.5), 0, 0.4, 0);
    put(g, cyl(0.5, 0.6, 0.06, 20), mat('#2F3B52', 0.5), 0, 0.03, 0);
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + 0.5;
      put(g, cyl(0.32, 0.3, 0.42, 16), mat('#FFFFFF', 0.5), Math.cos(ang) * 1.55, 0.21, Math.sin(ang) * 1.55);
    }
    // Something on each table: a little rocket, number blocks, a pencil pot, a timer
    const prop = new THREE.Group();
    prop.position.y = 0.9;
    if (id === 'rocket') { put(prop, cyl(0.16, 0.22, 0.6, 14), mat('#F2F5FA'), 0, 0.3, 0); put(prop, sphere(0.16, 12, 10), mat('#E5484D'), 0, 0.62, 0); }
    else if (id === 'tables' || id === 'maths3') { ['#F2729B', '#FFD84D', '#3BA7E8'].forEach((col, k) => put(prop, rbox(0.3, 0.3, 0.3, 0.05, 2), mat(col), -0.35 + k * 0.35, 0.15 + (k === 1 ? 0.3 : 0), 0)); }
    else if (id === 'discover') {
      // A globe on a stand and a magnifying glass
      put(prop, cyl(0.05, 0.18, 0.3, 10), mat('#A0703C'), -0.3, 0.15, 0);
      put(prop, sphere(0.32, 20, 16), mat('#3BA7E8', 0.4), -0.3, 0.62, 0);
      put(prop, sphere(0.14, 12, 10), mat('#7BC74D', 0.6), -0.42, 0.72, 0.2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 24), mat('#2F3B52'));
      ring.position.set(0.42, 0.32, 0.1); ring.rotation.x = -1.1; prop.add(ring);
      put(prop, cyl(0.04, 0.04, 0.36, 8), mat('#A0703C'), 0.6, 0.12, 0.32).rotation.x = 1.2;
    }
    else if (id === 'arcade') { put(prop, rbox(0.46, 0.7, 0.36, 0.06, 2), mat('#6C4BD8'), 0, 0.35, 0); put(prop, rbox(0.34, 0.24, 0.04, 0.03, 2), mat('#1F2A44'), 0, 0.48, 0.18); put(prop, sphere(0.06, 10, 8), mat('#FFCE3D'), 0, 0.48, 0.21); }
    else if (id === 'spell') { put(prop, cyl(0.2, 0.18, 0.36, 14), mat('#FFD84D'), 0, 0.18, 0); for (let k = 0; k < 3; k++) put(prop, cyl(0.03, 0.03, 0.5, 6), mat(['#E5484D', '#3BA7E8', '#7BC74D'][k]), -0.06 + k * 0.06, 0.45, 0); }
    else { put(prop, cyl(0.3, 0.3, 0.12, 20), mat('#FFFFFF'), 0, 0.25, 0).rotation.x = Math.PI / 2; put(prop, cyl(0.34, 0.34, 0.1, 20), mat('#E5484D'), 0, 0.25, -0.04).rotation.x = Math.PI / 2; }
    g.add(prop);
    const sign = signSprite(a.icon.replace('class="icon"', 'width="200" height="200"'), a.name, a.colour);
    sign.position.set(0, 3.1, 0);
    sign.scale.set(2.3, 2.03, 1);
    sign.userData.table = id;
    g.add(sign);
    g.traverse((m) => (m.userData.table = id));
    scene.add(g);
    return { id, x, z, group: g, near: false };
  });

  // ---------------------------------------------------------------- the child
  const look = avatarFor(c);
  const av = buildAvatar(look.animal, look.colour);
  scene.add(av.group);
  const pos = o.arrived ? new THREE.Vector3(DOOR.x, 0, DOOR.z + 1.6) : new THREE.Vector3(0, 0, 4.2);
  const vel = new THREE.Vector3();
  let facing = o.arrived ? 0 : Math.PI;
  av.group.rotation.y = facing;
  let path: THREE.Vector3[] = [];
  let pathGoal: ActivityId | 'door' | null = null;
  let busy = false;
  let doorNear = o.arrived;

  const collide = (p: THREE.Vector3) => {
    const R = 0.42;
    p.x = Math.max(-ROOM.w / 2 + 0.6, Math.min(ROOM.w / 2 - 0.6, p.x));
    p.z = Math.max(-ROOM.d / 2 + 0.75, Math.min(ROOM.d / 2 - 0.6, p.z));
    for (const t of tables) {
      const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), min = 1.2 + R;
      if (d < min && d > 1e-4) { p.x = t.x + (dx / d) * min; p.z = t.z + (dz / d) * min; }
    }
  };

  function walkTo(goal: ActivityId | 'door') {
    if (busy) return;
    const target = goal === 'door' ? new THREE.Vector3(DOOR.x, 0, DOOR.z + 0.2) : (() => { const t = tables.find((x) => x.id === goal)!; return new THREE.Vector3(t.x, 0, t.z + 1.75); })();
    // Go round the front of the tables, never through them
    path = pos.z < 2 && goal !== 'door' ? [new THREE.Vector3(pos.x, 0, 2.9), new THREE.Vector3(target.x, 0, 2.9), target] : [new THREE.Vector3(target.x, 0, Math.max(target.z, 2.9)), target];
    if (goal === 'door') path = [new THREE.Vector3(pos.x, 0, Math.max(pos.z, 2.9)), new THREE.Vector3(DOOR.x, 0, 2.9), target];
    pathGoal = goal;
  }

  // ---------------------------------------------------------------- HUD
  const goalPill = h('div', { class: 'pill goal-pill', role: 'status' });
  const ticketPill = h('div', { class: 'pill ticket-pill', role: 'status' });
  const homeBtn = button({ icon: 'home', aria: 'Back to the front door', colour: 'white', round: true, onClick: () => { dispose(); o.onLeave('launcher'); } });
  const sayBtn = button({ icon: 'soundOn', aria: 'What do I do?', colour: 'white', round: true, onClick: () => explain() });
  const topbar = h('div', { class: 'topbar' }, homeBtn, h('div', { class: 'pill' }, htmlEl(avatarIcon(look.animal, look.colour)), c.displayName), goalPill, ticketPill, h('div', { class: 'spacer' }), sayBtn);
  const tableDock = h('div', { class: 'above-touch table-dock', role: 'group', 'aria-label': 'Tables' });
  for (const t of tables) {
    const a = ACTIVITIES[t.id];
    const b = h('button', { class: 'table-btn', type: 'button', 'aria-label': a.name, style: `--act:${a.colour}` }, htmlEl(a.icon));
    b.addEventListener('click', () => { sfx('tap'); walkTo(t.id); });
    // A spelling test coming up: the Spellings table is today's quest
    if (t.id === 'spell' && testSoon(c.key)) b.classList.add('quest');
    tableDock.append(b);
  }
  const trainBtn = h('button', { class: 'table-btn train-btn', type: 'button', 'aria-label': 'Train to Brick Town', style: '--act:#E5484D' }, htmlEl(TICKET_ICON));
  trainBtn.addEventListener('click', () => { sfx('tap'); walkTo('door'); });
  tableDock.append(trainBtn);
  const grown = button({ icon: 'grownups', aria: 'Grown-ups', colour: 'white', round: true, onClick: o.onGrownups });
  const leftDock = h('div', { class: 'above-touch', style: 'left:16px;bottom:22px' }, grown);
  screen.append(topbar, tableDock, leftDock);
  const offTouch = touchControls(screen, [], { onTap: (e) => tapAt(e) });

  function drawBoard() {
    const g = goalProgress(c.key);
    const x = board.getContext('2d')!;
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#2F3B52';
    x.font = '700 40px Fredoka, ui-rounded, sans-serif';
    x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(new Date().toLocaleDateString('en-GB', { weekday: 'long' }), 28, 46);
    // A row of stars that fill as today's goal is done (no reading needed)
    const n = 10, filled = Math.min(n, Math.floor(g.frac * n + 1e-6));
    for (let i = 0; i < n; i++) {
      const cx = 46 + i * 46, cy = 140;
      x.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 21; const ang = (k / 10) * Math.PI * 2 - Math.PI / 2; x.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r); }
      x.closePath();
      x.fillStyle = i < filled ? '#FFD84D' : '#E2E8F0'; x.fill();
      x.lineWidth = 3; x.strokeStyle = i < filled ? '#C98A12' : '#CBD5E1'; x.stroke();
    }
    x.fillStyle = '#7BC74D'; x.font = '700 38px Fredoka, ui-rounded, sans-serif';
    x.fillText(g.frac >= 1 ? 'Ticket earned!' : young ? '' : `${g.done} / ${g.target}`, 28, 214);
    boardTex.needsUpdate = true;
  }

  function drawHud() {
    const g = goalProgress(c.key);
    goalPill.replaceChildren(htmlEl(progressRing(g.frac)), young ? '' : `${Math.min(g.done, g.target)}/${g.target}`);
    goalPill.setAttribute('aria-label', `Today's goal: ${g.done} of ${g.target}`);
    const left = ticketSeconds(c.key);
    ticketPill.style.display = left > 0 ? '' : 'none';
    ticketPill.replaceChildren(htmlEl(TICKET_ICON), htmlEl(clockFace(Math.min(1, left / (Math.max(1, activeTickets(c.key)[0]?.minutes ?? 30) * 60)))), young ? '' : `${Math.ceil(left / 60)} min`);
    ticketPill.setAttribute('aria-label', `Train ticket: ${Math.ceil(left / 60)} minutes of Brick Town`);
    trainBtn.classList.toggle('locked', !canRide());
    trainBtn.replaceChildren(htmlEl(canRide() ? TICKET_ICON : PADLOCK));
    drawBoard();
  }
  const canRide = () => ruleNow(c.key) !== 'on' || ticketSeconds(c.key) > 0;
  drawHud();
  document.fonts?.ready.then(drawBoard);
  const offFamily = onFamily(() => drawHud());

  function explain() {
    const g = goalProgress(c.key);
    if (g.frac >= 1 || canRide()) speak('Go to the red door to catch the train to Brick Town! Or do some more practice.');
    else speak(young ? 'Walk to a table to practise. Fill up the stars to get a train ticket!' : `Walk to a table to practise. ${g.target - g.done} more to earn your train ticket!${testSoon(c.key) ? ' Your spelling test is coming up, so try the Spellings table!' : ''}`);
  }

  // ---------------------------------------------------------------- tables and the door
  let closeRound: (() => void) | null = null;
  function openTable(id: ActivityId) {
    if (busy) return;
    busy = true;
    path = []; pathGoal = null;
    vel.set(0, 0, 0);
    input.reset();
    tune([0, 4, 7, 12], { step: 0.08 });
    // While a table's activity is open the classroom behind only needs a slow redraw (keeps tablets cool)
    screen.classList.add('hw-busy');
    const onClose = (sum: { ticket: unknown; again?: boolean }) => {
      screen.classList.remove('hw-busy');
      closeRound = null;
      busy = false;
      drawHud();
      if (sum.again) openTable(id);
      else if (sum.ticket) showTicket();
    };
    const opener = { rocket: openNumberRocket, tables: openTimesTables, maths3: openMathsQuest, tricky: openTricky, spell: openWordWorkshop, arcade: openArcade, french: openFrench, discover: openDiscovery }[id as 'tables'];
    closeRound = opener ? opener(screen, { child: c, onClose }) : openRound(screen, { child: c, activity: id, onClose });
  }

  function showTicket() {
    const t = activeTickets(c.key)[activeTickets(c.key).length - 1];
    if (!t) return;
    busy = true;
    tune([7, 7, 7, 4, 12], { step: 0.14, type: 'square', volume: 0.05 });
    speak('Toot toot! You earned a train ticket to Brick Town!');
    ticketCard(screen, c, t, {
      gold: goldCarriage(c.key),
      onGo: () => ride(),
      onLater: () => { busy = false; toast(screen, 'Your ticket will wait for you', 'tick', 2400); },
    });
  }

  function atDoor() {
    if (busy) return;
    path = []; pathGoal = null;
    if (canRide()) {
      busy = true;
      const left = ticketSeconds(c.key);
      const card = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'Train to Brick Town' });
      const go = button({ icon: 'play', label: 'All aboard!', colour: 'green', big: true, onClick: () => { card.remove(); ride(); } });
      const stay = button({ label: 'Stay here', colour: 'white', onClick: () => { card.remove(); busy = false; pos.z += 1.2; } });
      card.append(h('div', { class: 'card', style: 'text-align:center' }, h('h2', {}, 'Train to Brick Town'), h('div', { class: 'station-pic', html: TICKET_ICON }), left > 0 ? h('div', { class: 'station-clock', html: clockFace(1) }) : null, h('div', { class: 'row' }, stay, go)));
      screen.append(card);
      speak('Train to Brick Town! All aboard?');
      setTimeout(() => go.focus(), 30);
      return;
    }
    // No ticket yet: the train waits with its doors shut
    busy = true;
    const g = goalProgress(c.key);
    const card = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'You need a train ticket' });
    const ok = button({ icon: 'tick', label: 'OK', colour: 'blue', big: true, onClick: () => { card.remove(); busy = false; pos.z += 1.4; } });
    card.append(h('div', { class: 'card', style: 'text-align:center' },
      h('h2', {}, 'The train is waiting'),
      h('div', { class: 'station-lock' }, htmlEl(PADLOCK), htmlEl(progressRing(g.frac))),
      h('p', { style: 'font-size:20px' }, young ? '' : `Get ${g.target - g.done} more to earn your ticket.`),
      h('div', { class: 'row' }, ok)));
    screen.append(card);
    sfx('oops');
    speak(young ? 'The train needs a ticket! Practise at the tables to fill up the stars.' : `The train needs a ticket. ${g.target - g.done} more to go!`);
    setTimeout(() => ok.focus(), 30);
  }

  function ride() {
    busy = true;
    trainRide(screen, { to: 'bricktown', child: c, gold: goldCarriage(c.key), onDone: () => { dispose(); o.onLeave('bricktown'); } });
  }

  // ---------------------------------------------------------------- taps
  const ray = pickRay();
  const ndc = new THREE.Vector2();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function tapAt(ev: PointerEvent) {
    if (busy) return;
    const rect = stage.renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...tables.map((t) => t.group), doorGroup, doorSign], true);
    const hit = hits[0]?.object;
    if (hit) {
      let o2: THREE.Object3D | null = hit;
      while (o2 && !o2.userData.table && o2 !== doorGroup && o2 !== doorSign) o2 = o2.parent;
      if (o2 === doorGroup || o2 === doorSign) { sfx('tap'); walkTo('door'); return; }
      if (o2?.userData.table) { sfx('tap'); walkTo(o2.userData.table as ActivityId); return; }
    }
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(floor, p)) { path = [p.setY(0)]; pathGoal = null; }
  }
  stage.renderer.domElement.addEventListener('pointerup', (ev) => tapAt(ev));

  // ---------------------------------------------------------------- frame
  const camTarget = pos.clone();
  stage.onFrame((dt, t) => {
    input.update();
    if (!busy) {
      let mx = input.move.x, mz = -input.move.y;
      if (Math.hypot(mx, mz) > 0.1) { path = []; pathGoal = null; }
      else if (path.length) {
        const next = path[0];
        const dx = next.x - pos.x, dz = next.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.3) {
          path.shift();
          if (!path.length && pathGoal) { const g = pathGoal; pathGoal = null; if (g === 'door') atDoor(); else openTable(g); }
          mx = mz = 0;
        } else { mx = dx / d; mz = dz / d; }
      }
      const speed = 5;
      const mag = Math.min(1, Math.hypot(mx, mz));
      const k = Math.min(1, dt * (mag > 0.05 ? 10 : 14));
      vel.x += ((mag > 0.05 ? (mx / Math.hypot(mx, mz)) * mag * speed : 0) - vel.x) * k;
      vel.z += ((mag > 0.05 ? (mz / Math.hypot(mx, mz)) * mag * speed : 0) - vel.z) * k;
      pos.x += vel.x * dt; pos.z += vel.z * dt;
      if (mag > 0.05) facing = Math.atan2(mx, mz);
      collide(pos);
      // Walking up to a table or the door
      for (const tb of tables) {
        const d = Math.hypot(tb.x - pos.x, tb.z - pos.z);
        if (!tb.near && d < 1.95 && !pathGoal) { tb.near = true; openTable(tb.id); break; }
        if (tb.near && d > 2.6) tb.near = false;
      }
      const dd = Math.hypot(DOOR.x - pos.x, DOOR.z - pos.z);
      if (!doorNear && dd < 0.9 && !pathGoal) { doorNear = true; atDoor(); }
      if (doorNear && dd > 1.8) doorNear = false;
    }
    const moving = Math.hypot(vel.x, vel.z) > 0.4 && !busy;
    av.group.position.set(pos.x, 0, pos.z);
    av.speed = moving ? 1 : 0;
    let dr = facing - av.group.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    av.group.rotation.y += dr * Math.min(1, dt * 10);
    av.update(dt, t);
    // Door swings open when you are close and allowed through
    const want = Math.hypot(DOOR.x - pos.x, DOOR.z - pos.z) < 2.5 && canRide() ? -1.3 : 0;
    doorLeaf.rotation.y += (want - doorLeaf.rotation.y) * Math.min(1, dt * 6);
    for (const tb of tables) { const s = tb.group.children.find((x) => (x as THREE.Sprite).isSprite); if (s) s.position.y = 3.1 + Math.sin(t * 2 + tb.x) * 0.08; }
    // Camera: in front and above, following gently
    camTarget.lerp(new THREE.Vector3(pos.x * 0.55, 0, Math.min(2.5, pos.z * 0.5)), Math.min(1, dt * 4));
    camera.position.set(camTarget.x, 9.5, camTarget.z + 11.5);
    camera.lookAt(camTarget.x, 1.2, camTarget.z - 1.6);
  });
  stage.start();

  if (o.arrived) {
    tune([12, 7, 4, 0], { step: 0.12, type: 'square', volume: 0.05 });
    setTimeout(() => toast(screen, `Welcome back, ${c.displayName}!`, 'star', 2400), 300);
  }
  setTimeout(explain, 900);

  if (location.search.includes('test')) {
    (window as any).__classroom = {
      walkTo: (g: ActivityId | 'door') => walkTo(g),
      open: (id: ActivityId) => openTable(id),
      state: () => ({ x: pos.x, z: pos.z, busy, tables: tables.map((tb) => tb.id) }),
    };
  }

  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    closeRound?.();
    offFamily(); offTouch(); stage.dispose();
  }
  return dispose;
}
