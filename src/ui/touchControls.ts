/**
 * On-screen controls, the same in every game.
 *
 * Left: a thumb stick that is always visible, with arrows on it, so children
 * know where their thumb goes. Touch anywhere in the left zone and it jumps to
 * the thumb; let go and it slides home. A grown-up can swap it for an
 * arrow pad (fixed in place, 8 directions, always full speed).
 *
 * Right: big round buttons, each with a picture of what it does and a word
 * underneath. The first few times a child plays, a pulsing hand shows where
 * the thumbs go.
 *
 * Hidden when a keyboard or gamepad is being used, shown again on the next touch.
 */
import { dress, picture } from '../core/spriteImage';
import { input, type Button } from '../core/input';
import { getSave } from '../core/state';
import { h } from './dom';

export interface TouchButtonDef {
  button: Button;
  /** Spoken name and the word under the button. */
  label: string;
  colour: string;
  small?: boolean;
  /** Width in px at the medium size. A grown-up's Small or Large still applies. */
  size?: number;
  /** Picture (SVG markup). If missing, a picture is chosen from the label. */
  icon?: string;
}

/** Takes the controls away. `setButton` changes a button while playing, as its job changes. */
export type TouchPad = (() => void) & { setButton(b: Button, to: { icon?: string; label?: string; glow?: boolean }): void };

export type ControlStyle = 'stick' | 'arrows';
export const controlStyle = (): ControlStyle => (getSave().settings.controls === 'arrows' ? 'arrows' : 'stick');

/** The grown-up's control choices (size, stick feel, left-handed, show/hide), with defaults. */
export function touchPrefs() {
  const s = getSave().settings;
  return {
    size: s.controlSize ?? 'medium',
    feel: s.stickFeel ?? 'normal',
    lefty: !!s.lefty,
    show: s.touchShow ?? 'auto',
  } as const;
}
/** Stick throw in px for each feel: a longer throw is gentler. */
export const STICK_THROW = { gentle: 80, normal: 60, quick: 44 } as const;
/** Classes for any game's own on-screen pad, so size and handedness apply there too. */
export const touchClasses = () => { const t = touchPrefs(); return `size-${t.size}${t.lefty ? ' lefty' : ''}`; };
/** Whether on-screen controls should show right now (for games with their own pads). */
export const touchVisible = () => { const t = touchPrefs(); return t.show === 'always' || (t.show === 'auto' && input.device === 'touch'); };

const svg = (body: string) => `<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
const W = '#fff';
/** Pictures for the common actions. Games can pass their own. */
export const ACTION_ICONS: Record<string, string> = {
  jump: svg(`<path d="M32 8L14 30h11v14h14V30h11z" fill="${W}" stroke="${W}" stroke-width="3" stroke-linejoin="round"/><path d="M16 54q16-8 32 0" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round" opacity=".75"/>`),
  spin: svg(`<path d="M32 12a20 20 0 1 1-17.3 10" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round"/><path d="M8 14l7 12 11-7z" fill="${W}" stroke="${W}" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="7" fill="${W}"/>`),
  bonk: svg(`<path d="M32 58L14 36h11V20h14v16h11z" fill="${W}" stroke="${W}" stroke-width="3" stroke-linejoin="round"/><path d="M12 6l2.4 5 5.4.7-4 3.8 1 5.5-4.8-2.7L7.2 21l1-5.5-4-3.8 5.4-.7zM52 6l2.4 5 5.4.7-4 3.8 1 5.5-4.8-2.7-4.8 2.7 1-5.5-4-3.8 5.4-.7z" fill="${W}"/>`),
  go: svg(`<path d="M22 14c0-3 3.2-4.8 5.8-3.3l24 15.6c2.4 1.5 2.4 5 0 6.5l-24 15.6C25.2 49.9 22 48 22 45z" fill="${W}"/>`),
};
const ICON_FOR: Record<string, string> = { jump: 'jump', hop: 'jump', spin: 'spin', bonk: 'bonk' };
const iconFor = (d: TouchButtonDef) => d.icon ?? ACTION_ICONS[ICON_FOR[d.label.toLowerCase()] ?? 'go'];

const HAND = svg(picture('shared/hand/hand_still', 34, 34, 62, `<path d="M26 30V12a5 5 0 0 1 10 0v16l12 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H30c-3 0-5-1-7-4l-9-12c-2-3 0-7 4-7 2 0 4 1 5 3l3 4z" fill="#fff" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/>`));
const HINT_KEY = 'bricktown_touch_hints';
/** How many times the "thumbs go here" hand shows before it stops. */
export const HINT_TIMES = 3;

export function touchControls(parent: HTMLElement, defs: TouchButtonDef[] = [
  { button: 'b', label: 'Spin', colour: 'orange', small: true },
  { button: 'a', label: 'Jump', colour: 'green' },
], opts: { onTap?: (e: PointerEvent) => void; /** No stick (button-only games). */ noStick?: boolean; /** 'arrows': two big buttons, left and right, in place of the stick. For the youngest, in side-on games. */ mode?: 'stick' | 'arrows'; /** Anywhere on the buttons' half of the screen presses this one too. */ tapHalf?: Button } = {}): TouchPad {
  const style = controlStyle();
  const prefs = touchPrefs();
  const root = h('div', { class: `touch ${style === 'arrows' ? 'arrows' : ''} ${touchClasses()}` });
  const zone = h('div', { class: 'stick-zone', 'aria-hidden': 'true' });
  const stick = h('div', { class: 'stick rest' },
    h('span', { class: 'arr up' }), h('span', { class: 'arr down' }), h('span', { class: 'arr left' }), h('span', { class: 'arr right' }),
    h('div', { class: 'knob' }));
  zone.append(stick);
  const knob = stick.querySelector('.knob') as HTMLElement;
  /** Stick throw in px; the arrow pad uses the same size. */
  const R = style === 'arrows' ? 60 : STICK_THROW[prefs.feel];
  let pid: number | null = null;
  let ox = 0, oy = 0, sx = 0, sy = 0, t0 = 0;
  /** Small wobbles of a resting thumb do nothing; past that the stick ramps up smoothly. */
  const DEAD = 0.14;

  const home = () => {
    // The resting place: bottom-left, clear of the screen edge and the iPhone notch
    stick.style.left = ''; stick.style.top = '';
    stick.classList.add('rest');
  };
  const lit = (x: number, y: number) => {
    stick.querySelector('.up')!.classList.toggle('on', y > 0.3);
    stick.querySelector('.down')!.classList.toggle('on', y < -0.3);
    stick.querySelector('.left')!.classList.toggle('on', x < -0.3);
    stick.querySelector('.right')!.classList.toggle('on', x > 0.3);
  };
  const release = () => {
    if (pid !== null && zone.hasPointerCapture?.(pid)) { try { zone.releasePointerCapture(pid); } catch { /* already gone */ } }
    pid = null;
    stick.classList.remove('held');
    knob.style.transform = '';
    lit(0, 0);
    input.setTouchStick(0, 0);
    if (style === 'stick') home();
  };

  const centre = () => {
    const r = zone.getBoundingClientRect(), s = stick.getBoundingClientRect();
    return { x: s.left + s.width / 2 - r.left, y: s.top + s.height / 2 - r.top };
  };
  const apply = (dx: number, dy: number) => {
    if (style === 'arrows') {
      // Arrow pad: 8 directions, full speed, nothing in the middle
      const len = Math.hypot(dx, dy);
      if (len < R * 0.22) { knob.style.transform = ''; lit(0, 0); input.setTouchStick(0, 0); return; }
      const a = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      const x = Math.round(Math.cos(a) * 100) / 100, y = Math.round(Math.sin(a) * 100) / 100;
      knob.style.transform = `translate(${x * R * 0.45}px, ${-y * R * 0.45}px)`;
      lit(x, y); input.setTouchStick(x, y);
      return;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const m = Math.min(1, Math.hypot(dx, dy) / R);
    const k = m < DEAD ? 0 : (m - DEAD) / (1 - DEAD) / Math.max(m, 1e-6);
    const x = (dx / R) * k, y = (-dy / R) * k;
    lit(x, y); input.setTouchStick(x, y);
  };

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    // A new thumb always wins. If the last touch's "lift" was lost (a pop-up
    // appeared, the browser grabbed the gesture), the stick must not stay deaf.
    if (pid !== null) release();
    pid = e.pointerId;
    try { zone.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const r = zone.getBoundingClientRect();
    sx = e.clientX; sy = e.clientY; t0 = e.timeStamp;
    stick.classList.add('held');
    hideHint(0);
    if (style === 'stick') {
      ox = e.clientX - r.left; oy = e.clientY - r.top;
      stick.classList.remove('rest');
      stick.style.left = `${ox}px`; stick.style.top = `${oy}px`;
      apply(0, 0);
    } else {
      const c = centre(); ox = c.x; oy = c.y;
      apply(e.clientX - r.left - ox, e.clientY - r.top - oy);
    }
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const r = zone.getBoundingClientRect();
    let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
    if (style === 'stick') {
      const len = Math.hypot(dx, dy);
      if (len > R) {
        // The stick slides along under the thumb, so it never gets stuck at the edge
        const over = len - R;
        ox += (dx / len) * over; oy += (dy / len) * over;
        stick.style.left = `${ox}px`; stick.style.top = `${oy}px`;
        dx = (dx / len) * R; dy = (dy / len) * R;
      }
    }
    apply(dx, dy);
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    release();
    // A quick tap (not a push) can mean "walk there" in the village
    if (opts.onTap && e.type === 'pointerup' && e.timeStamp - t0 < 300 && Math.hypot(e.clientX - sx, e.clientY - sy) < 12) opts.onTap(e);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', end);
  // Belt and braces: anything that steals focus or hides the page lets go of the stick
  let letWalk = (_finger?: number) => {};
  const letGo = () => { release(); letWalk(); };
  const onVis = () => { if (document.hidden) letGo(); };
  window.addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', onVis);
  // A finger lifted outside the zone while capture was lost still ends the push
  const winUp = (e: PointerEvent) => { if (e.pointerId === pid) end(e); if (pushing.has(e.pointerId)) letWalk(e.pointerId); };
  window.addEventListener('pointerup', winUp, true);
  window.addEventListener('pointercancel', winUp, true);

  // Tap anywhere on the other half: for little fingers that miss the button
  const half = opts.tapHalf ? h('div', { class: 'tap-half', 'aria-hidden': 'true' }) : null;
  if (half) {
    const b = opts.tapHalf!;
    let finger: number | null = null;
    half.addEventListener('pointerdown', (e) => { e.preventDefault(); finger = e.pointerId; input.setTouchButton(b, true); hideHint(1); });
    const up = (e: PointerEvent) => { if (e.pointerId !== finger) return; finger = null; input.setTouchButton(b, false); };
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) half.addEventListener(ev, up);
    root.append(half);
  }

  const cells = new Map<Button, { b: HTMLElement; cap: HTMLElement }>();
  const buttons = h('div', { class: 'buttons' });
  for (const d of defs) {
    const b = h('button', { class: `btn round tbtn ${d.colour} ${d.small ? 'small' : ''}`, 'aria-label': d.label, type: 'button', html: iconFor(d) });
    const down = (e: Event) => { e.preventDefault(); b.classList.add('down'); input.setTouchButton(d.button, true); hideHint(1); };
    const up = () => { b.classList.remove('down'); input.setTouchButton(d.button, false); };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    if (d.size) { b.classList.add('sized'); b.style.setProperty('--px', `${d.size}px`); }
    // The word sits outside the button, so games that swap the picture keep it
    const cap = h('span', { class: 'cap', 'aria-hidden': 'true' }, d.label);
    cells.set(d.button, { b, cap });
    buttons.append(h('div', { class: `tcell ${d.small ? 'small' : ''}` }, b, cap));
  }
  // Two big arrows: left and right, always full speed. Sliding a thumb from one to the other works too
  const walk = opts.mode === 'arrows' ? h('div', { class: 'walkers' }) : null;
  const pushing = new Map<number, -1 | 1>();
  if (walk) {
    root.classList.add('walk');
    const ways = ([-1, 1] as const).map((way) => ({ way, b: h('button', { class: 'btn round tbtn blue walker', type: 'button', 'aria-label': way < 0 ? 'Left' : 'Right', html: svg(`<path d="${way < 0 ? 'M42 10L16 32l26 22z' : 'M22 10l26 22-26 22z'}" fill="${W}" stroke="${W}" stroke-width="7" stroke-linejoin="round"/>`) }) }));
    const push = () => { const last = [...pushing.values()].pop() ?? 0; ways.forEach((x) => x.b.classList.toggle('down', x.way === last)); input.setTouchStick(last, 0); };
    const at = (e: PointerEvent): -1 | 1 => { const r = walk.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
    walk.addEventListener('pointerdown', (e) => {
      e.preventDefault(); hideHint(0);
      const on = ways.find((x) => x.b.contains(e.target as Node))?.way ?? at(e);
      try { walk.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      pushing.set(e.pointerId, on); push();
    });
    walk.addEventListener('pointermove', (e) => { if (!pushing.has(e.pointerId) || at(e) === pushing.get(e.pointerId)) return; pushing.set(e.pointerId, at(e)); push(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) walk.addEventListener(ev, (e) => { if (pushing.delete(e.pointerId)) push(); });
    walk.append(...ways.map((x) => x.b));
    letWalk = (finger) => { if (finger === undefined) pushing.clear(); else pushing.delete(finger); push(); };
    root.append(walk);
  }
  if (opts.noStick || walk) zone.style.display = 'none';
  root.append(zone, buttons);

  // First-time hints: a hand on the stick and one on the main button
  const hints: HTMLElement[] = [];
  let shown = 0;
  try { shown = Number(localStorage.getItem(HINT_KEY) ?? 0) || 0; } catch { /* private mode */ }
  if (shown < HINT_TIMES) {
    if (!opts.noStick) hints.push(h('div', { class: 'thint move', 'aria-hidden': 'true', html: HAND }, h('span', {}, walk || style === 'arrows' ? 'Press the arrows' : 'Thumb here to move')));
    const main = defs[defs.length - 1];
    if (main) hints.push(h('div', { class: 'thint press', 'aria-hidden': 'true', html: HAND }, h('span', {}, `Tap to ${main.label.toLowerCase()}`)));
    root.append(...hints);
    void dress(root);
    try { localStorage.setItem(HINT_KEY, String(shown + 1)); } catch { /* private mode */ }
  }
  function hideHint(i: number) {
    const el = opts.noStick ? hints[i - 1] : hints[i];
    if (el) el.classList.add('gone');
  }
  const hintTimer = window.setTimeout(() => hints.forEach((x) => x.classList.add('gone')), 9000);

  parent.append(root);

  const show = () => { root.style.display = touchVisible() ? '' : 'none'; };
  show();
  const off = input.onDeviceChange(show);
  const close = () => {
    if (half) input.setTouchButton(opts.tapHalf!, false);
    off(); release(); root.remove(); clearTimeout(hintTimer);
    window.removeEventListener('blur', letGo);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pointerup', winUp, true);
    window.removeEventListener('pointercancel', winUp, true);
  };
  return Object.assign(close, {
    setButton(id: Button, to: { icon?: string; label?: string; glow?: boolean }) {
      const c = cells.get(id);
      if (!c) return;
      if (to.icon !== undefined) c.b.innerHTML = to.icon;
      if (to.label !== undefined) { c.cap.textContent = to.label; c.b.setAttribute('aria-label', to.label); }
      if (to.glow !== undefined) c.b.classList.toggle('glow', to.glow);
    },
  });
}
