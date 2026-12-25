/**
 * "How to play" cards for every game. Shown the first time each player opens
 * a game (after any story cards), read aloud, picture first. The pictures of
 * controls match how the child is playing: the thumb stick and buttons on a
 * tablet, the keys on a keyboard. The "?" button in every game shows them again.
 */
import { setGamePaused } from '../core/engine';
import { input } from '../core/input';
import { PAL } from '../core/palette';
import { activePlayer } from '../core/state';
import type { GameId } from '../core/types';
import { hush, speak } from '../core/speak';
import { button, h } from './dom';
import { icons } from './icons';

type Dev = 'touch' | 'keys';
export interface HelpStep {
  /** A picture (SVG markup), or one for touch and one for keys. */
  pic: string | ((d: Dev) => string);
  say: string | ((d: Dev) => string);
}

// ---------------------------------------------------------------- pictures

const S = (b: string, vb = '0 0 160 100') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${b}</svg>`;
const INK = '#2F3B52';
const STICK_BODY = `<circle cx="80" cy="50" r="40" fill="#CBD5E1" stroke="${INK}" stroke-width="4"/><circle cx="96" cy="50" r="18" fill="#fff" stroke="${INK}" stroke-width="4"/>
  <path d="M80 16l-6 8h12zM80 84l-6-8h12zM46 50l8-6v12zM114 50l-8-6v12z" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
/** The thumb stick, pushed to one side. */
const STICK = S(STICK_BODY);
const ROUND = (fill: string, glyph: string, cx = 80, r = 34) => `<circle cx="${cx}" cy="54" r="${r}" fill="${fill}" stroke="rgba(0,0,0,.25)" stroke-width="4"/>
  <g transform="translate(${cx - 18} 36) scale(.56)" fill="#fff" stroke="#fff">${glyph}</g>`;
const UP = '<path d="M32 8L8 36h14v20h20V36h14z"/>';
const DOWN = '<path d="M32 56L8 28h14V8h20v20h14z"/>';
const SPIN = '<path d="M32 10a22 22 0 1 1-20 13" fill="none" stroke-width="9" stroke-linecap="round"/><path d="M4 12l10 16 14-10z" stroke-width="0"/>';
const BOLT = '<path d="M36 4L12 36h16l-4 24 24-34H32z" stroke-width="0"/>';
const HAND = '<path d="M26 54V22a5 5 0 0 1 10 0v18l14 3c4 1 6 4 5 8l-3 13H28z" stroke-width="0"/>';
const PUFFS = '<circle cx="20" cy="34" r="10" stroke-width="0"/><circle cx="36" cy="26" r="13" stroke-width="0"/><circle cx="48" cy="38" r="9" stroke-width="0"/>';
const DOOR = '<path d="M14 58V28a18 18 0 0 1 36 0v30z" stroke-width="0"/>';
const BUBBLE = '<circle cx="32" cy="32" r="22" fill="none" stroke-width="7"/><circle cx="24" cy="24" r="5" stroke-width="0"/>';
/** One button. */
const BTN = (fill: string, glyph: string) => S(ROUND(fill, glyph));
/** Two buttons side by side. */
const BTN2 = (a: [string, string], b: [string, string]) => S(ROUND(a[0], a[1], 46, 30) + ROUND(b[0], b[1], 116, 30));
const PEDALS = S(`<rect x="30" y="22" width="44" height="60" rx="14" fill="#E5484D" stroke="rgba(0,0,0,.25)" stroke-width="4"/><rect x="42" y="40" width="20" height="20" rx="3" fill="#fff"/>
  <rect x="88" y="14" width="50" height="70" rx="16" fill="#4CC38A" stroke="rgba(0,0,0,.25)" stroke-width="4"/><path d="M104 34l20 15-20 15z" fill="#fff"/>`);
/** A keyboard key with a word or letter on it. */
const KEY = (label: string, x: number, y: number, w = 34) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="7" fill="#fff" stroke="${INK}" stroke-width="3"/>
  <rect x="${x}" y="${y + 24}" width="${w}" height="6" rx="3" fill="#CBD5E1"/>
  <text x="${x + w / 2}" y="${y + 20}" font-family="system-ui, sans-serif" font-size="${label.length > 2 ? 13 : 16}" font-weight="700" fill="${INK}" text-anchor="middle">${label}</text>`;
const ARROWS = S(KEY('↑', 63, 14) + KEY('←', 25, 50) + KEY('↓', 63, 50) + KEY('→', 101, 50));
const KEYS = (...k: string[]) => S(k.map((l, i) => KEY(l, 80 - (k.length * 66) / 2 + i * 66 + 4, 34, 58)).join(''));
const BIG = (icon: string) => `<div class="tut-big">${icon}</div>`;
const PAIR = (a: string, b: string) => `<div class="tut-pair">${a}${b}</div>`;

const move = (word = 'run'): HelpStep => ({ pic: (d) => (d === 'touch' ? STICK : ARROWS), say: (d) => (d === 'touch' ? `Put your thumb on the circle and push to ${word}.` : `Use the arrow keys to ${word}.`) });
const jump = (what = 'jump'): HelpStep => ({ pic: (d) => (d === 'touch' ? BTN('#4CC38A', UP) : KEYS('Space')), say: (d) => (d === 'touch' ? `Tap the green button to ${what}. Hold it to ${what} higher.` : `Press Space to ${what}. Hold it to ${what} higher.`) });

// Goal pictures, drawn from the games' own colours
const ROBOT = S('<rect x="52" y="22" width="56" height="48" rx="12" fill="#FFD84D" stroke="#2F3B52" stroke-width="4"/><circle cx="70" cy="44" r="7" fill="#2F3B52"/><circle cx="90" cy="44" r="7" fill="#2F3B52"/><path d="M80 10v12" stroke="#2F3B52" stroke-width="4"/><circle cx="80" cy="9" r="5" fill="#F2729B"/><rect x="66" y="56" width="28" height="6" rx="3" fill="#2F3B52"/>');
const CAR = S('<rect x="24" y="44" width="112" height="30" rx="12" fill="#E8443A"/><path d="M48 44l14-20h38l14 20z" fill="#E8443A"/><rect x="64" y="28" width="32" height="14" rx="3" fill="#BFE6FF"/><circle cx="52" cy="76" r="12" fill="#2F3B52"/><circle cx="108" cy="76" r="12" fill="#2F3B52"/><path d="M8 34h14M4 50h16M8 66h12" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>');
const RINGS = S('<ellipse cx="80" cy="54" rx="40" ry="14" fill="none" stroke="#FFD84D" stroke-width="7"/><circle cx="80" cy="50" r="22" fill="#8B5CF6"/><path d="M60 54a40 14 0 0 0 40 0" fill="none" stroke="#FFD84D" stroke-width="7"/><rect x="110" y="16" width="26" height="20" rx="4" fill="#F5A524"/><path d="M110 22h26" stroke="#B7791F" stroke-width="3"/>');
const CANDLE = S('<rect x="66" y="44" width="28" height="44" rx="8" fill="#FFF1D6" stroke="#2F3B52" stroke-width="4"/><path d="M80 12c12 12 12 24 0 30-12-6-12-18 0-30z" fill="#F5A524"/><path d="M80 24c5 6 5 12 0 15-5-3-5-9 0-15z" fill="#FFE14D"/>');
const PEBBLE = S('<ellipse cx="80" cy="60" rx="34" ry="28" fill="#C9BBA8" stroke="#2F3B52" stroke-width="4"/><circle cx="70" cy="56" r="5" fill="#2F3B52"/><circle cx="90" cy="56" r="5" fill="#2F3B52"/><path d="M72 70q8 6 16 0" fill="none" stroke="#2F3B52" stroke-width="3"/><path d="M80 32c-4-10 4-18 14-16-2 10-8 14-14 16z" fill="#6FC04A"/>');
const DIG = S('<rect x="72" y="42" width="58" height="46" rx="8" fill="#B9AE9A"/><path d="M101 50l13 11-13 20-13-20z" fill="#F2729B"/><path d="M88 61h26" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M36 84L74 32" stroke="#A86B3C" stroke-width="9" stroke-linecap="round"/><path d="M44 28q30-18 46 26" fill="none" stroke="#94A3B8" stroke-width="10" stroke-linecap="round"/>');
const BELT = S('<rect x="14" y="54" width="132" height="38" rx="12" fill="#94A3B8"/><rect x="22" y="60" width="26" height="26" rx="6" fill="#E5484D"/><rect x="53" y="48" width="26" height="26" rx="6" fill="#3BA7E8" stroke="#FFD84D" stroke-width="5"/><rect x="84" y="60" width="26" height="26" rx="6" fill="#7BC74D"/><rect x="115" y="60" width="26" height="26" rx="6" fill="#FFD84D"/><rect x="100" y="8" width="30" height="30" rx="6" fill="#3BA7E8" opacity=".5"/><path d="M76 40q8-16 20-17" fill="none" stroke="#23324A" stroke-width="4" stroke-dasharray="5 6"/>');
const FEET = S('<path d="M12 84h136" stroke="#86CC63" stroke-width="12" stroke-linecap="round"/><g fill="#23324A"><ellipse cx="28" cy="66" rx="6" ry="9"/><ellipse cx="44" cy="58" rx="6" ry="9"/><ellipse cx="62" cy="66" rx="6" ry="9"/><ellipse cx="78" cy="58" rx="6" ry="9"/></g><rect x="106" y="44" width="34" height="34" rx="7" fill="#E5484D"/><circle cx="123" cy="28" r="15" fill="none" stroke="#FFD84D" stroke-width="6"/>');
const CAMERA = S('<rect x="24" y="30" width="60" height="44" rx="9" fill="#66768D"/><rect x="40" y="20" width="24" height="14" rx="4" fill="#66768D"/><circle cx="54" cy="52" r="15" fill="#fff"/><circle cx="54" cy="52" r="10" fill="#3BA7E8"/><path d="M92 52h16M102 44l9 8-9 8" fill="none" stroke="#23324A" stroke-width="5" stroke-linecap="round"/><path d="M116 84V56l15-14 15 14v28z" fill="#FFD84D"/><path d="M112 58l19-18 19 18" fill="none" stroke="#E5484D" stroke-width="7" stroke-linejoin="round"/>');
const ROOM = S('<path d="M20 86V30l60-18 60 18v56z" fill="#FFE4EC" stroke="#2F3B52" stroke-width="4"/><rect x="34" y="56" width="40" height="22" rx="6" fill="#8B5CF6"/><rect x="34" y="50" width="12" height="16" rx="4" fill="#8B5CF6"/><rect x="96" y="40" width="26" height="22" rx="3" fill="#BFE6FF" stroke="#2F3B52" stroke-width="3"/>');
const DRAG = S('<rect x="24" y="40" width="40" height="30" rx="6" fill="#F5A524"/><path d="M70 56h40" stroke="#2F3B52" stroke-width="5" stroke-dasharray="6 6"/><path d="M110 46l14 10-14 10z" fill="#2F3B52"/><g transform="translate(36 30) scale(.9)" fill="#fff" stroke="#2F3B52" stroke-width="3">' + HAND + '</g>');
const TAP = S('<rect x="50" y="40" width="60" height="44" rx="8" fill="#C98F5E" stroke="#2F3B52" stroke-width="4"/><g transform="translate(64 16) scale(.9)" fill="#fff" stroke="#2F3B52" stroke-width="3">' + HAND + '</g>');
const SCALE = S('<path d="M80 12Q120 24 112 58Q104 86 80 90Q56 86 48 58Q40 24 80 12z" fill="#FF7A45" stroke="#B9461F" stroke-width="5"/><path d="M58 52Q80 72 102 52" fill="none" stroke="#FFC48A" stroke-width="6"/>');
const MOON = S('<circle cx="80" cy="50" r="36" fill="#FFD84D" stroke="#C98A12" stroke-width="6"/><path d="M88 22a26 26 0 1 0 0 56a20 20 0 1 1 0-56z" fill="#C98A12"/>');
const STONE = S('<rect x="56" y="14" width="48" height="72" rx="22" fill="#A7B0C0" stroke="#2F3B52" stroke-width="4"/><path d="M66 50q14-16 28 0q-14 16-28 0z" fill="none" stroke="#2BB3C0" stroke-width="5"/><circle cx="80" cy="50" r="5" fill="#2BB3C0"/>');
const FLAG = BIG(`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 8v50" stroke="#A86B3C" stroke-width="6" stroke-linecap="round"/><path d="M24 10l30 11-30 13z" fill="#7BC74D" stroke="#5DB143" stroke-width="3" stroke-linejoin="round"/></svg>`);
const HEARTS = S([40, 80, 120].map((x) => `<path transform="translate(${x - 26} 22) scale(.8)" d="M32 54C14 41 6 32 6 21a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 11-8 20-26 33z" fill="#F2729B" stroke="#C94F78" stroke-width="4"/>`).join(''));

/** Bolt up in the air, a big arrow down, and the button he lands on. */
const BONK = S('<path d="M34 84Q40 20 78 16" fill="none" stroke="#2F3B52" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/><rect x="80" y="4" width="34" height="28" rx="10" fill="#3BA7E8" stroke="#2F3B52" stroke-width="3"/><rect x="86" y="10" width="22" height="15" rx="6" fill="#2F3B52"/><circle cx="92" cy="17" r="2.6" fill="#BFE6FF"/><circle cx="102" cy="17" r="2.6" fill="#BFE6FF"/><path d="M97 66L83 52h8V37h12v15h8z" fill="#F5A524" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/><rect x="72" y="72" width="50" height="13" rx="6" fill="#F5A524" stroke="#2F3B52" stroke-width="3"/><rect x="64" y="84" width="66" height="11" rx="5" fill="#2F3B52"/>');

// Clickety Junction: the job card, the star, the levers and the Copper tin
const JOB_CARD = S(`<rect x="14" y="12" width="132" height="76" rx="14" fill="${PAL.paper}" stroke="${PAL.silver}" stroke-width="4"/><circle cx="40" cy="38" r="15" fill="${PAL.white}" stroke="${PAL.ink}" stroke-width="3"/><circle cx="35" cy="36" r="2.500" fill="${PAL.ink}"/><circle cx="45" cy="36" r="2.500" fill="${PAL.ink}"/><path d="M34 43q6 5 12 0" stroke="${PAL.ink}" stroke-width="2.500" fill="none"/><path d="M62 38h20M76 30l9 8-9 8" stroke="${PAL.leaf}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M98 34l17-13 17 13v18H98z" fill="${PAL.red}"/><rect x="110" y="40" width="10" height="12" fill="${PAL.cream}"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${30 + i * 20}" y="62" width="20" height="17" fill="${PAL.white}" stroke="${PAL.ink}" stroke-width="2.500"/>${i < 3 ? `<circle cx="${40 + i * 20}" cy="70.500" r="5.500" fill="${PAL.orange}"/>` : ''}`).join('')}`);
const STAR_STOP = S(`<rect x="6" y="66" width="148" height="9" rx="4" fill="${PAL.steel}"/><path d="M116 14l9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="4" stroke-linejoin="round"/><rect x="12" y="36" width="44" height="24" rx="7" fill="${PAL.blue}"/><rect x="40" y="20" width="24" height="40" rx="5" fill="${PAL.blue}"/><rect x="45" y="26" width="14" height="13" rx="3" fill="${PAL.glass}"/><circle cx="24" cy="63" r="8" fill="${PAL.navy}"/><circle cx="50" cy="63" r="8" fill="${PAL.navy}"/>`);
const GO_STOP = BTN2([PAL.green, '<path d="M20 12l32 20-32 20z" stroke-width="0"/>'], [PAL.red, '<rect x="16" y="16" width="32" height="32" rx="4" stroke-width="0"/>']);
const LEVER = S(`<rect x="34" y="8" width="34" height="84" rx="12" fill="${PAL.paper}" stroke="${PAL.silver}" stroke-width="4"/>${['3', '2', '1', '0'].map((n, i) => `<rect x="39" y="${13 + i * 19}" width="24" height="16" rx="5" fill="${n === '2' ? PAL.green : PAL.silver}"/>`).join('')}<path d="M51 48V20M43 27l8-9 8 9" stroke="${PAL.ink}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="112" cy="54" r="32" fill="${PAL.red}"/><rect x="98" y="40" width="28" height="28" rx="5" fill="${PAL.white}"/>`);
const COPPERS = S(`<path d="M26 34v44c0 7 14 11 32 11s32-4 32-11V34" fill="${PAL.steel}"/><ellipse cx="58" cy="34" rx="32" ry="9" fill="${PAL.slate}"/><circle cx="58" cy="20" r="14" fill="${PAL.brick}" stroke="${PAL.terracotta}" stroke-width="4"/><path d="M104 56h16M114 48l9 8-9 8" stroke="${PAL.ink}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="128" y="34" width="26" height="20" rx="4" fill="${PAL.leaf}"/><circle cx="135" cy="57" r="4.500" fill="${PAL.navy}"/><circle cx="147" cy="57" r="4.500" fill="${PAL.navy}"/><path d="M131 68h18v14a4 4 0 0 1-4 4h-10a4 4 0 0 1-4-4z" fill="${PAL.pink}"/>`);
/** Ebony-Rose drives with a lever, Ezra with Go and Stop. */
const levers = () => activePlayer()?.child === 'ebony' || ((activePlayer()?.games.clickety as { stage?: number } | undefined)?.stage ?? 1) > 1;

export const HELP: Partial<Record<GameId, HelpStep[]>> = {
  bolt: [
    { pic: PAIR(ROBOT, BIG(icons.coin)), say: 'Help Bolt rescue the little Tinkerbots, and collect shiny bolts on the way.' },
    move(),
    jump(),
    { pic: (d) => (d === 'touch' ? BTN('#F5A524', SPIN) : KEYS('Shift')), say: (d) => `${d === 'touch' ? 'Tap the orange button' : 'Press Shift'} to spin. Spin into baddies to bump them away!` },
    { pic: (d) => PAIR(BONK, d === 'touch' ? BTN('#F5A524', DOWN) : KEYS('Shift')), say: (d) => (d === 'touch' ? 'Jump, then tap the orange button in the air to do a Bolt Bonk!' : 'Jump, then press Shift in the air to Bolt Bonk!') },
  ],
  turbo: [
    { pic: CAR, say: 'Drive round Turbo Town. Drive onto a glowing arrow to go into a shop, or out along a road to race at a circuit.' },
    { pic: (d) => (d === 'touch' ? STICK : ARROWS), say: (d) => (d === 'touch' ? 'Drag the steering wheel left and right to steer.' : 'Left and right arrows steer. Up goes, down brakes.') },
    { pic: (d) => (d === 'touch' ? PEDALS : KEYS('↑', '↓')), say: (d) => (d === 'touch' ? 'Hold the green Go pedal to drive. Hold the red Brake pedal to slow down.' : 'Hold the up arrow to go, and the down arrow to brake.') },
    { pic: (d) => (d === 'touch' ? BTN2(['#8E5CF6', '<path d="M12 44c10-18 26-24 40-22" fill="none" stroke-width="7" stroke-linecap="round"/>'], ['#F5A524', BOLT]) : KEYS('Space', 'Shift')), say: (d) => (d === 'touch' ? 'Hold the purple button round corners to drift. The orange button is a boost.' : 'Hold Space round corners to drift. Shift is a boost.') },
    { pic: BIG(icons.coin), say: 'Win coins in races. Spend them on new cars in the Showroom and upgrades in the Garage.' },
  ],
  tower: [
    { pic: CANDLE, say: 'You are Wick, a brave little candle. Climb the tower room by room to light the Great Lantern.' },
    move('walk'),
    { pic: (d) => (d === 'touch' ? BTN2(['#3BA7E8', '<path d="M8 32h36M30 16l18 16-18 16" fill="none" stroke-width="8" stroke-linecap="round"/>'], ['#F5A524', PUFFS]) : KEYS('Space', 'Shift')), say: (d) => (d === 'touch' ? 'The orange button puffs warm air at the dust bunnies. The blue one whooshes you out of the way.' : 'Space puffs warm air at the dust bunnies. Shift whooshes you out of the way.') },
    { pic: BIG(icons.star), say: 'Clear a room, pick a charm, then choose the next door. If your flame puffs out, you float home safe and keep your embers.' },
  ],
  hollow: [
    { pic: PEBBLE, say: 'The Pebblings live in this cosy hillside. Give them jobs and they do them on their own.' },
    { pic: TAP, say: (d) => (d === 'touch' ? 'Pick a job from the tray, like Dig or Build, then tap or drag on the hill to paint it.' : 'Pick a job from the tray, like Dig or Build, then click or drag on the hill to paint it.') },
    { pic: BIG(icons.helper), say: 'Old Granite gives you goals, one at a time. Follow them to dig deeper and find new places.' },
  ],
  comet: [
    { pic: RINGS, say: 'Fly your ship round the Sparkle System. Fly through a planet\'s ring to land and pick up jobs.' },
    { pic: (d) => (d === 'touch' ? STICK : ARROWS), say: (d) => (d === 'touch' ? 'Push the circle left and right to turn.' : 'Left and right arrows turn. Up speeds up, down slows down.') },
    { pic: (d) => (d === 'touch' ? PEDALS : KEYS('↑', '↓')), say: (d) => (d === 'touch' ? 'Hold Go to fly. Let go to stop, or press Brake to stop quicker.' : 'Hold the up arrow to fly. Let go to stop, or press the down arrow to stop quicker.') },
    { pic: (d) => (d === 'touch' ? BTN2(['#3BA7E8', BUBBLE], ['#F5A524', BOLT]) : KEYS('Space', 'Shift')), say: (d) => (d === 'touch' ? 'The orange button is Boost. In a Magpie chase, the blue button blows a bubble.' : 'Space is Boost. In a Magpie chase, Shift blows a bubble.') },
  ],
  blocks: [
    { pic: DIG, say: 'Dig into the hill. Find gems in the stone!' },
    { pic: BELT, say: (d) => (d === 'touch' ? 'Pick a brick on the belt, then tap to build.' : 'Pick a brick on the belt, then click to build. Arrow keys walk, and Space jumps.') },
    { pic: FEET, say: (d) => `Too far? ${d === 'touch' ? 'Tap' : 'Click'} anyway. You'll walk there!` },
    { pic: CAMERA, say: 'Press the camera to show your build in town.' },
  ],
  dream: [
    { pic: ROOM, say: (d) => `This is your dream house, and your animal lives here! ${d === 'touch' ? 'Tap' : 'Click'} a room at the top and it walks there.` },
    move('walk'),
    { pic: TAP, say: (d) => `${d === 'touch' ? 'Tap' : 'Click'} the furniture to play with it. Bounce on the bed, splash in the bath, or have a go on the slide!` },
    { pic: BIG(icons.brush), say: 'Go into a room, then press the big paintbrush to decorate it. The green tick takes you back to walking.' },
    { pic: DRAG, say: (d) => `Drag furniture from the tray into the room. ${d === 'touch' ? 'Tap' : 'Click'} it to pick it, then turn it, colour it, or pop it in the toy box.` },
    { pic: BIG(icons.star), say: 'Friends come to visit! Give them what is in their picture, and they will leave you Cosy Hearts. Hearts bring presents for your house.' },
    { pic: BIG(icons.home), say: 'When you like it, press Show the town. Your house windows in town will glow in your colours!' },
  ],
  dragon: [
    { pic: PAIR(SCALE, STONE), say: 'Help Wren find the Dragon Scales hidden in every level. Clue Stones tell you where to look.' },
    move(),
    jump(),
    { pic: HEARTS, say: 'Jump on bugs to pop them into flowers. Reach the wooden gate at the end of the level.' },
    { pic: FLAG, say: 'Touch a flag, and you will come back there after a poof.' },
    { pic: (d) => (d === 'touch' ? STICK : ARROWS), say: (d) => (d === 'touch' ? 'Hold the circle down, or push it down twice, to drop through a ledge.' : 'Hold the down arrow, or press it twice, to drop through a ledge.') },
  ],
  bobbin: [
    { pic: PAIR(MOON, BIG(icons.book)), say: 'Help Bobbin the mouse find the Dragon Coins and Story Pages, and ring the bell at the end.' },
    move(),
    jump(),
    { pic: (d) => (d === 'touch' ? BTN('#4CC38A', PUFFS) : KEYS('Space')), say: (d) => `In the air, ${d === 'touch' ? 'hold the green button' : 'hold Space'} to glide on Bobbin's scarf. Push into a wall to scamper up it.` },
    { pic: (d) => (d === 'touch' ? BTN('#F5A524', DOOR) : KEYS('E')), say: (d) => `${d === 'touch' ? 'The orange Action button' : 'E'} goes through doors and plants seeds. Wisp glows when a secret is near!` },
  ],
  clickety: [
    { pic: JOB_CARD, say: 'Look at the job card. It shows who to pick up, where they are going, and how many there are.' },
    { pic: () => PAIR(levers() ? LEVER : GO_STOP, STAR_STOP), say: () => (levers() ? 'Push the lever up to go. Hold the brake to stop on the star.' : 'Press Go. When Toot says, press Stop on the star!') },
    { pic: COPPERS, say: 'Every job earns Coppers. Spend them in the Train Yard, and in Paint and Fix.' },
  ],
};

const picOf = (s: HelpStep, d: Dev) => (typeof s.pic === 'function' ? s.pic(d) : s.pic);
const sayOf = (s: HelpStep, d: Dev) => (typeof s.say === 'function' ? s.say(d) : s.say);

/** Shows a game's how-to-play cards. Returns a function that closes them. */
export function showHelp(parent: HTMLElement, game: GameId, onDone: () => void = () => {}): () => void {
  const steps = HELP[game];
  if (!steps?.length) { onDone(); return () => {}; }
  const dev: Dev = input.device === 'keyboard' ? 'keys' : 'touch';
  const wrap = h('div', { class: 'panel tut', role: 'dialog', 'aria-label': 'How to play' });
  // The game waits while the cards are up (timers too)
  setGamePaused(true);
  const pic = h('div', { class: 'tut-pic', 'aria-hidden': 'true' });
  const text = h('p', { class: 'tut-text', 'aria-live': 'polite' });
  const dots = h('div', { class: 'story-dots tut-dots', 'aria-hidden': 'true' });
  let i = 0, closed = false;
  const sayBtn = button({ icon: 'soundOn', aria: 'Read it again', colour: 'white', round: true, onClick: () => speak(sayOf(steps[i], dev)) });
  const back = button({ icon: 'back', aria: 'Back', colour: 'white', round: true, onClick: () => go(i - 1) });
  const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => go(i + 1) });
  const card = h('div', { class: 'card tut-card' }, h('h2', {}, 'How to play'), pic, text, h('div', { class: 'row' }, back, sayBtn, next), dots);
  wrap.append(card);
  parent.append(wrap);
  const go = (n: number) => {
    if (n < 0) return;
    if (n >= steps.length) { close(); onDone(); return; }
    i = n;
    pic.innerHTML = picOf(steps[i], dev);
    text.textContent = sayOf(steps[i], dev);
    dots.replaceChildren(...steps.map((_, k) => h('i', { class: k === i ? 'on' : '' })));
    (next.lastChild as Text).textContent = i === steps.length - 1 ? "Let's play!" : 'Next';
    back.style.visibility = i === 0 ? 'hidden' : '';
    speak(sayOf(steps[i], dev));
    next.focus({ preventScroll: true });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); onDone(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(i + 1); }
  };
  const close = () => { if (closed) return; closed = true; setGamePaused(false); hush(); window.removeEventListener('keydown', onKey, true); wrap.remove(); input.reset(); };
  window.addEventListener('keydown', onKey, true);
  go(0);
  return close;
}

export const hasHelp = (game: GameId): boolean => !!HELP[game]?.length;

/**
 * A game's how-to-play cards, shown by themselves the first time a player opens
 * it (after any story cards or panels the game opens first), then only on
 * request from the pause card. Returns the function that opens them.
 */
/** Games with their own welcome guide (Turbo Town's comes after choosing a car), so these cards wait for the pause card. */
const OWN_WELCOME = new Set<GameId>(['turbo']);

export function helpFor(container: HTMLElement, game: GameId, seen: () => boolean, markSeen: () => void): () => void {
  if (!HELP[game]) return () => {};
  let close: (() => void) | null = null;
  const open = () => { if (close || !container.isConnected) return; close = showHelp(container, game, () => { close = null; }); };
  if (!seen() && !OWN_WELCOME.has(game)) {
    // After the game's own story or welcome cards
    const busy = () => !!container.querySelector('.panel, .dragon-story, .results');
    const wait = () => {
      if (!container.isConnected) return;
      if (busy()) { window.setTimeout(wait, 400); return; }
      markSeen();
      open();
    };
    window.setTimeout(wait, 700);
  }
  return open;
}
