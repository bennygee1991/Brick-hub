/** On-screen HUD for Bolt's Big Rescue: bolts, Tinkerbot slots, gear, hearts, Pip's speech. */
import { gamePause } from '../../core/engine';
import { hush, sayAgainButton, speak, type SpeakOpts } from '../../core/speak';
import { h } from '../../ui/dom';
import { button } from '../../ui/dom';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

export const boltIcon = svg(`<path d="M32 6l22 12.7v26.6L32 58 10 45.3V18.7z" fill="#F5A524"/><path d="M32 10l18.5 10.7v22.6L32 54 13.5 43.3V20.7z" fill="#FFD84D"/><circle cx="32" cy="32" r="9" fill="#C98A12"/><ellipse cx="24" cy="20" rx="6" ry="3" fill="#FFF7C8" opacity=".8"/>`);
export const gearIcon = (on: boolean) => svg(`<g fill="${on ? '#FFD84D' : '#CBD5E1'}" stroke="${on ? '#C98A12' : '#94A3B8'}" stroke-width="3">${Array.from({ length: 8 }, (_, i) => `<rect x="27" y="4" width="10" height="14" rx="3" transform="rotate(${i * 45} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="19"/></g><circle cx="32" cy="32" r="7" fill="#fff"/>`);
export const robotHead = (colour: string, on: boolean) => svg(`<rect x="30" y="4" width="4" height="10" fill="#2F3B52"/><circle cx="32" cy="6" r="5" fill="${on ? '#FFD84D' : '#CBD5E1'}"/><rect x="8" y="14" width="48" height="40" rx="15" fill="${on ? colour : '#E2E8F0'}"/><rect x="14" y="21" width="36" height="25" rx="10" fill="${on ? '#17324D' : '#CBD5E1'}"/>${on ? '<ellipse cx="24" cy="32" rx="4" ry="5" fill="#7DF9FF"/><ellipse cx="40" cy="32" rx="4" ry="5" fill="#7DF9FF"/><path d="M26 39q6 5 12 0" stroke="#7DF9FF" stroke-width="3" fill="none" stroke-linecap="round"/>' : ''}`);
export const heartIcon = (on: boolean, infinite = false) => svg(`<path d="M32 54C14 41 6 32 6 21a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 11-8 20-26 33z" fill="${on ? '#F2729B' : '#E2E8F0'}" stroke="${on ? '#C94F78' : '#CBD5E1'}" stroke-width="3"/>${infinite ? '<path d="M22 30c4-6 8-6 10 0s6 6 10 0c-4 6-8 6-10 0s-6-6-10 0z" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' : '<ellipse cx="20" cy="20" rx="5" ry="3" fill="#fff" opacity=".6"/>'}`);
export const pipIcon = svg(`<circle cx="32" cy="34" r="22" fill="#F5A524"/><circle cx="32" cy="34" r="13" fill="#17324D"/><circle cx="32" cy="34" r="6" fill="#7DF9FF"/><rect x="30" y="4" width="4" height="9" fill="#2F3B52"/><rect x="12" y="3" width="40" height="4" rx="2" fill="#2F3B52"/>`);
export const lockIcon = svg(`<rect x="14" y="28" width="36" height="28" rx="8" fill="#94A3B8"/><path d="M22 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#94A3B8" stroke-width="7"/><circle cx="32" cy="40" r="4" fill="#fff"/>`);

const el = (markup: string) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild as HTMLElement; };

export interface Hud {
  root: HTMLElement;
  setBolts(n: number): void;
  setRescued(ids: string[]): void;
  setGear(on: boolean): void;
  setHearts(n: number, max: number, infinite: boolean): void;
  /** Pip says it, in the bubble and aloud. Small words like "Whoops!" are chatter: dropped if Pip is already talking. */
  say(text: string, ms?: number, priority?: SpeakOpts['priority']): void;
  dispose(): void;
}

export function createHud(parent: HTMLElement, o: { bots: { id: string; colour: string }[]; gear: boolean; /** Show the hearts (not in the hub). */ hearts: boolean; onHome: () => void; homeLabel: string }): Hud {
  const root = h('div', { class: 'topbar' });
  const boltsText = h('span', {}, '0');
  const bolts = h('div', { class: 'pill', 'aria-label': 'bolts' }, el(boltIcon), boltsText);
  const bots = h('div', { class: 'pill', style: 'gap:2px;padding:6px 12px', 'aria-label': 'Tinkerbots' });
  const gear = h('div', {});
  if (o.gear) bots.append(gear);
  const hearts = h('div', { class: 'pill', style: 'gap:0;padding:6px 10px', 'aria-label': 'hearts' });
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'blue', round: true, onClick: o.onHome });
  root.append(bolts);
  if (o.bots.length) root.append(bots);
  root.append(h('div', { class: 'spacer' }), ...(o.hearts ? [hearts] : []), sayAgainButton(), home);
  parent.append(root);

  const bubble = h('div', { class: 'pip-bubble', role: 'status' });
  bubble.style.cssText = 'position:absolute;left:50%;bottom:28px;transform:translateX(-50%);display:none;align-items:center;gap:10px;background:#fff;border-radius:999px;padding:8px 22px 8px 8px;font-size:24px;font-weight:600;box-shadow:0 6px 0 #D6DEE8,0 10px 20px rgba(0,0,0,.2);z-index:16;max-width:90vw;pointer-events:none';
  bubble.append(el(pipIcon));
  const bubbleText = h('span', {});
  bubble.append(bubbleText);
  (bubble.firstElementChild as HTMLElement).style.cssText = 'width:44px;height:44px';
  parent.append(bubble);

  let bubbleTimer = 0;
  const slots = new Map<string, HTMLElement>();
  for (const b of o.bots) {
    const s = h('span', { style: 'display:inline-flex' });
    s.innerHTML = robotHead(b.colour, false);
    (s.firstElementChild as HTMLElement).style.cssText = 'width:40px;height:40px';
    slots.set(b.id, s);
    bots.insertBefore(s, gear);
  }
  const colours = new Map(o.bots.map((b) => [b.id, b.colour]));
  let lastBolts = 0;
  return {
    root,
    setBolts(n) {
      boltsText.textContent = String(n);
      if (n !== lastBolts) { bolts.classList.remove('bump'); void bolts.offsetWidth; bolts.classList.add('bump'); lastBolts = n; }
    },
    setRescued(ids) {
      for (const [id, s] of slots) {
        const on = ids.includes(id);
        if (s.dataset.on === String(on)) continue;
        s.dataset.on = String(on);
        s.innerHTML = robotHead(colours.get(id)!, on);
        (s.firstElementChild as HTMLElement).style.cssText = `width:40px;height:40px;${on ? 'animation:bump .4s' : ''}`;
      }
    },
    setGear(on) {
      gear.innerHTML = gearIcon(on);
      (gear.firstElementChild as HTMLElement).style.cssText = `width:40px;height:40px;margin-left:6px;${on ? 'animation:bump .4s' : ''}`;
    },
    setHearts(n, max, infinite) {
      hearts.innerHTML = '';
      if (infinite) { hearts.append(el(heartIcon(true, true))); }
      else for (let i = 0; i < max; i++) hearts.append(el(heartIcon(i < n)));
      hearts.querySelectorAll('svg').forEach((s) => ((s as unknown as HTMLElement).style.cssText = 'width:38px;height:38px'));
    },
    say(text, ms = 2600, priority = 'now') {
      // Not over the how-to-play cards, which are being read out
      if (!gamePause.on) void speak(text, { priority, voice: 'small', key: text });
      bubbleText.textContent = text;
      bubble.style.display = 'flex';
      bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = 'pop .3s cubic-bezier(.2,1.6,.4,1)';
      clearTimeout(bubbleTimer);
      bubbleTimer = window.setTimeout(() => (bubble.style.display = 'none'), ms);
    },
    dispose() { clearTimeout(bubbleTimer); hush(); root.remove(); bubble.remove(); },
  };
}
