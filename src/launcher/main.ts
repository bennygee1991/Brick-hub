/**
 * The family launcher (the installed app's front door): "Who's here?", then
 * three big doors: Homework Hub, Brick Town and Bible Quest. Brick Town's door
 * has a padlock and a ticket until today's homework is done (when the
 * grown-ups' rule is On). Bible Quest is always open and makes no sound.
 */
import '../ui/styles.css';
import { initAudio, sfx } from '../core/audio';
import { initState } from '../core/state';
import { rotatePrompt } from '../ui/rotate';
import { avatarIcon } from '../ui/avatarIcon';
import { button, h, htmlEl } from '../ui/dom';
import { child, fam, gamesOpen, goalProgress, onFamily, ruleNow, ticketSeconds, type Child } from '../family/family';
import { grownupsGate } from '../family/gate';
import { familySettings } from '../family/settingsPanel';
import { go, registerSW, startSync } from '../family/sync';
import { clockFace, trainRide } from '../family/train';
import { PADLOCK, TICKET_ICON, progressRing } from '../family/art';
import { speak } from '../homework/speech';
import { BIBLE_QUEST_ART } from '../bible/art';
import { installDismiss } from '../ui/dismiss';

installDismiss();

const root = document.getElementById('app')!;
initState();
initAudio();
rotatePrompt(document.body);
registerSW();
startSync();

const LAST_KEY = 'learnplay_last_child';
const lastChild = () => { try { return localStorage.getItem(LAST_KEY); } catch { return null; } };

const SCHOOL_DOOR = `<svg viewBox="0 0 200 220" class="door-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <path d="M10 80L100 14l90 66z" fill="#E5484D" stroke="#2F3B52" stroke-width="5" stroke-linejoin="round"/>
  <rect x="24" y="78" width="152" height="136" rx="8" fill="#FFF3D6" stroke="#2F3B52" stroke-width="5"/>
  <circle cx="100" cy="52" r="14" fill="#fff" stroke="#2F3B52" stroke-width="4"/><path d="M100 44v8l6 4" stroke="#2F3B52" stroke-width="3" stroke-linecap="round" fill="none"/>
  <rect x="70" y="120" width="60" height="94" rx="30" fill="#8B5CF6" stroke="#2F3B52" stroke-width="5"/>
  <circle cx="118" cy="170" r="5" fill="#FFD84D"/>
  <rect x="34" y="96" width="28" height="28" rx="4" fill="#BFE6FF" stroke="#2F3B52" stroke-width="4"/><rect x="138" y="96" width="28" height="28" rx="4" fill="#BFE6FF" stroke="#2F3B52" stroke-width="4"/>
  <text x="100" y="112" text-anchor="middle" font-size="22" font-weight="700" fill="#2F3B52">1 2 3</text>
</svg>`;
const TOWN_DOOR = `<svg viewBox="0 0 200 220" class="door-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <rect x="14" y="60" width="52" height="154" rx="6" fill="#F2729B" stroke="#2F3B52" stroke-width="5"/>
  <rect x="134" y="40" width="52" height="174" rx="6" fill="#3BA7E8" stroke="#2F3B52" stroke-width="5"/>
  <path d="M60 100l40-40 40 40z" fill="#F5A524" stroke="#2F3B52" stroke-width="5" stroke-linejoin="round"/>
  <rect x="64" y="98" width="72" height="116" rx="6" fill="#FFD84D" stroke="#2F3B52" stroke-width="5"/>
  <rect x="84" y="140" width="32" height="74" rx="16" fill="#7BC74D" stroke="#2F3B52" stroke-width="5"/>
  ${[24, 44].map((x) => `<rect x="${x}" y="80" width="12" height="14" rx="2" fill="#BFE6FF"/>`).join('')}
  ${[144, 164].map((x) => `<rect x="${x}" y="60" width="12" height="14" rx="2" fill="#BFE6FF"/>`).join('')}
  <circle cx="100" cy="118" r="10" fill="#fff" stroke="#2F3B52" stroke-width="3"/>
</svg>`;

let off: (() => void) | null = null;

function whoIsHere() {
  off?.(); off = null;
  const kids = fam().family.children;
  const last = lastChild();
  const tiles = kids.map((c) => {
    const b = h('button', { class: `player-tile child-tile ${c.key === last ? 'last' : ''}`, type: 'button', 'data-child': c.key, 'aria-label': c.displayName },
      h('div', { class: 'avatar', html: avatarIcon(c.animal, c.colour) }), h('b', {}, c.displayName));
    b.addEventListener('click', () => { sfx('pop'); try { localStorage.setItem(LAST_KEY, c.key); } catch { /* fine */ } doors(c); });
    return b;
  });
  const someone = h('button', { class: 'player-tile', type: 'button', 'aria-label': 'Someone else: just Brick Town' },
    h('div', { class: 'avatar', html: avatarIcon('fox') }), h('b', {}, 'Someone else'));
  // Visitors play without tickets, so a grown-up opens it for them
  someone.addEventListener('click', () => { sfx('pop'); grownupsGate(root.firstElementChild as HTMLElement, () => go('bricktown')); });
  const grown = button({ icon: 'grownups', aria: 'Grown-ups', colour: 'white', round: true, onClick: () => grownupsGate(root.firstElementChild as HTMLElement, () => familySettings(root.firstElementChild as HTMLElement, whoIsHere)) });
  const screen = h('div', { class: 'screen launcher' },
    h('h1', { class: 'launcher-title' }, "Who's here?"),
    h('div', { class: 'players' }, ...tiles, someone),
    h('div', { class: 'above-touch', style: 'left:16px;bottom:16px' }, grown));
  root.replaceChildren(screen);
}

function doors(c: Child) {
  off?.(); off = null;
  const screen = h('div', { class: 'screen launcher doors' });
  const render = () => {
    const open = gamesOpen(c.key);
    const left = ticketSeconds(c.key);
    const g = goalProgress(c.key);
    const hw = h('button', { class: 'big-door homework-door', type: 'button', 'aria-label': 'Homework Hub' }, htmlEl(SCHOOL_DOOR), h('b', {}, 'Homework Hub'),
      g.frac < 1 && ruleNow(c.key) !== 'off' ? h('div', { class: 'door-goal', html: progressRing(g.frac) }) : null);
    hw.addEventListener('click', () => { sfx('whoosh'); go('homework', { child: c.key }); });
    const locked = !open;
    const bt = h('button', { class: `big-door town-door ${locked ? 'locked' : ''}`, type: 'button', 'aria-label': locked ? 'Brick Town: you need a train ticket' : 'Brick Town' }, htmlEl(TOWN_DOOR), h('b', {}, 'Brick Town'));
    if (locked) bt.append(h('div', { class: 'door-lock' }, htmlEl(PADLOCK), htmlEl(TICKET_ICON)));
    else if (left > 0) bt.append(h('div', { class: 'door-ticket' }, htmlEl(TICKET_ICON), h('span', { html: clockFace(Math.min(1, left / (30 * 60))) })));
    bt.addEventListener('click', () => {
      if (locked) {
        sfx('oops');
        bt.classList.remove('shake'); void bt.offsetWidth; bt.classList.add('shake');
        hw.classList.remove('nudge'); void hw.offsetWidth; hw.classList.add('nudge');
        speak('You need a train ticket for Brick Town. Do your homework to get one!');
        return;
      }
      sfx('whoosh');
      if (left > 0) trainRide(screen, { to: 'bricktown', child: c, onDone: () => go('bricktown', { child: c.key, arrive: 'train' }) });
      else go('bricktown', { child: c.key });
    });
    const bq = h('button', { class: 'big-door bible-door', type: 'button', 'aria-label': 'Bible Quest' }, htmlEl(BIBLE_QUEST_ART), h('b', {}, 'Bible Quest'));
    bq.addEventListener('click', () => go('bible', { child: c.key }));
    const back = button({ icon: 'back', aria: "Back to Who's here", colour: 'white', round: true, onClick: whoIsHere });
    screen.replaceChildren(
      h('div', { class: 'doors-head' }, back, h('div', { class: 'doors-me', html: avatarIcon(c.animal, c.colour) }), h('h1', { class: 'launcher-title' }, `Hello ${c.displayName}!`)),
      h('div', { class: 'door-row three' }, hw, bt, bq),
    );
  };
  render();
  root.replaceChildren(screen);
  off = onFamily(() => { if (screen.isConnected) render(); });
  speak(`Hello ${c.displayName}! Where shall we go?`);
}


const start = new URLSearchParams(location.search).get('child');
if (start && child(start)) doors(child(start)!);
else whoIsHere();

document.addEventListener('gesturestart', (e) => e.preventDefault());
