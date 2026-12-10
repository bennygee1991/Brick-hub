/**
 * The driver's screen over the 3D railway: the job card (pictures, read left
 * to right), Toot, the speed dial, a strip showing how far to the star, and
 * the cab buttons for the child's control stage. Every button is at least
 * 64 px, has a picture, and works by touch, mouse or keyboard.
 */
import type { Cab, Control } from '../core/cab';
import type { Region } from '../data/schema';
import { stopSignTexture } from '../scenes/signs';
import { mountToot, type TootView } from './toot';
import { COIN } from './jobs';

const CSS = `
.cj-hud{position:absolute;inset:0;pointer-events:none;font-family:Fredoka,system-ui,sans-serif;color:#2B2B33;user-select:none;-webkit-user-select:none}
.cj-hud button{pointer-events:auto;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.cj-hud button:focus-visible{outline:5px solid #2F6FC0;outline-offset:3px}
.cj-card{position:absolute;left:14px;top:14px;display:flex;align-items:center;gap:10px;padding:10px 14px;background:#fffffff2;border:0;border-radius:24px;box-shadow:0 4px 0 #0002;min-height:96px}
.cj-card img{width:84px;height:84px;display:block}
.cj-card .arrow{width:40px;height:40px}
.cj-card .count{display:flex;flex-wrap:wrap;gap:4px;max-width:120px}
.cj-toot{position:absolute;right:14px;top:14px;display:flex;align-items:flex-start;gap:8px}
.cj-toot-face{width:108px;height:108px;border:0;border-radius:30px;background:#fffffff2;box-shadow:0 4px 0 #0002;padding:6px}
.cj-toot-face svg{width:100%;height:100%}
.cj-toot[data-mode=on-request] .cj-toot-face{width:72px;height:72px;border-radius:22px;opacity:.9}
.cj-toot[data-mode=off] {display:none}
.cj-bubble{max-width:min(360px,30vw);min-height:64px;display:none;align-items:center;gap:8px;padding:10px 10px 10px 18px;background:#fff;border-radius:22px 6px 22px 22px;box-shadow:0 4px 0 #0002;font-size:24px;font-weight:600;line-height:1.2}
.cj-bubble.show{display:flex}
.cj-ear{width:64px;height:64px;flex:none;border:0;border-radius:18px;background:#E8F0FF}
.cj-ear svg{width:38px;height:38px}
.cj-dial{position:absolute;left:14px;bottom:14px;width:150px;height:150px;border-radius:50%;background:#fffffff2;box-shadow:0 4px 0 #0002;display:grid;place-items:center}
.cj-dial svg{position:absolute;inset:0;width:100%;height:100%}
.cj-dial .num{font-size:62px;font-weight:700;line-height:1}
.cj-dial.over{background:#FFB347}
.cj-dial .lim{position:absolute;right:-18px;top:-12px;width:56px;height:56px;border-radius:50%;background:#fff;border:8px solid #E03C31;display:none;place-items:center;font-size:28px;font-weight:700;box-sizing:border-box}
.cj-dial .lim.on{display:grid}
.cj-strip{position:absolute;left:190px;right:min(470px,45vw);bottom:30px;height:70px;background:#fffffff2;border-radius:35px;box-shadow:0 4px 0 #0002}
.cj-strip .line{position:absolute;left:40px;right:60px;top:33px;height:6px;border-radius:3px;background:#7A6A58}
.cj-strip .zone{position:absolute;top:22px;height:28px;border-radius:14px;background:#7ED957aa}
.cj-strip .dot{position:absolute;top:17px;width:40px;height:36px;margin-left:-20px;transition:left .1s linear}
.cj-strip .goal{position:absolute;right:8px;top:7px;width:56px;height:56px}
.cj-strip .goal img{width:100%;height:100%}
.cj-pad{position:absolute;right:26px;bottom:26px;display:flex;align-items:flex-end;gap:12px}
.cj-btn{min-width:64px;min-height:64px;border:0;border-radius:24px;box-shadow:0 5px 0 #0003;display:grid;place-items:center;padding:8px;color:#fff;position:relative}
.cj-btn svg{width:56px;height:56px}
.cj-btn:active,.cj-btn.down{transform:translateY(3px);box-shadow:0 2px 0 #0003}
.cj-btn.big{width:128px;height:128px;border-radius:40px}
.cj-btn.big svg{width:84px;height:84px}
.cj-btn.go{background:#3E9B4F}.cj-btn.stop{background:#D94B3D}.cj-btn.back{background:#F2C230}.cj-btn.horn{background:#2F6FC0}
.cj-btn.doors{background:#8B5CC7}.cj-btn.points{background:#5B6B7A}.cj-btn.brake{background:#D94B3D}
.cj-btn[hidden]{display:none}
.cj-btn:disabled{opacity:.45}
.cj-lever{display:flex;flex-direction:column;gap:6px;padding:8px;background:#fffffff2;border-radius:24px;box-shadow:0 4px 0 #0002}
.cj-notch{width:80px;height:64px;border:0;border-radius:16px;background:#E8ECF2;font-size:32px;font-weight:700;color:#2B2B33}
.cj-notch.on{background:#3E9B4F;color:#fff}
.cj-notch.zero.on{background:#5B6B7A}
.cj-col{display:flex;flex-direction:column;gap:12px;align-items:center}
.cj-point::after{content:'';position:absolute;inset:-12px;border-radius:inherit;border:7px solid #FFD43B;animation:cjpulse 1s ease-in-out infinite;pointer-events:none}
.cj-card .eq{font-size:44px;font-weight:700;padding:0 2px}
.cj-card .pay{display:flex;align-items:center;gap:4px;font-size:40px;font-weight:700;color:#A85A2A}
.cj-card svg{flex:none}
@media (max-height:520px){
.cj-card{min-height:64px;padding:6px 10px;gap:6px;border-radius:20px;top:max(8px,env(safe-area-inset-top))}
.cj-card img{width:52px;height:52px}
.cj-card .arrow{width:28px;height:28px}
.cj-card .eq{font-size:30px}.cj-card .pay{font-size:28px}
.cj-toot{top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right))}
.cj-toot-face{width:72px;height:72px;border-radius:22px;padding:4px}
.cj-toot[data-mode=on-request] .cj-toot-face{width:64px;height:64px}
.cj-bubble{font-size:18px;min-height:56px;padding:6px 6px 6px 12px;max-width:min(320px,40vw)}
.cj-ear{width:64px;height:64px}
.cj-dial{width:104px;height:104px;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom))}
.cj-dial .num{font-size:42px}
.cj-dial .lim{width:44px;height:44px;font-size:21px;border-width:6px}
.cj-strip{left:126px;bottom:18px;height:56px}
.cj-strip .line{top:25px}.cj-strip .zone{top:14px}.cj-strip .dot{top:10px}
.cj-strip .goal{width:44px;height:44px;top:6px}
.cj-pad{right:max(14px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));gap:8px}
.cj-btn.big{width:96px;height:96px;border-radius:30px}
.cj-btn.big svg{width:60px;height:60px}
.cj-btn svg{width:44px;height:44px}
.cj-lever{gap:4px;padding:6px}.cj-notch{width:68px;height:64px;font-size:26px}
.cj-col{gap:8px}
}
@media (max-height:430px){body.cj-driving .ticket-badge:not(.low){left:max(14px,env(safe-area-inset-left));right:auto;transform:none;top:calc(max(8px,env(safe-area-inset-top)) + 136px)}}
.cj-tin{position:absolute;left:14px;top:136px;display:flex;align-items:center;gap:6px;padding:6px 16px 6px 8px;background:#fffffff2;border-radius:22px;box-shadow:0 4px 0 #0002;font-size:34px;font-weight:700;color:#A85A2A;min-height:56px}
.cj-tin.bump{animation:cjbump .25s ease-out}
@keyframes cjbump{50%{transform:scale(1.12)}}
.cj-load{position:absolute;left:50%;top:22%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 22px;background:#fffffff2;border-radius:28px;box-shadow:0 5px 0 #0002;pointer-events:auto}
.cj-load .big{font-size:56px;font-weight:700;line-height:1}
.cj-load .row{display:flex;align-items:center;gap:12px}
.cj-sum{display:flex;align-items:center;gap:10px;font-size:48px;font-weight:700;color:#2B2B33}
.cj-sum .c{color:#A85A2A}
.cj-tinrow{display:flex;align-items:flex-end;gap:10px;min-height:84px}
.cj-tinrow .drops{display:flex;flex-wrap:wrap;gap:3px;max-width:340px}
.cj-goal{display:flex;align-items:center;gap:10px;font-size:24px;font-weight:700}
.cj-goal .bar{width:200px;height:22px;border-radius:11px;background:#E4E4EA;overflow:hidden}
.cj-goal .fill{height:100%;background:#3E9B4F;border-radius:11px}
@keyframes cjpulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(1.08)}}
@media (prefers-reduced-motion: reduce){.cj-point::after{animation:none}}
.cj-done{position:absolute;inset:0;display:grid;place-items:center;background:#0004;pointer-events:auto}
.cj-done .panel{background:#fff;border-radius:36px;padding:28px 36px;display:flex;flex-direction:column;align-items:center;gap:18px;box-shadow:0 8px 0 #0003;max-width:90vw}
.cj-done .stars{display:flex;gap:14px}
.cj-done .stars svg{width:96px;height:96px}
.cj-done .why{display:flex;gap:18px}
.cj-done .why div{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:20px;font-weight:600}
.cj-done .why svg{width:56px;height:56px}
`;

export const ICONS = {
  go: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 12l30 20-30 20z" fill="#fff"/></svg>`,
  // A raised flat hand: stop.
  stop: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 30V14a4 4 0 018 0v12V10a4 4 0 018 0v16V12a4 4 0 018 0v18 -8a4 4 0 018 0v16c0 12-8 20-18 20h-2c-8 0-12-4-16-10l-8-12a4 4 0 016-5l6 6z" fill="#fff"/></svg>`,
  back: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M44 12L14 32l30 20z" fill="#2B2B33"/><rect x="44" y="26" width="10" height="12" rx="3" fill="#2B2B33"/></svg>`,
  horn: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 26h10l26-14v40L18 38H8z" fill="#fff"/><path d="M50 22q6 10 0 20" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`,
  doors: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="10" width="44" height="46" rx="4" fill="none" stroke="#fff" stroke-width="5"/><rect x="14" y="14" width="14" height="38" fill="#fff"/><rect x="36" y="14" width="14" height="38" fill="#fff"/><path d="M30 34h-6m10 0h6" stroke="#8B5CC7" stroke-width="4"/></svg>`,
  brake: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="22" fill="none" stroke="#fff" stroke-width="7"/><rect x="28" y="16" width="8" height="32" rx="3" fill="#fff"/></svg>`,
  pointsL: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 58V30Q32 14 14 10" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M6 12l14-8 0 14z" fill="#fff"/><path d="M32 30V8" stroke="#fff4" stroke-width="5" stroke-linecap="round"/></svg>`,
  pointsR: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 58V30Q32 14 50 10" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M58 12l-14-8 0 14z" fill="#fff"/><path d="M32 30V8" stroke="#fff4" stroke-width="5" stroke-linecap="round"/></svg>`,
  pointsS: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 58V8" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M24 14l8-10 8 10z" fill="#fff"/></svg>`,
  arrow: `<svg class="arrow" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 20h22M20 10l10 10-10 10" stroke="#2B2B33" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  engine: `<svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true"><rect x="10" y="30" width="44" height="26" rx="6" fill="#3E9B4F"/><rect x="44" y="16" width="26" height="40" rx="5" fill="#2F7A3D"/><rect x="50" y="22" width="14" height="12" rx="3" fill="#BFE6FF"/><rect x="16" y="20" width="10" height="12" rx="2" fill="#2B2B33"/><circle cx="22" cy="62" r="8" fill="#2B2B33"/><circle cx="44" cy="62" r="8" fill="#2B2B33"/><circle cx="62" cy="62" r="8" fill="#2B2B33"/></svg>`,
  star: (on: boolean) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6l13 28 30 3-23 20 7 30-27-16-27 16 7-30L7 37l30-3z" fill="${on ? '#FFC93C' : '#E2E2E8'}" stroke="${on ? '#E0A200' : '#C9C9D2'}" stroke-width="5" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="#3E9B4F"/><path d="M15 29l9 9 17-19" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  careful: `<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="#fff" stroke="#E03C31" stroke-width="6"/><text x="28" y="38" font-family="Fredoka,system-ui" font-weight="700" font-size="28" text-anchor="middle" fill="#2B2B33">2</text></svg>`,
  aim: `<svg viewBox="0 0 56 56" aria-hidden="true"><rect x="4" y="22" width="48" height="12" rx="6" fill="#7ED957"/><path d="M28 8l5 10 11 1-8 7 2 11-10-6-10 6 2-11-8-7 11-1z" fill="#FFC93C"/></svg>`,
  again: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 12l30 20-30 20z" fill="#fff"/></svg>`,
};

let styled = false;

export interface Hud {
  el: HTMLElement;
  toot: TootView;
  /** Show a job card: pictures read left to right. */
  setCard(items: (string | HTMLElement)[], speakText: string): void;
  /** Redraw from the cab, every frame. */
  update(): void;
  showDone(stars: number, why: { careful: boolean; star: boolean }, extra: HTMLElement | null, onAgain: () => void): void;
  /** The stop picture at the end of the strip. */
  setGoalPicture(img: HTMLImageElement | null): void;
  /** The Copper tin count (top left). */
  setCoppers(n: number, bump?: boolean): void;
  /** The counting panel while people or loads go on and off. */
  showLoad(content: HTMLElement): void;
  hideLoad(): void;
  hideDone(): void;
  /** Speak the card again (tap on the card). */
  onCard: () => void;
  dispose(): void;
}

export function stopImage(region: Region, stopId: string, platform: number) {
  const stop = region.stops.stops.find((s) => s.id === stopId)!;
  const img = document.createElement('img');
  img.src = (stopSignTexture(stop, platform).image as HTMLCanvasElement).toDataURL();
  img.alt = stop.name;
  return img;
}

export function mountHud(parent: HTMLElement, cab: Cab, opts: { units: 'numbers' | 'mph'; unit: number; tickHz: number }): Hud {
  if (!styled) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); styled = true; }
  const el = document.createElement('div');
  el.className = 'cj-hud';
  parent.appendChild(el);

  const card = document.createElement('button');
  card.className = 'cj-card';
  card.type = 'button';
  card.setAttribute('aria-label', 'The job. Tap to hear it again');
  el.appendChild(card);

  const toot = mountToot(el);

  const tin = document.createElement('div');
  tin.className = 'cj-tin';
  tin.setAttribute('role', 'img');
  tin.innerHTML = `${COIN(44)}<span class="n">0</span>`;
  el.appendChild(tin);
  const tinNum = tin.querySelector<HTMLElement>('.n')!;
  let load: HTMLElement | null = null;

  const dial = document.createElement('div');
  dial.className = 'cj-dial';
  dial.setAttribute('aria-hidden', 'true');
  dial.innerHTML = `<svg viewBox="0 0 150 150"><path d="M33 117 A60 60 0 1 1 117 117" stroke="#E4E4EA" stroke-width="14" fill="none" stroke-linecap="round"/><path class="needle" d="M33 117 A60 60 0 1 1 117 117" stroke="#3E9B4F" stroke-width="14" fill="none" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg><div class="num">0</div><div class="lim"></div>`;
  el.appendChild(dial);
  const needle = dial.querySelector('.needle')!;
  const num = dial.querySelector<HTMLElement>('.num')!;
  const lim = dial.querySelector<HTMLElement>('.lim')!;

  const strip = document.createElement('div');
  strip.className = 'cj-strip';
  strip.setAttribute('aria-hidden', 'true');
  strip.innerHTML = `<div class="line"></div><div class="zone"></div><div class="dot">${ICONS.engine.replace('width="84" height="84"', 'width="40" height="36"')}</div><div class="goal"></div>`;
  el.appendChild(strip);
  const dot = strip.querySelector<HTMLElement>('.dot')!;
  const zone = strip.querySelector<HTMLElement>('.zone')!;
  const goal = strip.querySelector<HTMLElement>('.goal')!;

  const pad = document.createElement('div');
  pad.className = 'cj-pad';
  el.appendChild(pad);

  const buttons: Partial<Record<Control, HTMLButtonElement>> = {};
  const make = (c: Control, cls: string, icon: string, label: string, onPress: () => void, hold?: (down: boolean) => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `cj-btn ${cls}`;
    b.innerHTML = icon;
    b.setAttribute('aria-label', label);
    if (hold) {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('down'); hold(true); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { if (b.classList.contains('down')) { b.classList.remove('down'); hold(false); } });
      b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); hold(true); b.classList.add('down'); } });
      b.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { hold(false); b.classList.remove('down'); } });
    } else b.addEventListener('click', onPress);
    buttons[c] = b;
    return b;
  };

  const notches: HTMLButtonElement[] = [];
  const build = () => {
    pad.replaceChildren();
    notches.length = 0;
    for (const k of Object.keys(buttons)) delete buttons[k as Control];
    const back = make('back', 'back', ICONS.back, 'Back up', () => cab.back());
    if (cab.stage === 1) {
      pad.append(back, make('stop', 'stop big', ICONS.stop, 'Stop', () => cab.stop()), make('go', 'go big', ICONS.go, 'Go', () => cab.go()));
      return;
    }
    const col = document.createElement('div');
    col.className = 'cj-col';
    if (cab.stage === 3) {
      col.append(make('points', 'points', ICONS.pointsS, 'Change the points', () => cab.flipPoints()),
        make('horn', 'horn', ICONS.horn, 'Horn', () => cab.horn()),
        make('doors', 'doors', ICONS.doors, 'Doors', () => cab.doors()));
    }
    col.append(back);
    const lever = document.createElement('div');
    lever.className = 'cj-lever';
    lever.setAttribute('role', 'radiogroup');
    lever.setAttribute('aria-label', 'Speed lever');
    for (let n = cab.maxNotch; n >= 0; n--) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `cj-notch${n === 0 ? ' zero' : ''}`;
      b.textContent = String(n);
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', n === 0 ? 'Lever off' : `Lever ${n}`);
      b.addEventListener('click', () => cab.setLever(n));
      notches[n] = b;
      lever.appendChild(b);
    }
    buttons.lever = lever as unknown as HTMLButtonElement;
    pad.append(col, lever, make('brake', 'brake big', ICONS.brake, 'Brake (hold)', () => {}, (d) => cab.setBrake(d)));
  };
  build();
  let builtStage = cab.stage;

  let done: HTMLElement | null = null;
  const hud: Hud = {
    el, toot,
    onCard: () => {},
    setCard(items, speakText) {
      card.replaceChildren();
      // Pictures read left to right with arrows between; '=' puts an equals sign before the pay.
      let prev: unknown = null;
      for (const it of items) {
        if (it === '=') { card.insertAdjacentHTML('beforeend', '<span class="eq" aria-hidden="true">=</span>'); prev = it; continue; }
        if (prev !== null && prev !== '=') card.insertAdjacentHTML('beforeend', ICONS.arrow);
        if (typeof it === 'string') card.insertAdjacentHTML('beforeend', it); else card.appendChild(it);
        prev = it;
      }
      card.dataset.say = speakText;
    },
    setGoalPicture(img) { goal.replaceChildren(); if (img) goal.appendChild(img.cloneNode() as HTMLElement); },
    setCoppers(n, bump = false) {
      tinNum.textContent = String(n);
      tin.setAttribute('aria-label', `${n} Coppers`);
      if (bump) { tin.classList.remove('bump'); void tin.offsetWidth; tin.classList.add('bump'); }
    },
    showLoad(content) { hud.hideLoad(); load = document.createElement('div'); load.className = 'cj-load'; load.setAttribute('role', 'status'); load.append(content); el.appendChild(load); },
    hideLoad() { load?.remove(); load = null; },
    update() {
      if (cab.stage !== builtStage) { build(); builtStage = cab.stage; }
      const tr = cab.tr;
      const speed = tr.v / opts.unit;
      const shown = opts.units === 'mph' ? Math.round(speed * 10) : Math.round(speed);
      if (num.textContent !== String(shown)) num.textContent = String(shown);
      const frac = Math.min(1, speed / Math.max(1, tr.spec.speed));
      needle.setAttribute('stroke-dasharray', `${(frac * 100).toFixed(1)} 100`);
      needle.setAttribute('visibility', frac > 0.01 ? 'visible' : 'hidden');
      // The speed sign we are under, if any.
      const front = tr.trail[tr.trail.length - 1];
      const limit = cab.sim.t.edges[front.edge].limit as number | undefined;
      lim.classList.toggle('on', limit !== undefined);
      if (limit !== undefined) lim.textContent = String(opts.units === 'mph' ? limit * 10 : limit);
      dial.classList.toggle('over', limit !== undefined && tr.v > limit * opts.unit + 0.02);
      // The strip: the last 12 cells to the star.
      const d = cab.toStar();
      const span = 12;
      const k = Number.isFinite(d) ? 1 - Math.max(0, Math.min(span, d)) / span : 0;
      dot.style.left = `calc(40px + (100% - 100px) * ${k.toFixed(3)})`;
      const z = 0.9 / span;
      zone.style.left = `calc(40px + (100% - 100px) * ${(1 - z).toFixed(3)})`;
      zone.style.width = `calc((100% - 100px) * ${(z * 2).toFixed(3)})`;
      strip.style.visibility = cab.target ? 'visible' : 'hidden';
      // Which buttons can be pressed now, and which one Toot points at.
      const showBack = cab.hint === 'back' || (cab.lastStop !== null && !cab.lastStop.inZone && cab.toStar() < 0);
      if (buttons.back) buttons.back.hidden = !showBack;
      notches.forEach((b, n) => { b.classList.toggle('on', cab.lever === n); b.setAttribute('aria-checked', String(cab.lever === n)); });
      if (buttons.points) {
        const p = cab.pointsAhead();
        buttons.points.hidden = !p;
        if (p) {
          buttons.points.disabled = p.locked;
          const icon = p.set === 0 ? ICONS.pointsS : ICONS.pointsR;
          if (buttons.points.dataset.set !== String(p.set)) { buttons.points.innerHTML = icon; buttons.points.dataset.set = String(p.set); }
        }
      }
      const pointing = toot.mode === 'points' ? cab.hint : null;
      for (const [c, b] of Object.entries(buttons)) b!.classList.toggle('cj-point', c === pointing);
    },
    showDone(stars, why, extra, onAgain) {
      hud.hideDone();
      done = document.createElement('div');
      done.className = 'cj-done';
      const again = document.createElement('button');
      again.type = 'button';
      again.className = 'cj-btn go big';
      again.innerHTML = ICONS.again;
      again.setAttribute('aria-label', 'Next job');
      again.addEventListener('click', onAgain);
      done.innerHTML = `<div class="panel"><div class="stars" role="img" aria-label="${stars} stars">${[1, 2, 3].map((i) => ICONS.star(i <= stars)).join('')}</div>
        <div class="why"><div>${ICONS.check}</div><div style="opacity:${why.careful ? 1 : 0.3}">${ICONS.careful}</div><div style="opacity:${why.star ? 1 : 0.3}">${ICONS.aim}</div></div></div>`;
      const panel = done.querySelector('.panel')!;
      if (extra) panel.appendChild(extra);
      panel.appendChild(again);
      el.appendChild(done);
      again.focus();
    },
    hideDone() { done?.remove(); done = null; },
    dispose() { el.remove(); },
  };
  card.addEventListener('click', () => hud.onCard());
  return hud;
}
