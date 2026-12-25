/**
 * Bolt's Big Rescue: opens Workshop Island (hub.ts) or a level, and saves what happens there.
 */
import { sfx } from '../../core/audio';
import { setMusic } from '../../core/music';
import type { GameContext, GameModule } from '../../core/game';
import { tapJumpOf } from '../../core/difficulty';
import { setGamePaused } from '../../core/engine';
import { loadRapier, type Rapier } from '../../core/physics';
import { addScore } from '../../core/rewards';
import { commit, getSave } from '../../core/state';
import { fmtClock, runTimer, type RunTimer } from '../../core/timing';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { h } from '../../ui/dom';
import { ACTION_ICONS, touchControls, type TouchPad } from '../../ui/touchControls';
import { AGAIN, bonkTip, hubHud, hubWorld } from './hub';
import { createHud, LIFT_ICON, type Hud } from './hud';
import { loadArt } from './art';
import { bossOf } from './bosses';
import { isBonus, levelById, themeOf, worldOf, type LevelDef } from './levels';
import { openBook } from './botbook';
import { gadgetsOn } from './gadgets';
import { badgeRow } from './badgeRow';
import { JOBS } from './jobs';
import { badgesFor, ghostFor, levelProgress, progress, winBadges } from './progress';
import { createWorld, type World } from './world';

let R: Rapier | null = null;
let world: World | null = null;
let hud: Hud | null = null;
let offTouch: TouchPad | null = null;
let timer: RunTimer | null = null;
let root: HTMLElement | null = null;
let player: Profile | null = null;
let ctx: GameContext | null = null;

let shutBook: (() => void) | null = null;

/** Pip's Bubble Lift: a big bubble by the Jump button. */
let liftBtn: HTMLElement | null = null;
const liftButton = (go: () => void) => {
  const b = h('button', { type: 'button', class: 'bt-lift', 'aria-label': 'Pip\'s Bubble Lift' }, h('span', { html: LIFT_ICON }), h('b', {}, 'Lift'));
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); go(); });
  b.addEventListener('click', () => go());
  return b;
};

function clear() {
  liftBtn?.remove(); liftBtn = null;
  shutBook?.();
  world?.dispose(); world = null;
  hud?.dispose(); hud = null;
  offTouch?.(); offTouch = null;
  timer?.dispose(); timer = null;
}

const fmtTime = fmtClock;

function controls() {
  offTouch = touchControls(root!, [{ button: 'b', label: 'Spin', colour: 'orange', small: true, size: 76 }, { button: 'a', label: 'Jump', colour: 'green', size: 96 }],
    { tapHalf: tapJumpOf(player!) ? 'a' : undefined });
}
/** The orange button is a spin on the ground and a Bonk in the air, and shows which. */
const onAction = (bonk: boolean, now: boolean) => offTouch?.setButton('b', { icon: bonk ? ACTION_ICONS.bonk : ACTION_ICONS.spin, label: bonk ? 'Bonk' : 'Spin', glow: now });

/** The Bot Book, from the pause card. The game stays paused behind it. */
const bookExtra = (p: Profile) => ({ label: 'Bot Book', icon: 'book' as const, colour: 'pink' as const, onClick: () => { setGamePaused(true); shutBook = openBook(root!, p, () => { shutBook = null; setGamePaused(false); }); } });

// ---------------------------------------------------------------- hub

function openHub() {
  if (!root || !R || !player || !ctx) return;
  clear();
  const p = player;
  setMusic('bolt_hub');
  hud = hubHud(root, p, () => ctx!.menu());
  ctx.setMenuExtras([bookExtra(p)]);
  world = hubWorld({ root, R, ctx, p, say: (t, ms, pr, who) => hud?.say(t, ms, pr, who), onAction, openLevel, onCoins: () => hud?.setBolts(p.coins) });
  controls();
  if (location.search.includes('test')) {
    (window as any).__boltHub = { open: (id: string) => {
      if (id === 'lab' && location.search.includes('boltlab')) void import('./levels/lab').then((m) => openLevel('lab', m.LAB)); else openLevel(id);
    }, done: (ids: string[]) => { for (const id of ids) levelProgress(p, id).done = true; commit(); openHub(); } };
  }
}

// ---------------------------------------------------------------- level

/** `made` is a level that isn't in any world (the test Lab). */
function openLevel(id: string, made?: LevelDef) {
  if (!root || !R || !player || !ctx) return;
  clear();
  const p = player;
  const lv = made ?? levelById(id) as LevelDef;
  const lp = levelProgress(p, id);
  hud = createHud(root, { mode: 'level', outOf: lv.boss ? undefined : lv.bolts.length, bots: lv.tinkerbots.map((b) => ({ id: b.id, colour: b.colour })), gear: !!lv.gear, hearts: true, onHome: () => ctx!.menu(), homeLabel: 'Back to the workshop' });
  ctx.setMenuExtras([
    { label: 'Start again', icon: 'again', colour: 'orange', onClick: () => openLevel(id) },
    { label: 'Workshop', icon: 'back', colour: 'blue', onClick: () => openHub() },
    bookExtra(p),
  ]);
  hud.setRescued([]);
  hud.setHome(lp.rescued);
  hud.setGear(false);
  setMusic(lv.boss ? 'bolt_boss' : themeOf(lv).music);
  sfx('whoosh'); sfx('bleep');
  const bonked = new Set<string>();
  let hush = 0;
  const ghost = ghostFor(p, getSave().players, id);
  timer?.dispose();
  timer = runTimer(root, 'bolt', `${id}-time`, p);
  world = createWorld({
    container: root, def: lv, R, assist: ctx.assist, tune: ctx.tune,
    ghost: ghost ?? undefined, ghostPaint: ghost?.paint,
    look: { ...progress(p).looks }, gadgets: gadgetsOn(p),
    greet: { text: ghost?.who ? `${lv.intro} Race ${ghost.who}'s ghost!` : lv.intro, ms: 3200, delay: 0.6 },
    onTime: (t) => timer?.set(t),
    alreadyRescued: lp.rescued, gearAlready: lp.gear,
    say: (t, ms, p) => hud?.say(t, ms, p),
    onBolt: (n, placed) => hud?.setBolts(n, placed),
    onButton: (b) => bonked.add(b),
    onSilly: () => { if (!lp.silly) { lp.silly = true; commit(); } },
    onLift: (go) => { liftBtn?.remove(); liftBtn = null; if (go) root!.append((liftBtn = liftButton(go))); },
    // A hint by a button that wants a Bonk, until it's had one
    onPad: (s) => { const [what, b] = s.split(':'); if (what === 'bonk' && !bonked.has(b) && performance.now() > hush) { hud?.say(`A Bonk button! ${bonkTip()}`, 2600); hush = performance.now() + AGAIN; } },
    onHearts: (n, m) => hud?.setHearts(n, m, ctx!.assist),
    onPause: () => ctx?.menu(),
    onAction,
    onRescue: (bid, first, run) => {
      hud?.setRescued(run);
      if (first) {
        lp.rescued.push(bid);
        commit();
        town.report({ game: 'bolt', event: 'tinkerbot_rescued', data: { id: bid, level: id } }, p);
      }
    },
    onGear: (first) => {
      hud?.setGear(true);
      if (first) { lp.gear = true; commit(); town.report({ game: 'bolt', event: 'golden_gear', data: { level: id } }, p); }
    },
    onComplete: (s) => {
      const firstClear = !lp.done;
      lp.done = true;
      const bonus = isBonus(lv);
      const stars = lv.boss ? (ctx!.assist ? 3 : Math.max(1, 3 - s.heartsLost)) : bonus ? 2 + s.rescued.length : s.rescued.length;
      lp.bestStars = Math.max(lp.bestStars, stars);
      const t = Math.round(s.time * 10) / 10;
      timer?.stop(t);
      // Keep the run as this player's ghost when it's their fastest
      if (s.ghost && (!lp.ghost || t < lp.ghost.t)) lp.ghost = { t, d: s.ghost.d };
      lp.bestBolts = Math.max(lp.bestBolts ?? 0, s.placed);
      lp.bestTime = lp.bestTime === null ? t : Math.min(lp.bestTime, t);
      commit();
      town.report({ game: 'bolt', event: 'level_finished', data: { level: id, stars, time: t } }, p);
      if (lv.boss && firstClear) {
        const n = Number(worldOf(id)?.id.slice(1) ?? 1);
        town.report({ game: 'bolt', event: 'boss_beaten', data: { world: n } }, p);
        town.report({ game: 'bolt', event: 'world_finished', data: { world: n } }, p);
      }
      const won = badgesFor(lv, s, ctx!.assist), fresh = winBadges(p, id, won);
      for (const b of fresh) town.report({ game: 'bolt', event: 'badge_won', data: { level: id, badge: b } }, p);
      if (!lv.boss && !bonus) addScore({ game: 'bolt', board: `${id}-stars`, value: stars, assist: ctx!.assist }, p);
      const extra = lv.boss ? 25 : stars * 5;
      ctx!.finish({
        stars,
        coins: s.bolts + extra,
        extra: lv.boss ? undefined : badgeRow(lv, won, fresh, levelProgress(p, id).badges ?? {}, ctx!.assist),
        headline: bonus ? (stars === 3 ? `${JOBS[lv.tinkerbots[0].id].name.split(' ')[0]} is home!` : 'Boing! Brilliant!') : lv.boss ? bossOf(lv)!.won : stars === 3 ? 'All Tinkerbots home!' : stars > 0 ? 'Brilliant!' : 'You made it!',
        score: bonus ? undefined : { board: `${id}-time`, value: t, lowerIsBetter: true, label: `Time ${fmtTime(t)}${!lv.boss && stars < 3 ? ` · ${3 - stars} Tinkerbot${3 - stars === 1 ? '' : 's'} still stuck` : ''}` },
      }, { continueLabel: 'Workshop', onContinue: () => openHub(), onAgain: () => openLevel(id) });
    },
  });
  controls();
}

// ---------------------------------------------------------------- module

const game: GameModule = {
  async start(container, profile, c) {
    root = container; player = profile; ctx = c;
    const loading = h('div', { class: 'pill', style: 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:28px;padding:14px 28px' }, 'Beep-bop, let\'s go!');
    container.style.background = '#7DD3FC';
    container.append(loading);
    [R] = await Promise.all([loadRapier(), loadArt()]);
    loading.remove();
    if (root !== container) return; // stopped while loading
    openHub();
  },
  stop() {
    clear();
    root = null; player = null; ctx = null;
  },
};

export default game;
