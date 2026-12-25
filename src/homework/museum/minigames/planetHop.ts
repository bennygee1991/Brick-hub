/** Planet Hop: fly from planet to planet, outwards from the Sun. */
import { sfx } from '../../../core/audio';
import { EXHIBITS, orderSteps, type Create } from '../../../discovery/exhibits';
import { h } from '../../../ui/dom';
import { line, type MiniCtx } from './index';

export function planetHop(x: MiniCtx): void {
  const cr = EXHIBITS.find((e) => e.pack === 'planets')!.create as Extract<Create, { kind: 'order' }>;
  const steps = orderSteps(cr, x.young);
  const say = (k: string) => line(x, k);
  const W = 720, H = 400, n = steps.length;
  let at = 0, tries = 0, right = 0, shownAt = performance.now();
  // Rings out from a Sun on the left; each planet sits somewhere along its own ring
  const spots = steps.map((_, k) => {
    const rad = 130 + (k * (W - 215)) / Math.max(1, n - 1);
    const lane = [0.62, -0.5, 0.25, -0.72, 0.5, -0.3, 0.7, -0.55][k] * (0.85 + x.r() * 0.3);
    const y = Math.max(-1, Math.min(1, lane * 1.35)) * Math.min(145, rad * 0.62);
    return { rad, y: H / 2 + y, x: Math.sqrt(Math.max(1, rad * rad - y * y)) };
  });
  const rings = spots.map((s, k) => `<circle class="ph-ring" data-ring="${k}" cx="0" cy="${H / 2}" r="${s.rad.toFixed(1)}" fill="none" stroke="#C9A7FF" stroke-width="2.5" stroke-dasharray="4 9" stroke-linecap="round"/>`).join('');
  const stars = Array.from({ length: 40 }, (_, k) => `<circle cx="${(k * 97) % W}" cy="${(k * 61) % H}" r="${1 + (k % 3) * 0.6}" fill="#FFF1A8" opacity=".8"/>`).join('');
  const sky = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="phSky" x2="0" y2="1"><stop stop-color="#2B2F6B"/><stop offset="1" stop-color="#5B3FA8"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#phSky)"/>${stars}${rings}<circle cx="0" cy="${H / 2}" r="86" fill="#F5A524"/><circle cx="0" cy="${H / 2}" r="76" fill="#FFD84D"/></svg>`;
  const ask = h('div', { class: 'hw-asked mu-ask', 'aria-live': 'polite' });
  const rocket = h('span', { class: 'ph-rocket', html: x.game.icon, 'aria-hidden': 'true' });
  const put = (el: HTMLElement, p: { x: number; y: number }) => { el.style.left = `${(p.x / W) * 100}%`; el.style.top = `${(p.y / H) * 100}%`; };
  put(rocket, { x: 70, y: H / 2 });
  const btns = steps.map((st, k) => {
    const b = h('button', { class: 'ph-planet', type: 'button', 'aria-label': st.label, 'data-step': String(k), 'data-right': String(k === 0) }, h('span', { html: st.pic }), h('b', {}, st.label));
    put(b, spots[k]);
    b.addEventListener('click', () => tap(k, b));
    return b;
  });
  const tell = (k: string) => { ask.textContent = say(k); x.say(say(k)); x.s.setAgain(() => x.say(say(k))); };
  function tap(k: number, b: HTMLElement) {
    if (at >= n) return;
    if (k !== at) {
      tries++; sfx('wobble');
      b.classList.add('shake'); x.later(() => b.classList.remove('shake'), 400);
      if (tries >= x.plan.hintAfter) btns[at].classList.add('glow');
      tell('oops');
      return;
    }
    sfx('coin');
    if (tries === 0) right++;
    x.answered(tries === 0, (performance.now() - shownAt) / 1000);
    b.classList.remove('glow'); b.classList.add('on'); b.setAttribute('disabled', '');
    put(rocket, { x: spots[k].x, y: spots[k].y - 44 });
    at++; tries = 0; shownAt = performance.now();
    btns.forEach((q, i) => q.setAttribute('data-right', String(i === at)));
    if (at === n) { tell('end'); x.later(() => x.finish(right, n), 2600); return; }
    ask.textContent = say('next');
    x.say(`${steps[k].label}! ${say('next')}`);
  }
  x.s.main.replaceChildren(h('div', { class: 'mu-stage' }, ask, h('div', { class: 'ph-sky' }, h('div', { html: sky }), ...btns, rocket)));
  tell('start');
  btns[0].focus();
}
