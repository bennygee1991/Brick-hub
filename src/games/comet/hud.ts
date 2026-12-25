/**
 * Comet Couriers HUD: stars pill, the current job (picture, progress and
 * clock), a round radar with the planets and a pulsing target, speech
 * bubbles from Nova and the cast, and big picture touch buttons (boost and
 * bubble beam).
 */
import { hush, sayAgainButton, speak } from '../../core/speak';
import { button, h } from '../../ui/dom';
import { pedals } from '../../ui/pedals';
import { touchControls } from '../../ui/touchControls';
import type { ParcelKind } from './jobs';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const eyes = (y = 30, gap = 8) => `<circle cx="${32 - gap}" cy="${y}" r="4.5" fill="#FFFFFF"/><circle cx="${32 + gap}" cy="${y}" r="4.5" fill="#FFFFFF"/><circle cx="${33 - gap}" cy="${y + 1}" r="2.6" fill="#23324A"/><circle cx="${33 + gap}" cy="${y + 1}" r="2.6" fill="#23324A"/>`;
const smile = (y = 44) => `<path d="M26 ${y}q6 5 12 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/>`;

export const FACES: Record<string, string> = {
  nova: svg(`<circle cx="32" cy="32" r="27" fill="#2EC4B6" opacity=".3"/><circle cx="32" cy="32" r="22" fill="#2EC4B6"/><ellipse cx="32" cy="33" rx="14" ry="9" fill="#1C1A4A"/><path d="M24 34q3-5 6 0M34 34q3-5 6 0" stroke="#2EC4B6" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="24" cy="19" rx="6" ry="3" fill="#fff" opacity=".45"/>`),
  gran: svg(`<path d="M10 50q4-24 30-24 18 2 16 24z" fill="#5DB143"/><circle cx="24" cy="30" r="15" fill="#86CC63"/><rect x="9" y="16" width="30" height="6" rx="3" fill="#E5484D"/><circle cx="18" cy="29" r="4" fill="#FFFFFF"/><circle cx="30" cy="29" r="4" fill="#FFFFFF"/><circle cx="19" cy="30" r="2.3" fill="#23324A"/><circle cx="31" cy="30" r="2.3" fill="#23324A"/><path d="M18 37q6 5 12 0" stroke="#23324A" stroke-width="2.6" fill="none" stroke-linecap="round"/><rect x="6" y="50" width="52" height="8" rx="4" fill="#F5A524"/>`),
  glint: svg(`<circle cx="32" cy="34" r="22" fill="#23324A"/><ellipse cx="32" cy="44" rx="14" ry="10" fill="#FFFFFF"/><rect x="18" y="8" width="28" height="9" rx="3" fill="#2F3B52"/><rect x="14" y="15" width="36" height="4" rx="2" fill="#2F3B52"/><circle cx="32" cy="12" r="2.5" fill="#FFD84D"/>${eyes(30)}<path d="M28 38l4 9 4-9z" fill="#F5A524"/>`),
  magpie: svg(`<circle cx="32" cy="34" r="22" fill="#23324A"/><ellipse cx="32" cy="44" rx="14" ry="10" fill="#FFFFFF"/>${eyes(30)}<path d="M28 38l4 9 4-9z" fill="#F5A524"/><path d="M10 30q-6 8 2 14M54 30q6 8-2 14" stroke="#3B5BDB" stroke-width="6" fill="none" stroke-linecap="round"/>`),
  zipzap: svg(`<rect x="22" y="6" width="3" height="14" fill="#C9A7FF"/><circle cx="23" cy="7" r="4" fill="#F5A524"/><rect x="39" y="6" width="3" height="14" fill="#C9A7FF"/><circle cx="41" cy="7" r="4" fill="#F5A524"/><circle cx="32" cy="38" r="22" fill="#C9A7FF"/><ellipse cx="32" cy="34" rx="9" ry="10" fill="#FFFFFF"/><circle cx="32" cy="35" r="5" fill="#23324A"/><circle cx="30" cy="33" r="1.6" fill="#fff"/><path d="M24 48q8 6 16 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  owl: svg(`<path d="M14 14l6 10M50 14l-6 10" stroke="#A86B3C" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="36" r="22" fill="#A86B3C"/><ellipse cx="32" cy="42" rx="14" ry="12" fill="#D9C9A8"/><circle cx="24" cy="30" r="7" fill="#FFFFFF"/><circle cx="40" cy="30" r="7" fill="#FFFFFF"/><circle cx="25" cy="31" r="3.5" fill="#23324A"/><circle cx="41" cy="31" r="3.5" fill="#23324A"/><path d="M29 37l3 5 3-5z" fill="#F5A524"/>`),
  penguin: svg(`<circle cx="32" cy="34" r="22" fill="#2F3B52"/><ellipse cx="32" cy="40" rx="14" ry="14" fill="#FFFFFF"/>${eyes(30, 7)}<path d="M28 37l4 5 4-5z" fill="#F5A524"/>`),
  whale: svg(`<ellipse cx="32" cy="38" rx="26" ry="18" fill="#3BA7E8"/><ellipse cx="32" cy="46" rx="20" ry="9" fill="#BFE6FF"/>${eyes(32, 10)}${smile(42)}<path d="M28 18q4-8 8 0M32 18v-8" stroke="#BFE6FF" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  bus: svg(`<ellipse cx="32" cy="34" rx="26" ry="18" fill="#FFD84D"/><rect x="6" y="32" width="52" height="4" fill="#E5484D"/>${[18, 32, 46].map((x) => `<circle cx="${x}" cy="26" r="5" fill="#BFE6FF" stroke="#2F3B52" stroke-width="2"/>`).join('')}<circle cx="18" cy="52" r="3" fill="#2F3B52"/><circle cx="46" cy="52" r="3" fill="#2F3B52"/>`),
};

export const PARCEL_ICONS: Record<ParcelKind | 'rings' | 'bus' | 'magpie' | 'nest', string> = {
  cake: svg(`<rect x="12" y="34" width="40" height="18" rx="5" fill="#F2729B"/><rect x="18" y="22" width="28" height="14" rx="4" fill="#FFFFFF"/><path d="M32 24c-6-3-8-7-8-10 0-4 16-4 16 0 0 3-2 7-8 10z" fill="#E5484D"/><path d="M26 12l6-6 6 6-6 2z" fill="#5DB143"/>`),
  telescope: svg(`<rect x="10" y="24" width="40" height="12" rx="5" fill="#F5A524" transform="rotate(-25 30 30)"/><rect x="44" y="12" width="10" height="16" rx="3" fill="#2F3B52" transform="rotate(-25 49 20)"/><path d="M30 34l-10 22M30 34l10 22" stroke="#2F3B52" stroke-width="4" stroke-linecap="round"/>`),
  penguin: FACES.penguin,
  letter: svg(`<rect x="8" y="16" width="48" height="32" rx="4" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/><path d="M8 18l24 18 24-18" fill="none" stroke="#94A3B8" stroke-width="3"/><circle cx="32" cy="34" r="5" fill="#E5484D"/>`),
  spoon: svg(`<ellipse cx="24" cy="22" rx="11" ry="14" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/><rect x="28" y="30" width="7" height="28" rx="3.5" fill="#CBD5E1" transform="rotate(-30 31 44)"/><path d="M18 14l4 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
  acorns: svg(`<ellipse cx="22" cy="38" rx="11" ry="13" fill="#FFD84D"/><path d="M10 30q12-12 24 0z" fill="#D9774B"/><ellipse cx="42" cy="40" rx="10" ry="12" fill="#FFD84D"/><path d="M31 33q11-11 22 0z" fill="#D9774B"/>`),
  bell: svg(`<path d="M16 46q0-26 16-28 16 2 16 28z" fill="#FFD84D"/><rect x="12" y="44" width="40" height="6" rx="3" fill="#D9774B"/><circle cx="32" cy="54" r="5" fill="#D9774B"/>`),
  honey: svg(`<ellipse cx="32" cy="38" rx="18" ry="17" fill="#F5A524"/><rect x="20" y="14" width="24" height="9" rx="3" fill="#E5484D"/><rect x="24" y="32" width="16" height="10" rx="2" fill="#FFFFFF"/><path d="M22 30q-2 6 0 12" stroke="#FFF1A8" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  seedling: svg(`<path d="M18 38h28l-4 20H22z" fill="#D9774B"/><rect x="16" y="34" width="32" height="7" rx="2" fill="#D9774B"/><rect x="30" y="20" width="4" height="15" fill="#5DB143"/><circle cx="32" cy="10" r="6" fill="#7DD3FC"/><circle cx="24" cy="16" r="6" fill="#7DD3FC"/><circle cx="40" cy="16" r="6" fill="#7DD3FC"/><circle cx="27" cy="24" r="6" fill="#7DD3FC"/><circle cx="37" cy="24" r="6" fill="#7DD3FC"/><circle cx="32" cy="17" r="5" fill="#FFF1A8"/>`),
  rings: svg(`<ellipse cx="22" cy="32" rx="12" ry="18" fill="none" stroke="#F5A524" stroke-width="6"/><ellipse cx="44" cy="32" rx="9" ry="14" fill="none" stroke="#2EC4B6" stroke-width="5"/>`),
  bus: FACES.bus,
  magpie: FACES.magpie,
  nest: svg(`<ellipse cx="32" cy="42" rx="24" ry="12" fill="#A86B3C"/><path d="M10 40q22 10 44 0" stroke="#D9774B" stroke-width="3" fill="none"/><circle cx="24" cy="34" r="6" fill="#FFD84D"/><circle cx="36" cy="32" r="6" fill="#CBD5E1"/><circle cx="44" cy="36" r="5" fill="#F2729B"/>`),
};
export const STAR = svg(`<path d="M32 6l7.6 16.4 17.9 2.1-13.2 12.2 3.5 17.7L32 45.6l-15.8 8.8 3.5-17.7L6.5 24.5l17.9-2.1z" fill="#FFD84D" stroke="#D9774B" stroke-width="3" stroke-linejoin="round"/>`);
const BOOST = svg(`<path d="M32 6c10 8 14 20 12 32H20C18 26 22 14 32 6z" fill="#fff"/><circle cx="32" cy="24" r="5" fill="#3BA7E8"/><path d="M20 38l-8 10 10-2M44 38l8 10-10-2" fill="#fff"/><path d="M26 44q6 16 12 0" fill="#F5A524"/>`);
const BUBBLE = svg(`<circle cx="30" cy="34" r="20" fill="#BFE6FF" stroke="#fff" stroke-width="4"/><circle cx="23" cy="26" r="5" fill="#fff"/><circle cx="50" cy="14" r="7" fill="#BFE6FF" stroke="#fff" stroke-width="3"/>`);

export interface RadarDot { x: number; z: number; colour: string; size?: number; ring?: boolean }

export interface CometHud {
  /** What is in the wallet, top right (hidden until there is something, or null). */
  credits(n: number | null, icon?: string): void;
  /** The cargo condition bar under the job, 0..1, or null to hide. */
  condition(v: number | null): void;
  /** The goal chip: what is carried, where to (`to`: its picture; otherwise wherever the arrow points), words and the clock. */
  job(info: { icon: string; to?: string; text: string; time?: number } | null): void;
  /** A speech bubble, said aloud too. `quiet`: only shown (chatter), and read out if it is tapped. */
  say(face: string, text: string, ms?: number, quiet?: boolean): void;
  big(text: string, colour?: string): void;
  radar(px: number, pz: number, ph: number, dots: RadarDot[], target: { x: number; z: number } | null, t: number): void;
  /** Radar static in a solar storm (0..1). */
  radarFuzz(v: number): void;
  /** The weather pill (a picture of the storm), or null to hide it. */
  weather(icon: string | null, label?: string): void;
  /** A colour wash over the screen for storms (0 = none). */
  tint(colour: string, amount: number): void;
  /** Radar on or off; the Go and Brake pedals follow it unless told otherwise. */
  showRadar(on: boolean, pedalsOn?: boolean): void;
  /** Hides the Bubble button where it does nothing (inside Comet Central). */
  showBeam(on: boolean): void;
  setBeam(ready01: number): void;
  /** Shows or hides the wallet's corner. */
  showWallet(on: boolean): void;
  /** A Magpie to catch: Little Courier gets its Bubble button. */
  magpies(on: boolean): void;
  /** The play style changed: Little Courier has the stick, one big Go and pictures only. */
  restyle(): void;
  /** Tapping the radar opens the galaxy map (once the Star Lanes are open). */
  showMap(on: boolean): void;
  /** Glowing corners round the target on screen, with the distance; null hides it. */
  bracket(b: { x: number; y: number; edge: boolean; close: boolean; metres: number; icon?: string } | null): void;
  dispose(): void;
}

export const MAP_ICON = svg(`<circle cx="14" cy="46" r="8" fill="#F2729B"/><circle cx="34" cy="22" r="9" fill="#CBD5E1" stroke="#3BA7E8" stroke-width="3"/><circle cx="52" cy="44" r="8" fill="#7BC74D"/><path d="M20 41l8-12M40 28l7 10" stroke="#fff" stroke-width="3" stroke-dasharray="3 3"/>`);

const ARROW = '<svg viewBox="0 0 32 24" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M3 9h13V3l13 9-13 9v-6H3z" fill="#F5A524" stroke="#2F3B52" stroke-width="2" stroke-linejoin="round"/></svg>';

export function createCometHud(parent: HTMLElement, o: { onHome: () => void; beam: boolean; onMap?: () => void; talk?: () => boolean; little?: () => boolean }): CometHud {
  const top = h('div', { class: 'topbar' });
  // One goal: what we carry, an arrow, where it goes, how far, the clock and the weather
  const chip = h('div', { class: 'pill comet-goal', role: 'status', style: 'display:none' });
  const creditPill = h('div', { class: 'pill comet-credits', 'aria-label': 'Comet Tokens', style: 'display:none' }, h('span', { class: 'ic' }), h('b', {}, '0'));
  const condBar = h('div', { class: 'comet-cond', style: 'display:none', role: 'meter', 'aria-label': 'Cargo condition', 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('i', {}));
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'blue', round: true, onClick: o.onHome });
  top.append(home, h('div', { class: 'spacer' }), creditPill, h('div', { class: 'comet-goal-wrap' }, chip, condBar));
  parent.append(top);
  const wash = h('div', { class: 'comet-wash', 'aria-hidden': 'true' });
  parent.append(wash);
  let fuzz = 0;
  let shownWeather: string | null = null, weatherName = '';
  let job: { icon: string; to?: string; text: string; time?: number } | null = null;
  let goal: { icon?: string; metres: number } | null = null;
  let chipKey = '';
  const little = () => !!o.little?.();
  /** Draws the goal chip, only when something on it has changed. */
  const drawChip = () => {
    const plain = little();
    const far = goal && !plain ? (goal.metres < 1000 ? `${Math.round(goal.metres / 10) * 10} m` : `${(goal.metres / 1000).toFixed(1)} km`) : '';
    const clock = job?.time !== undefined && !plain ? `${Math.floor(job.time / 60)}:${String(Math.floor(job.time % 60)).padStart(2, '0')}` : '';
    // Pictures only for the little ones, but "1/3" is worth counting
    const words = job ? (plain ? (job.text.match(/\d+\/\d+$/)?.[0] ?? '') : job.text) : '';
    const to = job?.to ?? goal?.icon;
    const key = [job?.icon.length, job?.icon.slice(-60), words, to, far, clock, shownWeather].join('|');
    if (key === chipKey) return;
    chipKey = key;
    const on = !!job || !!to || !!shownWeather;
    chip.style.display = on ? '' : 'none';
    if (!on) return;
    chip.innerHTML = [
      job ? `<span class="pic">${job.icon}</span>` : '',
      to ? `<span class="arr">${ARROW}</span><span class="pic">${to}</span>` : '',
      words ? `<b>${words}</b>` : '', far ? `<span class="far">${far}</span>` : '', clock ? `<span class="time">${clock}</span>` : '',
      shownWeather ? `<span class="pic weather" title="${weatherName}">${shownWeather}</span>` : '',
    ].join('');
    chip.setAttribute('aria-label', [job?.text, far, weatherName].filter(Boolean).join(', ') || 'Where to go next');
  };

  const R = 170;
  const radar = h('canvas', { class: 'comet-radar', width: R * 2, height: R * 2, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const radarWrap = h('button', { class: 'turbo-map-wrap above-touch look-only comet-radar-btn', type: 'button', tabindex: '-1', 'aria-label': 'Radar' }, radar, h('span', { class: 'map', html: MAP_ICON }));
  radarWrap.addEventListener('click', () => { if (!radarWrap.classList.contains('look-only')) o.onMap?.(); });
  parent.append(radarWrap);

  const bubble = h('div', { class: 'turbo-bubble', role: 'status' });
  const face = h('span', { class: 'face' });
  const text = h('span', {});
  let line = '', turn = 0;
  const said = new Map<string, number>();
  /** Says the line, and keeps its bubble up until it has been heard (and for `ms` at least). */
  const hear = (ms: number) => {
    const mine = ++turn;
    clearTimeout(bubbleT);
    said.set(line, Date.now());
    const away = () => { if (mine === turn) bubble.classList.remove('on'); };
    const least = new Promise<void>((ok) => { bubbleT = window.setTimeout(ok, ms); });
    void Promise.all([least, speak(line)]).then(away);
  };
  bubble.append(face, text, sayAgainButton(() => { delete bubble.dataset.tapToHear; hear(1600); }));
  bubble.addEventListener('click', () => { if (bubble.dataset.tapToHear === undefined) return; delete bubble.dataset.tapToHear; hear(2000); });
  parent.append(bubble);
  let bubbleT = 0;
  const bigText = h('div', { class: 'turbo-big' });
  parent.append(bigText);
  const brTag = h('span', { class: 'tag' });
  const br = h('div', { class: 'comet-bracket', 'aria-hidden': 'true' }, h('div', { class: 'box' }, h('i', {}), h('i', {}), h('i', {}), h('i', {})), brTag);
  parent.append(br);
  let brKey = '';

  const defs = [{ button: 'a' as const, label: 'Boost', colour: 'orange' }];
  if (o.beam) defs.unshift({ button: 'b' as const, label: 'Bubble', colour: 'blue', small: true } as never);
  const offTouch = touchControls(parent, defs);
  const offPedals = pedals(parent);
  parent.querySelectorAll<HTMLElement>('.touch .buttons .tbtn').forEach((b) => {
    b.innerHTML = b.getAttribute('aria-label') === 'Boost' ? BOOST : BUBBLE;
    (b.firstElementChild as HTMLElement).style.cssText = 'width:62%;height:62%';
  });
  const beamBtn = parent.querySelector<HTMLElement>('.touch .tbtn[aria-label="Bubble"]');
  beamBtn?.closest('.tcell')?.classList.add('bubble');
  parent.querySelector('.touch .tbtn[aria-label="Boost"]')?.closest('.tcell')?.classList.add('boost');

  return {
    credits(n, icon) {
      if (n === null) { creditPill.style.display = 'none'; return; }
      creditPill.style.display = '';
      const ic = creditPill.querySelector('.ic') as HTMLElement;
      if (icon && !ic.innerHTML) ic.innerHTML = icon;
      (creditPill.querySelector('b') as HTMLElement).textContent = String(n);
    },
    condition(v) {
      if (v === null) { condBar.style.display = 'none'; return; }
      condBar.style.display = '';
      const pc = Math.round(Math.max(0, Math.min(1, v)) * 100);
      condBar.setAttribute('aria-valuenow', String(pc));
      const i = condBar.firstElementChild as HTMLElement;
      i.style.width = pc + '%';
      i.style.background = pc >= 70 ? '#7BC74D' : '#F5A524';
      condBar.classList.toggle('low', pc < 70);
    },
    job(info) {
      job = info;
      drawChip();
    },
    say(f, t, ms = 3600, quiet = false) {
      face.innerHTML = FACES[f] ?? f;
      text.textContent = line = t;
      bubble.classList.add('on');
      if (quiet) bubble.dataset.tapToHear = ''; else delete bubble.dataset.tapToHear;
      // The same words again within a few seconds are shown, not said twice
      if (!quiet && o.talk?.() !== false && Date.now() - (said.get(t) ?? -1e9) > 8000) { hear(ms); return; }
      const mine = ++turn;
      clearTimeout(bubbleT);
      bubbleT = window.setTimeout(() => { if (mine === turn) bubble.classList.remove('on'); }, ms);
    },
    big(t, colour = '#fff') {
      bigText.textContent = t;
      bigText.style.color = colour;
      bigText.classList.remove('pop'); void bigText.offsetWidth; bigText.classList.add('pop');
    },
    radar(px, pz, ph, dots, target, t) {
      const c = radar.getContext('2d')!;
      const S = R * 2, scale = R / 260; // 260 units to the edge
      c.clearRect(0, 0, S, S);
      c.save();
      c.beginPath(); c.arc(R, R, R - 4, 0, Math.PI * 2); c.clip();
      const bg = c.createRadialGradient(R, R, 0, R, R, R);
      bg.addColorStop(0, '#2B2F6B'); bg.addColorStop(1, '#1C1A4A');
      c.fillStyle = bg; c.fillRect(0, 0, S, S);
      c.strokeStyle = 'rgba(46,196,182,.35)'; c.lineWidth = 2;
      for (const rr of [0.33, 0.66]) { c.beginPath(); c.arc(R, R, R * rr, 0, Math.PI * 2); c.stroke(); }
      // North-up map centred on the ship (screen x = -world x, like the camera)
      const jit = fuzz > 0.05 ? fuzz * 22 : 0;
      const toR = (x: number, z: number): [number, number] => [R - (x - px) * scale + (jit ? (Math.random() - 0.5) * jit : 0), R - (z - pz) * scale + (jit ? (Math.random() - 0.5) * jit : 0)];
      for (const d of dots) {
        const [x, y] = toR(d.x, d.z);
        c.fillStyle = d.colour; c.beginPath(); c.arc(x, y, (d.size ?? 8) * 2, 0, Math.PI * 2); c.fill();
        if (d.ring) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
      }
      if (target) {
        let [x, y] = toR(target.x, target.z);
        const dx = x - R, dy = y - R, d = Math.hypot(dx, dy);
        if (d > R - 26) { x = R + (dx / d) * (R - 26); y = R + (dy / d) * (R - 26); }
        const pr = 16 + Math.sin(t * 6) * 5;
        c.strokeStyle = '#F5A524'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, pr, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#F5A524'; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill();
      }
      // Solar storm: static and snow on the radar, and the dots jump about
      if (fuzz > 0.02) {
        c.fillStyle = `rgba(255,241,168,${0.18 * fuzz})`; c.fillRect(0, 0, S, S);
        for (let i = 0; i < 160 * fuzz; i++) { c.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.7)' : 'rgba(245,165,36,.6)'; c.fillRect(Math.random() * S, Math.random() * S, 4 + Math.random() * 6, 3); }
        for (let y = 0; y < S; y += 10) if (Math.random() < 0.3 * fuzz) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, y, S, 4); }
      }
      c.restore();
      c.save(); c.translate(R, R); c.rotate(Math.PI - ph);
      c.fillStyle = '#fff'; c.strokeStyle = '#E5484D'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, 20); c.lineTo(14, -14); c.lineTo(0, -6); c.lineTo(-14, -14); c.closePath(); c.fill(); c.stroke();
      c.restore();
    },
    radarFuzz(v) { fuzz = v; },
    weather(icon, label) {
      // Called every frame: only touch the page when it changes
      if (icon === shownWeather) return;
      shownWeather = icon;
      weatherName = icon ? label ?? 'Storm' : '';
      drawChip();
    },
    tint(colour, amount) {
      wash.style.opacity = String(Math.max(0, Math.min(1, amount)));
      if (amount > 0) wash.style.background = `radial-gradient(ellipse at center, transparent 35%, ${colour} 100%), ${colour}55`;
    },
    // The radar is on while flying; the pedals go with it (Asteroid Patrol only steers and fires)
    showRadar(on, pedalsOn = on) { radarWrap.style.display = on ? '' : 'none'; parent.classList.toggle('no-pedals', !pedalsOn); },
    showBeam(on) { const cell = beamBtn?.closest<HTMLElement>('.tcell') ?? beamBtn; if (cell) cell.style.visibility = on ? '' : 'hidden'; },
    showMap(on) { radarWrap.classList.toggle('look-only', !on); radarWrap.tabIndex = on ? 0 : -1; radarWrap.setAttribute('aria-label', on ? 'Galaxy map' : 'Radar'); },
    showWallet(on) { creditPill.classList.toggle('away', !on); },
    magpies(on) { parent.classList.toggle('comet-magpies', on); },
    restyle() { parent.classList.toggle('comet-little', little()); chipKey = ''; drawChip(); },
    setBeam(r) { if (beamBtn) { beamBtn.style.opacity = r >= 1 ? '1' : '0.55'; } },
    bracket(b) {
      goal = b;
      drawChip();
      if (!b) { br.classList.remove('on'); return; }
      br.classList.add('on');
      br.classList.toggle('edge', b.edge);
      br.classList.toggle('close', b.close);
      br.style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px)`;
      // Space is big: 1 unit is shown as 10 m, so a trip reads in kilometres
      const m = b.metres;
      const text = m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`;
      const key = text + (b.icon ?? '');
      if (key !== brKey) { brKey = key; brTag.classList.toggle('bare', !b.icon); brTag.innerHTML = `${b.icon ?? ''}<span>${text}</span>`; }
    },
    dispose() {
      turn++;
      clearTimeout(bubbleT);
      hush();
      br.remove();
      offPedals();
      offTouch();
      parent.classList.remove('comet-little', 'comet-magpies');
      top.remove(); radarWrap.remove(); bubble.remove(); bigText.remove(); wash.remove();
    },
  };
}
