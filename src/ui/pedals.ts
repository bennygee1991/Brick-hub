/**
 * Accelerate and brake pedals for the driving games, bottom right, where a
 * thumb rests. They press the shared `go` and `brake` inputs, so a gamepad's
 * triggers do the same. The game's other buttons move up above them.
 */
import { input } from '../core/input';
import { h } from './dom';

const GO = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 14l26 18-26 18z" fill="#fff"/><path d="M10 20l14 12-14 12z" fill="#fff" opacity=".7"/></svg>`;
const BRAKE = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="14" width="36" height="36" rx="6" fill="#fff"/></svg>`;

export function pedals(parent: HTMLElement): () => void {
  const wrap = h('div', { class: 'pedals' });
  const make = (button: 'go' | 'brake', label: string, colour: string, icon: string) => {
    const b = h('button', { class: `btn pedal ${colour} ${button}`, type: 'button', 'aria-label': label, html: icon });
    const down = (e: Event) => { e.preventDefault(); b.classList.add('down'); input.setTouchButton(button, true); };
    const up = () => { b.classList.remove('down'); input.setTouchButton(button, false); };
    b.addEventListener('pointerdown', down);
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
    return h('div', { class: 'tcell' }, b, h('span', { class: 'cap', 'aria-hidden': 'true' }, label));
  };
  wrap.append(make('brake', 'Brake', 'red', BRAKE), make('go', 'Go', 'green', GO));
  // Inside the touch layer, so they show and hide with the other touch buttons
  (parent.querySelector('.touch') ?? parent).append(wrap);
  parent.classList.add('has-pedals');
  // The first-time hand hint now sits over the Go pedal: say so
  const hint = parent.querySelector('.touch .thint.press span');
  if (hint) hint.textContent = 'Hold Go to drive';
  return () => { input.setTouchButton('go', false); input.setTouchButton('brake', false); wrap.remove(); parent.classList.remove('has-pedals'); };
}
