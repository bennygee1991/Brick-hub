/**
 * Turbo Town driving controls, mobile first.
 *
 * Bottom left: a steering wheel, for everyone (bigger for a Little Driver). Put a thumb on it and slide left or
 * right; the wheel turns with you and springs back when you let go. A
 * grown-up can swap it for two big arrow buttons, or for tilting the tablet.
 * Bottom right: Go and Brake pedals, Drift (hold) and Boost (tap, three bars).
 *
 * Everything feeds the shared input layer (core/input.ts), so the keyboard
 * and a gamepad work the same way: arrows or WASD steer, Up/W go, Down/S
 * brake, Space drift, Shift boost; gamepad stick, triggers, A drift, B boost.
 */
import { dress, picture } from '../../../core/spriteImage';
import { difficultyOf, type Difficulty } from '../../../core/difficulty';
import { input } from '../../../core/input';
import { activePlayer } from '../../../core/state';
import type { Profile } from '../../../core/types';
import { h } from '../../../ui/dom';
import { touchVisible } from '../../../ui/touchControls';
import type { DriveInput } from './kart';
import './drive.css';

export type SteerMode = 'wheel' | 'buttons' | 'tilt';
export type Feel = 'gentle' | 'normal' | 'quick';
export interface DrivePrefs {
  steer: SteerMode; feel: Feel; autoGo: boolean;
  /** The easiest way to drive: only steering, Go and Brake on the screen; boosts fire by themselves. */
  littleDriver: boolean;
  /** Left-handed: steering on the right, pedals on the left. */
  lefty: boolean;
  /** A tiny buzz on bumps and boosts, on devices that can. */
  buzz: boolean;
}
/** How everyone starts, until they or a grown-up choose. Little Driver is on for Easy players. */
export function defaultPrefs(d: Difficulty): DrivePrefs {
  return d === 'easy' ? { steer: 'wheel', feel: 'gentle', autoGo: true, littleDriver: true, lefty: false, buzz: false } : { steer: 'wheel', feel: 'normal', autoGo: false, littleDriver: false, lefty: false, buzz: true };
}
/** Where they were kept when everyone on the tablet shared them. */
const SHARED_KEY = 'turbo_drive_prefs';
type Who = Pick<Profile, 'id' | 'difficulty' | 'assist'> | null;

/** What this player has chosen themselves (the first time, whatever the tablet's shared settings were). */
function chosen(who: Who): Partial<DrivePrefs> {
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as Partial<DrivePrefs> | null; } catch { return null; } };
  if (!who) return read(SHARED_KEY) ?? {};
  const own = read(`${SHARED_KEY}_${who.id}`);
  if (own) return own;
  const shared = read(SHARED_KEY) ?? {};
  savePrefs(shared, who);
  return shared;
}
/** Each player's own steering settings, on this tablet (one may tilt, a laptop won't). */
export function loadPrefs(who: Who = activePlayer()): DrivePrefs {
  const own = chosen(who), p = { ...defaultPrefs(who ? difficultyOf(who) : 'normal'), ...own };
  // No buzzing for a Little Driver, unless somebody chose it
  return { ...p, buzz: own.buzz ?? !p.littleDriver };
}
export function savePrefs(p: Partial<DrivePrefs>, who: Who = activePlayer()) {
  try { localStorage.setItem(who ? `${SHARED_KEY}_${who.id}` : SHARED_KEY, JSON.stringify(p)); } catch { /* private mode */ }
}

/** Thumb travel in px for full lock, and tilt in degrees for full lock. */
const THROW: Record<Feel, number> = { gentle: 80, normal: 60, quick: 42 };
const TILT: Record<Feel, number> = { gentle: 32, normal: 24, quick: 16 };

const svg = (b: string, vb = 64) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${b}</svg>`;
const WHEEL = svg(`
  <circle cx="100" cy="100" r="86" fill="none" stroke="#23324A" stroke-width="22"/>
  <circle cx="100" cy="100" r="86" fill="none" stroke="#66768D" stroke-width="12"/>
  <rect x="92" y="6" width="16" height="26" rx="5" fill="#E5484D"/>
  <path d="M24 108q76-36 152 0" fill="none" stroke="#23324A" stroke-width="20" stroke-linecap="round"/>
  <path d="M100 112v70" stroke="#23324A" stroke-width="20" stroke-linecap="round"/>
  <circle cx="100" cy="106" r="30" fill="#3BA7E8" stroke="#23324A" stroke-width="6"/>
  <rect x="86" y="94" width="28" height="22" rx="5" fill="#FFD84D"/>
  <circle cx="93" cy="99" r="3.5" fill="#E5484D"/><circle cx="107" cy="99" r="3.5" fill="#E5484D"/>`, 200);
const ARROW = (dir: 1 | -1) => svg(`<path d="${dir < 0 ? 'M40 12L14 32l26 20V40h12V24H40z' : 'M24 12l26 20-26 20V40H12V24h12z'}" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`);
const GO = svg(`<path d="M22 14c0-3 3.2-4.8 5.8-3.3l24 15.6c2.4 1.5 2.4 5 0 6.5l-24 15.6C25.2 49.9 22 48 22 45z" fill="#fff"/><path d="M8 22l10 10-10 10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`);
const BRAKE = svg(`<rect x="14" y="14" width="36" height="36" rx="7" fill="#fff"/>`);
/** Drift: a car sliding sideways with a curved trail of sparks. */
const DRIFT = svg(`<path d="M10 50q6-26 34-34" fill="none" stroke="#FFD84D" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 7"/><g transform="rotate(-35 38 34)"><rect x="24" y="26" width="28" height="15" rx="6" fill="#fff"/><rect x="30" y="20" width="14" height="9" rx="3" fill="#fff"/><circle cx="30" cy="42" r="4.5" fill="#fff" stroke="#8B5CF6" stroke-width="2"/><circle cx="47" cy="42" r="4.5" fill="#fff" stroke="#8B5CF6" stroke-width="2"/></g>`);
/** Boost: a flame. */
const BOOST = svg(`<path d="M32 6c4 10 14 14 14 28a14 14 0 0 1-28 0c0-6 3-10 6-13 0 6 3 9 6 9-2-8 0-16 2-24z" fill="#fff"/><path d="M32 30c2 5 7 7 7 13a7 7 0 0 1-14 0c0-4 3-7 5-9 0 3 1 4 2 4z" fill="#F5A524"/>`);

/** A pointing hand. */
const HAND = svg(picture('shared/hand/hand_still', 34, 34, 62, `<path d="M26 56c-6-6-12-12-14-18-1-4 4-6 7-3l6 6V13c0-6 8-6 8 0v15c1-4 8-4 8 1 1-4 8-3 8 2 1-3 7-2 7 3v10c0 8-4 12-8 16H30z" fill="#FFFFFF" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/>`));

export interface DriveControls {
  root: HTMLElement;
  /** Read the controls for this frame (call after input.update()). */
  read(): DriveInput;
  setMeter(bars: number, boosting: boolean): void;
  prefs: DrivePrefs;
  setPrefs(p: Partial<DrivePrefs>): void;
  /** A tiny buzz, for this player if they want it. */
  buzz(): void;
  /** Re-centre tilt steering on how the tablet is held right now. */
  recentre(): void;
  dispose(): void;
}

export function createDriveControls(parent: HTMLElement): DriveControls {
  const who = activePlayer();
  let prefs = loadPrefs(who);
  const root = h('div', { class: 'tt-drive' });
  parent.append(root);

  // ---- left: wheel, arrow buttons or tilt
  const left = h('div', { class: 'tt-left' });
  const wheelBox = h('div', { class: 'tt-wheel', role: 'slider', 'aria-label': 'Steering wheel: slide left or right', 'aria-valuemin': '-1', 'aria-valuemax': '1', 'aria-valuenow': '0', html: WHEEL });
  const arrows = h('div', { class: 'tt-arrows' });
  const mkArrow = (dir: 1 | -1) => {
    const b = h('button', { class: 'btn round tt-arrow blue', type: 'button', 'aria-label': dir < 0 ? 'Steer left' : 'Steer right', html: ARROW(dir) });
    return b;
  };
  const lBtn = mkArrow(-1), rBtn = mkArrow(1);
  arrows.append(lBtn, rBtn);
  const tiltChip = h('div', { class: 'tt-tilt pill', html: svg(`<rect x="14" y="10" width="36" height="44" rx="6" fill="none" stroke="#23324A" stroke-width="5" transform="rotate(-18 32 32)"/><path d="M6 46q-4-10 2-20M58 18q4 10-2 20" fill="none" stroke="#23324A" stroke-width="4" stroke-linecap="round"/>`) });
  left.append(wheelBox, arrows, tiltChip);
  // The first two times, a hand shows how the wheel is dragged (until it is)
  const handKey = `turbo_wheel_hand_${who?.id ?? ''}`;
  const handSeen = (() => { try { return Number(localStorage.getItem(handKey)) || 0; } catch { return 0; } })();
  const hand = h('span', { class: 'tt-hand', 'aria-hidden': 'true', html: HAND });
  if (handSeen < 2) { wheelBox.append(hand); void dress(hand); }
  root.append(left);

  let wheelSteer = 0, arrowSteer = 0, tiltSteer = 0;
  let wheelId: number | null = null, wheelX0 = 0;
  wheelBox.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    wheelId = e.pointerId; wheelX0 = e.clientX;
    wheelBox.setPointerCapture?.(e.pointerId);
    wheelBox.classList.add('held');
    if (hand.isConnected) { hand.remove(); try { localStorage.setItem(handKey, String(handSeen + 1)); } catch { /* private mode */ } }
  });
  wheelBox.addEventListener('pointermove', (e) => {
    if (e.pointerId !== wheelId) return;
    wheelSteer = Math.max(-1, Math.min(1, (e.clientX - wheelX0) / THROW[prefs.feel]));
  });
  const wheelUp = (e: PointerEvent) => { if (e.pointerId !== wheelId) return; wheelId = null; wheelSteer = 0; wheelBox.classList.remove('held'); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) wheelBox.addEventListener(ev, wheelUp);

  const held = new Map<HTMLElement, number>();
  const hold = (b: HTMLElement, on: () => void, off: () => void) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); held.set(b, e.pointerId); b.classList.add('down'); b.setPointerCapture?.(e.pointerId); on(); });
    const up = (e: PointerEvent) => { if (held.get(b) !== e.pointerId) return; held.delete(b); b.classList.remove('down'); off(); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(ev, up);
  };
  let lHeld = false, rHeld = false;
  const arrowsNow = () => { arrowSteer = (rHeld ? 1 : 0) - (lHeld ? 1 : 0); };
  hold(lBtn, () => { lHeld = true; arrowsNow(); }, () => { lHeld = false; arrowsNow(); });
  hold(rBtn, () => { rHeld = true; arrowsNow(); }, () => { rHeld = false; arrowsNow(); });

  // Tilt: landscape tablets turn "beta" into left/right; portrait uses "gamma"
  let tiltZero = 0, tiltRaw = 0, tiltSeen = false;
  const readTilt = (e: DeviceOrientationEvent) => {
    const angle = (screen.orientation?.angle ?? (window as { orientation?: number }).orientation ?? 0) as number;
    const v = angle === 90 ? (e.beta ?? 0) : angle === 270 || angle === -90 ? -(e.beta ?? 0) : (e.gamma ?? 0);
    tiltRaw = v;
    if (!tiltSeen) { tiltSeen = true; tiltZero = v; }
    tiltSteer = Math.max(-1, Math.min(1, (tiltRaw - tiltZero) / TILT[prefs.feel]));
  };
  let tiltOn = false;
  const setTilt = (on: boolean) => {
    if (on === tiltOn) return;
    tiltOn = on; tiltSeen = false; tiltSteer = 0;
    if (on) window.addEventListener('deviceorientation', readTilt); else window.removeEventListener('deviceorientation', readTilt);
  };

  // ---- right: pedals, drift and boost
  const right = h('div', { class: 'tt-right' });
  const mk = (cls: string, label: string, icon: string) => {
    const b = h('button', { class: `btn tt-btn ${cls}`, type: 'button', 'aria-label': label, html: icon });
    return { b, cell: h('div', { class: `tt-cell ${cls.split(' ')[0]}` }, b, h('span', { class: 'cap', 'aria-hidden': 'true' }, label)) };
  };
  const go = mk('go green', 'Go', GO), brake = mk('brake red', 'Brake', BRAKE);
  const drift = mk('drift purple round', 'Drift', DRIFT), boost = mk('boost orange round', 'Boost', BOOST);
  const bars = h('span', { class: 'tt-bars', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  boost.b.append(bars);
  hold(go.b, () => input.setTouchButton('go', true), () => input.setTouchButton('go', false));
  hold(brake.b, () => input.setTouchButton('brake', true), () => input.setTouchButton('brake', false));
  hold(drift.b, () => input.setTouchButton('a', true), () => input.setTouchButton('a', false));
  hold(boost.b, () => input.setTouchButton('b', true), () => input.setTouchButton('b', false));
  right.append(h('div', { class: 'tt-row' }, drift.cell, boost.cell), h('div', { class: 'tt-row' }, brake.cell, go.cell));
  root.append(right);

  const apply = () => {
    root.dataset.steer = prefs.steer;
    root.classList.toggle('auto-go', prefs.autoGo);
    root.classList.toggle('little', prefs.littleDriver);
    root.classList.toggle('lefty', prefs.lefty);
    // The town's map changes sides too, or it would be under the pedals
    parent.classList.toggle('tt-lefty', prefs.lefty);
    setTilt(prefs.steer === 'tilt');
  };
  const showHide = () => root.classList.toggle('on', touchVisible());
  apply(); showHide();
  const offDev = input.onDeviceChange(showHide);

  let shownSteer = 0;
  /** Little Driver's own boosts: the meter as last shown, and since when they have been driving straight. */
  let bank = 0, boosting = false, straightSince = performance.now();
  return {
    root,
    get prefs() { return prefs; },
    setPrefs(p) { const own = { ...chosen(who), ...p }; prefs = { ...prefs, ...p }; prefs.buzz = own.buzz ?? !prefs.littleDriver; savePrefs(own, who); apply(); },
    buzz() { if (prefs.buzz) navigator.vibrate?.(15); },
    recentre() { tiltSeen = false; },
    read() {
      const touchSteer = prefs.steer === 'wheel' ? wheelSteer : prefs.steer === 'buttons' ? arrowSteer : tiltSteer;
      input.setTouchStick(touchSteer, 0);
      const steer = Math.max(-1, Math.min(1, input.move.x));
      // Show the wheel turning (up to a third of a turn either way)
      shownSteer += (steer - shownSteer) * 0.35;
      const svgEl = wheelBox.firstElementChild as HTMLElement | null;
      if (svgEl) svgEl.style.transform = `rotate(${shownSteer * 120}deg)`;
      wheelBox.setAttribute('aria-valuenow', steer.toFixed(1));
      const brakeOn = input.held('brake') || input.move.y < -0.5;
      const goOn = input.held('go') || input.move.y > 0.5 || (prefs.autoGo && !brakeOn);
      const now = performance.now();
      if (!goOn || brakeOn || Math.abs(steer) > 0.15) straightSince = now;
      const treat = prefs.littleDriver && bank >= 3 && !boosting && now - straightSince > 400;
      return { steer, go: goOn ? 1 : 0, brake: brakeOn ? 1 : 0, drift: input.held('a'), boost: treat || input.pressed('b') };
    },
    setMeter(n, on) {
      bank = n; boosting = on;
      bars.querySelectorAll('i').forEach((b, j) => { const f = Math.max(0, Math.min(1, n - j)); (b as HTMLElement).style.setProperty('--f', String(f)); b.classList.toggle('full', f >= 1); });
      boost.b.classList.toggle('ready', n >= 1);
      boost.b.classList.toggle('lit', boosting);
    },
    dispose() {
      offDev(); setTilt(false);
      for (const b of ['go', 'brake', 'a', 'b'] as const) input.setTouchButton(b, false);
      input.setTouchStick(0, 0);
      root.remove();
    },
  };
}

/**
 * iPads and iPhones only send tilt after the player agrees, from a tap.
 * Returns false if tilt isn't available here.
 */
export async function askForTilt(): Promise<boolean> {
  const D = (globalThis as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
  if (!D) return false;
  if (typeof D.requestPermission === 'function') {
    try { return (await D.requestPermission()) === 'granted'; } catch { return false; }
  }
  return true;
}
