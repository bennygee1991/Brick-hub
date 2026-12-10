/**
 * A quiet grown-ups check for Bible Quest: hold the button for 3 seconds,
 * then type the 4-digit PIN if the family has one. Works by touch (press and
 * hold) and keyboard (hold Enter or Space). Makes no sound.
 */
import { fam, pinMatches } from '../family/family';
import { bqButton, el, ICONS } from './ui';

const HOLD_MS = 3000;

export function quietGate(host: HTMLElement, question: string, onOk: () => void, onCancel: () => void = () => {}): void {
  const fill = el('span', { class: 'bq-hold-fill' });
  const hold = el('button', { class: 'bq-btn bq-hold', type: 'button', 'aria-label': 'Grown-up: hold for 3 seconds' },
    fill, el('span', { class: 'bq-ico', html: ICONS.hand }), el('span', { class: 'bq-word' }, 'Hold for 3 seconds'));
  const card = el('div', { class: 'bq-confirm-card bq-gate-card' }, el('h2', {}, 'Grown-ups'), el('p', {}, question));
  const box = el('div', { class: 'bq-confirm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Grown-ups' }, card);
  const cancel = bqButton({ icon: ICONS.cross, label: 'Not yet', onClick: () => { stop(); box.remove(); onCancel(); } });
  card.append(el('div', { class: 'bq-confirm-row' }, cancel, hold));

  let started = 0, raf = 0;
  const tick = () => {
    const f = Math.min(1, (performance.now() - started) / HOLD_MS);
    fill.style.width = `${f * 100}%`;
    if (f >= 1) { stop(); passed(); return; }
    raf = requestAnimationFrame(tick);
  };
  const start = () => { if (started) return; started = performance.now(); raf = requestAnimationFrame(tick); };
  function stop() { cancelAnimationFrame(raf); started = 0; fill.style.width = '0'; }
  hold.addEventListener('pointerdown', (e) => { e.preventDefault(); start(); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) hold.addEventListener(ev, stop);
  hold.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(); } });
  hold.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') stop(); });
  hold.addEventListener('contextmenu', (e) => e.preventDefault());

  function passed() {
    if (!fam().family.pin) { box.remove(); onOk(); return; }
    let typed = '';
    const dots = el('div', { class: 'pin-dots', 'aria-live': 'polite' });
    const msg = el('p', { class: 'pin-msg' }, ' ');
    const draw = () => dots.replaceChildren(...[0, 1, 2, 3].map((i) => el('i', { class: i < typed.length ? 'on' : '' })));
    const press = (k: string) => {
      typed = k === 'del' ? typed.slice(0, -1) : typed.length < 4 ? typed + k : typed;
      draw();
      if (typed.length === 4) {
        if (pinMatches(typed)) { box.remove(); onOk(); return; }
        msg.textContent = 'Not quite. Try again.';
        typed = ''; setTimeout(draw, 250);
      }
    };
    const pad = el('div', { class: 'bq-pin' });
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'x']) {
      if (k === 'x') { pad.append(bqButton({ icon: ICONS.cross, label: 'Cancel', showLabel: false, onClick: () => { box.remove(); onCancel(); } })); continue; }
      pad.append(k === 'del' ? bqButton({ icon: ICONS.back, label: 'Rub out', showLabel: false, onClick: () => press('del') }) : bqButton({ label: k, onClick: () => press(k) }));
    }
    card.replaceChildren(el('h2', {}, 'Grown-ups PIN'), dots, msg, pad);
    draw();
    (pad.querySelector('button') as HTMLElement).focus();
  }
  host.append(box);
  hold.focus();
}
