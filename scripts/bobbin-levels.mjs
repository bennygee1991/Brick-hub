/**
 * Draws the first Bobbin levels and saves them as Tiled maps in
 * src/games/bobbin/levels/. After this first drawing, the .tmj files are the
 * real levels: open them in Tiled to change them (re-running this script
 * would overwrite those changes).
 *
 *   node scripts/bobbin-levels.mjs [--print]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'games', 'bobbin', 'levels');
const TILE = { '.': 0, '#': 1, d: 2, H: 3, W: 4, '-': 5, c: 6, X: 7, R: 8, '~': 9, p: 10, S: 11 };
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

// ---------------------------------------------------------------- save

mkdirSync(OUT, { recursive: true });
for (const lv of levels) {
  const text = JSON.stringify(toTmj(lv), null, 1).replace(/"data": \[([\d,\s]+)\]/g, (_, nums) => `"data": [${nums.replace(/\s+/g, '')}]`);
  writeFileSync(join(OUT, `${lv.L.id}.tmj`), text);
  if (process.argv.includes('--print')) {
    console.log(`\n${lv.L.id}`);
    const mark = new Map(lv.L.objs.filter((o) => o.type !== 'deco' && o.type !== 'secret').map((o) => [`${Math.floor(o.x / PX)},${Math.floor(o.y / PX)}`, o.type === 'coin' ? '$' : o.type[0].toUpperCase()]));
    lv.L.g.forEach((row, y) => console.log(row.map((ch, x) => mark.get(`${x},${y}`) ?? ch).join('')));
  }
}
const names = ['empty', 'ground', 'dirt', 'hay', 'wood', 'ledge', 'cloud', 'crackhay', 'roots', 'pond', 'puddle', 'stone'];
writeFileSync(join(OUT, 'puddlewick.tsj'), JSON.stringify({
  type: 'tileset', version: '1.10', tiledversion: '1.10.2', name: 'puddlewick', tilewidth: PX, tileheight: PX, tilecount: 11, columns: 11,
  image: 'puddlewick.png', imagewidth: PX * 11, imageheight: PX, margin: 0, spacing: 0,
  tiles: names.slice(1).map((n, i) => ({ id: i, type: n, properties: [{ name: 'name', type: 'string', value: n }] })),
}, null, 1));
console.log(`Saved ${levels.length} levels to ${OUT}`);
