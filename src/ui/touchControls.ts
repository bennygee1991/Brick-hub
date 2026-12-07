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
]): () => void {
  const root = h('div', { class: 'touch' });
  const zone = h('div', { class: 'stick-zone', 'aria-hidden': 'true' });
  const stick = h('div', { class: 'stick' }, h('div', { class: 'knob' }));
  stick.style.display = 'none';
  zone.append(stick);
  const knob = stick.firstElementChild as HTMLElement;
  const R = 60;
  let pid: number | null = null;
  let ox = 0, oy = 0;

  zone.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    pid = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    const r = zone.getBoundingClientRect();
    ox = e.clientX - r.left; oy = e.clientY - r.top;
    stick.style.left = `${ox}px`; stick.style.top = `${oy}px`;
    stick.style.display = 'block';
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const r = zone.getBoundingClientRect();
    let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    input.setTouchStick(dx / R, -dy / R);
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    pid = null;
    stick.style.display = 'none';
    knob.style.transform = '';
    input.setTouchStick(0, 0);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);

  const buttons = h('div', { class: 'buttons' });
  for (const d of defs) {
    const b = h('button', { class: `btn round tbtn ${d.colour} ${d.small ? 'small' : ''}`, 'aria-label': d.label, type: 'button' }, d.label);
    const down = (e: Event) => { e.preventDefault(); b.classList.add('down'); input.setTouchButton(d.button, true); };
    const up = () => { b.classList.remove('down'); input.setTouchButton(d.button, false); };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
    buttons.append(b);
  }
  root.append(zone, buttons);
  parent.append(root);

  const show = () => { root.style.display = input.device === 'touch' ? '' : 'none'; };
  show();
  const off = input.onDeviceChange(show);
  return () => { off(); root.remove(); input.setTouchStick(0, 0); };
}
