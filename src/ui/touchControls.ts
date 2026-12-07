/**
 * On-screen thumb stick (appears wherever the left thumb lands) and big
 * round A/B buttons. Feeds the shared input layer. Hidden when a keyboard or
 * gamepad is being used, shown again on the next touch.
 */
import { input, type Button } from '../core/input';
import { h } from './dom';

export interface TouchButtonDef { button: Button; label: string; colour: string; small?: boolean }

export function touchControls(parent: HTMLElement, defs: TouchButtonDef[] = [
  { button: 'b', label: 'B', colour: 'orange', small: true },
  { button: 'a', label: 'A', colour: 'green' },
], opts: { onTap?: (e: PointerEvent) => void } = {}): () => void {
  const root = h('div', { class: 'touch' });
  const zone = h('div', { class: 'stick-zone', 'aria-hidden': 'true' });
  const stick = h('div', { class: 'stick' }, h('div', { class: 'knob' }));
  stick.style.display = 'none';
  zone.append(stick);
  const knob = stick.firstElementChild as HTMLElement;
  const R = 60;
  let pid: number | null = null;
  let ox = 0, oy = 0, sx = 0, sy = 0, t0 = 0;
  /** Small wobbles of a resting thumb do nothing; past that the stick ramps up smoothly. */
  const DEAD = 0.14;

  const release = () => {
    if (pid !== null && zone.hasPointerCapture?.(pid)) { try { zone.releasePointerCapture(pid); } catch { /* already gone */ } }
    pid = null;
    stick.style.display = 'none';
    knob.style.transform = '';
    input.setTouchStick(0, 0);
  };

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    // A new thumb always wins. If the last touch's "lift" was lost (a pop-up
    // appeared, the browser grabbed the gesture), the stick must not stay deaf.
    if (pid !== null) release();
    pid = e.pointerId;
    try { zone.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const r = zone.getBoundingClientRect();
    ox = e.clientX - r.left; oy = e.clientY - r.top;
    sx = e.clientX; sy = e.clientY; t0 = performance.now();
    stick.style.left = `${ox}px`; stick.style.top = `${oy}px`;
    stick.style.display = 'block';
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const r = zone.getBoundingClientRect();
    let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
    const len = Math.hypot(dx, dy);
    if (len > R) {
      // The stick slides along under the thumb, so it never gets stuck at the edge
      const over = len - R;
      ox += (dx / len) * over; oy += (dy / len) * over;
      stick.style.left = `${ox}px`; stick.style.top = `${oy}px`;
      dx = (dx / len) * R; dy = (dy / len) * R;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const m = Math.min(1, Math.hypot(dx, dy) / R);
    const k = m < DEAD ? 0 : (m - DEAD) / (1 - DEAD) / Math.max(m, 1e-6);
    input.setTouchStick((dx / R) * k, (-dy / R) * k);
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    release();
    // A quick tap (not a push) can mean "walk there" in the village
    if (opts.onTap && e.type === 'pointerup' && performance.now() - t0 < 300 && Math.hypot(e.clientX - sx, e.clientY - sy) < 12) opts.onTap(e);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', end);
  // Belt and braces: anything that steals focus or hides the page lets go of the stick
  const letGo = () => release();
  const onVis = () => { if (document.hidden) release(); };
  window.addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', onVis);
  // A finger lifted outside the zone while capture was lost still ends the push
  const winUp = (e: PointerEvent) => { if (e.pointerId === pid) end(e); };
  window.addEventListener('pointerup', winUp, true);
  window.addEventListener('pointercancel', winUp, true);

  const buttons = h('div', { class: 'buttons' });
  for (const d of defs) {
    const b = h('button', { class: `btn round tbtn ${d.colour} ${d.small ? 'small' : ''}`, 'aria-label': d.label, type: 'button' }, d.label);
    const down = (e: Event) => { e.preventDefault(); b.classList.add('down'); input.setTouchButton(d.button, true); };
    const up = () => { b.classList.remove('down'); input.setTouchButton(d.button, false); };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    buttons.append(b);
  }
  root.append(zone, buttons);
  parent.append(root);

  const show = () => { root.style.display = input.device === 'touch' ? '' : 'none'; };
  show();
  const off = input.onDeviceChange(show);
  return () => {
    off(); release(); root.remove();
    window.removeEventListener('blur', letGo);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pointerup', winUp, true);
    window.removeEventListener('pointercancel', winUp, true);
  };
}
