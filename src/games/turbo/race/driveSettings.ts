/** The rows of the Steering card, the same in town and in a race. Kept for each player on this tablet. */
import { button, h } from '../../../ui/dom';
import { askForTilt, type DriveControls, type Feel, type SteerMode } from './driveControls';

const CAR = (scale: number) => `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="translate(32 50) scale(${scale})"><path d="M-26-8q0-10 10-10h4l6-10q1-2 4-2h10q3 0 4 2l5 10h3q8 0 8 8v2q0 4-4 4h-46q-4 0-4-4z" fill="#E5484D"/><path d="M-6-18l4-8h7v8zM8-26h5l4 8h-9z" fill="#BFE6FF"/><circle cx="-14" cy="-3" r="8" fill="#23324A"/><circle cx="15" cy="-3" r="8" fill="#23324A"/><circle cx="-14" cy="-3" r="3" fill="#FFFFFF"/><circle cx="15" cy="-3" r="3" fill="#FFFFFF"/></g></svg>`;

export function steeringRows(controls: DriveControls): HTMLElement {
  const p = controls.prefs;
  const seg = <T extends string>(label: string, opts: [T, string, string?][], cur: T, set: (v: T) => void) => {
    const row = h('div', { class: 'row', role: 'group', 'aria-label': label }, h('b', {}, label));
    for (const [v, text, pic] of opts) {
      const b = button({ label: text, colour: 'white' });
      if (pic) b.prepend(h('span', { class: 'pic', html: pic }));
      b.classList.toggle('on', v === cur); b.setAttribute('aria-pressed', String(v === cur));
      b.addEventListener('click', async () => {
        if (v === 'tilt' && !(await askForTilt())) { b.textContent = 'No tilt here'; return; }
        set(v); row.querySelectorAll('.btn').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      });
      row.append(b);
    }
    return row;
  };
  return h('div', { class: 'tt-settings' },
    seg<'on' | 'off'>('Little Driver', [['on', 'On', CAR(0.72)], ['off', 'Off', CAR(1.1)]], p.littleDriver ? 'on' : 'off', (v) => controls.setPrefs({ littleDriver: v === 'on' })),
    seg<SteerMode>('Steer with', [['wheel', 'Wheel'], ['buttons', 'Arrows'], ['tilt', 'Tilt']], p.steer, (v) => { controls.setPrefs({ steer: v }); controls.recentre(); }),
    seg<Feel>('Feel', [['gentle', 'Gentle'], ['normal', 'Normal'], ['quick', 'Quick']], p.feel, (v) => controls.setPrefs({ feel: v })),
    seg<'right' | 'left'>('Pedals', [['right', 'Right'], ['left', 'Left']], p.lefty ? 'left' : 'right', (v) => controls.setPrefs({ lefty: v === 'left' })),
    ...('vibrate' in navigator ? [seg<'on' | 'off'>('Buzz', [['on', 'On'], ['off', 'Off']], p.buzz ? 'on' : 'off', (v) => { controls.setPrefs({ buzz: v === 'on' }); controls.buzz(); })] : []),
    seg<'on' | 'off'>('Auto go', [['on', 'On'], ['off', 'Off']], p.autoGo ? 'on' : 'off', (v) => controls.setPrefs({ autoGo: v === 'on' })),
  );
}
