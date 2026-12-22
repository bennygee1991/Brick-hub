/**
 * Dragon's Secret story cards: a moving picture, one or two sentences, read
 * aloud, and a big Next button. Used for the start, each Dragon Coin and the
 * three endings. Wren is they/them in all copy, and Ember is she.
 */
import { PAL as CPAL } from '../../core/palette';
import { sfx } from '../../core/audio';
import { button, h } from '../../ui/dom';
import { hush, speak } from '../../homework/speech';
import { drawBackground, drawBoss, drawDoor, drawDragonCoin, drawEmber, drawScale, drawWren, INK, star } from './draw';
import type { BossId, Theme } from './levels';
import type { Boss } from './sim';

export type Scene =
  | 'mountain' | 'door' | 'keepers' | 'wren' | 'clues' | 'coin' | 'opening' | 'sleeping' | 'waking' | 'ride'
  | 'shards' | 'stars' | 'golden' | 'golden_ride';

export interface Card { scene: Scene; text: string; boss?: BossId; theme?: Theme; coins?: number }

export const INTRO: Card[] = [
  { scene: 'mountain', text: 'Long ago, a friendly dragon called Ember lived inside Ember Mountain. Every night, the mountain glowed.' },
  { scene: 'door', text: 'One day the glow went out. A great round door rolled shut, and nobody has seen Ember since.' },
  { scene: 'keepers', text: 'Six castle Keepers each guard a Dragon Coin. Only all six coins can open the door.' },
  { scene: 'wren', text: 'Wren the explorer packs a map, a scarf and a big hat. "I\'m going to find that dragon!"' },
  { scene: 'clues', text: 'Find 3 Dragon Scales in every level. And look out for Clue Stones: they tell you where secrets hide!' },
];

const KEEPER_LINES: Record<BossId, string> = {
  bristle: 'Sir Bristle bows. "Well jumped, explorer! The first Dragon Coin is yours."',
  pinchy: 'Queen Pinchy claps her claws. "Snip snap! You earned it. Here is the second coin."',
  brrr: 'Big Brrr gives a huge, chilly hug. "Brrrilliant! Take the third coin."',
  croak: 'Captain Croak salutes. "Ribbit! Ship-shape jumping. The fourth coin is yours."',
  spore: 'Professor Spore wakes with a yawn. "Remarkable! The fifth coin, as promised."',
  bluster: 'Baron Bluster puffs out a cheer. "Whoosh! The last Dragon Coin. Now go to the mountain!"',
};

export const coinCard = (boss: BossId, coins: number, theme: Theme): Card => ({ scene: 'coin', text: KEEPER_LINES[boss], boss, coins, theme });

export const ENDING_WAKE: Card[] = [
  { scene: 'opening', text: 'Wren puts the six Dragon Coins into the great round door. Click, click, click... and it rolls open!' },
  { scene: 'sleeping', text: 'Inside, curled up around a warm glowing stone, is a dragon. Her name is Ember.' },
  { scene: 'waking', text: 'Ember opens one sleepy eye. "Oh! A visitor! I was waiting for a friend brave enough to find me."' },
  { scene: 'ride', text: 'Ember gives Wren a ride home, high over all six worlds. Everyone waves!' },
];
export const ENDING_WAKE_TAIL: Card = { scene: 'mountain', text: 'The end... or is it? Ember has a secret. Find all six Star Shards to learn it! And now you can fly every level as Ember.' };

export const ENDING_SECRET: Card[] = [
  { scene: 'shards', text: 'Wren holds up the six Star Shards. Ember gasps. "You found them! Now I can tell you my secret."' },
  { scene: 'stars', text: '"Every night I fly up and light the stars. These shards fell from the sky, and I was too sad to fly." Together they put every star back.' },
];
export const ENDING_SECRET_TAIL: Card = { scene: 'stars', text: 'The whole kingdom looks up and cheers. The end! Find every Dragon Scale for the golden ending.' };

export const ENDING_GOLDEN: Card[] = [
  { scene: 'golden', text: 'Wren gives Ember every Dragon Scale. Ember shines like new gold. "Now you are a Dragon Friend forever!"' },
  { scene: 'golden_ride', text: 'Ember makes Wren a golden coat, and every night a golden explorer and a dragon ride the sky together. The very end!' },
];

// ---------------------------------------------------------------- pictures

function fakeBoss(id: BossId): Boss {
  const size: Record<BossId, [number, number]> = { bristle: [2.2, 1.8], pinchy: [2.6, 1.6], brrr: [2.4, 2.6], croak: [2.4, 1.8], spore: [1.8, 2.4], bluster: [3, 2] };
  return { id, x: 0, y: 0, w: size[id][0], h: size[id][1], vx: 0, vy: 0, hp: 0, maxHp: 3, state: 'giveup', t: 0, dir: -1, vulnerable: false, hurtT: 0, pace: 1, cycle: 0, onGround: true, extra: 0, intro: 0, fired: false };
}

function nightSky(c: CanvasRenderingContext2D, W: number, H: number, t: number, stars: number) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, CPAL.night); g.addColorStop(1, CPAL.plum);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < stars; i++) {
    const x = ((i * 97) % 100) / 100 * W, y = ((i * 53) % 60) / 100 * H;
    star(c, x, y, 6 + (i % 3) * 2, 3, CPAL.butter, CPAL.butter, t + i);
  }
}

function mountain(c: CanvasRenderingContext2D, W: number, H: number, glow: number) {
  c.fillStyle = CPAL.plum;
  c.beginPath(); c.moveTo(W * 0.1, H); c.lineTo(W * 0.5, H * 0.18); c.lineTo(W * 0.9, H); c.fill();
  c.fillStyle = CPAL.cream; c.beginPath(); c.moveTo(W * 0.42, H * 0.33); c.lineTo(W * 0.5, H * 0.18); c.lineTo(W * 0.58, H * 0.33); c.lineTo(W * 0.53, H * 0.3); c.lineTo(W * 0.5, H * 0.35); c.lineTo(W * 0.46, H * 0.3); c.fill();
  if (glow > 0) { c.globalAlpha = glow * 0.5; c.fillStyle = CPAL.peach; c.beginPath(); c.arc(W * 0.5, H * 0.7, H * 0.25, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
}

export function drawScene(c: CanvasRenderingContext2D, card: Card, W: number, H: number, t: number) {
  const S = H / 6;
  c.clearRect(0, 0, W, H);
  const ground = (col: string) => { c.fillStyle = col; c.fillRect(0, H * 0.84, W, H * 0.16); };
  switch (card.scene) {
    case 'mountain':
      nightSky(c, W, H, t, 14); mountain(c, W, H, 0.6 + 0.4 * Math.sin(t * 2));
      drawEmber(c, W * 0.5, H * 0.72, S * 0.9, { facing: 1, t, speed: 0, air: false, cap: false, glide: false, sleepy: true });
      break;
    case 'door':
      nightSky(c, W, H, t, 6); mountain(c, W, H, 0);
      drawDoor(c, W * 0.5, H * 0.86, S * 0.55, 0, 0, t);
      break;
    case 'keepers': {
      drawBackground(c, 'castle', t * 0.3, W, H, S, t); ground(CPAL.stone);
      (['bristle', 'pinchy', 'brrr', 'croak', 'spore', 'bluster'] as BossId[]).forEach((id, i) => {
        const b = fakeBoss(id); b.state = 'a';
        const s = S * 0.42;
        drawBoss(c, b, W * (0.1 + i * 0.145) - (b.w * s) / 2, H * 0.84 - b.h * s - (id === 'bluster' ? S * 0.6 : 0), s, t);
        drawDragonCoin(c, W * (0.1 + i * 0.145), H * 0.2 + Math.sin(t * 2 + i) * 6, S * 0.22, t + i);
      });
      break;
    }
    case 'wren':
      drawBackground(c, 'meadow', t * 0.4, W, H, S, t); ground(CPAL.grass);
      drawWren(c, W * 0.42, H * 0.86, S * 1.4, { facing: 1, t, speed: 0, air: false, cap: false, glide: false });
      // A map on the ground
      c.fillStyle = CPAL.ivory; c.fillRect(W * 0.55, H * 0.74, S * 1.2, S * 0.7); c.strokeStyle = CPAL.wood; c.lineWidth = 4; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(W * 0.56, H * 0.84); c.lineTo(W * 0.55 + S * 1.1, H * 0.76); c.stroke(); c.setLineDash([]);
      star(c, W * 0.55 + S * 1.1, H * 0.76, 10, 4, CPAL.red, CPAL.red);
      break;
    case 'clues':
      drawBackground(c, 'meadow', t * 0.4, W, H, S, t); ground(CPAL.grass);
      drawScale(c, W * 0.25, H * 0.45, S * 0.5, t);
      drawScale(c, W * 0.38, H * 0.38, S * 0.5, t + 1);
      drawScale(c, W * 0.51, H * 0.45, S * 0.5, t + 2);
      // A clue stone
      c.fillStyle = CPAL.steel; c.beginPath(); c.roundRect(W * 0.7, H * 0.55, S * 0.9, S * 1.1, S * 0.4); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.strokeStyle = CPAL.teal; c.lineWidth = 6; c.beginPath(); c.ellipse(W * 0.7 + S * 0.45, H * 0.55 + S * 0.45, S * 0.28, S * 0.15, 0, 0, Math.PI * 2); c.stroke();
      drawWren(c, W * 0.62, H * 0.86, S * 1.1, { facing: 1, t, speed: 0, air: false, cap: false, glide: false });
      break;
    case 'coin': {
      drawBackground(c, 'castle', 0, W, H, S, t); ground(CPAL.stone);
      const b = fakeBoss(card.boss ?? 'bristle');
      const s = S * 0.75;
      drawBoss(c, b, W * 0.32 - (b.w * s) / 2, H * 0.84 - b.h * s, s, t);
      drawWren(c, W * 0.66, H * 0.86, S * 1.1, { facing: -1, t, speed: 0, air: false, cap: false, glide: false });
      drawDragonCoin(c, W * 0.5, H * 0.35 + Math.sin(t * 2) * 8, S * 0.5, t);
      for (let i = 0; i < 6; i++) {
        const x = W * 0.5 + (i - 2.5) * S * 0.5;
        if (i < (card.coins ?? 0)) drawDragonCoin(c, x, H * 0.1, S * 0.18, t + i);
        else { c.beginPath(); c.arc(x, H * 0.1, S * 0.16, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill(); }
      }
      break;
    }
    case 'opening': {
      nightSky(c, W, H, t, 6); mountain(c, W, H, 0.3);
      const open = Math.max(0, Math.min(1, (t - 1.5) / 2));
      drawDoor(c, W * 0.5, H * 0.86, S * 0.55, Math.min(6, Math.floor(t * 4)), open, t);
      drawWren(c, W * 0.28, H * 0.9, S * 0.8, { facing: 1, t, speed: 0, air: false, cap: false, glide: false });
      break;
    }
    case 'sleeping': case 'waking': {
      const g = c.createRadialGradient(W * 0.5, H * 0.7, 10, W * 0.5, H * 0.7, W * 0.6);
      g.addColorStop(0, CPAL.butter); g.addColorStop(1, CPAL.plum);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = CPAL.butter; c.beginPath(); c.arc(W * 0.5, H * 0.8, S * 0.5, 0, Math.PI * 2); c.fill();
      drawEmber(c, W * 0.5, H * 0.88, S * 1.8, { facing: -1, t, speed: 0, air: false, cap: false, glide: false, sleepy: card.scene === 'sleeping' });
      drawWren(c, W * 0.2, H * 0.9, S * 0.9, { facing: 1, t, speed: 0, air: false, cap: false, glide: false });
      if (card.scene === 'sleeping') { c.fillStyle = CPAL.white; c.font = `bold ${S * 0.4}px Fredoka, sans-serif`; c.fillText('z', W * 0.62, H * 0.3 - (t * 20) % 30); c.fillText('z', W * 0.67, H * 0.22 - (t * 20) % 30); }
      break;
    }
    case 'ride': case 'golden_ride': {
      const gold = card.scene === 'golden_ride';
      if (gold) nightSky(c, W, H, t, 30);
      else drawBackground(c, 'sky', t * 3, W, H, S * 0.8, t);
      const y = H * 0.55 + Math.sin(t * 2) * 12;
      drawEmber(c, W * 0.5, y, S * 1.5, { facing: 1, t, speed: 0, air: true, cap: false, glide: false, golden: gold });
      drawWren(c, W * 0.5 - S * 0.1, y - S * 1.2, S * 0.75, { facing: 1, t, speed: 0, air: false, cap: false, glide: false, golden: gold });
      break;
    }
    case 'shards': case 'stars': {
      nightSky(c, W, H, t, card.scene === 'stars' ? 40 : 4);
      for (let i = 0; i < 6; i++) star(c, W * (0.2 + i * 0.12), H * 0.3 + Math.sin(t * 2 + i) * 10, S * 0.25, S * 0.11, CPAL.yellow, CPAL.orange, t + i);
      drawEmber(c, W * 0.6, H * 0.9, S * 1.4, { facing: -1, t, speed: 0, air: card.scene === 'stars', cap: false, glide: false });
      drawWren(c, W * 0.3, H * 0.92, S * 0.9, { facing: 1, t, speed: 0, air: false, cap: false, glide: false });
      break;
    }
    case 'golden': {
      nightSky(c, W, H, t, 20);
      for (let i = 0; i < 12; i++) { const a = t + (i / 12) * Math.PI * 2; drawScale(c, W * 0.5 + Math.cos(a) * S * 2, H * 0.55 + Math.sin(a) * S * 1.2, S * 0.2, t + i); }
      drawEmber(c, W * 0.5, H * 0.85, S * 1.5, { facing: -1, t, speed: 0, air: false, cap: false, glide: false, golden: true });
      drawWren(c, W * 0.25, H * 0.9, S * 0.9, { facing: 1, t, speed: 0, air: false, cap: false, glide: false, golden: true });
      break;
    }
  }
}

/** Shows cards one after another. Returns a function that closes them. */
export function storyCards(parent: HTMLElement, cards: Card[], onDone: () => void): () => void {
  const wrap = h('div', { class: 'panel dragon-story', role: 'dialog', 'aria-label': 'Story' });
  const canvas = h('canvas', { class: 'story-pic', 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const text = h('p', { class: 'story-text', 'aria-live': 'polite' });
  const dots = h('div', { class: 'story-dots', 'aria-hidden': 'true' });
  const sayBtn = button({ icon: 'soundOn', aria: 'Read it again', colour: 'white', round: true, onClick: () => speak(cards[i].text) });
  const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => go(i + 1) });
  const card = h('div', { class: 'card story-card' }, canvas, text, h('div', { class: 'row' }, sayBtn, next), dots);
  wrap.append(card);
  parent.append(wrap);
  let i = 0, t0 = performance.now(), raf = 0, closed = false;
  const c = canvas.getContext('2d')!;
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
  };
  const frame = () => {
    if (closed) return;
    if (canvas.width < 2) fit();
    drawScene(c, cards[i], canvas.width, canvas.height, (performance.now() - t0) / 1000);
    raf = requestAnimationFrame(frame);
  };
  const go = (n: number) => {
    if (n >= cards.length) { close(); onDone(); return; }
    i = n; t0 = performance.now();
    text.textContent = cards[i].text;
    dots.replaceChildren(...cards.map((_, k) => h('i', { class: k === i ? 'on' : '' })));
    (next.lastChild as Text).textContent = i === cards.length - 1 ? 'OK' : 'Next';
    sfx('whoosh');
    speak(cards[i].text);
    next.focus({ preventScroll: true });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); onDone(); }
  };
  const close = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); hush(); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', fit); wrap.remove(); };
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', fit);
  requestAnimationFrame(() => { fit(); go(0); frame(); });
  return close;
}
