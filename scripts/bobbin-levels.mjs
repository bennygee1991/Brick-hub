/**
 * Draws the first Bobbin levels and saves them as Tiled maps in
 * src/games/bobbin/levels/. After this first drawing, the .tmj files are the
 * real levels: open them in Tiled to change them (re-running this script
 * would overwrite those changes).
 *
 *   node scripts/bobbin-levels.mjs [--only 2-] [--print]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = process.env.OUT ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'games', 'bobbin', 'levels');
// --only 2- writes just the levels whose id starts with 2- (so World 1's maps are left alone)
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
const TILE = { '.': 0, '#': 1, d: 2, H: 3, W: 4, '-': 5, c: 6, X: 7, R: 8, '~': 9, p: 10, S: 11, r: 12, C: 13, s: 14, g: 15, L: 16, b: 17, u: 18 };
const PX = 32;

function level(id, w, h, props) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  const helpers = Array.from({ length: h }, () => Array(w).fill(0));
  const objs = [];
  let nid = 1;
  const L = {
    id, w, h, props, g, objs,
    fill(x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && x < w && y >= 0 && y < h) g[y][x] = ch; return L; },
    ground(x0, x1, top, ch = '#') { return L.fill(x0, top, x1, h - 1, ch); },
    carve(x0, y0, x1, y1) { return L.fill(x0, y0, x1, y1, '.'); },
    helper(x0, x1, y) { for (let x = x0; x <= x1; x++) helpers[y][x] = TILE['-'] + 1; return L; },
    o(type, x, y, p = {}, name = '', ww = 0, hh = 0) {
      objs.push({ id: nid++, name, type, x: x * PX, y: y * PX, width: ww * PX, height: hh * PX, rotation: 0, visible: true,
        properties: Object.entries(p).map(([k, v]) => ({ name: k, type: typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : typeof v === 'boolean' ? 'bool' : 'string', value: v })) });
      return L;
    },
    btn(x, y) { return L.o('button', x, y); },
    btns(x0, x1, y, step = 1) { for (let x = x0; x <= x1; x += step) L.btn(x, y); return L; },
    arc(x0, x1, y, lift = 2) { const n = x1 - x0; for (let x = x0; x <= x1; x++) { const t = n ? (x - x0) / n : 0.5; L.btn(x, Math.round(y - Math.sin(t * Math.PI) * lift)); } return L; },
    deco(kind, x, y, s = 1) { objs.push({ id: nid++, name: '', type: 'deco', x: x * PX, y: y * PX, width: 0, height: 0, point: true, rotation: 0, visible: true, properties: [{ name: 'kind', type: 'string', value: kind }, { name: 's', type: 'float', value: s }] }); return L; },
    secret(name, x, y, ww, hh, clues) { return L.o('secret', x, y, { clues: clues.join(',') }, name, ww, hh); },
    clue(name, kind, x, y, extra = {}) { return L.o('clue', x, y, { kind, ...extra }, name); },
    stone(name, x, y, text, pic) { return L.clue(name, 'stone', x, y, { text, pic }); },
    baddie(kind, x, y, range = 3, speed = 1) { return L.o('baddie', x, y, { kind, range, speed }); },
    leaf(x, y, range = 3, w = 2, speed = 1.1) { return L.o('platform', x, y, { kind: 'leaf', w, range, speed }); },
    gust(x, y, ww, hh) { return L.o('gust', x, y, {}, '', ww, hh); },
    puff(x, y, ww, hh, period = 2, on = 1) { return L.o('gust', x, y, { period, on }, '', ww, hh); },
    line(x, y, x2, y2, socks = '') { return L.o('line', x, y, { x2, y2, ...(socks ? { socks } : {}) }); },
    rainbow(x, y, x2, y2) { return L.o('rainbow', x, y, { x2, y2 }); },
    vane(cx, cy, r, look, speed = 0.06) { for (const phase of [0, 0.5]) L.o('platform', Math.floor(cx), Math.floor(cy), { kind: 'vane', w: 2, cx, cy, r, speed, phase, look }); return L; },
    clock(cx, cy, hour, minute) { L.o('platform', Math.floor(cx), Math.floor(cy), { kind: 'hand', w: 3, cx, cy, r: hour, speed: 1.5, phase: 0.5 }); return L.o('platform', Math.floor(cx), Math.floor(cy), { kind: 'hand', w: 3, cx, cy, r: minute, speed: 3, phase: 0 }); },
    npc(who, x, y, say) { return L.o('npc', x, y, { who, say }); },
    lantern(...at) { for (const [x, y] of at) L.o('lantern', x, y); return L; },
    stairs(x, y, ww, hh, cells) { return L.o('stairs', x, y, { cells: cells.map((c) => c.join(',')).join(';') }, '', ww, hh); },
  };
  return { L, helpers };
}

function toTmj({ L, helpers }) {
  const data = L.g.flat().map((ch) => { if (!(ch in TILE)) throw new Error(`${L.id}: bad tile ${ch}`); return TILE[ch] ? TILE[ch] + 1 : 0; });
  return {
    type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
    width: L.w, height: L.h, tilewidth: PX, tileheight: PX, infinite: false, nextlayerid: 4, nextobjectid: L.objs.length + 1,
    properties: Object.entries(L.props).map(([k, v]) => ({ name: k, type: typeof v === 'number' ? 'int' : 'string', value: v })),
    tilesets: [{ firstgid: 1, source: 'puddlewick.tsj' }],
    layers: [
      { id: 1, type: 'tilelayer', name: 'tiles', x: 0, y: 0, width: L.w, height: L.h, opacity: 1, visible: true, data },
      { id: 2, type: 'tilelayer', name: 'helpers', x: 0, y: 0, width: L.w, height: L.h, opacity: 0.6, visible: true, data: helpers.flat() },
      { id: 3, type: 'objectgroup', name: 'objects', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown', objects: L.objs },
    ],
  };
}

const levels = [];

// ---------------------------------------------------------------- 1-1 Hello, Meadow
{
  const lv = level('1-1', 132, 16, { version: 1, name: 'Hello, Meadow', theme: 'meadow', intro: 'Run to the bell tower and ring the bell!' });
  const { L } = lv;
  L.ground(0, 21, 12).o('start', 2, 11)
    .stone('hello', 5, 11, 'Hello, Bobbin! Run with the arrows. Press Jump to jump, and hold it to jump higher.', 'jump')
    .btns(7, 11, 10)
    .fill(14, 10, 15, 11, 'H').btns(14, 15, 9)
    .stone('glide', 19, 11, 'Hold Jump in the air to glide on your scarf!', 'glide')
    .arc(21, 25, 10, 2).o('coin', 23, 7, { i: 0 })
    .ground(25, 63, 12)
    .fill(30, 9, 32, 9, '-').fill(34, 6, 36, 6, '-').fill(39, 4, 40, 4, '-')
    .btn(31, 8).btn(35, 5).o('coin', 40, 3, { i: 1 })
    .o('spool', 43, 11)
    // The hay stack: a ledge goes over it, and a Button trail goes into the crack
    .fill(46, 9, 47, 9, '-')
    .fill(49, 8, 55, 8, 'H').fill(49, 9, 54, 11, 'X').fill(55, 9, 55, 11, 'H')
    .btns(45, 48, 11).clue('trail1', 'trail', 46, 11).clue('crack1', 'crack', 49, 10)
    .secret('hay-room', 49, 9, 6, 3, ['trail1', 'crack1'])
    .o('coin', 52, 10, { i: 2 }).btns(50, 51, 11).btns(53, 54, 11)
    .fill(57, 10, 57, 11, 'H').btns(50, 54, 7)
    // A little pond
    .fill(64, 12, 67, 13, '~').ground(64, 67, 14).arc(62, 69, 10, 2)
    .ground(68, 131, 12)
    // A ladder of clouds, and the birds all looking up at it
    .clue('birds1', 'birds', 76, 11)
    .fill(72, 9, 73, 9, 'c').fill(76, 6, 77, 6, 'c').fill(71, 3, 75, 3, 'c')
    .btn(72, 8).btn(77, 5).o('page', 73, 2).btns(71, 72, 2).btn(75, 2)
    .secret('cloud-top', 71, 0, 5, 3, ['birds1'])
    .o('spool', 86, 11)
    .fill(92, 11, 95, 11, '#').fill(96, 10, 99, 11, '#').btns(92, 99, 8, 2)
    .carve(102, 12, 104, 15).arc(100, 106, 9, 2)
    .fill(112, 11, 131, 11, '#').fill(116, 10, 131, 10, '#').btns(108, 114, 10, 2)
    .stone('bell', 114, 10, 'Ring the bell to finish the level!', 'bell')
    .o('bell', 124, 9)
    .deco('windmill', 38, 12, 1.3).deco('tree', 9, 12).deco('fence', 27, 12).deco('flowers', 33, 12).deco('tree', 60, 12, 1.2)
    .deco('flowers', 70, 12).deco('fence', 80, 12).deco('tree', 89, 12, 0.9).deco('haystack', 107, 12).deco('flowers', 119, 10).deco('cottage', 128, 10);
  levels.push(lv);
}

// ---------------------------------------------------------------- 1-2 Windmill Hop
{
  const lv = level('1-2', 150, 16, { version: 1, name: 'Windmill Hop', theme: 'meadow', intro: 'Ride the windmill sails!' });
  const { L } = lv;
  const sails = (cx, cy, r, speed) => { for (const ph of [0, 0.25, 0.5, 0.75]) L.o('platform', Math.floor(cx), Math.floor(cy), { kind: 'sail', w: 2, cx, cy, r, speed, phase: ph }); L.deco('windmill', cx, 12, 1).o('button', Math.floor(cx), Math.floor(cy - r - 1)); };
  L.ground(0, 25, 12).o('start', 2, 11)
    .stone('bonk', 6, 11, 'A Bumblebeetle! Land on top of it to give it a Thimble Bonk.', 'bonk')
    .baddie('beetle', 13, 11, 4).btns(9, 18, 10, 3)
    .stone('sails', 22, 11, 'Hop onto a windmill sail and ride it round!', 'sail');
  sails(31.5, 6, 4, 0.07);
  L.o('coin', 31, 0, { i: 0 })
    .ground(38, 60, 12).baddie('beetle', 45, 11, 5).btns(40, 48, 10, 2)
    // The rabbit who hops into a hole and doesn't come out
    .clue('rabbit1', 'rabbit', 49, 11).o('door', 53, 11, { kind: 'burrow', exit: '1-g' }, 'burrow')
    .secret('burrow', 53, 11, 1, 1, ['rabbit1'])
    .fill(55, 9, 56, 9, '-').fill(58, 6, 59, 6, '-').btn(55, 8).o('coin', 59, 5, { i: 1 })
    .o('spool', 57, 11);
  sails(68.5, 6, 4.5, 0.06);
  // A high ledge you can only reach by gliding off the top of the second windmill
  L.fill(79, 4, 81, 4, '-').o('coin', 80, 3, { i: 2 }).btns(77, 78, 3)
    .ground(77, 149, 12)
    .baddie('beetle', 83, 11, 3)
    // A hollow log with Buttons going into it, and a room under the field
    .btns(86, 88, 11).clue('trail2', 'trail', 87, 11).o('door', 90, 11, { kind: 'log', to: 'log2' }, 'log1')
    .carve(86, 13, 99, 14).o('door', 87, 14, { kind: 'log', to: 'log1' }, 'log2').btns(89, 95, 14).o('page', 97, 14)
    .secret('log-room', 86, 13, 14, 2, ['trail2'])
    .o('spool', 104, 11)
    .fill(108, 10, 109, 11, 'H').fill(112, 9, 113, 11, 'H').btns(108, 113, 7)
    .baddie('beetle', 120, 11, 3).carve(124, 12, 127, 15).arc(122, 129, 10, 2)
    .baddie('beetle', 134, 11, 3)
    .o('bell', 142, 11)
    .deco('tree', 10, 12).deco('fence', 42, 12).deco('flowers', 51, 12).deco('haystack', 95, 12).deco('tree', 102, 12, 1.2)
    .deco('flowers', 117, 12).deco('fence', 131, 12).deco('cottage', 147, 12);
  levels.push(lv);
}

// ---------------------------------------------------------------- 1-3 Under the Hill
{
  const lv = level('1-3', 140, 24, { version: 1, name: 'Under the Hill', theme: 'burrow', intro: 'Down the rabbit hole we go!' });
  const { L } = lv;
  L.fill(0, 6, 139, 23, 'd').fill(21, 0, 119, 5, 'd').fill(0, 6, 20, 6, '#').o('start', 2, 5)
    .stone('down', 8, 5, 'Down the hole! Hold Jump to float down gently.', 'float').btns(4, 12, 4, 2)
    // Shaft and first tunnel
    .carve(16, 6, 18, 9).carve(10, 10, 60, 13).btns(17, 17, 8).btns(17, 17, 10)
    .fill(24, 13, 26, 13, 'd').o('coin', 25, 10, { i: 0 }).btns(20, 23, 13).btns(27, 30, 13)
    .o('spool', 32, 13).baddie('beetle', 36, 13, 4)
    .o('item', 41, 13, { kind: 'seed' })
    .stone('seedstone', 44, 13, 'A picture riddle: a seed, under a high shelf. Plant your seed with the Action button!', 'seed')
    // The big chamber with a high shelf
    .carve(48, 4, 64, 13).fill(51, 8, 55, 8, '-').o('plant', 53, 13)
    .o('coin', 53, 7, { i: 1 }).btns(51, 52, 7).btns(54, 55, 7)
    .secret('high-shelf', 51, 7, 5, 1, ['seedstone'])
    .carve(64, 10, 89, 13).baddie('beetle', 68, 13, 4).btns(66, 74, 13, 2)
    .o('spool', 72, 13)
    // Wind chimes, and a curtain of roots at the end of the tunnel
    .clue('chimes1', 'chimes', 78, 12)
    .fill(88, 10, 89, 13, 'R').carve(90, 10, 95, 13).o('page', 93, 13).btns(90, 92, 13).btn(94, 13)
    .secret('root-room', 88, 10, 8, 4, ['chimes1'])
    // The way up
    .carve(81, 3, 85, 9).fill(81, 11, 82, 11, '-').fill(83, 8, 84, 8, '-').btn(81, 10).btn(84, 7)
    .carve(86, 2, 139, 5).o('spool', 96, 5)
    .carve(100, 0, 103, 1).o('coin', 101, 1, { i: 2 }).btns(98, 99, 4).btns(104, 105, 4)
    .o('item', 92, 5, { kind: 'berry' })
    .o('baddie', 112, 5, { kind: 'thistlehog', range: 8, speed: 1 }).btns(108, 120, 3, 3)
    .carve(120, 0, 139, 5).fill(120, 6, 139, 6, '#')
    .o('bell', 134, 5)
    .deco('mushroom', 22, 14).deco('lantern', 30, 11).deco('mushroom', 46, 14).deco('lantern', 57, 9).deco('mushroom', 62, 14)
    .deco('lantern', 76, 11).deco('mushroom', 95, 6).deco('lantern', 110, 3).deco('tree', 126, 6).deco('flowers', 130, 6).deco('tree', 6, 6);
  levels.push(lv);
}

// ---------------------------------------------------------------- 1-4 Puddle Fields
{
  const lv = level('1-4', 160, 18, { version: 1, name: 'Puddle Fields', theme: 'meadow', intro: 'Splish, splash! Mind the pond.' });
  const { L } = lv;
  L.ground(0, 23, 12).o('start', 2, 11)
    .stone('puff', 6, 11, 'Puffballs bounce up and down. Bonk them when they land!', 'bonk')
    .baddie('puffball', 15, 11, 0).btns(9, 20, 9, 3)
    .stone('snail', 20, 11, 'A Sleepy Snail! Ride on its shell across the pond.', 'snail')
    .fill(24, 12, 37, 13, '~').ground(24, 37, 14)
    .o('platform', 24, 11, { kind: 'snail', w: 2, range: 11, speed: 1.1 })
    .o('coin', 30, 8, { i: 0 }).arc(25, 35, 9, 1)
    .ground(38, 69, 12).baddie('puffball', 44, 11, 0).baddie('beetle', 48, 11, 3).o('spool', 50, 11)
    // A bush that wobbles hides a burrow
    .clue('wobble1', 'wobble', 56, 11).o('door', 57, 11, { kind: 'burrow', to: 'bush2' }, 'bush1')
    .carve(52, 14, 64, 16).o('door', 53, 16, { kind: 'burrow', to: 'bush1' }, 'bush2').btns(55, 60, 16).o('page', 62, 16)
    .secret('bush-cave', 52, 14, 13, 3, ['wobble1'])
    // The Counting Bridge
    .o('bridge', 70, 12, {}, '', 8, 1).arc(70, 77, 9, 1)
    .ground(78, 125, 12)
    .baddie('puffball', 83, 11, 0)
    .fill(86, 9, 87, 9, 'c').fill(89, 6, 90, 6, 'c').o('coin', 90, 4, { i: 1 }).btn(86, 8).btn(89, 5)
    // The puddle that shows a coin that isn't there
    .fill(100, 12, 100, 12, 'p').carve(100, 13, 100, 13).carve(96, 14, 106, 16)
    .clue('reflect1', 'reflection', 100, 12).o('coin', 103, 16, { i: 2 }).btns(97, 99, 16).btns(104, 105, 16)
    .o('door', 97, 16, { kind: 'burrow', to: 'pud1' }, 'pud2').o('door', 107, 11, { kind: 'burrow', to: 'pud2' }, 'pud1')
    .secret('under-puddle', 96, 14, 11, 3, ['reflect1'])
    .o('spool', 112, 11).baddie('beetle', 116, 11, 4)
    .fill(126, 12, 131, 13, '~').ground(126, 131, 14).fill(128, 9, 129, 9, '-').arc(125, 132, 9, 2)
    .ground(132, 159, 12).o('baddie', 136, 3, { kind: 'crow', range: 8, speed: 1 }).baddie('puffball', 140, 11, 0)
    .helper(68, 69, 9)
    .o('bell', 152, 11)
    .deco('reeds', 23, 12).deco('reeds', 38, 12).deco('tree', 42, 12).deco('fence', 64, 12).deco('sign', 67, 12).deco('tree', 95, 12, 1.1)
    .deco('reeds', 125, 12).deco('reeds', 132, 12).deco('flowers', 146, 12).deco('cottage', 157, 12);
  levels.push(lv);
}

// ---------------------------------------------------------------- Buttercup Glade (hidden)
{
  const lv = level('1-g', 96, 18, { version: 1, name: 'Buttercup Glade', theme: 'glade', intro: 'A secret garden, full of Buttons!' });
  const { L } = lv;
  L.ground(0, 95, 14).o('start', 2, 13)
    .btns(5, 9, 13).btns(5, 9, 11)
    .fill(10, 11, 11, 11, '-').fill(15, 8, 16, 8, '-').fill(20, 5, 21, 5, '-').fill(25, 2, 26, 2, '-')
    .deco('sunflower', 11, 14, 3).deco('sunflower', 16, 14, 6).deco('sunflower', 21, 14, 9).deco('sunflower', 26, 14, 12)
    .btns(10, 11, 10).btns(15, 16, 7).btns(20, 21, 4).o('coin', 26, 1, { i: 0 }).btn(25, 1)
    .arc(28, 36, 12, 3).btns(30, 36, 13, 2)
    .o('item', 40, 13, { kind: 'berry' }).clue('birds2', 'birds', 43, 13)
    .fill(37, 3, 46, 3, 'c').btns(37, 46, 2).secret('cloud-garden', 37, 0, 10, 3, ['birds2'])
    .btns(48, 53, 13).arc(48, 53, 11, 2)
    .fill(55, 11, 56, 11, '-').fill(58, 10, 64, 10, 'H').fill(58, 11, 63, 13, 'X').fill(64, 11, 64, 13, 'H')
    .clue('trail3', 'trail', 56, 13).btns(54, 57, 13).o('page', 61, 13).btns(59, 60, 13).btn(62, 13)
    .secret('hay-nook', 58, 11, 6, 3, ['trail3'])
    .btns(66, 86, 13, 2).arc(66, 86, 11, 3)
    .o('bell', 90, 13)
    .deco('flowers', 4, 14).deco('flowers', 33, 14).deco('tree', 50, 14, 1.3).deco('flowers', 70, 14).deco('tree', 80, 14).deco('flowers', 88, 14);
  levels.push(lv);
}

// ---------------------------------------------------------------- Goose Gate (finale)
{
  const lv = level('1-f', 180, 16, { version: 1, name: 'Goose Gate', theme: 'cart', intro: 'Hold on tight! The hay cart is rolling!' });
  const { L } = lv;
  L.ground(0, 179, 12).o('start', 3, 10)
    .o('platform', 2, 11, { kind: 'cart', w: 3, range: 150, speed: 4 });
  for (const x of [26, 46, 63, 81, 100, 119, 136]) L.baddie('gosling', x, 11, 3);
  for (const x of [14, 34, 54, 72, 110, 128, 146]) L.arc(x, x + 5, 8, 2);
  L.fill(40, 8, 43, 8, '-').o('coin', 42, 7, { i: 0 }).btn(41, 7)
    .fill(90, 8, 93, 8, '-').o('coin', 92, 5, { i: 1 }).btn(91, 7)
    .o('page', 160, 11)
    .o('bell', 170, 11)
    .deco('fence', 10, 12).deco('tree', 30, 12).deco('fence', 60, 12).deco('tree', 85, 12, 1.2).deco('fence', 115, 12).deco('tree', 140, 12)
    .deco('hayPile', 155, 12).deco('honkington', 161, 12).deco('goosegate', 166, 12);
  levels.push(lv);
}

// ================================================================ World 2: Whistlewood

// ---------------------------------------------------------------- 2-1 Whistlewood
{
  const lv = level('2-1', 150, 18, { version: 1, name: 'Whistlewood', theme: 'wood', intro: 'Hop across the drifting leaves!' });
  const { L } = lv;
  L.ground(0, 19, 13).o('start', 2, 12)
    .stone('leaves', 6, 12, 'Big leaves drift down when you stand on them. Hop off before they sink too low!', 'leaf')
    .btns(8, 14, 11, 2)
    // Leaves across the first gap
    .leaf(21, 11, 3).leaf(25, 10, 3).leaf(29, 11, 3)
    .btns(21, 22, 9).btns(25, 26, 8).btns(29, 30, 9).o('coin', 25, 6, { i: 0 })
    .ground(33, 60, 13).o('spool', 35, 12)
    // A giant tree: branches up the side, and a hollow room behind its roots
    .fill(37, 10, 39, 10, '-').fill(34, 7, 36, 7, '-')
    .fill(40, 5, 50, 9, 'W').fill(40, 10, 44, 12, 'W').fill(50, 10, 50, 12, 'R')
    .btn(38, 9).btn(35, 6).btns(41, 49, 4, 2).o('coin', 45, 2, { i: 1 })
    .clue('chimes1', 'chimes', 54, 12).o('page', 46, 12).btns(45, 45, 12).btns(47, 48, 12)
    .secret('hollow', 45, 10, 6, 3, ['chimes1'])
    .baddie('beetle', 57, 12, 3)
    // A deep gap: ride the leaves across
    .leaf(62, 11, 4).leaf(66, 11, 4).leaf(70, 10, 4)
    .btns(62, 63, 9).btns(66, 67, 9).btns(70, 71, 8)
    .helper(64, 65, 13).helper(68, 69, 13)
    .ground(74, 149, 13)
    // Birds looking up at a hidden canopy
    .clue('birds1', 'birds', 78, 12)
    .fill(76, 10, 77, 10, '-').fill(79, 7, 80, 7, '-').fill(82, 4, 87, 4, '-')
    .btn(76, 9).btn(80, 6).btns(82, 86, 3).o('coin', 87, 3, { i: 2 })
    .secret('canopy', 82, 1, 6, 3, ['birds1'])
    .o('spool', 92, 12).baddie('beetle', 98, 12, 4)
    // Stumps and a pond with a leaf
    .fill(104, 11, 105, 12, 'W').fill(108, 10, 109, 12, 'W').btns(104, 109, 8)
    .fill(114, 13, 121, 14, '~').ground(114, 121, 15).leaf(116, 11, 2, 3).btns(114, 121, 9, 2)
    .baddie('puffball', 126, 12, 0).baddie('beetle', 131, 12, 3)
    .o('bell', 142, 12)
    .deco('fern', 10, 13).deco('owl', 17, 9).deco('fern', 36, 13).deco('fern', 58, 13).deco('owl', 88, 8).deco('fern', 96, 13)
    .deco('fern', 112, 13).deco('owl', 124, 9).deco('fern', 136, 13).deco('trunk', 146, 13, 8);
  levels.push(lv);
}

// ---------------------------------------------------------------- 2-2 Gusty Glen
{
  const lv = level('2-2', 160, 22, { version: 1, name: 'Gusty Glen', theme: 'wood', intro: 'Whoosh! Ride the wind!' });
  const { L } = lv;
  L.ground(0, 14, 17).o('start', 2, 16)
    .stone('gust', 5, 16, 'Whoosh! Jump into the wind and hold Jump. The wind lifts your scarf right up!', 'gust')
    .btns(7, 10, 15)
    // Up the cliff on the first gust
    .gust(11, 6, 4, 11).btns(12, 13, 9, 1).btns(12, 13, 12, 1)
    .ground(15, 40, 9).baddie('beetle', 20, 8, 3).btns(17, 22, 7)
    // A gust up to a high ledge
    .gust(24, 1, 3, 8).fill(27, 2, 30, 2, '-').btns(27, 28, 1).o('coin', 30, 1, { i: 0 })
    .o('spool', 33, 8).btns(35, 39, 7)
    .ground(41, 70, 17).arc(41, 47, 12, 2).baddie('beetle', 52, 16, 4).o('spool', 58, 16)
    .stone('chasm', 66, 16, 'A deep gap with wind blowing up. Glide from gust to gust!', 'glide')
    // The windy chasm
    .gust(73, 6, 3, 16).gust(82, 3, 3, 19).gust(91, 6, 3, 16)
    .btns(74, 75, 5).o('coin', 83, 3, { i: 1 }).btn(74, 10).btn(83, 9).btn(92, 10).btns(92, 93, 5)
    .helper(77, 79, 15).helper(86, 88, 15)
    .ground(95, 160, 17)
    // A rabbit hops down a hole
    .clue('rabbit1', 'rabbit', 99, 16).o('door', 102, 16, { kind: 'burrow', to: 'b2' }, 'b1')
    .carve(100, 19, 112, 20).o('door', 101, 20, { kind: 'burrow', to: 'b1' }, 'b2').btns(103, 108, 20).o('page', 110, 20)
    .secret('burrow', 100, 19, 13, 2, ['rabbit1'])
    .o('spool', 114, 16)
    // Up the gust onto a cliff with a room in it
    .gust(116, 5, 4, 12).ground(120, 135, 12).btns(121, 133, 10, 3)
    .carve(125, 14, 133, 16).fill(134, 14, 135, 16, 'R').o('coin', 127, 16, { i: 2 }).btns(129, 131, 16)
    .clue('chimes2', 'chimes', 139, 16).secret('cliff-room', 125, 14, 11, 3, ['chimes2'])
    .baddie('puffball', 143, 16, 0)
    .o('bell', 152, 16)
    .deco('fern', 4, 17).deco('owl', 31, 6).deco('fern', 45, 17).deco('trunk', 62, 17, 9).deco('fern', 97, 17)
    .deco('owl', 108, 13).deco('fern', 118, 17).deco('owl', 128, 9).deco('fern', 146, 17).deco('trunk', 157, 17, 10);
  levels.push(lv);
}

// ---------------------------------------------------------------- 2-3 Owl Lantern Lane
{
  const lv = level('2-3', 170, 20, { version: 1, name: 'Owl Lantern Lane', theme: 'dusk', intro: 'Follow the owl lanterns home!' });
  const { L } = lv;
  L.ground(0, 59, 15).o('start', 2, 14)
    .stone('owls', 6, 14, 'The owls light the way! Climb up to the rope bridges in the trees.', 'jump')
    // Up the first tree and over the rope bridges
    .fill(10, 12, 12, 12, '-').fill(11, 9, 13, 9, '-')
    .fill(14, 7, 16, 14, 'W').fill(17, 7, 34, 7, '-').fill(35, 7, 37, 9, 'W').fill(38, 6, 52, 6, '-').fill(53, 6, 55, 8, 'W')
    .btn(11, 11).btn(12, 8).btns(18, 33, 6, 3).btns(39, 51, 5, 3)
    .fill(35, 4, 37, 4, '-').o('coin', 36, 2, { i: 0 })
    .baddie('beetle', 24, 14, 5).baddie('beetle', 45, 14, 4).o('baddie', 44, 2, { kind: 'crow', range: 6, speed: 1 })
    .o('spool', 28, 14)
    // The gap: low leaves, or the gust up to the high bridge
    .leaf(61, 13, 3).gust(65, 4, 3, 12).fill(69, 5, 80, 5, '-').btns(70, 79, 4, 3).o('coin', 75, 2, { i: 1 })
    .leaf(70, 13, 3).leaf(74, 12, 3).leaf(78, 13, 3).btns(70, 79, 10, 4)
    .ground(81, 169, 15).o('spool', 84, 14)
    // A big tree with a lantern room inside, and a gust up its side
    .btns(88, 93, 14).clue('trail1', 'trail', 91, 14)
    .gust(91, 1, 4, 14).fill(95, 4, 101, 11, 'W').fill(95, 12, 95, 14, 'R').fill(101, 12, 101, 14, 'W')
    .o('page', 99, 14).btns(97, 98, 14).btn(100, 14)
    .secret('lantern-room', 95, 12, 6, 3, ['trail1'])
    .clue('birds2', 'birds', 106, 14).fill(98, 1, 104, 1, '-').btns(98, 102, 0).o('coin', 104, 0, { i: 2 })
    .secret('treetop', 98, 0, 7, 1, ['birds2'])
    .helper(91, 93, 11).helper(91, 93, 8).helper(92, 94, 5)
    .o('spool', 112, 14).baddie('beetle', 118, 14, 4)
    .fill(124, 15, 131, 16, '~').ground(124, 131, 17).leaf(126, 13, 2, 3).btns(124, 131, 11, 2)
    .o('baddie', 136, 3, { kind: 'crow', range: 8, speed: 1 }).baddie('puffball', 140, 14, 0).baddie('beetle', 146, 14, 3)
    .o('bell', 160, 14)
    .deco('owl', 9, 9).deco('trunk', 36, 15, 7).deco('trunk', 54, 15, 6).deco('fern', 20, 15).deco('owl', 30, 4).deco('fern', 42, 15).deco('owl', 50, 3).deco('fern', 58, 15)
    .deco('owl', 72, 2).deco('fern', 86, 15).deco('owl', 102, 9).deco('fern', 110, 15).deco('owl', 122, 11).deco('fern', 134, 15)
    .deco('owl', 152, 11).deco('trunk', 165, 15, 9);
  levels.push(lv);
}

// ================================================================ World 3: Puddlewick Rooftops

/** A brick house from x0 to x1 with its roof at row top, down to the street. */
const house = (L, x0, x1, top, street, roof = 'r') => L.fill(x0, top, x1, top, roof).fill(x0, top + 1, x1, street - 1, 'b');
/** Buttons just under a washing line, where Bobbin's middle goes. */
const lineBtns = (L, x, y, x2, y2, n) => { for (let i = 0; i < n; i++) { const t = (i + 1) / (n + 1); L.btn(Math.floor(x + (x2 - x) * t), Math.floor(y + (y2 - y) * t + Math.sin(Math.PI * t) * 0.6 + 0.5)); } return L; };

// ---------------------------------------------------------------- 3-1 Lamplight Lane
{
  const lv = level('3-1', 150, 18, { version: 1, name: 'Lamplight Lane', theme: 'rooftops', intro: 'Light the lanterns all the way down the lane!' });
  const { L } = lv;
  L.ground(0, 149, 14).o('start', 3, 13)
    .npc('thimbleby', 7, 13, 'Home at last, my little Bobbin! I would come too, but I have a very special order to finish.')
    .npc('dozy', 11, 13, 'Will you light the lanterns for me? Just run by them. Yaaawn. Mind how you go!');
  // Mrs Thimbleby's shop: the Buttons go straight into the wall under the sign
  house(L, 17, 25, 9, 14).fill(14, 11, 16, 11, 's').carve(18, 11, 24, 13).fill(17, 12, 17, 13, 'R').btns(13, 16, 13).btns(19, 21, 13).btns(23, 24, 13)
    .clue('trail1', 'trail', 15, 13).secret('sign-room', 17, 11, 8, 3, ['trail1']).o('coin', 22, 12, { i: 0 })
    .lantern([21, 8]).btns(18, 24, 8, 3)
    .stone('scamper', 28, 13, 'See the chimney? Jump at it and keep pushing. Bobbin runs right up the side!', 'scamper')
    .fill(32, 12, 33, 13, 'C').fill(38, 12, 39, 13, 'C').fill(44, 11, 45, 13, 'C').btns(32, 33, 10).btns(38, 39, 10).btns(44, 45, 9)
    .o('spool', 48, 13);
  // Flat roofs, with a puddle that has a coin at the bottom
  house(L, 52, 65, 10, 14).helper(50, 51, 12).fill(57, 10, 60, 10, 'p').carve(57, 11, 60, 12)
    .clue('moon1', 'reflection', 58, 9).secret('moon-puddle', 57, 11, 4, 2, ['moon1']).o('coin', 58, 12, { i: 1 })
    .lantern([54, 9]).btns(62, 64, 9).baddie('nightgosling', 63, 9, 2);
  house(L, 69, 81, 8, 14, 'L').btns(66, 68, 6).btns(71, 79, 7, 2).baddie('nightgosling', 76, 7, 4).lantern([80, 7]);
  house(L, 85, 95, 11, 14).btns(82, 84, 7).btns(87, 93, 10, 3).lantern([90, 10])
    .o('spool', 99, 13)
    // Window sills up to the tall chimney, and on over the lane
    .fill(103, 11, 105, 11, 's').fill(108, 8, 109, 13, 'C').o('coin', 108, 5, { i: 2 }).btns(103, 105, 10, 2)
    .fill(112, 7, 114, 7, 's').fill(117, 5, 119, 5, 's').btns(112, 114, 6, 2).o('page', 118, 4)
    .baddie('nightgosling', 122, 13, 4).btns(112, 126, 13, 2).lantern([128, 13])
    .stone('bell', 133, 13, 'Ring the bell to finish the level!', 'bell').btns(135, 139, 13, 2).o('bell', 142, 13)
    .deco('sign', 13, 14).deco('flowers', 29, 14).deco('lantern', 36, 9).deco('flowers', 49, 14).deco('fence', 100, 14).deco('flowers', 116, 14).deco('fence', 146, 14);
  levels.push(lv);
}

// ---------------------------------------------------------------- 3-2 Washing Line Way
{
  const lv = level('3-2', 170, 20, { version: 1, name: 'Washing Line Way', theme: 'rooftops', intro: 'Whee! Ride the washing lines!' });
  const { L } = lv;
  const line = (x, y, x2, y2, n, socks) => lineBtns(L.line(x, y, x2, y2, socks), x, y, x2, y2, n);
  L.ground(0, 169, 16).o('start', 3, 15)
    .npc('dozy', 7, 15, 'Jump up and hang on to the washing line. Jump again to let go. Mind how you go!');
  house(L, 13, 21, 12, 16).fill(10, 14, 12, 14, 's').lantern([16, 11]);
  line(19.5, 9.5, 31, 11.5, 4);
  house(L, 31, 38, 14, 16).baddie('pigeon', 35, 13, 0).fill(40, 11, 42, 11, 's').btns(40, 42, 10, 2);
  house(L, 44, 52, 8, 16, 'L').helper(42, 43, 14).lantern([46, 7]);
  // The first long zip, over the brook
  line(51, 5.5, 77, 13, 8);
  L.o('coin', 65, 10, { i: 0 }).baddie('nightgosling', 62, 15, 4).btns(56, 60, 15, 2)
    .o('spool', 80, 15).lantern([82, 15])
    // Socks to boing on, up to a line above everything
    .stone('socks', 78, 15, 'Land on a sock and boing!', 'sock').clue('birds1', 'birds', 84, 15);
  line(86, 12.6, 96, 12.9, 0, '0.3,0.7');
  line(92, 7.8, 102, 8.2, 0, '0.25,0.7');
  line(98, 3.2, 120, 6.4, 6);
  L.o('coin', 109, 5, { i: 1 }).secret('high-line', 98, 2, 22, 5, ['birds1']).baddie('nightgosling', 106, 15, 4).btns(100, 112, 15, 3);
  house(L, 118, 126, 12, 16).fill(115, 14, 117, 14, 's').baddie('pigeon', 122, 11, 0).lantern([125, 11])
    // Count the pegs to mend the bridge
    .fill(131, 16, 136, 17, '~').ground(131, 136, 18).o('bridge', 131, 16, {}, '', 6, 1).arc(131, 136, 13, 1)
    .clue('chimes1', 'chimes', 139, 15);
  // A house with a hollow drainpipe, and a room at the bottom of it
  house(L, 142, 151, 10, 16, 'L').carve(143, 13, 148, 15).fill(142, 14, 142, 15, 'R').o('page', 147, 15).btns(144, 146, 15).secret('drainpipe', 142, 13, 7, 3, ['chimes1'])
    .fill(138, 13, 140, 13, 's').fill(146, 8, 147, 9, 'C').o('coin', 146, 5, { i: 2 }).baddie('pigeon', 144, 9, 0).lantern([150, 9]);
  line(150.5, 7, 161, 12.5, 4);
  L.baddie('pigeon', 157, 15, 0).o('bell', 165, 15)
    .deco('flowers', 9, 16).deco('fence', 24, 16).deco('reeds', 129, 16).deco('reeds', 138, 16).deco('flowers', 99, 16).deco('fence', 112, 16);
  levels.push(lv);
}

// ---------------------------------------------------------------- 3-3 Chimney Tops
{
  const lv = level('3-3', 160, 22, { version: 1, name: 'Chimney Tops', theme: 'rooftops', intro: 'Puff! Ride the chimney smoke up high!' });
  const { L } = lv;
  L.ground(0, 159, 19).o('start', 3, 18)
    .npc('dozy', 7, 18, 'Wait for the chimney to puff. Then jump, and hold Jump to float up. Mind how you go!');
  house(L, 13, 25, 15, 19).fill(10, 17, 12, 17, 's').btns(14, 18, 14, 2).lantern([15, 14])
    .puff(20, 5, 3, 10).fill(23, 7, 28, 7, 's').btns(24, 26, 6).o('coin', 28, 4, { i: 0 }).btns(20, 21, 9).btns(20, 21, 12);
  house(L, 30, 40, 13, 19, 'L').helper(26, 28, 15).btns(31, 39, 12, 2)
    .fill(41, 13, 50, 13, 'g').baddie('roly', 46, 12, 3);
  house(L, 51, 58, 13, 19).o('spool', 53, 12).lantern([57, 12])
    // Round on a weathervane, or up from the street
    .fill(59, 16, 61, 16, 's').fill(84, 16, 85, 16, 's').fill(104, 16, 105, 16, 's').fill(142, 16, 143, 16, 's').fill(144, 14, 145, 14, 's')
    .vane(64.5, 10, 3.5, 'fish').btns(63, 65, 5).btns(61, 68, 18, 2);
  house(L, 71, 82, 11, 19, 'L').stone('sock', 74, 10, 'A chimney with no smoke, and a sock on top. I wonder what is down there?', 'sockdown')
    .o('door', 78, 10, { kind: 'chimney', exit: '3-g' }, 'sock-chimney').secret('sock-chimney', 77, 9, 3, 2, ['sock']).lantern([81, 10])
    .fill(83, 11, 92, 11, 'g').baddie('roly', 88, 10, 3).btns(84, 91, 8, 2);
  // The chimney that carries you up to a garden on the roof
  house(L, 93, 103, 12, 19).o('spool', 95, 11).clue('wobble1', 'wobble', 97, 11).puff(100, 2, 2, 10).btns(100, 101, 5).btns(100, 101, 8)
    .fill(104, 4, 113, 4, 's').secret('roof-garden', 104, 1, 10, 3, ['wobble1']).o('coin', 107, 3, { i: 1 }).o('page', 111, 3).btns(105, 106, 3).btns(108, 110, 3).btns(112, 113, 3)
    .vane(109.5, 11, 3.5, 'teapot').btns(108, 110, 6);
  house(L, 116, 124, 12, 19, 'L').lantern([119, 11]).fill(125, 12, 133, 12, 'g').baddie('roly', 130, 11, 3).btns(126, 132, 9, 2);
  house(L, 134, 141, 11, 19).puff(137, 3, 2, 8).btns(137, 138, 6)
    .vane(146.5, 9, 3.5, 'boot').o('coin', 146, 4, { i: 2 });
  house(L, 152, 159, 11, 19).lantern([153, 10]).o('bell', 157, 10)
    .deco('flowers', 9, 19).deco('fence', 27, 19).deco('flowers', 60, 19).deco('fence', 86, 19).deco('flowers', 106, 4).deco('flowers', 110, 4).deco('fence', 128, 19);
  levels.push(lv);
}

// ---------------------------------------------------------------- 3-g Moonbeam Attic
{
  const lv = level('3-g', 96, 18, { version: 1, name: 'Moonbeam Attic', theme: 'attic', intro: 'Gran\'s attic, full of Buttons!' });
  const { L } = lv;
  L.ground(0, 95, 15, 'W').o('start', 2, 14).btns(5, 10, 14).btns(5, 10, 12)
    // Towers of thread, each taller than the last
    .fill(13, 13, 14, 14, 'W').fill(18, 11, 19, 14, 'W').fill(23, 9, 24, 14, 'W').fill(28, 7, 29, 14, 'W').fill(33, 5, 34, 14, 'W')
    .btns(13, 14, 12).btns(18, 19, 10).btns(23, 24, 8).btns(28, 29, 6).o('coin', 33, 3, { i: 0 }).btn(34, 4)
    .fill(21, 12, 22, 12, '-').fill(26, 12, 27, 12, '-').fill(31, 12, 32, 12, '-').fill(31, 9, 32, 9, '-')
    .btns(15, 17, 14).btns(20, 22, 14).btns(25, 27, 14).btns(30, 32, 14)
    // A shelf up in the rafters: the pins that chime are right under it
    .clue('chimes1', 'chimes', 41, 14).fill(38, 4, 50, 4, '-').btns(38, 50, 3).btns(39, 49, 1, 2).secret('rafters', 38, 0, 13, 4, ['chimes1'])
    .arc(37, 46, 12, 2)
    // Behind the button jars
    .fill(56, 11, 64, 14, 'W').carve(57, 12, 63, 14).fill(56, 13, 56, 14, 'R').clue('trail1', 'trail', 54, 14).btns(52, 55, 14).btns(58, 59, 14).o('page', 61, 14).btns(62, 63, 14)
    .secret('jar-nook', 56, 12, 8, 3, ['trail1']).fill(52, 13, 53, 13, '-').btns(57, 63, 10, 2)
    .fill(68, 12, 70, 12, '-').fill(73, 10, 75, 10, '-').fill(78, 12, 80, 12, '-').btns(68, 70, 11).btns(73, 75, 9).btns(78, 80, 11)
    .btns(67, 85, 14, 2).o('bell', 90, 14);
  levels.push(lv);
}

// ---------------------------------------------------------------- 3-4 Clock Tower Climb
{
  const lv = level('3-4', 60, 60, { version: 1, name: 'Clock Tower Climb', theme: 'rooftops', intro: 'Up, up, up! Ring the big bell at the top!' });
  const { L } = lv;
  const floor = (y) => L.fill(18, y, 42, y, '-');
  L.ground(0, 59, 57).o('start', 3, 56).npc('dozy', 7, 56, 'The bell is right at the top. The floors catch you if you slip. Yaaawn. Mind how you go!')
    .fill(17, 7, 17, 53, 'b').fill(43, 7, 43, 53, 'b').btns(10, 15, 56).btns(45, 50, 56)
    // The bottom room
    .fill(21, 54, 24, 54, '-').fill(27, 52, 30, 52, '-').fill(34, 50, 37, 50, '-').btns(22, 23, 53).btns(28, 29, 51).btns(35, 36, 49).lantern([40, 56]).baddie('nightgosling', 32, 56, 4);
  floor(47);
  // The cog room, with the bell-ropes next door
  L.o('spool', 20, 46).lantern([40, 46]).vane(30.5, 41, 3.5, 'cog', 0.05).btns(29, 31, 36)
    .fill(7, 40, 16, 47, 'b').carve(8, 43, 16, 46).fill(17, 45, 17, 46, 'R').clue('wisp1', 'wisp', 19, 46).btns(9, 15, 46, 2).o('coin', 9, 44, { i: 0 }).secret('rope-room', 8, 43, 10, 4, ['wisp1']);
  floor(35);
  // Scamper up the big wall, then up the shelves
  L.o('spool', 20, 34).lantern([23, 34]).fill(35, 30, 42, 34, 'b').helper(33, 34, 32).btns(37, 41, 29, 2).o('coin', 41, 27, { i: 1 }).baddie('nightgosling', 28, 34, 3)
    .fill(29, 27, 32, 27, '-').btns(30, 31, 26);
  floor(24);
  // The clock itself: ride the hands
  L.o('spool', 20, 23).lantern([24, 23]).clock(30.5, 14, 3.5, 6).btns(24, 25, 14).btns(36, 37, 14)
    .fill(38, 21, 40, 21, '-').fill(43, 15, 51, 21, 'b').carve(44, 17, 50, 19).fill(43, 18, 43, 19, 'R').fill(41, 20, 42, 20, '-')
    .clue('chimes1', 'chimes', 37, 23).btns(45, 47, 19).o('page', 49, 19).secret('behind-clock', 43, 17, 8, 3, ['chimes1'])
    .fill(19, 6, 41, 6, 's').lantern([21, 5]).btns(23, 27, 5, 2).btns(34, 38, 5, 2).o('coin', 38, 3, { i: 2 }).o('bell', 30, 5)
    .deco('tower', 30.5, 57).deco('flowers', 12, 57).deco('fence', 50, 57);
  levels.push(lv);
}

// ---------------------------------------------------------------- 3-f Paper Boat Parade
{
  const lv = level('3-f', 200, 16, { version: 1, name: 'Paper Boat Parade', theme: 'rooftops', intro: 'All aboard! The lantern parade is starting!' });
  const { L } = lv;
  L.fill(0, 12, 171, 13, '~').ground(0, 171, 14).ground(172, 199, 12).o('start', 3, 10)
    .o('platform', 2, 11, { kind: 'cart', w: 3, range: 166, speed: 4, look: 'boat' });
  for (const x of [28, 48, 66, 84, 104, 124, 142, 158]) L.baddie('nightgosling', x, 11, 0);
  for (const x of [15, 36, 56, 73, 112, 131, 148]) L.arc(x, x + 5, 8, 2);
  L.fill(42, 8, 45, 8, 's').o('coin', 44, 6, { i: 0 }).btn(43, 7).fill(94, 8, 97, 8, 's').o('coin', 96, 5, { i: 1 }).btn(95, 7)
    .lantern([12, 10], [33, 10], [53, 10], [71, 10], [90, 10], [110, 10], [129, 10], [152, 10])
    .o('page', 180, 11).o('bell', 190, 11)
    .deco('reeds', 173, 12);
  for (const x of [20, 40, 61, 79, 99, 118, 137, 155]) L.deco('cheer', x, 12);
  L.deco('balloon', 181, 12).deco('fence', 175, 12).deco('flowers', 187, 12).deco('fence', 195, 12);
  levels.push(lv);
}

// ================================================================ World 4: Cloudpeak

/** Bouncy clouds, each two wide, at these places. */
const puffs = (L, ...at) => { for (const [x, y] of at) L.fill(x, y, x + 1, y, 'u'); return L; };

// ---------------------------------------------------------------- 4-1 Cloud Steps
{
  const lv = level('4-1', 150, 24, { version: 1, name: 'Cloud Steps', theme: 'cloudpeak', intro: 'Boing! The clouds are bouncy up here!' });
  const { L } = lv;
  L.ground(0, 21, 18).o('start', 3, 17).btns(5, 7, 17)
    .stone('boing', 9, 17, 'Land on a bouncy cloud and boing! Hold Jump to boing even higher.', 'cloud');
  puffs(L, [12, 17], [24, 18], [29, 17], [34, 18]).fill(15, 14, 18, 14, 'c').btns(12, 13, 14).btns(15, 18, 13).btns(24, 25, 15).btns(29, 30, 14).btns(34, 35, 15).helper(27, 28, 19).helper(32, 33, 19);
  L.ground(38, 75, 18).o('spool', 40, 17).baddie('pigeon', 45, 17, 0).clue('birds1', 'birds', 48, 17)
    .stone('stars', 51, 17, 'Jump on the cloud with the star, and more clouds come out to play!', 'star')
    // The star cloud, and the stairs it brings
    .fill(53, 15, 55, 15, 'c').stairs(53, 12, 3, 4, [[58, 13], [59, 13], [62, 11], [63, 11], [66, 9], [67, 9], [70, 7], [71, 7]])
    .fill(74, 5, 81, 5, 'c').btns(58, 59, 12).btns(62, 63, 10).btns(66, 67, 8).btns(70, 71, 6).o('coin', 78, 4, { i: 0 }).btns(75, 76, 4).btns(80, 81, 4).secret('cloud-top', 74, 2, 8, 3, ['birds1'])
    .baddie('pigeon', 64, 17, 0).o('spool', 72, 17).btns(58, 70, 17, 3);
  puffs(L, [78, 18], [83, 16], [88, 14]).btns(78, 79, 15).btns(83, 84, 13).btns(88, 89, 11).helper(81, 82, 18).helper(86, 87, 16);
  L.ground(92, 114, 13).o('spool', 94, 12).baddie('pigeon', 99, 12, 0)
    // A house of pillows, soft enough to walk into
    .fill(104, 9, 111, 12, 'b').carve(105, 10, 110, 12).fill(104, 11, 104, 12, 'R').clue('trail1', 'trail', 102, 12).btns(101, 103, 12).btns(106, 107, 12).o('page', 109, 12).secret('pillow-room', 104, 10, 7, 3, ['trail1'])
    .stairs(108, 6, 4, 3, [[115, 8], [116, 8], [119, 7], [120, 7], [123, 6], [124, 6]]).btns(105, 110, 8, 2).btns(119, 120, 6)
    .o('coin', 124, 4, { i: 1 });
  puffs(L, [116, 14], [121, 14]);
  L.ground(125, 149, 14).o('spool', 127, 13);
  puffs(L, [130, 13]).fill(133, 10, 136, 10, 'c').o('coin', 135, 7, { i: 2 }).btns(133, 134, 9).baddie('pigeon', 137, 13, 0).o('bell', 143, 13)
    .deco('flowers', 5, 18).deco('flowers', 42, 18).deco('flowers', 96, 13).deco('flowers', 140, 14);
  levels.push(lv);
}

// ---------------------------------------------------------------- 4-2 Rainbow Run
{
  const lv = level('4-2', 170, 22, { version: 1, name: 'Rainbow Run', theme: 'cloudpeak', intro: 'Wheee! Slide down the rainbows!' });
  const { L } = lv;
  const bow = (x, y, x2, y2, n) => { L.rainbow(x, y, x2, y2); const lift = Math.min(1.5, ((y2 - y) / Math.PI) * 0.9); for (let i = 1; i <= n; i++) { const t = i / (n + 1); L.btn(Math.floor(x + (x2 - x) * t), Math.floor(y + (y2 - y) * t - Math.sin(Math.PI * t) * lift - 0.5)); } return L; };
  L.ground(0, 18, 18).o('start', 3, 17).stone('rainbow', 7, 17, 'Float up on the wind. Then hop on the rainbow and slide!', 'rainbow')
    .gust(13, 4, 4, 14).btns(14, 15, 9).btns(14, 15, 12).fill(17, 6, 21, 6, 'c');
  bow(22, 6.3, 41, 15.5, 8);
  puffs(L, [24, 18], [29, 18], [34, 18]).baddie('skygosling', 33, 5, 4)
    .ground(38, 53, 18).o('spool', 43, 17).gust(48, 3, 4, 15).btns(49, 50, 8).btns(49, 50, 12).fill(52, 5, 56, 5, 'c').o('coin', 54, 2, { i: 0 });
  bow(57, 5.3, 76, 13.5, 8);
  puffs(L, [56, 18], [61, 18], [66, 18], [71, 18], [75, 16]).baddie('skygosling', 68, 5, 4)
    .fill(76, 14, 79, 14, 'c');
  bow(80, 14.2, 92, 17.6, 4);
  L.ground(90, 109, 18).o('spool', 93, 17)
    .fill(98, 15, 99, 15, 's').fill(100, 13, 109, 17, 'b').carve(101, 15, 108, 17).fill(100, 16, 100, 17, 'R').clue('trail1', 'trail', 97, 17).btns(96, 99, 17).btns(102, 104, 17).o('page', 106, 17).secret('soft-room', 100, 15, 9, 3, ['trail1'])
    .btns(101, 107, 12, 2);
  bow(110, 13.2, 124, 17.6, 5);
  puffs(L, [112, 19], [117, 19]).baddie('skygosling', 117, 9, 3)
    .ground(122, 144, 18).o('spool', 125, 17).clue('wobble1', 'wobble', 128, 17)
    .gust(130, 1, 4, 17).btns(131, 132, 6).btns(131, 132, 10).fill(134, 3, 139, 3, 'c').o('coin', 137, 2, { i: 1 }).btns(134, 135, 2).secret('wind-top', 134, 0, 6, 3, ['wobble1']);
  bow(140, 3.3, 160, 15.8, 8);
  L.o('coin', 150, 7, { i: 2 }).baddie('skygosling', 152, 3, 4);
  puffs(L, [146, 18], [151, 18]).ground(155, 169, 18).o('bell', 165, 17)
    .deco('flowers', 10, 18).deco('flowers', 45, 18).deco('flowers', 94, 18).deco('flowers', 126, 18).deco('flowers', 161, 18);
  levels.push(lv);
}

// ---------------------------------------------------------------- 4-3 Pillow Castle
{
  const lv = level('4-3', 140, 30, { version: 1, name: 'Pillow Castle', theme: 'castle', intro: 'The Countess\'s castle. It is all made of pillows!' });
  const { L } = lv;
  L.ground(0, 139, 26).o('start', 3, 25).stone('pillows', 8, 25, 'Pillows are for bouncing! Hold Jump to boing right up the castle.', 'cloud').baddie('beetle', 12, 25, 3);
  puffs(L, [15, 25], [19, 22]).btns(15, 16, 22).btns(19, 20, 19).fill(22, 20, 26, 25, 'b')
    // Quilts between the towers
    .fill(27, 20, 38, 20, 's').baddie('nightgosling', 32, 19, 4).btns(28, 34, 17, 2);
  puffs(L, [28, 25], [31, 23], [36, 19]).fill(39, 16, 45, 25, 'b').o('spool', 41, 15).btns(43, 45, 15);
  // Up to the second tower, or into the hollow one
  puffs(L, [47, 25], [51, 22], [55, 19], [49, 16], [54, 14], [59, 13]).btns(49, 50, 13).btns(54, 55, 11).fill(58, 18, 61, 18, 's').btns(58, 61, 17).clue('trail1', 'trail', 60, 17)
    .fill(62, 12, 72, 25, 'b').carve(63, 15, 70, 17).fill(62, 16, 62, 17, 'R').btns(64, 66, 17).o('coin', 68, 16, { i: 0 }).secret('pillow-fort', 62, 15, 9, 3, ['trail1'])
    .o('spool', 64, 11).baddie('gosling', 69, 11, 2)
    .fill(73, 12, 86, 12, 's').baddie('gosling', 78, 11, 3).btns(74, 82, 9, 2);
  puffs(L, [74, 25], [77, 22], [80, 19], [77, 16], [81, 14], [84, 11]).fill(87, 8, 95, 25, 'b').o('spool', 88, 7).clue('wisp1', 'wisp', 90, 7);
  puffs(L, [91, 7]).fill(93, 4, 96, 4, 's').o('coin', 95, 2, { i: 1 }).btns(93, 94, 3).secret('feather-nest', 93, 1, 4, 3, ['wisp1']);
  puffs(L, [97, 25], [101, 22], [97, 19], [101, 16], [97, 13], [101, 10], [98, 8], [103, 8]).baddie('skygosling', 100, 5, 2).btns(98, 104, 5, 2)
    // The balcony at the top
    .fill(106, 6, 139, 25, 'b').baddie('gosling', 110, 5, 3).btns(108, 114, 5, 2).o('spool', 116, 5)
    .npc('countess', 121, 5, 'You came all this way? You... you are not scared? Then I will be brave too. Come on, to the dragon\'s door!')
    .o('page', 125, 5).fill(127, 3, 129, 3, 's').o('coin', 128, 1, { i: 2 }).btns(126, 130, 5, 2).o('bell', 134, 5)
    .deco('flowers', 5, 26);
  levels.push(lv);
}

// ---------------------------------------------------------------- save

mkdirSync(OUT, { recursive: true });
for (const lv of levels.filter((l) => l.L.id.startsWith(ONLY))) {
  const text = JSON.stringify(toTmj(lv), null, 1).replace(/"data": \[([\d,\s]+)\]/g, (_, nums) => `"data": [${nums.replace(/\s+/g, '')}]`);
  writeFileSync(join(OUT, `${lv.L.id}.tmj`), text);
  if (process.argv.includes('--print')) {
    console.log(`\n${lv.L.id}`);
    const mark = new Map(lv.L.objs.filter((o) => o.type !== 'deco' && o.type !== 'secret').map((o) => [`${Math.floor(o.x / PX)},${Math.floor(o.y / PX)}`, o.type === 'coin' ? '$' : o.type[0].toUpperCase()]));
    lv.L.g.forEach((row, y) => console.log(row.map((ch, x) => mark.get(`${x},${y}`) ?? ch).join('')));
  }
}
const names = ['empty', 'ground', 'dirt', 'hay', 'wood', 'ledge', 'cloud', 'crackhay', 'roots', 'pond', 'puddle', 'stone', 'roof', 'chimney', 'sill', 'gutter', 'slate', 'brick', 'puff'];
writeFileSync(join(OUT, 'puddlewick.tsj'), JSON.stringify({
  type: 'tileset', version: '1.10', tiledversion: '1.10.2', name: 'puddlewick', tilewidth: PX, tileheight: PX, tilecount: names.length - 1, columns: names.length - 1,
  image: 'puddlewick.png', imagewidth: PX * (names.length - 1), imageheight: PX, margin: 0, spacing: 0,
  tiles: names.slice(1).map((n, i) => ({ id: i, type: n, properties: [{ name: 'name', type: 'string', value: n }] })),
}, null, 1));
console.log(`Saved ${levels.filter((l) => l.L.id.startsWith(ONLY)).length} levels to ${OUT}`);
