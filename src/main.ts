import './ui/styles.css';
import { initAudio } from './core/audio';
import { input } from './core/input';
import { runGame } from './core/runner';
import { activePlayer, initState } from './core/state';
import { grownupsLock } from './app/grownups';
import { makePlayer, whoIsPlaying } from './app/profiles';
import { townSquare } from './app/square';

const root = document.getElementById('app')!;
initState();
initAudio();
input.attach();

let dispose: (() => void) | null = null;
const swap = (fn: () => (() => void) | void) => { dispose?.(); dispose = null; dispose = fn() ?? null; };

function players() {
  swap(() => whoIsPlaying(root, home, () => grownupsLock(root, players, editPlayer)));
}

function editPlayer(p: Parameters<typeof makePlayer>[1]) {
  swap(() => makePlayer(root, p, players, players));
}

function home() {
  if (!activePlayer()) return players();
  swap(() => townSquare(root, {
    onPlay: () => { dispose = null; void runGame('demo', { root, onExit: home }); },
    onPlayer: () => { dispose = null; players(); },
    onGrownups: () => grownupsLock(root, () => {}, (p) => editPlayer(p)),
  }));
}

players();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}

// Stop iOS pinch/double-tap zoom on the game screens.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
