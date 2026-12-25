import './ui/styles.css';
import { initAudio } from './core/audio';
import { input } from './core/input';
import { rotatePrompt } from './ui/rotate';
import { runGame } from './core/runner';
import { activePlayer, commit, getSave, initState } from './core/state';
import { grownupsLock } from './app/grownups';
import { makePlayer, whoIsPlaying } from './app/profiles';
import { townSquare } from './app/square';
import { restCard, shopPanel, soonCard, townHallPanel, weeklyWinners } from './app/panels';
import { secondsLeft } from './core/timelimit';
import { requirePlayer } from './core/state';
import { addPlayer, canAddPlayer, choosePlayer } from './core/profiles';
import { village } from './hub/village';
import { dressingRoom } from './app/dressingRoom';
import { openGardenRoom } from './homework/museum/garden3d';
import { emptyGarden } from './homework/museum/growGarden';
import { applyCalm, linkCalm } from './core/calm';
import { homeworkCalm } from './family/calmLink';
import { speak } from './homework/speech';
import { preloadArea } from './core/models';
import { loadAnimals, MADE } from './core/avatarParts';
import type { GameId, Profile } from './core/types';
import { child, fam, gamesOpen, goldCarriage, progressFor, ruleNow, startTicket, touchProgress, type Child } from './family/family';
import { giveMuseumHat } from './core/look';
import { startPlayerSync } from './family/btSync';
import { go, registerSW, startSync } from './family/sync';
import { ticketClock, type TicketClock } from './family/ticketClock';
import { allAboardCard, conductorWave, needTicketCard, stationCard } from './family/btPanels';
import { trainRide } from './family/train';
import { toast } from './ui/dom';
import { loadingScreen } from './ui/toyButton';
import { installDismiss } from './ui/dismiss';
import { perfReadout } from './core/perf';

installDismiss();
perfReadout();

const root = document.getElementById('app')!;
initState();
initAudio();
input.attach();
rotatePrompt(document.body);
registerSW();
startPlayerSync();
startSync();

let dispose: (() => void) | null = null;
const swap = (fn: () => (() => void) | void) => { dispose?.(); dispose = null; dispose = fn() ?? null; };

// ---------------------------------------------------------------- arriving from the family launcher or the train
const params = new URLSearchParams(location.search);
const fromChild = child(params.get('child'));
const arrivedByTrain = params.get('arrive') === 'train';
if (params.has('arrive')) {
  params.delete('arrive');
  history.replaceState(null, '', `${location.pathname}${params.toString() ? `?${params}` : ''}`);
}

/** The Brick Town player for a Homework Hub child: linked, or matched by name, or made for them. */
function playerFor(c: Child): Profile | null {
  const players = getSave().players;
  let p = players.find((x) => x.child === c.key)
    ?? players.find((x) => !x.child && x.name.toLowerCase() === c.displayName.toLowerCase())
    ?? players.find((x) => !x.child && c.displayName.toLowerCase().startsWith(x.name.toLowerCase()) && x.name.length >= 3);
  if (!p) {
    if (!canAddPlayer()) return null;
    p = addPlayer(c.displayName, c.animal, c.colour);
  }
  if (p.child !== c.key) { p.child = c.key; commit(); }
  return p;
}

linkCalm(homeworkCalm);

// Hats won in the Discovery Museum are waiting in the wardrobe
for (const p of getSave().players) {
  const rank = p.child ? fam().progress[p.child]?.museum?.rank : 0;
  if (rank) giveMuseumHat(p, rank);
}

const linkedChild = (): Child | null => child(activePlayer()?.child) ?? null;
let inGame = false;
let clock: TicketClock | null = null;
let aboard: (() => void) | null = null;
const top = () => (root.firstElementChild as HTMLElement) ?? root;

function startClock() {
  clock?.dispose(); clock = null;
  const c = linkedChild();
  if (!c || ruleNow(c.key) === 'off') return;
  clock = ticketClock(document.body, {
    child: c.key,
    onFiveMinutes: () => conductorWave(document.body, c.yearGroup === 'R' || c.yearGroup === '1'),
    // In the village: straight to the train. In a game: the level finishes first (see runner).
    onOut: () => { if (!inGame && ruleNow(c.key) === 'on') allAboard(); },
  });
}

const mustLeave = () => !!clock?.out && ruleNow(linkedChild()?.key ?? '') === 'on';

function rideTo(c: Child | null) {
  aboard?.(); aboard = null;
  if (!c) { go('launcher'); return; }
  trainRide(document.body, { to: 'homework', child: c, onDone: () => go('homework', { child: c.key, arrive: 'train' }) });
}

function allAboard(place?: string) {
  const c = linkedChild();
  if (!c || aboard) return;
  const p = activePlayer();
  if (p && place) { p.lastPlace = place; commit(); }
  aboard = allAboardCard(document.body, c, () => rideTo(c));
}

// ---------------------------------------------------------------- screens
function players() {
  clock?.dispose(); clock = null;
  // Opened for a child from the launcher: "change player" goes back to the front door instead
  if (fromChild) { go('launcher', { child: fromChild.key }); return; }
  swap(() => whoIsPlaying(root, home, () => grownupsLock(root, players, editPlayer)));
}

function editPlayer(p: Parameters<typeof makePlayer>[1]) {
  swap(() => makePlayer(root, p, players, players));
}

/** The old M0 test square (with Coin Garden) is only reachable with ?test&square. */
const useSquare = /[?&]square\b/.test(location.search) && location.search.includes('test');
/** Test hook: open any game straight away (only with ?test in the address). */
if (location.search.includes('test')) (window as unknown as { __runGame: (id: GameId, more?: object) => void }).__runGame = (id, more) => { dispose?.(); dispose = null; inGame = true; void runGame(id, { root, onExit: () => home(), ...more }); };

/** The village's Blender models start loading straight away; the village waits for them (or 8 s at most). */
let hubModels: 'loading' | 'ready' = 'loading';
const hubLoad = Promise.all([preloadArea('hub'), loadAnimals(getSave().players.map((p) => p.animal))]).then(() => { hubModels = 'ready'; });
// The other animals follow, for the player maker and for family in town
void hubLoad.then(() => loadAnimals(MADE));

function home(returnFrom?: string, suggest?: string) {
  if (!activePlayer()) return players();
  if (hubModels !== 'ready') {
    // Whatever was on the screen stays until the toy box covers it
    const done = loadingScreen(document.body);
    void hubLoad.then(() => { done(); home(returnFrom, suggest); });
    return;
  }
  inGame = false;
  applyCalm();
  if (!clock) startClock();
  if (useSquare) {
    return swap(() => townSquare(root, {
      onPlay: (id) => { dispose = null; void runGame(id, { root, onExit: () => home() }); },
      onPlayer: () => { dispose = null; players(); },
      onGrownups: () => grownupsLock(root, () => {}, (p) => editPlayer(p)),
    }));
  }
  swap(() => village(root, {
    returnFrom,
    suggest,
    onEnterGame: (id: GameId, building: string) => {
      dispose = null;
      inGame = true;
      void runGame(id, {
        root,
        onExit: () => { if (mustLeave()) { home(building); allAboard(building); } else home(building); },
        onTimeUp: () => { home(building); rest(); },
        mustLeave,
        onMustLeave: () => { home(building); allAboard(building); },
        doubleCoins: () => goldCarriage(linkedChild()?.key),
      });
    },
    onVisit: (owner, building: string) => {
      dispose = null;
      inGame = true;
      void runGame('dream', { root, visit: owner, onExit: () => home(building), onTimeUp: () => { home(building); rest(); }, mustLeave, onMustLeave: () => { home(building); allAboard(building); } });
    },
    onPlayer: () => { dispose = null; players(); },
    onGrownups: () => grownupsLock(root, () => startClock(), (p) => editPlayer(p)),
    onShop: (done) => shopPanel(top(), done),
    onLook: () => wardrobe(),
    onGarden: (owner, building) => garden(owner, building),
    onOutfits: () => outfitShop(),
    onTownHall: () => townHallPanel(top()),
    onSoon: (b) => soonCard(top(), b),
    canPlay: () => secondsLeft(requirePlayer()) > 0,
    onTimeUp: rest,
    onStation: () => stationCard(top(), linkedChild(), () => rideTo(linkedChild())),
    needsTicket: () => !gamesOpen(linkedChild()?.key),
    onNeedTicket: () => { const c = linkedChild(); if (c) needTicketCard(top(), c, () => rideTo(c)); },
  }));
  weeklyWinners(top());
  if (mustLeave()) allAboard();
}

/** Change your character: animal, colours, face, clothes and special move. */
function wardrobe() {
  swap(() => dressingRoom(root, { mode: 'wardrobe', onDone: () => home(), onShop: () => outfitShop() }));
}

/** A child's garden: theirs to plant and water, or the other child's to visit and look round. */
function garden(owner: string, building: string) {
  const c = child(owner);
  const me = activePlayer();
  if (!c || !me) return home(building);
  const mine = me.child === owner;
  const viewer = child(me.child);
  let quiet = false;
  swap(() => {
    const close = openGardenRoom({
      parent: root,
      young: (viewer ?? c).track === 'rocket',
      garden: () => (mine ? (progressFor(owner).myGarden ??= emptyGarden()) : progressFor(owner).myGarden ?? emptyGarden()),
      look: { animal: me.animal, colour: me.colour },
      save: () => touchProgress(owner),
      say: (t) => void speak(t),
      visitOf: mine ? undefined : c.displayName,
      backLabel: 'Back to Brick Town',
      onClose: () => { if (!quiet) home(building); },
    });
    return () => { quiet = true; close(); };
  });
}

/** The Outfit Shop: new clothes for coins earned in the games. */
function outfitShop() {
  swap(() => dressingRoom(root, { mode: 'shop', onDone: () => home('outfits') }));
}

function rest() {
  restCard(top(), () => {}, () => {});
}

// ---------------------------------------------------------------- start
if (params.has('test') && params.has('art')) void import('./app/artPage').then((m) => m.artPage(root));
else if (fromChild) {
  const p = playerFor(fromChild);
  if (p) {
    choosePlayer(p.id);
    if (arrivedByTrain) {
      startTicket(fromChild.key);
      const back = p.lastPlace;
      if (back) { p.lastPlace = undefined; commit(); }
      home('station', back);
      setTimeout(() => toast(top(), `Welcome to Brick Town, ${fromChild.displayName}!`, 'star', 2600), 400);
    } else home();
  } else players();
} else players();

// Stop iOS pinch/double-tap zoom on the game screens.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
