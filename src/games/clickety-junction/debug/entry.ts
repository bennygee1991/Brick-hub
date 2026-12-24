/**
 * The grown-ups' railway test page (/railway/): the 3D diorama with bot
 * trains running, or the flat map (?map). Not linked from any child screen.
 */
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import { mountRailwayView } from './view';
import { startDriving } from '../play';
import { MEADOWMERE, PROFILES } from '../data/schema';
import { Sim, type TrainSetup } from '../core/sim';
import { BotDriver } from '../bot/driver';
import { CAMERA_MODES, mountRailway3D, type CameraMode } from '../scenes/railway3d';

const root = document.getElementById('app')!;
const params = new URLSearchParams(location.search);

const TRAINS: TrainSetup[] = [
  { spec: 'tank', cars: ['coach', 'coach'], at: { stop: 'junction', platform: 1, dir: 1 } },
  { spec: 'shunter', cars: ['open', 'open', 'guard'], at: { stop: 'village', platform: 1, dir: 1 } },
];

if (params.has('map')) {
  mountRailwayView(root);
} else if (params.has('play')) {
  const child = params.get('child') === 'ebony' ? 'ebony' : 'ezra';
  const stage = params.get('stage');
  const game = startDriving(root, { child, seed: Number(params.get('seed') ?? 1), stage: stage ? (Number(stage) as 1 | 2 | 3) : undefined });
  (window as unknown as { __clickety: unknown }).__clickety = game;
} else {
  root.style.cssText = 'position:fixed;inset:0;overflow:hidden;font-family:Fredoka,system-ui,sans-serif;touch-action:none';
  const seed = Number(params.get('seed') ?? 1);
  const sim = new Sim(MEADOWMERE, { seed, trains: TRAINS });
  const bots = sim.trains.map((tr, i) => new BotDriver(sim, tr.id, PROFILES.junior, seed * 31 + i));
  let speed = 1;
  let paused = false;
  let acc = 0;
  const step = 1 / sim.physics.tickHz;
  const t0 = performance.now();
  const view = mountRailway3D(root, sim, MEADOWMERE, {
    advance(dt) {
      if (!paused) {
        acc += dt * speed;
        while (acc >= step) { view.beforeStep(); for (const b of bots) b.update(); sim.step(); acc -= step; }
      }
      return Math.min(1, acc / step);
    },
  });

  const buildMs = Math.round(performance.now() - t0);
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:12px;top:12px;display:flex;flex-wrap:wrap;gap:10px;max-width:calc(100% - 24px)';
  root.appendChild(panel);
  const btn = (label: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'min-width:56px;min-height:56px;padding:0 18px;border:0;border-radius:18px;background:#fffffff0;color:#2F3B52;font:600 20px Fredoka,system-ui,sans-serif;box-shadow:0 3px 0 #23324A22;cursor:pointer';
    b.addEventListener('click', onClick);
    panel.appendChild(b);
    return b;
  };
  const camNames: Record<CameraMode, string> = { chase: 'Chase view', cab: 'Cab view', window: 'Window seat', bird: "Bird's eye" };
  const camBtn = btn(camNames.chase, () => {
    const next = CAMERA_MODES[(CAMERA_MODES.indexOf(view.camera) + 1) % CAMERA_MODES.length];
    view.setCamera(next);
    camBtn.textContent = camNames[next];
  });
  let following = 0;
  const followBtn = btn(sim.trains[0].spec.name, () => {
    following = (following + 1) % sim.trains.length;
    view.follow(following);
    followBtn.textContent = sim.trains[following].spec.name;
  });
  const times: [string, number | null][] = [['Day and night', null], ['Daytime', 0], ['Evening', 0.6], ['Night', 1]];
  let ti = 0;
  const timeBtn = btn(times[0][0], () => { ti = (ti + 1) % times.length; view.setNight(times[ti][1]); timeBtn.textContent = times[ti][0]; });
  const speeds = [1, 10];
  let si = 0;
  const speedBtn = btn('1×', () => { si = (si + 1) % speeds.length; speed = speeds[si]; speedBtn.textContent = `${speed}×`; });
  btn('Map', () => { location.search = '?map'; });

  // Swipe sideways to change the camera, like the game will.
  let sx: number | null = null;
  root.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  root.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 80) camBtn.click(); sx = null; });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'c') camBtn.click();
    if (e.key === ' ') { e.preventDefault(); paused = !paused; }
  });

  (window as unknown as { __railway3d: unknown }).__railway3d = {
    sim, bots, view, buildMs,
    setCamera: (m: CameraMode) => { view.setCamera(m); camBtn.textContent = camNames[m]; },
    setNight: (k: number | null) => view.setNight(k),
    pause: (p: boolean) => { paused = p; },
    /** Run the railway on without drawing (for tests and screenshots). */
    skip: (seconds: number) => { for (let i = 0; i < seconds * sim.physics.tickHz; i++) { view.beforeStep(); for (const b of bots) b.update(); sim.step(); } },
  };
}
