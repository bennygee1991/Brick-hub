/**
 * Clickety Junction in Brick Town. The Engine Shed hub (ui/hub.ts) has a door
 * for each place: Drive, the Train Yard, and Paint and Fix. Progress lives in
 * profile.games.clickety; Coppers earned pay into town coins.
 */
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import type { GameContext, GameModule } from '../../core/game';
import { giveDriverCap } from '../../core/look';
import { PAL } from '../../core/palette';
import { addCoins } from '../../core/rewards';
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import { sceneTimers, type SceneTimers } from '../../core/timers';
import { hush } from '../../homework/speech';
import { loadProgress, memoryStore, type CjProgress, type Store } from './core/progress';
import { visitResult } from './core/results';
import { PROFILES } from './data/schema';
import { makeBank, type Bank } from './economy/bank';
import { startDriving } from './play';
import { loadValleyArt } from './scenes/sceneryArt';
import { loadTrainArt } from './scenes/trainArt';
import { openHub, type DoorId } from './ui/hub';
import type { Place } from './ui/kit';
import { openShed } from './ui/shed';
import { openYard } from './ui/yard';

type Game = ReturnType<typeof startDriving>;

const PAUSE = `<svg viewBox="0 0 120 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><rect x="37" y="18" width="18" height="64" rx="6" fill="${PAL.white}"/><rect x="65" y="18" width="18" height="64" rx="6" fill="${PAL.white}"/></svg>`;

const CSS = `
.cj-back{position:fixed;right:max(18px,env(safe-area-inset-right));top:calc(max(14px,env(safe-area-inset-top)) + 112px);z-index:50;width:72px;height:72px;border:0;border-radius:50%;background:${PAL.red};box-shadow:0 5px 0 ${PAL.brick_dark};cursor:pointer;padding:12px}
@media (max-height:520px){.cj-back{width:64px;height:64px;padding:10px;top:calc(max(8px,env(safe-area-inset-top)) + 82px);right:max(10px,env(safe-area-inset-right))}}
.cj-back svg{width:100%;height:100%}
`;

/** Saves into profile.games.clickety (nothing leaves the home server). */
function profileStore(p: Profile, viewOnly: boolean): Store {
  if (viewOnly) return memoryStore((p.games.clickety as CjProgress | undefined) ?? undefined);
  return { load: () => p.games.clickety ?? null, save: (v) => { p.games.clickety = JSON.parse(JSON.stringify(v)); commit(); } };
}

let root: HTMLElement | null = null;
let style: HTMLStyleElement | null = null;
let game: Game | null = null;
let backBtn: HTMLButtonElement | null = null;
let keyHandler: ((e: KeyboardEvent) => void) | null = null;
let place: Place | null = null;
let timers: SceneTimers | null = null;
/** Pays what a drive has earned and not yet been paid for, however the child leaves. Null when nothing is owed. */
let payUp: (() => void) | null = null;

function stopDriving() {
  place?.close(); place = null;
  document.body.classList.remove('cj-driving');
  game?.dispose(); game = null;
  backBtn?.remove(); backBtn = null;
}

const mod: GameModule = {
  start(container, profile, ctx: GameContext) {
    const child: 'ezra' | 'ebony' = profile.child === 'ebony' ? 'ebony' : 'ezra';
    const store = profileStore(profile, !!ctx.viewOnly);
    style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    root = document.createElement('div');
    root.style.cssText = 'position:absolute;inset:0;overflow:hidden';
    container.appendChild(root);

    const prof = child === 'ezra' ? PROFILES.junior : PROFILES.driver;
    const read = () => loadProgress(store, prof);
    const coppers = () => read().coppers;
    // Looking round someone else's railway: things change on the screen, and nothing is sent or kept
    const bank: Bank = makeBank(ctx.viewOnly ? null : profile.id);
    timers = ctx.timers ?? sceneTimers();
    const reduced = isCalm() || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hello = true;

    const showHub = (at?: DoorId) => {
      stopDriving();
      if (!root) return;
      root.innerHTML = '';
      ctx.setMenuExtras(null);
      const progress = read();
      bank.attach(progress, () => store.save(progress));
      place = openHub(root, {
        child, progress, animal: profile.animal, colour: profile.colour, timers: timers!, reduced, hello, at,
        onPause: () => { hush(); ctx.menu(); },
        onDoor: (id) => (id === 'drive' ? drive() : visit(id)),
        onCap: (stage) => { store.save(progress); if (!ctx.viewOnly) giveDriverCap(profile, stage); },
      });
      hello = false;
      test({ progress, where: 'hub' });
    };
    const test = (x: unknown) => { if (location.search.includes('test')) (window as unknown as { __cjShop: unknown }).__cjShop = x; };

    const visit = (where: 'yard' | 'shed') => {
      if (!root) return;
      stopDriving();
      root.innerHTML = '';
      const progress = read();
      const opts = {
        child, name: profile.name, progress, bank, save: () => store.save(progress), timers: timers!, reduced,
        onBack: () => { place = null; showHub(where); }, onPause: () => { hush(); ctx.menu(); },
      };
      ctx.setMenuExtras([{ label: 'The Engine Shed', icon: 'back', colour: 'blue', onClick: () => showHub(where) }]);
      place = where === 'yard' ? openYard(root, { ...opts, onGo: () => { place = null; drive(); } }) : openShed(root, opts);
      test({ progress, where });
    };

    const drive = () => {
      if (!root) return;
      stopDriving();
      root.innerHTML = '';
      // Every Copper a job pays is a town coin too. `paid` is how many of this drive's have been paid.
      const before = coppers();
      let paid = 0;
      const owed = () => (ctx.viewOnly ? 0 : Math.max(0, coppers() - before - paid));
      payUp = () => {
        const n = owed();
        paid += n;
        if (n) addCoins(ctx.doubleCoins?.() ? n * 2 : n, profile);
      };
      const box = document.createElement('div');
      root.append(box);
      game = startDriving(box, { child, store, bank, seed: (Date.now() % 997) + 1, timers: sceneTimers() });
      if (location.search.includes('test')) (window as unknown as { __clickety: Game }).__clickety = game;
      document.body.classList.add('cj-driving');
      backBtn = document.createElement('button');
      backBtn.className = 'cj-back'; backBtn.setAttribute('aria-label', 'Pause'); backBtn.innerHTML = PAUSE;
      backBtn.onclick = () => { sfx('tap'); ctx.menu(); };
      ctx.setMenuExtras([{ label: 'The Engine Shed', icon: 'back', colour: 'blue', onClick: () => leave() }]);
      document.body.append(backBtn);
      const leave = () => {
        sfx('tap');
        const earned = owed();
        paid += earned;
        payUp = null;
        const seen = { ...game!.visit };
        stopDriving();
        if (earned > 0) {
          ctx.finish(visitResult(seen, earned), { continueLabel: 'Engine Shed', onContinue: () => showHub(), onAgain: drive });
        } else showHub();
      };
    };

    keyHandler = (e) => { if ((e.key === 'Escape' || e.code === 'KeyP') && !document.querySelector('.pause-sheet, .panel, .results')) { e.preventDefault(); ctx.menu(); } };
    window.addEventListener('keydown', keyHandler);
    // The Engine Shed first, then the valley while the child is choosing
    void loadTrainArt().then(loadValleyArt);
    showHub();
  },
  stop() {
    hush();
    payUp?.(); payUp = null;
    stopDriving();
    timers?.clear(); timers = null;
    if (keyHandler) window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
    root?.remove(); root = null;
    style?.remove(); style = null;
  },
};

export default mod;
