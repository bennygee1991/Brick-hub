/** On-screen HUD for Bolt's Big Rescue: bolts, Tinkerbot slots, gear, hearts, Pip's speech. */
import { gamePause } from '../../core/engine';
import { hush, sayAgainButton, speak, type SpeakOpts } from '../../core/speak';
import { button, h, iconEl } from '../../ui/dom';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

export const boltIcon = svg(`<path d="M32 6l22 12.7v26.6L32 58 10 45.3V18.7z" fill="#F5A524"/><path d="M32 10l18.5 10.7v22.6L32 54 13.5 43.3V20.7z" fill="#FFD84D"/><circle cx="32" cy="32" r="9" fill="#F5A524"/><ellipse cx="24" cy="20" rx="6" ry="3" fill="#FFF1A8" opacity=".8"/>`);
export const gearIcon = (on: boolean) => svg(`<g fill="${on ? '#FFD84D' : '#CBD5E1'}" stroke="${on ? '#F5A524' : '#94A3B8'}" stroke-width="3">${Array.from({ length: 8 }, (_, i) => `<rect x="27" y="4" width="10" height="14" rx="3" transform="rotate(${i * 45} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="19"/></g><circle cx="32" cy="32" r="7" fill="#fff"/>`);
export const robotHead = (colour: string, on: boolean) => svg(`<rect x="30" y="4" width="4" height="10" fill="#2F3B52"/><circle cx="32" cy="6" r="5" fill="${on ? '#FFD84D' : '#CBD5E1'}"/><rect x="8" y="14" width="48" height="40" rx="15" fill="${on ? colour : '#CBD5E1'}"/><rect x="14" y="21" width="36" height="25" rx="10" fill="${on ? '#23324A' : '#94A3B8'}"/>${on ? '<ellipse cx="24" cy="32" rx="4" ry="5" fill="#7DD3FC"/><ellipse cx="40" cy="32" rx="4" ry="5" fill="#7DD3FC"/><path d="M26 39q6 5 12 0" stroke="#7DD3FC" stroke-width="3" fill="none" stroke-linecap="round"/>' : ''}`);
export const heartIcon = (on: boolean, infinite = false) => svg(`<path d="M32 54C14 41 6 32 6 21a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 11-8 20-26 33z" fill="${on ? '#F2729B' : '#CBD5E1'}" stroke="${on ? '#E5484D' : '#94A3B8'}" stroke-width="3"/>${infinite ? '<path d="M22 30c4-6 8-6 10 0s6 6 10 0c-4 6-8 6-10 0s-6-6-10 0z" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' : '<ellipse cx="20" cy="20" rx="5" ry="3" fill="#fff" opacity=".6"/>'}`);
export const pipIcon = svg(`<circle cx="32" cy="34" r="22" fill="#F5A524"/><circle cx="32" cy="34" r="13" fill="#23324A"/><circle cx="32" cy="34" r="6" fill="#7DD3FC"/><rect x="30" y="4" width="4" height="9" fill="#2F3B52"/><rect x="12" y="3" width="40" height="4" rx="2" fill="#2F3B52"/>`);
/** The three extra stamps for a level (LevelProgress.badges). */
export const BADGES = [['bolts', 'All Bolts'], ['speedy', 'Speedy'], ['nobump', 'No Bumps']] as const;
export const badgeIcon = (k: (typeof BADGES)[number][0], on: boolean) => {
  const c = on ? '#23324A' : '#94A3B8';
  const pics = {
    bolts: `<path d="M32 16l14 8v16l-14 8-14-8V24z" fill="${on ? '#F5A524' : '#CBD5E1'}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="6" fill="#FFF8EC" stroke="${c}" stroke-width="3"/>`,
    speedy: `<circle cx="34" cy="34" r="14" fill="#FFF8EC" stroke="${c}" stroke-width="3.5"/><path d="M34 34l6-7M34 16v4M29 15h10M8 28h9M6 36h9" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`,
    nobump: `<path d="M32 14l15 5v12c0 10-7 16-15 19-8-3-15-9-15-19V19z" fill="${on ? '#3BA7E8' : '#CBD5E1'}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M25 32l5 6 10-12" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  return svg(`<circle cx="32" cy="32" r="29" fill="${on ? '#FFD84D' : '#FFF8EC'}" stroke="${on ? '#F5A524' : '#CBD5E1'}" stroke-width="4"${on ? '' : ' stroke-dasharray="8 6"'}/>${pics[k]}`);
};
export const lockIcon = svg(`<rect x="14" y="28" width="36" height="28" rx="8" fill="#94A3B8"/><path d="M22 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#94A3B8" stroke-width="7"/><circle cx="32" cy="40" r="4" fill="#fff"/>`);

const HOME = `<svg viewBox="0 0 64 64" class="at-home" aria-label="home" style="position:absolute;right:-3px;bottom:-3px;width:20px;height:20px"><circle cx="32" cy="32" r="31" fill="#FFF8EC"/><path d="M32 12L10 32h7v18h30V32h7z" fill="#5DB143"/><rect x="26" y="36" width="12" height="14" rx="3" fill="#FFF8EC"/></svg>`;
const TICK = `<svg viewBox="0 0 64 64" width="20" height="20" aria-label="all found"><path d="M12 34l14 14 26-28" fill="none" stroke="#5DB143" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const el = (markup: string) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild as HTMLElement; };

/** A bubble with an arrow up and over, for Pip's Bubble Lift. */
export const LIFT_ICON = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#FFF1A8" stroke="#F5A524" stroke-width="4"/><path d="M16 42q4-20 26-17" fill="none" stroke="#23324A" stroke-width="6" stroke-linecap="round"/><path d="M37 15l14 11-16 9z" fill="#23324A"/><path d="M15 24q3-8 10-11" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/></svg>';

export interface Hud {
  root: HTMLElement;
  /** On the island, the player's coins; in a level, the bolts found on this go. */
  setBolts(n: number, placed?: number): void;
  setRescued(ids: string[]): void;
  /** These were rescued on an earlier go: each slot gets a little house. */
  setHome(ids: string[]): void;
  setGear(on: boolean): void;
  setHearts(n: number, max: number, infinite: boolean): void;
  /** Pip says it, in the bubble and aloud. Small words like "Whoops!" are chatter: dropped if Pip is already talking. */
  say(text: string, ms?: number, priority?: SpeakOpts['priority'], /** The colour of the Tinkerbot talking, if it isn't Pip. */ who?: string): void;
  dispose(): void;
}

export function createHud(parent: HTMLElement, o: { mode: 'hub' | 'level'; /** How many bolts the level has, to show how many are left. */ outOf?: number; bots: { id: string; colour: string }[]; gear: boolean; /** Show the hearts (not in the hub). */ hearts: boolean; onHome: () => void; homeLabel: string }): Hud {
  const root = h('div', { class: 'topbar' });
  const inHub = o.mode === 'hub', sign = inHub ? '' : '+';
  const boltsText = h('span', {}, `${sign}0`);
  const bolts = h('div', { class: 'pill', 'aria-label': inHub ? 'your coins' : 'bolts this time' }, inHub ? iconEl('coin') : el(boltIcon), boltsText);
  // How many of the level's own bolts are still out there: ones that pop out of grumpy things are extra
  const left = h('small', { style: 'font-size:.62em;color:var(--c-slate);margin-left:2px;display:inline-flex' }, o.outOf ? `${o.outOf} left` : '');
  if (o.outOf) bolts.append(left);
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
  bubble.style.cssText = 'position:absolute;left:50%;bottom:28px;transform:translateX(-50%);display:none;align-items:center;gap:10px;background:#fff;border-radius:999px;padding:8px 22px 8px 8px;font-size:24px;font-weight:600;box-shadow:0 6px 0 #CBD5E1,0 10px 20px rgba(0,0,0,.2);z-index:16;max-width:90vw;pointer-events:none';
  bubble.append(el(pipIcon));
  // Tap the face to hear it again; tap anywhere else to put the bubble away
  bubble.addEventListener('click', (e) => { if ((e.target as Element).closest('svg') && bubbleText.textContent) again(); });
  const bubbleText = h('span', {});
  bubble.append(bubbleText);
  (bubble.firstElementChild as HTMLElement).style.cssText = 'width:44px;height:44px';
  (bubble.firstElementChild as HTMLElement).dataset.tapToHear = '';
  parent.append(bubble);

  let bubbleTimer = 0, face: string | undefined, shown = 2600;
  const again = () => { void speak(bubbleText.textContent!, { voice: 'small' }); clearTimeout(bubbleTimer); bubbleTimer = window.setTimeout(() => (bubble.style.display = 'none'), shown); };
  const slots = new Map<string, HTMLElement>();
  for (const b of o.bots) {
    const s = h('span', { style: 'display:inline-flex' });
    s.innerHTML = robotHead(b.colour, false);
    (s.firstElementChild as HTMLElement).style.cssText = 'width:40px;height:40px';
    slots.set(b.id, s);
    bots.insertBefore(s, o.gear ? gear : null);
  }
  const homes = new Set<string>();
  const colours = new Map(o.bots.map((b) => [b.id, b.colour]));
  let lastBolts = 0;
  return {
    root,
    setBolts(n, placed = 0) {
      if (o.outOf) left.replaceChildren(placed < o.outOf ? `${o.outOf - placed} left` : el(TICK));
      boltsText.textContent = `${sign}${n}`;
      if (n !== lastBolts) { bolts.classList.remove('bump'); void bolts.offsetWidth; bolts.classList.add('bump'); lastBolts = n; }
    },
    setRescued(ids) {
      for (const [id, s] of slots) {
        const on = ids.includes(id);
        if (s.dataset.on === String(on)) continue;
        s.dataset.on = String(on);
        s.innerHTML = robotHead(colours.get(id)!, on);
        (s.firstElementChild as HTMLElement).style.cssText = `width:40px;height:40px;${on ? 'animation:bump .4s' : ''}`;
        if (homes.has(id)) s.append(el(HOME));
      }
    },
    setHome(ids) {
      for (const id of ids) { const s = slots.get(id); if (!s || homes.has(id)) continue; homes.add(id); s.style.position = 'relative'; s.append(el(HOME)); }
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
    say(text, ms = 2600, priority = 'now', who) {
      if (who !== face) { face = who; const pic = el(who ? robotHead(who, true) : pipIcon); pic.style.cssText = 'width:44px;height:44px'; pic.dataset.tapToHear = ''; bubble.firstElementChild!.replaceWith(pic); }
      // Not over the how-to-play cards, which are being read out
      if (!gamePause.on) void speak(text, { priority, voice: 'small', key: text });
      bubbleText.textContent = text; shown = ms;
      bubble.style.display = 'flex';
      bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = 'pop .3s cubic-bezier(.2,1.6,.4,1)';
      clearTimeout(bubbleTimer);
      bubbleTimer = window.setTimeout(() => (bubble.style.display = 'none'), ms);
    },
    dispose() { clearTimeout(bubbleTimer); hush(); root.remove(); bubble.remove(); },
  };
}
