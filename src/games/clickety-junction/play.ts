/**
 * Driving the railway: the child's own train, the cab buttons and Toot over
 * the 3D diorama, and one jobs train run by a bot on the other lines. C3
 * gives simple "drive to" runs; C4 brings passengers, freight and Coppers.
 */
import { sfx } from '../../core/audio';
import { speak } from '../../homework/speech';
import { BotDriver } from './bot/driver';
import { Cab, type Control, type Cue, type Stage } from './core/cab';
import { JobRunner, type Job, type JobResult } from './core/jobs';
import { loadProgress, localStore, recordJob, type Store } from './core/progress';
import { Sim, type TrainSetup } from './core/sim';
import { TOOT, TOOT_FADES, TOOT_RETURNS, announce, arrived, radioRun } from './core/words';
import { MEADOWMERE, PROFILES, type Profile } from './data/schema';
import { mountRailway3D } from './scenes/railway3d';
import { ICONS, mountHud, stopImage } from './ui/hud';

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
    { spec: 'tank', cars: ['coach', 'coach'], at: { stop: home, platform: 1, dir: 1 } },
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

  // ---------------------------------------------------------------- jobs (C3: simple runs)
  const runTargets = region.stops.stops.filter((s) => s.id !== home && s.platforms.length);
  let jobNo = 0;
  let at = home;
  const nextJob = (): Job => {
    const choices = runTargets.filter((s) => s.id !== at && s.id !== 'bricktown');
    // The first job is always Junction to Appleby Farm, as in the brief.
    const dest = jobNo === 0 ? runTargets.find((s) => s.id === 'farm')! : choices[(jobNo * 7 + seed) % choices.length];
    jobNo++;
    return { id: `run-${jobNo}`, kind: 'run', stops: [{ stop: dest.id, platform: dest.platforms[0].number }] };
  };

  const startJob = () => {
    hud.hideDone();
    const job = nextJob();
    const dest = job.stops[0];
    const img = stopImage(region, dest.stop, dest.platform);
    const text = `${radioRun(stopName(dest.stop))} ${announce(1, stopName(dest.stop))}`;
    hud.setCard([ICONS.engine, img], text);
    void speak(text);
    runner = new JobRunner(sim, cab, job, {
      onDoors: (s) => { sfx('checkpoint'); void speak(arrived(stopName(s.stop)), { queue: true }); at = s.stop; },
      onDone: (r) => finished(r),
    });
    if (hud.toot.mode === 'points') setTimeout(() => { if (cab.stopped && cab.mode === 'idle') hud.toot.say(cab.stage === 1 ? TOOT.press_go : 'Push the lever up to go!'); }, 2600);
  };

  const finished = (r: JobResult) => {
    const change = recordJob(progress, { careful: r.careful, inZone: r.inZone, stars: r.stars });
    if (change === 'faded') { hud.toot.setMode('on-request'); hud.toot.say(TOOT_FADES); }
    if (change === 'returned') { hud.toot.setMode('points'); hud.toot.say(TOOT_RETURNS); }
    store.save(progress);
    sfx('cheer');
    hud.showDone(r.stars, { careful: r.careful, star: r.starStop }, null, startJob);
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
