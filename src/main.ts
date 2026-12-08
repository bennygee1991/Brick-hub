import './ui/styles.css';
import { initAudio } from './core/audio';
import { input } from './core/input';
import { rotatePrompt } from './ui/rotate';
import { runGame } from './core/runner';
import { activePlayer, initState } from './core/state';
import { grownupsLock } from './app/grownups';
import { makePlayer, whoIsPlaying } from './app/profiles';
import { townSquare } from './app/square';
import { restCard, shopPanel, soonCard, townHallPanel, weeklyWinners } from './app/panels';
import { secondsLeft } from './core/timelimit';
import { requirePlayer } from './core/state';
import { village } from './hub/village';
import type { GameId } from './core/types';

const root = document.getElementById('app')!;
initState();
initAudio();
input.attach();
rotatePrompt(document.body);

let dispose: (() => void) | null = null;
const swap = (fn: () => (() => void) | void) => { dispose?.(); dispose = null; dispose = fn() ?? null; };

function players() {
  swap(() => whoIsPlaying(root, home, () => grownupsLock(root, players, editPlayer)));
}

function editPlayer(p: Parameters<typeof makePlayer>[1]) {
  swap(() => makePlayer(root, p, players, players));
}

/** The old M0 test square (with Coin Garden) is only reachable with ?test&square. */
const useSquare = /[?&]square\b/.test(location.search) && location.search.includes('test');

function home(returnFrom?: string) {
  if (!activePlayer()) return players();
  if (useSquare) {
    return swap(() => townSquare(root, {
      onPlay: (id) => { dispose = null; void runGame(id, { root, onExit: () => home() }); },
      onPlayer: () => { dispose = null; players(); },
      onGrownups: () => grownupsLock(root, () => {}, (p) => editPlayer(p)),
    }));
  }
  swap(() => village(root, {
    returnFrom,
    onEnterGame: (id: GameId, building: string) => {
      dispose = null;
      void runGame(id, { root, onExit: () => home(building), onTimeUp: () => { home(building); rest(); } });
    },
    onPlayer: () => { dispose = null; players(); },
    onGrownups: () => grownupsLock(root, () => {}, (p) => editPlayer(p)),
    onShop: (done) => shopPanel(root.firstElementChild as HTMLElement ?? root, done),
    onTownHall: () => townHallPanel(root.firstElementChild as HTMLElement ?? root),
    onSoon: (b) => soonCard(root.firstElementChild as HTMLElement ?? root, b),
    canPlay: () => secondsLeft(requirePlayer()) > 0,
    onTimeUp: rest,
  }));
  weeklyWinners(root.firstElementChild as HTMLElement ?? root);
}

function rest() {
  restCard(root.firstElementChild as HTMLElement ?? root, () => {}, () => {});
}

players();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}

// Stop iOS pinch/double-tap zoom on the game screens.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
