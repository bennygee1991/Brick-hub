/**
 * Driving the railway: the child's own train, the cab buttons and Toot over
 * the 3D diorama, and one goods train run by a bot on the other lines.
 * Jobs carry passengers or loads, pay Coppers and build the village goals.
 */
import { sfx } from '../../core/audio';
import { speak } from '../../homework/speech';
import { BotDriver } from './bot/driver';
import { Cab, type Control, type Cue, type Stage } from './core/cab';
import { JobRunner, type Job, type JobResult } from './core/jobs';
import { capacity, fare, frames, goals, nextJob, settle, wagonsFor } from './core/economy';
import { reachability } from './core/reach';
import { loadProgress, localStore, recordJob, type Store } from './core/progress';
import { Sim, type TrainSetup } from './core/sim';
import { TOOT, TOOT_FADES, TOOT_RETURNS, announce, arrived } from './core/words';
import { MEADOWMERE, PROFILES, type Profile } from './data/schema';
import { mountRailway3D } from './scenes/railway3d';
import { mountHud, stopImage } from './ui/hud';
import { COIN, TIN, framesSvg, goalBar } from './ui/jobs';

export interface PlayOptions {
  child: 'ezra' | 'ebony';
  seed?: number;
  store?: Store;
  /** Force a control stage (the grown-ups' screens will set this in C6). */
  stage?: Stage;
}

const HINT_CUE: Record<Control, Cue | 'lever'> = {
  go: 'press_go', stop: 'press_stop', back: 'overshot', brake: 'brake_now', lever: 'lever',
  doors: 'press_doors', horn: 'toot_horn', points: 'points_ahead',
};
/** The rules Toot always says, even when he has stepped back. */
const ALWAYS: Cue[] = ['slow_down', 'red_signal', 'wait_green', 'overshot'];

export function startDriving(root: HTMLElement, opts: PlayOptions) {
  const profile: Profile = opts.child === 'ezra' ? PROFILES.junior : PROFILES.driver;
  const store = opts.store ?? localStore(`clickety-test:${opts.child}`);
  const progress = loadProgress(store, profile);
  const seed = opts.seed ?? 1;
  const region = MEADOWMERE;
  const home = region.stops.home;
  const trains: TrainSetup[] = [
    { spec: 'tank', cars: ['coach', 'open', 'open'], at: { stop: home, platform: 1, dir: 1 }, priority: true },
    { spec: 'shunter', cars: ['open', 'open', 'guard'], at: { stop: 'village', platform: 1, dir: 1 } },
  ];
  const sim = new Sim(region, { seed, trains });
  const bot = new BotDriver(sim, 1, PROFILES.junior, seed * 31 + 1, { platforms: sim.world.platforms.filter((p) => p.stop !== home) });

  root.style.cssText = 'position:fixed;inset:0;overflow:hidden;font-family:Fredoka,system-ui,sans-serif;touch-action:none;background:#BFE6FF';
  const stopName = (id: string) => region.stops.stops.find((s) => s.id === id)!.name;
  let hud: ReturnType<typeof mountHud>;
  const say = (c: Cue) => {
    if (!hud) return;
    if (c === 'overshot' || c === 'star_stop' || c === 'in_zone') sfx(c === 'overshot' ? 'oops' : 'sparkle');
    if (hud.toot.mode === 'points' || ALWAYS.includes(c)) hud.toot.say(TOOT[c]);
  };
  const cab = new Cab(sim, 0, profile, (opts.stage ?? progress.stage) as Stage, say);
  sim.trains[0].autoSignal = cab.stage === 3;

  let paused = false;
  let acc = 0;
  const step = 1 / sim.physics.tickHz;
  let runner: JobRunner | null = null;
  const tick = () => {
    view.beforeStep();
    cab.update();
    runner?.update();
    bot.update();
    sim.step();
  };
  const view = mountRailway3D(root, sim, region, {
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    advance(dt) {
      if (!paused) {
        acc += Math.min(dt, 0.25);
        while (acc >= step) { tick(); acc -= step; }
      }
      hud?.update();
      return Math.min(1, acc / step);
    },
  });
  view.setNight(0);
  view.follow(0);
  view.setCamera('chase');

  hud = mountHud(root, cab, { units: profile.units, unit: sim.unit, tickHz: sim.physics.tickHz });
  hud.toot.setMode(progress.toot);
  hud.toot.onAsk = () => {
    const c = cab.hint ? HINT_CUE[cab.hint] : null;
    hud.toot.say(c === 'lever' ? 'Push the lever up to go!' : c ? TOOT[c] : 'You are doing great!');
  };
  hud.onCard = () => { const t = hud.el.querySelector<HTMLElement>('.cj-card')?.dataset.say; if (t) void speak(t); };

  // ---------------------------------------------------------------- jobs, pay and village goals
  const cars = sim.trains[0].cars;
  const cap = capacity(cars);
  const canGo = reachability(region, sim.trains[0].spec.id, cars.map((c) => c.id));
  let here = { stop: home, platform: 1 };
  for (const g of progress.built) view.diorama.showGoal(g);
  hud.setCoppers(progress.coppers);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const jobPicture = (job: Job) => job.kind === 'passengers'
    ? framesSvg(job.count ?? 0, 10, 'people', { rider: job.rider, cell: 27 })
    : framesSvg(job.count ?? 0, 5, job.cargo ?? 'crates', { cell: (job.count ?? 0) > 5 ? 21 : 27 });
  const jobWords = (job: Job) => {
    const a = stopName(job.stops[0].stop), b = stopName(job.stops[job.stops.length - 1].stop);
    if (job.kind === 'passengers') return `Ding-ding! ${plural(job.count ?? 0, job.rider ?? 'passenger')} at ${a}, going to ${b}, please!`;
    const w = wagonsFor(job.count ?? 0);
    return `Ding-ding! ${job.count} loads of ${job.cargo} from ${a} to ${b}, please! That's ${plural(w, 'wagon')}.`;
  };
  /** Wagons' loads in the 3D train, five to a wagon. */
  const showLoads = (job: Job, n: number) => { if (job.kind === 'freight') view.setLoads(0, [0, ...frames(n, 5)], job.cargo ?? 'crates'); };

  /** Count people or loads on (or off), one at a time, out loud. */
  const countAt = (job: Job, on: boolean) => {
    const n = job.count ?? 0;
    const step = reduced ? 0.45 : 0.65;
    runner?.hold(n * step + 1.6);
    let k = on ? 0 : n;
    const box = document.createElement('div');
    const draw = () => {
      box.innerHTML = `<div class="row"><div class="big">${k}</div>${job.kind === 'passengers'
        ? framesSvg(n, 10, 'people', { rider: job.rider, filled: k, seats: cap.seats, cell: 30 })
        : framesSvg(n, 5, job.cargo ?? 'crates', { filled: k, seats: Math.max(n, 5 * wagonsFor(n)), cell: 30 })}</div>`;
    };
    draw();
    hud.showLoad(box);
    const tickOnce = () => {
      if (on ? k >= n : k <= 0) {
        void speak(on ? `${n} on!` : 'All off!', { queue: true });
        setTimeout(() => hud.hideLoad(), 1200);
        return;
      }
      k += on ? 1 : -1;
      draw();
      showLoads(job, k);
      sfx('pop');
      void speak(String(on ? k : n - k), { queue: true, rate: 1.05 });
      setTimeout(tickOnce, step * 1000);
    };
    setTimeout(tickOnce, 500);
  };

  const startJob = () => {
    hud.hideDone();
    hud.toot.clear();
    const job = nextJob(region, progress, here, cap, progress.jobsDone, seed, canGo);
    const first = job.stops[0], last = job.stops[job.stops.length - 1];
    const money = fare(job);
    hud.setCard([stopImage(region, first.stop, first.platform), jobPicture(job), stopImage(region, last.stop, last.platform), '=', `<span class="pay">${COIN(40)}${money}</span>`], jobWords(job));
    void speak(jobWords(job));
    showLoads(job, 0);
    runner = new JobRunner(sim, cab, job, {
      onLeg: (s, leg) => {
        hud.setGoalPicture(stopImage(region, s.stop, s.platform));
        if (leg > 0 || s.stop !== here.stop) void speak(announce(here.platform, stopName(s.stop)), { queue: true });
      },
      onDoors: (s, leg) => {
        sfx('checkpoint');
        here = { stop: s.stop, platform: s.platform };
        const pickUp = leg === 0 && job.stops.length > 1;
        void speak(pickUp ? `${stopName(s.stop)}!` : arrived(stopName(s.stop)), { queue: true });
        countAt(job, pickUp);
      },
      onDone: (r) => finished(r),
    });
    if (hud.toot.mode === 'points') setTimeout(() => { if (cab.stopped && cab.mode === 'idle' && !cab.doorsOpen) hud.toot.say(cab.stage === 1 ? TOOT.press_go : 'Push the lever up to go!'); }, 4000);
  };

  const finished = (r: JobResult) => {
    const before = progress.coppers;
    const money = settle(progress, r);
    const change = recordJob(progress, { careful: r.careful, inZone: r.inZone, stars: r.stars });
    store.save(progress);
    if (change === 'faded') { hud.toot.setMode('on-request'); hud.toot.say(TOOT_FADES); }
    if (change === 'returned') { hud.toot.setMode('points'); hud.toot.say(TOOT_RETURNS); }
    sfx('cheer');
    const extra = document.createElement('div');
    extra.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:12px';
    extra.innerHTML = `<div class="cj-sum" role="img" aria-label="${money.fare} plus ${money.bonus} makes ${money.total} Coppers">${COIN(48)}<span>${money.fare}</span>${money.bonus ? `<span>+</span><span>${money.bonus}</span>` : ''}<span>=</span><span class="c">${money.total}</span></div>
      <div class="cj-tinrow">${TIN}<div class="drops"></div></div>`;
    if (r.job.goal) {
      const g = goals(progress).find((x) => x.id === r.job.goal)!;
      extra.appendChild(goalBar(g.id, g.got, g.need));
    }
    hud.showDone(r.stars, { careful: r.careful, star: r.starStop }, extra, startJob);
    void speak(money.bonus ? `${money.fare} plus ${money.bonus} makes ${money.total} Coppers!` : `${money.total} Coppers!`, { queue: true });
    // Coins drop into the tin one at a time, so Ezra can count along.
    const drops = extra.querySelector<HTMLElement>('.drops')!;
    let k = 0;
    const drop = () => {
      if (k >= money.total) {
        for (const id of money.built) {
          view.diorama.showGoal(id);
          const goal = goals(progress).find((x) => x.id === id)!;
          sfx('cheer');
          hud.toot.say(`Hooray! ${goal.builds}!`);
        }
        return;
      }
      k++;
      drops.insertAdjacentHTML('beforeend', COIN(26));
      hud.setCoppers(before + k, true);
      sfx('coin');
      setTimeout(drop, reduced ? 60 : 220);
    };
    setTimeout(drop, 600);
    last = r;
  };
  let last: JobResult | null = null;

  // ---------------------------------------------------------------- keyboard
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat && e.key !== ' ') return;
    const k = e.key.toLowerCase();
    const done = hud.el.querySelector('.cj-done');
    if (done) { if (k === 'enter' || k === ' ' || k === 'g' || k === 'arrowup') { e.preventDefault(); startJob(); } return; }
    if ((e.target as HTMLElement)?.tagName === 'BUTTON' && (k === 'enter' || k === ' ')) return;
    if (cab.stage === 1) {
      if (k === 'arrowup' || k === 'g') cab.go();
      else if (k === 'arrowdown' || k === 's') cab.stop();
      else if (k === ' ') { e.preventDefault(); if (cab.stopped && cab.mode === 'idle') cab.go(); else cab.stop(); }
    } else {
      if (k === 'arrowup' || k === 'w') cab.setLever(cab.lever + 1);
      else if (k === 'arrowdown' || k === 's') cab.setLever(cab.lever - 1);
      else if (/^[0-4]$/.test(k)) cab.setLever(Number(k));
      else if (k === ' ') { e.preventDefault(); if (!e.repeat) cab.setBrake(true); }
      else if (k === 'h') cab.horn();
      else if (k === 'd') cab.doors();
      else if (k === 'p') cab.flipPoints();
    }
    if (k === 'b') cab.back();
    if (k === 't') hud.toot.onAsk();
  };
  const onKeyUp = (e: KeyboardEvent) => { if (e.key === ' ' && cab.stage > 1) cab.setBrake(false); };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);

  startJob();

  const api = {
    sim, cab, view, hud, progress, store,
    get runner() { return runner; },
    get last() { return last; },
    pause: (p: boolean) => { paused = p; },
    /** Run on without drawing (tests). */
    skip(seconds: number) { for (let i = 0; i < seconds * sim.physics.tickHz; i++) tick(); hud.update(); },
    startJob,
    dispose() { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); hud.dispose(); view.dispose(); },
  };
  return api;
}
