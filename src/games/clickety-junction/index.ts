/**
 * Clickety Junction in Brick Town: the Engine Shed. A little hub of picture
 * buttons. Drive works today; the Train Yard, the Engine Shed workshop and
 * the new lines show a friendly "under construction" card until they are built.
 * Progress lives in profile.games.clickety; coppers earned pay into town coins.
 */
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import { sfx } from '../../core/audio';
import type { GameContext, GameModule } from '../../core/game';
import { addCoins } from '../../core/rewards';
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import { sceneTimers } from '../../core/timers';
import { loadTrainArt } from './scenes/trainArt';
import { hush, speak } from '../../homework/speech';
import { loadProgress, memoryStore, type CjProgress, type Store } from './core/progress';
import { PROFILES } from './data/schema';
import { startDriving } from './play';
import { openShed, openYard } from './ui/yard';
import { looksOf } from './core/yard';

type Game = ReturnType<typeof startDriving>;

const svg = (b: string) => `<svg viewBox="0 0 120 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

const RAILS = `<rect x="4" y="86" width="112" height="5" rx="2" fill="#A86B3C"/><rect x="4" y="92" width="112" height="3" fill="#B9AE9A"/>`;
const ENGINE = svg(`${RAILS}<rect x="22" y="44" width="56" height="34" rx="6" fill="#E5484D"/><rect x="62" y="26" width="30" height="52" rx="5" fill="#B5523B"/><rect x="68" y="32" width="18" height="16" rx="3" fill="#BFE6FF"/><rect x="28" y="30" width="10" height="16" rx="2" fill="#2F3B52"/><rect x="24" y="26" width="18" height="6" rx="3" fill="#2F3B52"/><circle cx="36" cy="80" r="9" fill="#2F3B52"/><circle cx="62" cy="80" r="9" fill="#2F3B52"/><circle cx="84" cy="80" r="7" fill="#2F3B52"/><circle cx="36" cy="80" r="3" fill="#FFD84D"/><circle cx="62" cy="80" r="3" fill="#FFD84D"/><circle cx="84" cy="80" r="3" fill="#FFD84D"/><circle cx="20" cy="18" r="7" fill="#fff" opacity=".9"/><circle cx="10" cy="10" r="5" fill="#fff" opacity=".7"/>`);
const YARD = svg(`${RAILS}<rect x="86" y="10" width="8" height="76" fill="#F5A524"/><rect x="40" y="10" width="62" height="7" fill="#F5A524"/><path d="M48 17v22" stroke="#2F3B52" stroke-width="2.5"/><rect x="40" y="39" width="16" height="12" rx="2" fill="#D9A066"/><rect x="10" y="60" width="44" height="20" rx="3" fill="#5DB143"/><rect x="58" y="60" width="44" height="20" rx="3" fill="#3BA7E8"/><circle cx="20" cy="82" r="5" fill="#2F3B52"/><circle cx="44" cy="82" r="5" fill="#2F3B52"/><circle cx="68" cy="82" r="5" fill="#2F3B52"/><circle cx="92" cy="82" r="5" fill="#2F3B52"/>`);
const SHED = svg(`${RAILS}<path d="M10 40L60 12l50 28v46H10z" fill="#B5523B"/><path d="M4 42L60 10l56 32" fill="none" stroke="#B5523B" stroke-width="7" stroke-linejoin="round"/><path d="M30 86V52a30 22 0 0160 0v34z" fill="#2F3B52"/><rect x="44" y="62" width="32" height="20" rx="4" fill="#3BA7E8"/><rect x="62" y="52" width="12" height="12" rx="2" fill="#3BA7E8"/><circle cx="52" cy="84" r="4" fill="#23324A"/><circle cx="68" cy="84" r="4" fill="#23324A"/>`);
const MAP = svg(`<rect x="8" y="10" width="104" height="80" rx="8" fill="#86CC63"/><path d="M8 66c20-10 34 6 54-4s28-16 50-6v26a8 8 0 01-8 8H16a8 8 0 01-8-8z" fill="#7DD3FC"/><path d="M20 28c22 0 22 40 44 40s22-40 40-40" fill="none" stroke="#A86B3C" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 9"/><path d="M20 28c22 0 22 40 44 40s22-40 40-40" fill="none" stroke="#2F3B52" stroke-width="2"/><circle cx="20" cy="28" r="7" fill="#E5484D"/><circle cx="64" cy="68" r="7" fill="#F5A524"/><circle cx="104" cy="28" r="7" fill="#8B5CF6"/><path d="M84 14l10 12h-20z" fill="#94A3B8"/>`);
const PAUSE_OF = (c: string) => svg(`<rect x="37" y="18" width="18" height="64" rx="6" fill="${c}"/><rect x="65" y="18" width="18" height="64" rx="6" fill="${c}"/>`);
const PAUSE = PAUSE_OF('#2F3B52');
/** Yellow and black works tape with a little cone: "being built". */
const WORKS = `<svg viewBox="0 0 120 34" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="cjstripe" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" fill="#23324A"/><rect x="8" width="8" height="16" fill="#FFD84D"/></pattern></defs><rect x="2" y="8" width="96" height="18" rx="4" fill="url(#cjstripe)" stroke="#23324A" stroke-width="2"/><path d="M110 4l9 26h-18z" fill="#F5A524"/><rect x="104" y="14" width="12" height="4" fill="#fff"/><rect x="99" y="28" width="22" height="5" rx="2" fill="#F5A524"/></svg>`;

const CSS = `
.cj-hub{position:absolute;inset:0;font-family:Fredoka,system-ui,sans-serif;background:linear-gradient(#BFE6FF,#FFFFFF 55%,#86CC63 55%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;user-select:none;-webkit-user-select:none}
.cj-hub h1{margin:0;font-size:clamp(28px,5vw,52px);color:#23324A;font-weight:700}
.cj-tiles{display:grid;grid-template-columns:repeat(2,minmax(140px,260px));gap:clamp(12px,2.4vw,28px)}
.cj-tile{position:relative;border:0;border-radius:28px;background:#fff;box-shadow:0 6px 0 #23324A33;padding:12px 12px 16px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;font:inherit;font-size:clamp(18px,2.6vw,26px);font-weight:700;color:#23324A;min-height:64px}
.cj-tile svg{width:100%;max-height:22vh}
.cj-tile:focus-visible{outline:6px solid #3BA7E8;outline-offset:4px}
.cj-tile:active{transform:translateY(4px);box-shadow:0 2px 0 #23324A33}
.cj-tile.go{background:#FFF1A8;box-shadow:0 6px 0 #E5484D88}
.cj-tile.soon{background:#FFF8EC}
.cj-tile.soon>svg:first-child{opacity:.55;filter:saturate(.6)}
.cj-works{position:absolute;left:8%;right:8%;top:38%;pointer-events:none}
.cj-works svg{width:100%}
.cj-home{position:absolute;left:18px;top:18px;width:76px;height:76px;border:0;border-radius:50%;background:#fff;box-shadow:0 4px 0 #23324A33;cursor:pointer;padding:8px}
.cj-home svg{width:100%;height:100%}
.cj-soon{position:absolute;inset:0;background:#23324A88;display:flex;align-items:center;justify-content:center}
.cj-soon>div{background:#fff;border-radius:32px;padding:24px 28px;max-width:min(520px,88vw);display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;color:#23324A;font-size:clamp(20px,3vw,28px);font-weight:600}
.cj-soon .pic{width:min(260px,60vw)}
.cj-soon .ok{min-width:120px;min-height:72px;border:0;border-radius:36px;background:#7BC74D;color:#fff;font:inherit;font-size:28px;font-weight:700;cursor:pointer;box-shadow:0 5px 0 #4E9A2E}
.cj-back{position:fixed;right:max(18px,env(safe-area-inset-right));top:calc(max(14px,env(safe-area-inset-top)) + 112px);z-index:50;width:72px;height:72px;border:0;border-radius:50%;background:#E5484D;box-shadow:0 5px 0 #A8323A;cursor:pointer;padding:12px}
@media (max-height:520px){.cj-back{width:64px;height:64px;padding:10px;top:calc(max(8px,env(safe-area-inset-top)) + 82px);right:max(10px,env(safe-area-inset-right))}.cj-home{width:64px;height:64px;left:12px;top:max(8px,env(safe-area-inset-top))}}
.cj-back svg{width:100%;height:100%}
`;

interface Area { id: string; name: string; pic: string; ready: boolean; say: string }
const AREAS: Area[] = [
  { id: 'drive', name: 'Drive', pic: ENGINE, ready: true, say: "Let's drive the train!" },
  { id: 'yard', name: 'Train Yard', pic: YARD, ready: true, say: 'The Train Yard! Buy engines, coaches and wagons.' },
  { id: 'shed', name: 'Engine Shed', pic: SHED, ready: true, say: 'The Engine Shed! Choose your engine and paint it.' },
  { id: 'lines', name: 'New Lines', pic: MAP, ready: false, say: 'New railway lines are being built. Soon the train can go to new places!' },
];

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
let shop: { close(): void } | null = null;
/** Pays what a drive has earned and not yet been paid for, however the child leaves. Null when nothing is owed. */
let payUp: (() => void) | null = null;

function stopDriving() {
  shop?.close(); shop = null;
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

    const coppers = () => loadProgress(store, child === 'ezra' ? PROFILES.junior : PROFILES.driver).coppers;
    const engineColour = () => { const p = loadProgress(store, child === 'ezra' ? PROFILES.junior : PROFILES.driver); return looksOf(p, p.engine).colour; };

    const showHub = () => {
      stopDriving();
      if (!root) return;
      root.innerHTML = '';
      const hub = document.createElement('div'); hub.className = 'cj-hub';
      const home = document.createElement('button'); home.className = 'cj-home'; home.setAttribute('aria-label', 'Pause'); home.innerHTML = PAUSE;
      home.onclick = () => { sfx('tap'); hush(); ctx.menu(); };
      ctx.setMenuExtras(null);
      const title = document.createElement('h1'); title.textContent = 'Clickety Junction';
      const tiles = document.createElement('div'); tiles.className = 'cj-tiles';
      for (const a of AREAS) {
        const b = document.createElement('button');
        b.className = `cj-tile ${a.ready ? 'go' : 'soon'}`;
        b.setAttribute('aria-label', a.ready ? a.name : `${a.name}, being built`);
        // The shed's doorway shows the engine the child drives, in its paint
        const pic = a.id === 'shed' ? a.pic.replace(/#3BA7E8/g, engineColour()) : a.pic;
        b.innerHTML = `${pic}<span>${a.name}</span>${a.ready ? '' : `<div class="cj-works">${WORKS}</div>`}`;
        b.onclick = () => (!a.ready ? soon(a) : a.id === 'drive' ? drive() : visit(a.id as 'yard' | 'shed'));
        tiles.append(b);
      }
      hub.append(home, title, tiles);
      root.append(hub);
      (tiles.firstElementChild as HTMLElement).focus();
      speak('Clickety Junction! Pick the train to drive.');
    };

    const soon = (a: Area) => {
      sfx('pop');
      const card = document.createElement('div'); card.className = 'cj-soon';
      card.innerHTML = `<div><div class="pic">${a.pic}</div><div class="pic">${WORKS}</div><div>${a.name}: being built!</div></div>`;
      const ok = document.createElement('button'); ok.className = 'ok'; ok.textContent = 'OK';
      const close = () => { hush(); card.remove(); };
      ok.onclick = () => { sfx('tap'); close(); };
      card.onclick = (e) => { if (e.target === card) close(); };
      card.firstElementChild!.append(ok);
      root!.append(card);
      ok.focus();
      speak(a.say);
    };

    /** The Train Yard shop or the Engine Shed. In a visit to someone else's game, nothing is saved. */
    const visit = (where: 'yard' | 'shed') => {
      if (!root) return;
      sfx('go'); hush();
      root.innerHTML = '';
      const prof = child === 'ezra' ? PROFILES.junior : PROFILES.driver;
      const progress = loadProgress(store, prof);
      const opts = { progress, save: () => store.save(progress), numbers: child === 'ebony', onBack: () => { shop = null; showHub(); } };
      shop = where === 'yard' ? openYard(root, opts) : openShed(root, opts);
      if (location.search.includes('test')) (window as unknown as { __cjShop: unknown }).__cjShop = { progress, where };
    };

    const drive = () => {
      if (!root) return;
      sfx('go'); hush();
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
      game = startDriving(box, { child, store, seed: (Date.now() % 997) + 1, timers: sceneTimers() });
      if (location.search.includes('test')) (window as unknown as { __clickety: Game }).__clickety = game;
      document.body.classList.add('cj-driving');
      backBtn = document.createElement('button');
      backBtn.className = 'cj-back'; backBtn.setAttribute('aria-label', 'Pause'); backBtn.innerHTML = PAUSE_OF('#fff');
      backBtn.onclick = () => { sfx('tap'); ctx.menu(); };
      ctx.setMenuExtras([{ label: 'The junction', icon: 'back', colour: 'blue', onClick: () => leave() }]);
      document.body.append(backBtn);
      const leave = () => {
        sfx('tap');
        const earned = owed();
        paid += earned;
        payUp = null;
        stopDriving();
        if (earned > 0) {
          ctx.finish({ coins: earned, headline: 'Great driving!' }, { continueLabel: 'More trains', onContinue: showHub, onAgain: drive });
        } else showHub();
      };
    };

    keyHandler = (e) => { if ((e.key === 'Escape' || e.code === 'KeyP') && !document.querySelector('.pause-sheet, .panel, .results')) { e.preventDefault(); ctx.menu(); } };
    window.addEventListener('keydown', keyHandler);
    void loadTrainArt();
    showHub();
  },
  stop() {
    hush();
    payUp?.(); payUp = null;
    stopDriving();
    if (keyHandler) window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
    root?.remove(); root = null;
    style?.remove(); style = null;
  },
};

export default mod;
