/**
 * The C1 test view: a plain top-down map of the railway, drawn straight from
 * the sim. Bot trains run round Meadowmere Valley; blocks light up in the
 * colour of the train holding them; signals show red or green; points can be
 * tapped when no train holds them. For grown-ups and testing only.
 */
import { MEADOWMERE, PROFILES, type Region } from '../data/schema';
import { Sim, type TrainSetup } from '../core/sim';
import { BotDriver } from '../bot/driver';
import { pointOn } from '../core/track';
import { vehicles } from '../core/train';
import { canSwitch } from '../core/signals';

const TRAINS: TrainSetup[] = [
  { spec: 'tank', cars: ['coach', 'coach'], at: { stop: 'junction', platform: 1, dir: 1 } },
  { spec: 'shunter', cars: ['open', 'open', 'guard'], at: { stop: 'village', platform: 1, dir: 1 } },
];
const HOLD = ['#7BC74D', '#FFD84D', '#BFE6FF', '#F2729B'];

function setup(seed: number, region: Region) {
  const sim = new Sim(region, { seed, trains: TRAINS });
  const bots = sim.trains.map((tr, i) => new BotDriver(sim, tr.id, PROFILES.junior, seed * 31 + i));
  return { sim, bots };
}

function shapePath(ctx: CanvasRenderingContext2D, shape: string, x: number, y: number, r: number) {
  ctx.beginPath();
  const poly = (n: number, rot: number, rr = r) => {
    for (let i = 0; i < n; i++) {
      const a = rot + (i * 2 * Math.PI) / n;
      const px = x + rr * Math.cos(a), py = y + rr * Math.sin(a);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  switch (shape) {
    case 'square': ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); break;
    case 'triangle': poly(3, -Math.PI / 2, r * 1.15); break;
    case 'hexagon': poly(6, 0); break;
    case 'droplet':
      ctx.moveTo(x, y - r * 1.2);
      ctx.quadraticCurveTo(x + r, y, x, y + r);
      ctx.quadraticCurveTo(x - r, y, x, y - r * 1.2);
      break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.5 : r * 1.1;
        if (i) ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); else ctx.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
      }
      ctx.closePath();
      break;
    case 'house':
      ctx.moveTo(x - r * 0.85, y + r * 0.8); ctx.lineTo(x - r * 0.85, y - r * 0.1); ctx.lineTo(x, y - r * 1.0);
      ctx.lineTo(x + r * 0.85, y - r * 0.1); ctx.lineTo(x + r * 0.85, y + r * 0.8); ctx.closePath();
      break;
    default: ctx.arc(x, y, r, 0, Math.PI * 2);
  }
}

export function mountRailwayView(root: HTMLElement, region: Region = MEADOWMERE) {
  root.innerHTML = '';
  root.style.cssText = 'position:fixed;inset:0;background:#86CC63;font-family:Fredoka,system-ui,sans-serif;overflow:hidden;touch-action:none';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  root.appendChild(canvas);
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:12px;top:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;max-width:calc(100% - 24px)';
  root.appendChild(panel);
  const info = document.createElement('div');
  info.style.cssText = 'position:absolute;left:12px;bottom:12px;background:#fffd;border-radius:16px;padding:10px 16px;font-size:18px;color:#2F3B52;line-height:1.4';
  root.appendChild(info);

  let seed = 1;
  let { sim, bots } = setup(seed, region);
  let speed = 1;
  let paused = false;
  let unsafe: string | null = null;

  const btn = (label: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'min-width:56px;min-height:56px;padding:0 18px;border:0;border-radius:18px;background:#fff;color:#2F3B52;font:600 20px Fredoka,system-ui,sans-serif;box-shadow:0 3px 0 #23324A22;cursor:pointer';
    b.addEventListener('click', onClick);
    panel.appendChild(b);
    return b;
  };
  const pauseBtn = btn('Pause', () => { paused = !paused; pauseBtn.textContent = paused ? 'Play' : 'Pause'; });
  const speeds = [1, 10, 60];
  const speedBtns = speeds.map((s) => btn(`${s}×`, () => setSpeed(s)));
  const setSpeed = (s: number) => { speed = s; speedBtns.forEach((b, i) => { b.style.background = speeds[i] === s ? '#2F3B52' : '#fff'; b.style.color = speeds[i] === s ? '#fff' : '#2F3B52'; }); };
  setSpeed(1);
  btn('New run', () => { seed++; ({ sim, bots } = setup(seed, region)); unsafe = null; });

  const tickOnce = () => {
    for (const b of bots) b.update();
    sim.step();
    unsafe ??= sim.checkSafety();
  };
  const fastForward = (hours: number) => {
    const end = sim.tick + hours * 3600 * sim.physics.tickHz;
    while (sim.tick < end) tickOnce();
  };
  (window as unknown as { __railway: unknown }).__railway = { get sim() { return sim; }, get bots() { return bots; }, fastForward, get unsafe() { return unsafe; } };

  // Fit the whole layout on screen.
  const nodes = sim.t.nodes;
  const minX = Math.min(...nodes.map((n) => n.x)) - 2, maxX = Math.max(...nodes.map((n) => n.x)) + 2;
  const minY = Math.min(...nodes.map((n) => n.y)) - 2, maxY = Math.max(...nodes.map((n) => n.y)) + 2;
  let scale = 1, ox = 0, oy = 0;
  const fit = () => {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = root.clientWidth * dpr;
    canvas.height = root.clientHeight * dpr;
    // Leave room for the buttons above and the words below.
    const top = 80 * dpr, bottom = 150 * dpr;
    scale = Math.min(canvas.width / (maxX - minX), (canvas.height - top - bottom) / (maxY - minY));
    ox = (canvas.width - (maxX - minX) * scale) / 2 - minX * scale;
    oy = top + (canvas.height - top - bottom - (maxY - minY) * scale) / 2 + maxY * scale;
  };
  const sx = (x: number) => ox + x * scale;
  const sy = (y: number) => oy - y * scale;
  fit();
  window.addEventListener('resize', fit);

  // Tap points to switch them (only when no train holds them).
  canvas.addEventListener('pointerdown', (ev) => {
    const dpr = window.devicePixelRatio || 1;
    const x = (ev.offsetX * dpr - ox) / scale, y = (oy - ev.offsetY * dpr) / scale;
    const n = sim.t.nodes.filter((m) => m.points).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (n && Math.hypot(n.x - x, n.y - y) < 1.2) sim.input({ train: 0, kind: 'points', node: n.id, set: n.points!.set ? 0 : 1 });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); pauseBtn.click(); }
    const i = ['1', '2', '3'].indexOf(e.key);
    if (i >= 0) setSpeed(speeds[i]);
  });

  const draw = () => {
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    ctx.fillStyle = '#86CC63';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Grid.
    ctx.strokeStyle = '#23324A22';
    ctx.lineWidth = 1;
    for (let x = Math.ceil(minX); x <= maxX; x++) { ctx.beginPath(); ctx.moveTo(sx(x), sy(minY)); ctx.lineTo(sx(x), sy(maxY)); ctx.stroke(); }
    for (let y = Math.ceil(minY); y <= maxY; y++) { ctx.beginPath(); ctx.moveTo(sx(minX), sy(y)); ctx.lineTo(sx(maxX), sy(y)); ctx.stroke(); }
    const t = sim.t;
    const unused = new Set<number>();
    for (const n of t.nodes) if (n.points) unused.add(n.points.legs[n.points.set ? 0 : 1].edge);
    const trace = (edge: number) => {
      const e = t.edges[edge];
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const p = pointOn(t, edge, (e.len * i) / 12);
        if (i) ctx.lineTo(sx(p.x), sy(p.y)); else ctx.moveTo(sx(p.x), sy(p.y));
      }
    };
    // Held blocks glow in the train's colour.
    for (const e of t.edges) {
      const h = sim.blocks.holder[e.block];
      if (h < 0) continue;
      trace(e.id);
      ctx.strokeStyle = HOLD[h % HOLD.length];
      ctx.lineWidth = scale * 0.55;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    for (const e of t.edges) {
      trace(e.id);
      const off = unused.has(e.id);
      ctx.setLineDash(off ? [scale * 0.15, scale * 0.15] : []);
      ctx.strokeStyle = e.feature === 'tunnel' ? '#A86B3C' : e.feature === 'viaduct' ? '#A86B3C' : '#A86B3C';
      ctx.lineWidth = off ? scale * 0.08 : scale * 0.16;
      ctx.lineCap = 'butt';
      ctx.stroke();
      ctx.setLineDash([]);
      if (e.feature === 'level_crossing') {
        const m = pointOn(t, e.id, e.len / 2);
        ctx.fillStyle = '#ffffffcc';
        ctx.fillRect(sx(m.x) - scale * 0.5, sy(m.y) - scale * 0.2, scale, scale * 0.4);
      }
    }
    // Points: a ring, grey when locked by a held block.
    for (const n of t.nodes) {
      if (!n.points) continue;
      ctx.beginPath();
      ctx.arc(sx(n.x), sy(n.y), scale * 0.3, 0, Math.PI * 2);
      ctx.strokeStyle = canSwitch(t, sim.blocks, n.id) ? '#2F3B52' : '#94A3B8';
      ctx.lineWidth = scale * 0.08;
      ctx.stroke();
    }
    // Signals: green when both sides are held by the same train, red otherwise.
    for (const n of t.nodes) {
      if (!n.signal) continue;
      const [a, b] = n.ends.map((r) => sim.blocks.holder[t.edges[r.edge].block]);
      const green = a === b && a !== -1;
      ctx.beginPath();
      ctx.arc(sx(n.x), sy(n.y), scale * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = green ? '#7BC74D' : '#E5484D';
      ctx.fill();
      ctx.lineWidth = scale * 0.05;
      ctx.strokeStyle = '#23324A';
      ctx.stroke();
    }
    // Stops: picture signs and the star on each platform.
    for (const p of sim.world.platforms) {
      const st = region.stops.stops.find((s) => s.id === p.stop)!;
      const m = pointOn(t, p.edge, p.s);
      const nx = -Math.sin(m.heading), ny = Math.cos(m.heading);
      shapePath(ctx, 'star', sx(m.x), sy(m.y), scale * 0.22);
      ctx.fillStyle = '#FFD84D';
      ctx.fill();
      const lx = m.x + nx * 0.75, ly = m.y + ny * 0.75;
      shapePath(ctx, st.shape, sx(lx), sy(ly), scale * 0.42);
      ctx.fillStyle = st.colour;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = scale * 0.07;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `700 ${Math.round(scale * 0.42)}px Fredoka, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.number), sx(lx), sy(ly) + scale * 0.03);
    }
    // Trains: an engine and its cars, no faces.
    for (const tr of sim.trains) {
      for (const v of vehicles(t, tr, sim.physics.carGap)) {
        ctx.save();
        ctx.translate(sx(v.x), sy(v.y));
        ctx.rotate(-v.heading);
        const w = v.length * scale, h = scale * 0.5;
        ctx.fillStyle = v.kind === 'engine' ? v.colour! : v.id === 'coach' ? '#E5484D' : v.id === 'guard' ? '#B5523B' : '#A86B3C';
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, scale * 0.1);
        ctx.fill();
        ctx.strokeStyle = '#23324A66';
        ctx.lineWidth = scale * 0.04;
        ctx.stroke();
        if (v.kind === 'engine') {
          ctx.fillStyle = '#23324A';
          ctx.beginPath();
          ctx.arc(w * 0.25 * (tr.engineFront ? 1 : -1), 0, scale * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    // Words for grown-ups.
    const secs = Math.floor(sim.tick / sim.physics.tickHz);
    const hh = Math.floor(secs / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    info.innerHTML = `<b>Railway time</b> ${hh}:${pad(mm)}:${pad(ss)} &nbsp; <b>Run</b> ${seed}<br>`
      + sim.trains.map((tr, i) => `<span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${HOLD[i]};vertical-align:-1px"></span> ${tr.spec.name}: speed ${(tr.v / sim.unit).toFixed(1)}, trips ${bots[i].stats.trips}, star stops ${bots[i].stats.starStops}`).join('<br>')
      + `<br><b>Blocks:</b> ${unsafe ? `<span style="color:#E5484D">${unsafe}</span>` : 'never two trains in one block'}`;
    void dpr;
  };

  let last = performance.now();
  let acc = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      acc += dt * speed;
      const step = 1 / sim.physics.tickHz;
      while (acc >= step) { tickOnce(); acc -= step; }
    }
    draw();
    raf = requestAnimationFrame(frame);
  };
  let raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', fit); };
}
