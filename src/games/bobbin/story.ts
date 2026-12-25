/**
 * The story of Bobbin and the Moonscale Door: the opening, the six Story
 * Pages and the end of each world. Every card is a little moving
 * picture with one line, read aloud.
 */
import { sfx } from '../../core/audio';
import { button, h } from '../../ui/dom';
import { hush, speak } from '../../homework/speech';
import { ALL_COINS, WORLDS } from './worlds';

export type Scene =
  | 'valley' | 'door' | 'cold' | 'geese' | 'bobbin' | 'wisp'
  | 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6' | 'p7' | 'p8' | 'p9' | 'wood' | 'roofs'
  | 'p12' | 'p13' | 'p14' | 'p15' | 'p16' | 'p17' | 'p18' | 'p19' | 'p20' | 'clouds' | 'book2'
  | 'cart' | 'flapaway' | 'onward' | 'shop' | 'bridge';

export interface Card { scene: Scene; text: string; /** Dragon Coins the player has, and how many a bridge needs. */ coins?: number; need?: number }

export const INTRO: Card[] = [
  { scene: 'valley', text: 'High above the cosy village of Puddlewick lives Marmalade, a big, soft, orange dragon. Her warm hum keeps the whole valley cosy all winter.' },
  { scene: 'door', text: 'One autumn morning, Marmalade flew up to her cave on Cloudpeak, and the great round Moonscale Door rolled shut behind her.' },
  { scene: 'cold', text: 'Now the valley is getting chilly. The door only opens with Dragon Coins: Marmalade shared them with the valley folk, long ago.' },
  { scene: 'geese', text: 'But Countess Honkington, a very grand goose, is sure the dragon wants to gobble her goslings. Her goose gang has hidden every Dragon Coin!' },
  { scene: 'bobbin', text: 'Bobbin, a little mouse from the sewing shop, puts on a thimble helmet and a long teal scarf. Tiny feet, big leap!' },
  { scene: 'wisp', text: 'And Wisp the firefly comes along to help. Wisp glows brighter near a secret. Off we go!' },
];

/** One Story Page for each level of World 1, in order of the levels. */
export const PAGES: Record<string, Card> = {
  '1-1': { scene: 'p1', text: 'Story Page: Long ago, Marmalade gave a Dragon Coin to every family in the valley, for luck.' },
  '1-2': { scene: 'p2', text: 'Story Page: Every winter evening, Marmalade hummed, and the whole valley felt as warm as toast.' },
  '1-3': { scene: 'p3', text: 'Story Page: Last autumn, someone saw Marmalade carrying something round and speckly up the mountain. What could it be?' },
  '1-4': { scene: 'p4', text: 'Story Page: The geese saw it too. "She has stolen a goose egg!" honked the Countess.' },
  '1-g': { scene: 'p5', text: 'Story Page: Wisp\'s grandma says that dragons hum their warmest when they are looking after something precious.' },
  '1-f': { scene: 'p6', text: 'Story Page: A letter in curly writing. "Dear Countess, please do not worry. Love, M." The rest got rained on!' },
  '2-1': { scene: 'p7', text: 'Story Page: The owls of Whistlewood saw Marmalade fly over. She was flying very slowly, holding something very carefully.' },
  '2-2': { scene: 'p8', text: 'Story Page: A big orange scale, stuck in a branch. It is still a little bit warm!' },
  '2-3': { scene: 'p9', text: 'Story Page: Old Owl remembers: "Dragons only shut their door when they need to keep something cosy." What could it be?' },
  '3-1': { scene: 'p12', text: 'Story Page: Marmalade visited Puddlewick at night. Only Mrs Thimbleby\'s shop light was on.' },
  '3-2': { scene: 'p13', text: 'Story Page: On a washing line, a very long teal scarf. It smells of toast!' },
  '3-3': { scene: 'p14', text: 'Story Page: Chimney smoke made a picture in the sky: a heart and an egg!' },
  '3-g': { scene: 'p15', text: 'Mrs Thimbleby\'s order book says: one very big egg cosy. For M.' },
  '3-4': { scene: 'p16', text: 'The clock tower owl says dragon eggs need to be warm for one hundred days.' },
  '3-f': { scene: 'p17', text: 'The Countess flew to Cloudpeak. "I must save my goslings!" she honked.' },
  '4-1': { scene: 'p18', text: 'The goslings miss their mum. They wrote her a letter in feathers.' },
  '4-2': { scene: 'p19', text: 'From the rainbow you can see the door. It is warm to touch.' },
  '4-3': { scene: 'p20', text: 'The Countess is not cross. She is scared. Dragons are very big!' },
};
export const PAGE_ORDER = WORLDS.flatMap((w) => w.levels).filter((id) => PAGES[id]);

/** The first time Bobbin crosses the bridge into a world. */
export const WELCOME: Record<number, Card[]> = {
  2: [
    { scene: 'wood', text: 'Welcome to Whistlewood! The trees here are as tall as towers, and the wind whistles through the leaves.' },
    { scene: 'wood', text: 'Big leaves drift down when you stand on them. And if you glide into the wind, it lifts you right up!' },
  ],
  3: [
    { scene: 'roofs', text: 'Puddlewick! This is Bobbin\'s own village, all lit up for the night.' },
    { scene: 'roofs', text: 'Bobbin can run up walls, ride the washing lines and light the lanterns. Tiny feet, big leap!' },
  ],
  4: [
    { scene: 'clouds', text: 'Cloudpeak! High, high up, where the clouds are bouncy and the rainbows are for sliding.' },
    { scene: 'clouds', text: 'The Moonscale Door is at the very top. Not far now, Bobbin!' },
  ],
};

const NEXT: Record<number, string> = {
  1: 'Whistlewood is next, with giant trees and rope bridges.',
  2: 'The Puddlewick Rooftops are next.',
  3: 'Cloudpeak is next, high above the clouds.',
};
/** A world is done: what is over the next bridge, and how many Dragon Coins it needs. */
export function worldDoneCard(n: number, coins: number): Card {
  const here = WORLDS.find((w) => w.n === n)!, next = WORLDS.find((w) => w.n === n + 1);
  const intro = `${here.name} ${here.name.endsWith('s') ? 'are' : 'is'} done! ${NEXT[n] ?? ''}`.trim();
  if (!next) return { scene: 'onward', text: `${intro} Wisp says: coming soon!` };
  return { scene: 'onward', need: next.gate, coins, text: `${intro} The bridge needs ${next.gate} Dragon Coins. You have ${coins}${coins >= next.gate ? ', so it is open' : ''}!` };
}
/** Everything told when a world is completed. */
export const finaleCards = (n: number, coins: number): Card[] => [
  ...(n === 1 ? [{ scene: 'flapaway' as const, text: '"Honk! You will never catch me!" Countess Honkington flaps away over the Goose Gate, and drops something as she goes.' }] : []),
  worldDoneCard(n, coins),
];

/** Finding a hidden level. */
/** Behind the Moonscale Door: read over the scene itself in ending.ts, and again as pictures in the storybook. */
export const ENDING: Card[] = [
  { scene: 'p20', text: 'Marmalade wasn\'t hiding. She was keeping her egg warm!' },
  { scene: 'p20', text: 'The Countess honks a very big sorry.' },
  { scene: 'p20', text: 'Crack... crack... POP!' },
  { scene: 'p20', text: 'Hello, Crumpet!' },
  { scene: 'p20', text: 'Everyone has toast. The valley is warm again.' },
];
/** A promise of another book. */
export const ENDING_TEASE: Card[] = [
  { scene: 'book2', text: 'Sunset on Cloudpeak. Crumpet points a tiny wing. What is over there?' },
  { scene: 'book2', text: 'That sounds like another story, says Wisp!' },
];

export const FOUND: Record<string, Card> = {
  '3-g': { scene: 'p15', text: 'You found a secret way! Down the chimney is Moonbeam Attic, where Gran keeps all her Buttons.' },
  '1-g': { scene: 'p5', text: 'You found a secret way! The rabbit\'s burrow leads to Buttercup Glade, a hidden garden full of Buttons.' },
};

// ---------------------------------------------------------------- drawing

const INK = '#23324A';
type C = CanvasRenderingContext2D;
const circle = (c: C, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const ellipse = (c: C, x: number, y: number, rx: number, ry: number, f: string, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill(); };

function sky(c: C, W: number, H: number, top: string, bottom: string) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function hills(c: C, W: number, H: number, cols: string[], t: number) {
  cols.forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 40) c.lineTo(x, H * (0.62 + i * 0.1) + Math.sin(x / W * 6 + i * 2 + t * 0.05) * H * 0.04);
    c.lineTo(W, H); c.fill();
  });
}
function mouse(c: C, x: number, y: number, s: number, t: number, scarf = '#2EC4B6') {
  const b = Math.abs(Math.sin(t * 3)) * s * 0.04;
  // scarf tail
  c.strokeStyle = scarf; c.lineWidth = s * 0.12; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - s * 0.1, y - s * 0.55 - b); c.quadraticCurveTo(x - s * 0.6, y - s * 0.5 + Math.sin(t * 6) * s * 0.1, x - s * 0.9, y - s * 0.7 + Math.sin(t * 6 + 1) * s * 0.12); c.stroke();
  ellipse(c, x, y - s * 0.35 - b, s * 0.32, s * 0.36, '#B08968');
  ellipse(c, x + s * 0.04, y - s * 0.3 - b, s * 0.2, s * 0.24, '#FFF1DC');
  circle(c, x + s * 0.05, y - s * 0.85 - b, s * 0.3, '#B08968');
  for (const dx of [-0.24, 0.3]) { circle(c, x + s * dx, y - s * 1.12 - b, s * 0.16, '#B08968'); circle(c, x + s * dx, y - s * 1.12 - b, s * 0.1, '#F7A8B8'); }
  c.fillStyle = '#CBD5E1'; c.beginPath(); c.roundRect(x - s * 0.18, y - s * 1.28 - b, s * 0.42, s * 0.3, s * 0.1); c.fill();
  c.fillStyle = scarf; c.beginPath(); c.roundRect(x - s * 0.3, y - s * 0.62 - b, s * 0.66, s * 0.12, s * 0.06); c.fill();
  circle(c, x + s * 0.17, y - s * 0.88 - b, s * 0.05, INK);
  circle(c, x + s * 0.33, y - s * 0.8 - b, s * 0.05, '#E86A8A');
}
function dragon(c: C, x: number, y: number, s: number, t: number, asleep = false) {
  ellipse(c, x, y, s * 1.2, s * 0.75, '#F5A524');
  ellipse(c, x + s * 0.1, y + s * 0.15, s * 0.7, s * 0.45, '#FFF1A8');
  c.fillStyle = '#F5A524'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x - s * 0.8 + i * s * 0.35, y - s * 0.6); c.lineTo(x - s * 0.65 + i * s * 0.35, y - s * 0.95); c.lineTo(x - s * 0.5 + i * s * 0.35, y - s * 0.65); c.fill(); }
  circle(c, x + s * 1.1, y - s * 0.3, s * 0.5, '#F5A524');
  ellipse(c, x + s * 1.45, y - s * 0.18, s * 0.28, s * 0.2, '#FFC2A1');
  if (asleep) { c.strokeStyle = INK; c.lineWidth = s * 0.06; c.beginPath(); c.arc(x + s * 1.15, y - s * 0.42, s * 0.1, 0, Math.PI); c.stroke(); }
  else { circle(c, x + s * 1.18, y - s * 0.45, s * 0.12, '#FFFFFF'); circle(c, x + s * 1.22, y - s * 0.45, s * 0.07, INK); }
  c.fillStyle = '#FFF4DC'; c.beginPath(); c.moveTo(x + s * 0.9, y - s * 0.7); c.lineTo(x + s * 0.85, y - s * 1.1); c.lineTo(x + s * 1.05, y - s * 0.75); c.fill();
  // hum notes
  // Hum notes (or sleepy puffs) float up
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.4 + i / 3) % 1, nx = x + s * 1.6 + k * s, ny = y - s - k * s * 1.4;
    c.globalAlpha = 1 - k;
    if (asleep) circle(c, nx, ny, s * (0.08 + k * 0.1), 'rgba(255,255,255,.9)');
    else { circle(c, nx, ny, s * 0.1, '#FFFFFF'); c.fillStyle = '#FFFFFF'; c.fillRect(nx + s * 0.07, ny - s * 0.4, s * 0.04, s * 0.4); }
  }
  c.globalAlpha = 1;
}
function goose(c: C, x: number, y: number, s: number, t: number, crown = false, flap = 0) {
  const w = Math.sin(t * 14) * flap;
  ellipse(c, x, y, s * 0.75, s * 0.5, '#FFFFFF');
  ellipse(c, x - s * 0.15, y - s * 0.1 - w * s * 0.4, s * 0.5, s * 0.22, '#FFFFFF', -0.3 - w);
  c.strokeStyle = '#FFFFFF'; c.lineWidth = s * 0.25; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + s * 0.5, y - s * 0.2); c.quadraticCurveTo(x + s * 0.7, y - s * 0.8, x + s * 0.6, y - s * 1.1); c.stroke();
  circle(c, x + s * 0.62, y - s * 1.15, s * 0.25, '#FFFFFF');
  c.fillStyle = '#F5A524'; c.beginPath(); c.moveTo(x + s * 0.8, y - s * 1.2); c.lineTo(x + s * 1.15, y - s * 1.1); c.lineTo(x + s * 0.8, y - s * 1.02); c.fill();
  circle(c, x + s * 0.7, y - s * 1.22, s * 0.05, INK);
  if (crown) {
    c.fillStyle = '#FFD84D'; c.beginPath(); c.moveTo(x + s * 0.42, y - s * 1.35); for (let i = 0; i < 4; i++) { c.lineTo(x + s * (0.47 + i * 0.1), y - s * 1.6); c.lineTo(x + s * (0.52 + i * 0.1), y - s * 1.38); } c.lineTo(x + s * 0.82, y - s * 1.35); c.fill();
    for (let i = 0; i < 5; i++) circle(c, x + s * (0.38 + i * 0.07), y - s * (0.62 - Math.sin(i / 4 * Math.PI) * 0.08), s * 0.04, '#FFF9EE');
  }
  c.fillStyle = '#F5A524'; c.fillRect(x - s * 0.1, y + s * 0.45, s * 0.08, s * 0.2); c.fillRect(x + s * 0.15, y + s * 0.45, s * 0.08, s * 0.2);
}
function gosling(c: C, x: number, y: number, s: number, t: number) {
  const b = Math.abs(Math.sin(t * 8 + x)) * s * 0.08;
  ellipse(c, x, y - b, s * 0.4, s * 0.34, '#F2C75C');
  circle(c, x + s * 0.25, y - s * 0.4 - b, s * 0.24, '#F2C75C');
  c.fillStyle = '#7A5233'; c.beginPath(); c.arc(x + s * 0.25, y - s * 0.5 - b, s * 0.22, Math.PI, 0); c.fill();
  c.fillStyle = '#F5A524'; c.beginPath(); c.moveTo(x + s * 0.45, y - s * 0.42 - b); c.lineTo(x + s * 0.65, y - s * 0.36 - b); c.lineTo(x + s * 0.45, y - s * 0.3 - b); c.fill();
  circle(c, x + s * 0.33, y - s * 0.42 - b, s * 0.04, INK);
}
function roundDoor(c: C, x: number, y: number, r: number, filled: number, slots: number, t: number, open = 0) {
  circle(c, x, y, r * 1.15, '#B9AE9A');
  circle(c, x + open * r * 2.2, y, r, '#D9C9A8');
  c.strokeStyle = '#B9AE9A'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(x + open * r * 2.2, y, r * 0.6, 0, Math.PI * 2); c.stroke();
  // More than 30 slots go in two rings
  const outer = slots > 30 ? Math.ceil(slots * 0.58) : slots;
  for (let i = 0; i < slots; i++) {
    const ring = i < outer ? 0.84 : 0.62, k = i < outer ? i / outer : (i - outer) / (slots - outer);
    const a = k * Math.PI * 2 - Math.PI / 2;
    const sx = x + open * r * 2.2 + Math.cos(a) * r * ring, sy = y + Math.sin(a) * r * ring;
    circle(c, sx, sy, r * 0.09, i < filled ? '#FFD84D' : '#2F3B52');
    if (i < filled) { c.globalAlpha = 0.4 + Math.sin(t * 3 + i) * 0.2; circle(c, sx, sy, r * 0.14, '#FFF1A8'); c.globalAlpha = 1; }
  }
  // the moon in the middle
  circle(c, x + open * r * 2.2, y, r * 0.35, '#FFF4DC');
  circle(c, x + open * r * 2.2 + r * 0.12, y - r * 0.06, r * 0.3, '#D9C9A8');
}
function snow(c: C, W: number, H: number, t: number) {
  c.fillStyle = '#FFFFFF';
  for (let i = 0; i < 40; i++) { const x = ((i * 97) % W + Math.sin(t + i) * 20 + W) % W, y = ((i * 61 + t * 40) % H); c.beginPath(); c.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); c.fill(); }
}
function village(c: C, W: number, H: number) {
  for (let i = 0; i < 4; i++) {
    const x = W * (0.12 + i * 0.12), y = H * 0.74;
    c.fillStyle = ['#FFF1DC', '#FFFFFF', '#FFFFFF', '#FFF1A8'][i]; c.fillRect(x, y - H * 0.1, W * 0.08, H * 0.1);
    c.fillStyle = '#F2C75C'; c.beginPath(); c.moveTo(x - W * 0.01, y - H * 0.1); c.lineTo(x + W * 0.04, y - H * 0.17); c.lineTo(x + W * 0.09, y - H * 0.1); c.fill();
    c.fillStyle = '#2EC4B6'; c.fillRect(x + W * 0.03, y - H * 0.05, W * 0.02, H * 0.05);
  }
}
/** Rooftops under a big moon. `lit`: only that window is alight (-1: all of them). */
function nightTown(c: C, W: number, H: number, t: number, lit = -1) {
  const S = Math.min(W, H);
  sky(c, W, H, '#2B2F6B', '#5B3FA8');
  for (let i = 0; i < 24; i++) { c.globalAlpha = 0.4 + Math.sin(t * 2 + i) * 0.3; circle(c, (i * 97) % W, (i * 53) % (H * 0.5), 2, '#FFF8EC'); } c.globalAlpha = 1;
  circle(c, W * 0.82, H * 0.2, S * 0.1, '#FFF1A8');
  for (let i = 0; i < 6; i++) {
    const x = W * (i / 6), w = W / 6.2, y = H * (0.62 + ((i * 7) % 3) * 0.05);
    c.fillStyle = i % 2 ? '#8B5CF6' : '#D9774B'; c.fillRect(x, y, w, H);
    c.fillStyle = '#C2410C'; c.beginPath(); c.moveTo(x - w * 0.06, y); c.lineTo(x + w / 2, y - H * 0.12); c.lineTo(x + w * 1.06, y); c.fill();
    c.fillStyle = lit < 0 || lit === i ? '#FFF1A8' : '#23324A'; c.beginPath(); c.roundRect(x + w * 0.3, y + H * 0.05, w * 0.4, H * 0.1, 4); c.fill();
  }
}
function wisp(c: C, x: number, y: number, s: number, t: number) {
  c.globalAlpha = 0.35 + Math.sin(t * 5) * 0.1; circle(c, x, y, s * 1.6, '#FFF1A8'); c.globalAlpha = 1;
  c.fillStyle = '#7A5233'; c.fillRect(x - s * 0.5, y - s * 0.9, s, s * 0.2); c.fillRect(x - s * 0.5, y + s * 0.7, s, s * 0.2);
  c.fillStyle = 'rgba(255,248,208,.6)'; c.fillRect(x - s * 0.45, y - s * 0.7, s * 0.9, s * 1.4);
  circle(c, x, y, s * 0.35, '#FFD84D');
  ellipse(c, x - s * 0.5, y - s * 0.9, s * 0.4, s * 0.15, 'rgba(230,247,255,.8)', Math.sin(t * 30) * 0.4);
  ellipse(c, x + s * 0.5, y - s * 0.9, s * 0.4, s * 0.15, 'rgba(230,247,255,.8)', -Math.sin(t * 30) * 0.4);
}
function coin(c: C, x: number, y: number, r: number, t: number) {
  const sx = Math.abs(Math.cos(t * 2));
  c.save(); c.translate(x, y); c.scale(Math.max(0.15, sx), 1);
  circle(c, 0, 0, r, '#FFD84D'); c.strokeStyle = '#F5A524'; c.lineWidth = r * 0.15; c.beginPath(); c.arc(0, 0, r * 0.85, 0, Math.PI * 2); c.stroke();
  ellipse(c, 0, r * 0.05, r * 0.45, r * 0.35, '#F5A524');
  c.restore();
}
function paperFrame(c: C, W: number, H: number) {
  c.strokeStyle = '#D9C9A8'; c.lineWidth = Math.min(W, H) * 0.03; c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, W - c.lineWidth, H - c.lineWidth);
}

export function drawScene(c: C, card: Card, W: number, H: number, t: number) {
  const S = Math.min(W, H);
  c.clearRect(0, 0, W, H);
  switch (card.scene) {
    case 'valley':
      sky(c, W, H, '#7DD3FC', '#FFF4DC'); hills(c, W, H, ['#9EE6C9', '#86CC63', '#86CC63'], t); village(c, W, H);
      c.fillStyle = '#C9A7FF'; c.beginPath(); c.moveTo(W * 0.55, H * 0.66); c.lineTo(W * 0.8, H * 0.12); c.lineTo(W * 1.05, H * 0.66); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(W * 0.73, H * 0.27); c.lineTo(W * 0.8, H * 0.12); c.lineTo(W * 0.87, H * 0.27); c.fill();
      dragon(c, W * 0.74, H * 0.36, S * 0.09, t);
      break;
    case 'door':
      sky(c, W, H, '#BFE6FF', '#FFF1DC'); c.fillStyle = '#C9A7FF'; c.fillRect(0, H * 0.12, W, H);
      roundDoor(c, W * 0.5, H * 0.56, S * 0.3, 0, ALL_COINS, t, Math.max(0, 0.6 - t * 0.3));
      break;
    case 'cold':
      sky(c, W, H, '#BFE6FF', '#FFFFFF'); hills(c, W, H, ['#FFFFFF', '#CBD5E1', '#CBD5E1'], t); village(c, W, H); snow(c, W, H, t);
      for (let i = 0; i < 4; i++) coin(c, W * (0.2 + i * 0.2), H * 0.3 + Math.sin(t * 2 + i) * 8, S * 0.05, t + i);
      break;
    case 'geese':
      sky(c, W, H, '#FFC2A1', '#FFF4DC'); hills(c, W, H, ['#D9A066', '#86CC63'], t);
      goose(c, W * 0.3, H * 0.62, S * 0.16, t, true);
      for (let i = 0; i < 3; i++) gosling(c, W * (0.56 + i * 0.12), H * 0.8, S * 0.1, t);
      coin(c, W * 0.78, H * 0.28, S * 0.05, t);
      break;
    case 'bobbin': case 'shop':
      sky(c, W, H, '#FFFFFF', '#FFF8EC');
      c.fillStyle = '#D9A066'; c.fillRect(0, H * 0.8, W, H * 0.2);
      for (let i = 0; i < 5; i++) { circle(c, W * (0.1 + i * 0.07), H * 0.25, S * 0.04, ['#E5484D', '#2EC4B6', '#FFD84D', '#8B5CF6', '#D9774B'][i]); }
      c.fillStyle = '#D9C9A8'; c.fillRect(W * 0.62, H * 0.3, W * 0.25, H * 0.5);
      mouse(c, W * 0.42, H * 0.82, S * 0.4, t);
      break;
    case 'wisp':
      sky(c, W, H, '#7DD3FC', '#FFF4DC'); hills(c, W, H, ['#9EE6C9', '#86CC63'], t);
      c.fillStyle = '#F2C75C'; c.beginPath(); c.roundRect(W * 0.58, H * 0.5, W * 0.26, H * 0.3, 20); c.fill();
      coin(c, W * 0.71, H * 0.45 - Math.min(1, t * 0.5) * H * 0.12, S * 0.07, t);
      mouse(c, W * 0.35, H * 0.85, S * 0.3, t);
      wisp(c, W * 0.5, H * 0.35 + Math.sin(t * 2) * 10, S * 0.05, t);
      break;
    case 'p1':
      sky(c, W, H, '#FFF8EC', '#FFF1DC'); paperFrame(c, W, H); village(c, W, H);
      dragon(c, W * 0.5, H * 0.32, S * 0.08, t);
      for (let i = 0; i < 4; i++) coin(c, W * (0.18 + i * 0.12), H * 0.58 - ((t * 0.3 + i * 0.25) % 1) * 40, S * 0.03, t + i);
      break;
    case 'p2':
      sky(c, W, H, '#2B2F6B', '#FFC2A1'); hills(c, W, H, ['#5B3FA8', '#2B2F6B'], t); village(c, W, H);
      dragon(c, W * 0.72, H * 0.32, S * 0.08, t);
      for (let i = 0; i < 4; i++) { c.globalAlpha = 0.5; circle(c, W * (0.16 + i * 0.12), H * 0.68, S * 0.04, '#F2C75C'); c.globalAlpha = 1; }
      break;
    case 'p3':
      sky(c, W, H, '#FFC2A1', '#FFF1DC'); paperFrame(c, W, H);
      c.fillStyle = '#C9A7FF'; c.beginPath(); c.moveTo(W * 0.3, H); c.lineTo(W * 0.7, H * 0.15); c.lineTo(W * 1.1, H); c.fill();
      dragon(c, W * 0.45 + t * 6, H * 0.45 - t * 4, S * 0.07, t);
      ellipse(c, W * 0.47 + t * 6 + S * 0.12, H * 0.52 - t * 4, S * 0.05, S * 0.065, '#FFF8EC');
      for (let i = 0; i < 5; i++) circle(c, W * 0.47 + t * 6 + S * 0.12 + Math.cos(i * 2) * S * 0.025, H * 0.52 - t * 4 + Math.sin(i * 2) * S * 0.03, S * 0.008, '#D9A066');
      break;
    case 'p4':
      sky(c, W, H, '#FFC2A1', '#FFF4DC'); paperFrame(c, W, H); hills(c, W, H, ['#D9A066', '#86CC63'], t);
      goose(c, W * 0.42, H * 0.62, S * 0.17, t, true);
      c.fillStyle = INK; c.font = `700 ${Math.round(S * 0.08)}px Fredoka, ui-rounded, sans-serif`; c.fillText('HONK!', W * 0.62, H * 0.28 + Math.sin(t * 8) * 4);
      break;
    case 'p5':
      sky(c, W, H, '#FFF1A8', '#FFF8EC'); hills(c, W, H, ['#FFF1A8', '#86CC63'], t);
      for (let i = 0; i < 5; i++) { const x = W * (0.12 + i * 0.18); c.fillStyle = '#5DB143'; c.fillRect(x - 3, H * (0.45 + (i % 2) * 0.1), 6, H); for (let k = 0; k < 10; k++) ellipse(c, x + Math.cos(k * 0.63) * S * 0.06, H * (0.45 + (i % 2) * 0.1) + Math.sin(k * 0.63) * S * 0.04, S * 0.03, S * 0.012, '#FFD84D', k * 0.63); circle(c, x, H * (0.45 + (i % 2) * 0.1), S * 0.035, '#7A5233'); }
      wisp(c, W * 0.5, H * 0.3, S * 0.05, t);
      break;
    case 'p6':
      sky(c, W, H, '#FFF8EC', '#FFF1DC'); paperFrame(c, W, H);
      c.save(); c.translate(W / 2, H / 2); c.rotate(-0.05);
      c.fillStyle = '#FFF9EE'; c.fillRect(-S * 0.35, -S * 0.3, S * 0.7, S * 0.6);
      c.strokeStyle = '#3BA7E8'; c.lineWidth = 3;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-S * 0.28, -S * 0.18 + i * S * 0.1); for (let k = 0; k < 10; k++) c.lineTo(-S * 0.28 + k * S * 0.05, -S * 0.18 + i * S * 0.1 + Math.sin(k * 2 + i) * 4); c.stroke(); }
      c.fillStyle = 'rgba(120,170,230,.35)'; c.beginPath(); c.ellipse(S * 0.15, S * 0.18, S * 0.18, S * 0.1, 0.3, 0, Math.PI * 2); c.fill();
      c.restore();
      break;
    case 'wood': case 'p7': case 'p8': case 'p9': {
      sky(c, W, H, '#9EE6C9', '#FFF9EE');
      if (card.scene !== 'wood') paperFrame(c, W, H);
      for (let i = 0; i < 5; i++) { const x = W * (0.08 + i * 0.22); c.fillStyle = '#7A5233'; c.fillRect(x - S * 0.035, H * 0.2, S * 0.07, H); circle(c, x, H * 0.2, S * 0.16, i % 2 ? '#5DB143' : '#5DB143'); }
      for (let i = 0; i < 6; i++) { const k = (t * 0.15 + i / 6) % 1; ellipse(c, W * (0.15 + i * 0.14) + Math.sin(t * 2 + i) * 14, H * (0.9 - k * 0.8), S * 0.025, S * 0.012, '#86CC63', t * 3 + i); }
      if (card.scene === 'p7' || card.scene === 'p9') {
        // An owl on a branch with a lantern
        c.fillStyle = '#7A5233'; c.fillRect(W * 0.3, H * 0.62, W * 0.4, S * 0.025);
        ellipse(c, W * 0.5, H * 0.53, S * 0.07, S * 0.09, '#A86B3C');
        circle(c, W * 0.475, H * 0.5, S * 0.022, '#FFFFFF'); circle(c, W * 0.525, H * 0.5, S * 0.022, '#FFFFFF');
        circle(c, W * 0.475, H * 0.5, S * 0.01, INK); circle(c, W * 0.525, H * 0.5, S * 0.01, INK);
        circle(c, W * 0.6, H * 0.68, S * 0.03, '#F2C75C');
      }
      if (card.scene === 'p7') dragon(c, W * 0.25 + t * 8, H * 0.18, S * 0.06, t);
      if (card.scene === 'p8') { ellipse(c, W * 0.5, H * 0.45, S * 0.09, S * 0.12, '#F5A524', Math.sin(t) * 0.2); c.globalAlpha = 0.4 + Math.sin(t * 3) * 0.2; circle(c, W * 0.5, H * 0.45, S * 0.16, '#F2C75C'); c.globalAlpha = 1; }
      if (card.scene === 'wood') mouse(c, W * 0.3, H * 0.86, S * 0.24, t);
      if (card.scene === 'wood') wisp(c, W * 0.42, H * 0.6 + Math.sin(t * 2) * 8, S * 0.04, t);
      break;
    }
    case 'roofs': case 'p12': case 'p13': case 'p14': case 'p17':
      nightTown(c, W, H, t, card.scene === 'p12' ? 2 : -1);
      if (card.scene !== 'roofs') paperFrame(c, W, H);
      if (card.scene === 'roofs') { mouse(c, W * 0.3, H * 0.86, S * 0.26, t); wisp(c, W * 0.45, H * 0.55 + Math.sin(t * 2) * 8, S * 0.045, t); }
      if (card.scene === 'p12') dragon(c, W * 0.52, H * 0.3 + Math.sin(t) * 6, S * 0.09, t);
      if (card.scene === 'p13') {
        // A teal scarf, far too long for a mouse
        c.strokeStyle = '#FFF8EC'; c.lineWidth = S * 0.012; c.beginPath(); c.moveTo(0, H * 0.3); c.quadraticCurveTo(W * 0.5, H * 0.42, W, H * 0.28); c.stroke();
        c.fillStyle = '#2EC4B6'; c.beginPath(); c.moveTo(W * 0.24, H * 0.345);
        for (let i = 0; i <= 20; i++) c.lineTo(W * (0.24 + i * 0.026), H * 0.36 + Math.sin(i * 0.3) * 0);
        for (let i = 20; i >= 0; i--) c.lineTo(W * (0.24 + i * 0.026), H * (0.62 + Math.sin(t * 2 + i * 0.5) * 0.02)); c.fill();
        for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.7; ellipse(c, W * (0.42 + i * 0.09), H * (0.32 - k * 0.2), S * 0.03, S * 0.05, '#FFF8EC'); } c.globalAlpha = 1;
      }
      if (card.scene === 'p14') {
        const puffs = (x: number, y: number, pts: [number, number][]) => pts.forEach(([a, b], i) => circle(c, x + a * S * 0.11, y + b * S * 0.11 + Math.sin(t * 1.5 + i) * 2, S * 0.028, '#FFF8EC'));
        puffs(W * 0.36, H * 0.3, Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return [Math.pow(Math.sin(a), 3) * 1.1, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 14]; }));
        puffs(W * 0.64, H * 0.3, Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return [Math.cos(a) * 0.8, Math.sin(a) * (Math.sin(a) < 0 ? 1.25 : 0.95)]; }));
      }
      if (card.scene === 'p17') {
        const y = H * 0.5 - t * H * 0.02;
        for (let i = 0; i < 6; i++) { c.fillStyle = ['#C9A7FF', '#FFF8EC', '#F2729B'][i % 3]; c.beginPath(); c.moveTo(W * 0.5, y - S * 0.02); c.arc(W * 0.5, y - S * 0.2, S * 0.19, Math.PI * (1 + i / 6), Math.PI * (1 + (i + 1) / 6)); c.fill(); }
        c.strokeStyle = '#7A5233'; c.lineWidth = S * 0.008; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(W * 0.5 + s * S * 0.1, y - S * 0.08); c.lineTo(W * 0.5 + s * S * 0.09, y + S * 0.12); c.stroke(); }
        goose(c, W * 0.48, y + S * 0.1, S * 0.1, t, true);
        c.fillStyle = '#D9A066'; c.beginPath(); c.moveTo(W * 0.5 - S * 0.12, y + S * 0.1); c.lineTo(W * 0.5 + S * 0.12, y + S * 0.1); c.lineTo(W * 0.5 + S * 0.09, y + S * 0.22); c.lineTo(W * 0.5 - S * 0.09, y + S * 0.22); c.fill();
      }
      break;
    case 'book2': {
      sky(c, W, H, '#C9A7FF', '#FFC2A1'); circle(c, W * 0.72, H * 0.5, S * 0.13, '#FFD84D');
      // Snowy peaks a long way off, and a misty marsh before them
      for (const [x, w, y] of [[0.5, 0.2, 0.3], [0.72, 0.24, 0.22], [0.92, 0.2, 0.32]]) {
        c.fillStyle = '#7DD3FC'; c.beginPath(); c.moveTo(W * (x - w), H * 0.66); c.lineTo(W * x, H * y); c.lineTo(W * (x + w), H * 0.66); c.fill();
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(W * (x - w * 0.34), H * (y + (0.66 - y) * 0.34)); c.lineTo(W * x, H * y); c.lineTo(W * (x + w * 0.34), H * (y + (0.66 - y) * 0.34)); c.lineTo(W * x, H * (y + (0.66 - y) * 0.26)); c.fill();
      }
      c.fillStyle = '#86CC63'; c.fillRect(0, H * 0.64, W, H * 0.4);
      for (let i = 0; i < 5; i++) { ellipse(c, W * (0.44 + i * 0.13), H * (0.72 + (i % 2) * 0.08), S * 0.09, S * 0.03, '#3BA7E8'); ellipse(c, W * (0.45 + i * 0.13), H * (0.715 + (i % 2) * 0.08), S * 0.035, S * 0.013, '#5DB143'); }
      for (let i = 0; i < 4; i++) { c.globalAlpha = 0.5; ellipse(c, W * ((0.4 + i * 0.22 + t * 0.01) % 1.2), H * 0.67, S * 0.22, S * 0.035, '#FFFFFF'); c.globalAlpha = 1; }
      ellipse(c, W * 0.12, H * 1.02, W * 0.36, H * 0.3, '#D9C9A8');
      mouse(c, W * 0.12, H * 0.72, S * 0.24, t);
      // Crumpet, pointing
      const x = W * 0.3, y = H * 0.7 - Math.abs(Math.sin(t * 3)) * S * 0.02, s = S * 0.1;
      ellipse(c, x, y, s * 0.8, s, '#F5A524'); ellipse(c, x + s * 0.1, y + s * 0.15, s * 0.5, s * 0.7, '#FFC2A1'); circle(c, x + s * 0.1, y - s * 1.2, s * 0.75, '#F5A524');
      c.strokeStyle = '#FFF1A8'; c.lineCap = 'round'; c.lineWidth = s * 0.34; c.beginPath(); c.moveTo(x + s * 0.5, y - s * 0.3); c.lineTo(x + s * 1.7, y - s * (0.75 + Math.sin(t * 4) * 0.12)); c.stroke();
      circle(c, x + s * 0.4, y - s * 1.3, s * 0.12, INK); ellipse(c, x + s * 0.72, y - s * 1.02, s * 0.28, s * 0.2, '#FFC2A1');
      c.fillStyle = '#FFF1DC'; for (const d of [-0.25, 0.3]) { c.beginPath(); c.moveTo(x + s * (d - 0.12), y - s * 1.8); c.lineTo(x + s * d, y - s * 2.3); c.lineTo(x + s * (d + 0.16), y - s * 1.8); c.fill(); }
      break;
    }
    case 'clouds': case 'p18': case 'p19': case 'p20': {
      sky(c, W, H, '#FFC2A1', '#FFF1A8'); circle(c, W * 0.5, H * 0.42, S * 0.24, 'rgba(255,241,168,.8)');
      const bank = (y: number, col: string, r: number, sp: number) => { for (let i = -1; i < 9; i++) ellipse(c, W * (i / 7) + Math.sin(t * sp + i) * 8, y + Math.sin(i * 2.3) * S * 0.03, r * 1.5, r, col); };
      bank(H * 0.78, '#C9A7FF', S * 0.13, 0.4); bank(H * 0.9, '#FFF8EC', S * 0.15, 0.6);
      if (card.scene === 'clouds') { roundDoor(c, W * 0.74, H * 0.3, S * 0.13, 0, 24, t); mouse(c, W * 0.32, H * 0.82 - Math.abs(Math.sin(t * 2.4)) * H * 0.14, S * 0.26, t); break; }
      paperFrame(c, W, H);
      if (card.scene === 'p18') {
        c.save(); c.translate(W * 0.62, H * 0.42); c.rotate(0.06); c.fillStyle = '#FFF9EE'; c.fillRect(-S * 0.2, -S * 0.22, S * 0.4, S * 0.44);
        // A letter in feathers: a heart, and a big goose with three small ones
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ellipse(c, Math.pow(Math.sin(a), 3) * S * 0.12, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * S * 0.0085, S * 0.022, S * 0.009, i % 2 ? '#F2729B' : '#C9A7FF', a); } c.restore();
        for (let i = 0; i < 3; i++) gosling(c, W * (0.18 + i * 0.12), H * 0.8, S * 0.13, t + i);
      } else if (card.scene === 'p19') {
        ['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = S * 0.032; c.beginPath(); c.moveTo(W * 0.06, H * 0.36 + i * S * 0.032); c.quadraticCurveTo(W * 0.35, H * 0.26 + i * S * 0.032, W * 0.62, H * 0.74 + i * S * 0.032); c.stroke(); });
        c.globalAlpha = 0.45 + Math.sin(t * 2) * 0.15; circle(c, W * 0.78, H * 0.38, S * 0.27, '#F5A524'); c.globalAlpha = 1; roundDoor(c, W * 0.78, H * 0.38, S * 0.18, 0, 24, t);
        mouse(c, W * 0.24, H * 0.34, S * 0.17, t);
      } else { goose(c, W * 0.32, H * 0.68, S * 0.14, t, true); c.globalAlpha = 0.8; ellipse(c, W * 0.72, H * 0.42, S * 0.3, S * 0.2, '#C9A7FF'); c.globalAlpha = 1; dragon(c, W * 0.66, H * 0.42, S * 0.12, t); }
      break;
    }
    case 'p15': {
      // The order book, open at the page
      sky(c, W, H, '#7A5233', '#A86B3C'); c.globalAlpha = 0.14; c.fillStyle = '#FFF1A8'; c.beginPath(); c.moveTo(W * 0.4, 0); c.lineTo(W * 0.6, 0); c.lineTo(W * 0.95, H); c.lineTo(W * 0.3, H); c.fill(); c.globalAlpha = 1;
      c.fillStyle = '#5B3FA8'; c.beginPath(); c.roundRect(W * 0.2, H * 0.18, W * 0.6, H * 0.68, 12); c.fill();
      c.fillStyle = '#FFF9EE'; c.fillRect(W * 0.23, H * 0.22, W * 0.265, H * 0.6); c.fillRect(W * 0.505, H * 0.22, W * 0.265, H * 0.6);
      c.strokeStyle = '#94A3B8'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(W * 0.26, H * (0.32 + i * 0.075)); c.lineTo(W * 0.46, H * (0.32 + i * 0.075)); c.stroke(); }
      // One very big egg cosy, and an M
      ellipse(c, W * 0.637, H * 0.5, S * 0.1, S * 0.14, '#FFF1A8'); c.save(); c.beginPath(); c.ellipse(W * 0.637, H * 0.5, S * 0.12, S * 0.16, 0, Math.PI, 0); c.clip();
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#FFF8EC' : '#2EC4B6'; c.fillRect(W * 0.637 - S * 0.12, H * 0.5 - S * 0.16 + i * S * 0.028, S * 0.24, S * 0.028); } c.restore(); circle(c, W * 0.637, H * 0.5 - S * 0.17, S * 0.03, '#FFF8EC');
      c.fillStyle = INK; c.font = `700 ${Math.round(S * 0.1)}px Fredoka, ui-rounded, sans-serif`; c.fillText('M', W * 0.72, H * 0.78);
      break;
    }
    case 'p16': {
      nightTown(c, W, H, t); paperFrame(c, W, H);
      circle(c, W * 0.62, H * 0.45, S * 0.27, '#D9A066'); circle(c, W * 0.62, H * 0.45, S * 0.235, '#FFF8EC');
      for (let i = 0; i < 12; i++) circle(c, W * 0.62 + Math.cos(i * Math.PI / 6) * S * 0.2, H * 0.45 + Math.sin(i * Math.PI / 6) * S * 0.2, S * 0.014, INK);
      c.strokeStyle = INK; c.lineCap = 'round'; for (const [len, sp, w] of [[0.16, 0.5, 0.018], [0.1, 0.05, 0.028]]) { c.lineWidth = S * w; c.beginPath(); c.moveTo(W * 0.62, H * 0.45); c.lineTo(W * 0.62 + Math.cos(t * sp) * S * len, H * 0.45 + Math.sin(t * sp) * S * len); c.stroke(); }
      ellipse(c, W * 0.26, H * 0.62, S * 0.13, S * 0.17, '#A86B3C'); ellipse(c, W * 0.26, H * 0.66, S * 0.08, S * 0.11, '#FFF1DC');
      for (const s of [-1, 1]) { circle(c, W * 0.26 + s * S * 0.05, H * 0.55, S * 0.045, '#FFFFFF'); circle(c, W * 0.26 + s * S * 0.05, H * 0.55, S * 0.022, INK); }
      c.fillStyle = '#F5A524'; c.beginPath(); c.moveTo(W * 0.26 - S * 0.02, H * 0.6); c.lineTo(W * 0.26 + S * 0.02, H * 0.6); c.lineTo(W * 0.26, H * 0.65); c.fill();
      break;
    }
    case 'cart': case 'flapaway':
      sky(c, W, H, '#FFC2A1', '#FFF4DC'); hills(c, W, H, ['#D9A066', '#86CC63'], t);
      c.fillStyle = '#FFF1DC'; c.fillRect(W * 0.68, H * 0.35, W * 0.05, H * 0.5); c.fillRect(W * 0.88, H * 0.35, W * 0.05, H * 0.5);
      c.strokeStyle = '#FFF1DC'; c.lineWidth = W * 0.04; c.beginPath(); c.arc(W * 0.805, H * 0.38, W * 0.1, Math.PI, 0); c.stroke();
      goose(c, W * 0.5 + t * 30, H * 0.4 - t * 20, S * 0.12, t, true, 0.6);
      mouse(c, W * 0.25, H * 0.88, S * 0.25, t);
      c.save(); c.translate(W * 0.45, H * 0.5 + Math.min(t, 3) * 30); c.rotate(Math.sin(t * 3) * 0.3); c.fillStyle = '#FFF8EC'; c.fillRect(-S * 0.04, -S * 0.05, S * 0.08, S * 0.1); c.restore();
      break;
    case 'onward': case 'bridge': {
      sky(c, W, H, '#7DD3FC', '#FFF4DC'); hills(c, W, H, ['#9EE6C9', '#5DB143'], t);
      for (let i = 0; i < 4; i++) { c.fillStyle = '#7A5233'; c.fillRect(W * (0.6 + i * 0.1), H * 0.25, 10, H * 0.5); circle(c, W * (0.6 + i * 0.1) + 5, H * 0.25, S * 0.12, '#5DB143'); }
      c.strokeStyle = '#A86B3C'; c.lineWidth = 6; c.beginPath(); c.moveTo(W * 0.2, H * 0.66); c.quadraticCurveTo(W * 0.4, H * 0.74, W * 0.6, H * 0.66); c.stroke();
      // One slot for each coin the bridge needs (twelve at most, and a chip for the rest)
      const need = card.need ?? 0, slots = Math.min(12, need), gap = Math.min(0.05, 0.32 / Math.max(1, slots));
      for (let i = 0; i < slots; i++) circle(c, W * (0.4 + (i - (slots - 1) / 2) * gap), H * 0.55, S * 0.025, i < Math.min(card.coins ?? 0, need) * (slots / need) ? '#FFD84D' : 'rgba(255,255,255,.6)');
      if (need > slots) { c.fillStyle = INK; c.font = `700 ${Math.round(S * 0.06)}px Fredoka, ui-rounded, sans-serif`; c.fillText(`+${need - slots}`, W * (0.42 + slots / 2 * gap), H * 0.57); }
      mouse(c, W * 0.15, H * 0.7, S * 0.22, t);
      break;
    }
  }
}

/** Shows cards one after another. Returns a function that closes them. */
export function storyCards(parent: HTMLElement, cards: Card[], onDone: () => void): () => void {
  const wrap = h('div', { class: 'panel dragon-story bb-story', role: 'dialog', 'aria-label': 'Story' });
  const canvas = h('canvas', { class: 'story-pic', 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const text = h('p', { class: 'story-text', 'aria-live': 'polite' });
  const dots = h('div', { class: 'story-dots', 'aria-hidden': 'true' });
  let i = 0, t0 = performance.now(), raf = 0, closed = false;
  const sayBtn = button({ icon: 'soundOn', aria: 'Read it again', colour: 'white', round: true, onClick: () => speak(cards[i].text) });
  const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => go(i + 1) });
  const card = h('div', { class: 'card story-card' }, canvas, text, h('div', { class: 'row' }, sayBtn, next), dots);
  wrap.append(card);
  parent.append(wrap);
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
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); onDone(); } };
  const close = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); hush(); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', fit); wrap.remove(); };
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', fit);
  requestAnimationFrame(() => { fit(); go(0); frame(); });
  return close;
}
