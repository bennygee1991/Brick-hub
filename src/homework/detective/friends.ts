/** Who's Who on Puzzle Lane: 36 mystery friends, six in each neighbourhood, and a picture of each drawn from simple toy shapes. */
import { layeredSvg } from '../spell/sprites';

type Ears = 'round' | 'long' | 'point' | 'floppy' | 'none' | 'horn' | 'tuft';
type Face = 'snout' | 'beak' | 'muzzle' | 'trunk' | 'plain';
export interface Friend { id: string; name: string; hood: string; kind: string; colour: string; prop: string; likes: string; ears: Ears; face: Face; extra?: 'spikes' | 'shell' | 'wings' | 'stripes' | 'mane' | 'arms' | 'wool' | 'fins' | 'stalks' | 'patches' }

// id: name | kind | colour | prop | likes | ears | face | extra
const LIST: Record<string, string> = {
  'bakery-row': `
hedgehog-hattie: Hattie Hedgehog | hedgehog | #A86B3C | rolling pin | warm bread and big hugs | round | snout | spikes
puppy-pip: Pip the Puppy | puppy | #D9A066 | ball | sharing his snacks | floppy | muzzle
mouse-crumbs: Crumbs the Mouse | mouse | #C9A7FF | cheese | tiny picnics | round | snout
cat-marmite: Marmalade the Cat | cat | #F5A524 | spoon | naps on warm ovens | point | muzzle | stripes
pig-truffle: Truffle the Pig | pig | #F2729B | whisk | popping bubbles | point | snout
bear-barnaby: Barnaby Bear | bear | #A86B3C | jam | jam on everything | round | muzzle`,
  'pond-park': `
duck-dabble: Dabble the Duck | duck | #FFD84D | sock | dancing in puddles | none | beak | wings
fish-fizz: Fizz the Fish | fish | #F5A524 | bubbles | jumping very high | none | plain | fins
frog-flip: Flip the Frog | frog | #5DB143 | lily pad | cosy socks | stalks | plain
bird-bramble: Bramble the Bird | bird | #3BA7E8 | music | singing at sunrise | tuft | beak | wings
otter-ollie: Ollie Otter | otter | #A86B3C | pebble | shiny pebbles | round | muzzle
turtle-toby: Toby Turtle | turtle | #86CC63 | umbrella | slow boat rides | none | plain | shell`,
  'garden-patch': `
rabbit-roo: Roo the Rabbit | rabbit | #FFF8EC | carrot | crunchy carrots | long | snout
mole-mo: Mo the Mole | mole | #66768D | trowel | digging and more digging | none | snout
bee-betty: Betty Bee | bee | #FFD84D | flower | hugging flowers | stalks | plain | wings
squirrel-hazel: Hazel Squirrel | squirrel | #F5A524 | acorn | planting trees | point | snout
caterpillar-clem: Clem the Caterpillar | caterpillar | #7BC74D | leaf | cutting out shapes | stalks | plain
badger-bertie: Bertie Badger | badger | #94A3B8 | watering can | getting up early | round | snout | stripes`,
  'toy-square': `
owl-olive: Olive Owl | owl | #C9A7FF | book | reading in a mirror | tuft | beak | wings
elephant-ellis: Ellis Elephant | elephant | #7DD3FC | trumpet | very loud music | round | trunk
monkey-milo: Milo Monkey | monkey | #A86B3C | spinning top | making teddies smile | round | muzzle
panda-poppy: Poppy Panda | panda | #FFF8EC | paintbrush | painting spots | round | muzzle | patches
giraffe-gigi: Gigi Giraffe | giraffe | #FFD84D | scarf | knitting long scarves | horn | muzzle | patches
lion-rory: Rory the Lion | lion | #F5A524 | duster | tidying up | round | muzzle | mane`,
  harbour: `
crab-clawdia: Clawdia Crab | crab | #F2729B | bow | tying pretty bows | stalks | plain | arms
seal-sandy: Sandy Seal | seal | #94A3B8 | ball | playing catch | none | muzzle | fins
gull-gus: Gus the Gull | gull | #FFFFFF | sandwich | swapping treasures | none | beak | wings
octopus-otto: Otto Octopus | octopus | #8B5CF6 | teacup | tea for eight | none | plain | arms
pelican-pearl: Pearl Pelican | pelican | #FFC2A1 | bucket | cosy bedtimes | tuft | beak | wings
penguin-percy: Percy Penguin | penguin | #3B5BDB | rubber ring | swimming lessons | none | beak | wings`,
  fair: `
alpaca-alfie: Alfie Alpaca | alpaca | #FFF1A8 | ribbon | ribbons and bows | long | muzzle | wool
fox-freddie: Freddie Fox | fox | #F5A524 | pears | juggling his lunch | point | snout
sheep-shona: Shona Sheep | sheep | #FFF8EC | balloon | floating high | floppy | muzzle | wool
goat-gilbert: Gilbert Goat | goat | #CBD5E1 | ticket | giving things away | horn | muzzle
parrot-pico: Pico the Parrot | parrot | #2EC4B6 | bell | saying hello | tuft | beak | wings
hippo-hetty: Hetty Hippo | hippo | #C9A7FF | ice cream | helping ants | round | muzzle`,
};
export const FRIENDS: Friend[] = Object.entries(LIST).flatMap(([hood, text]) => text.trim().split('\n').map((line): Friend => {
  const [id, rest] = line.split(': '), [name, kind, colour, prop, likes, ears, face, extra] = rest.split(' | ');
  return { id, name, hood, kind, colour, prop, likes, ears: (ears === 'stalks' ? 'none' : ears) as Ears, face: face as Face, extra: (ears === 'stalks' ? extra ?? 'stalks' : extra) as Friend['extra'] };
}));
export const friendById = (id: string): Friend | undefined => FRIENDS.find((f) => f.id === id);

/** Who did it, in saves from before Puzzle Lane ("chien:#23324A"). */
const LEGACY: Record<string, string> = { chien: 'puppy-pip', chat: 'cat-marmite', lapin: 'rabbit-roo', canard: 'duck-dabble', poisson: 'fish-fizz', oiseau: 'bird-bramble' };
export const legacyFriend = (culprit: string): string | undefined => LEGACY[culprit.split(':')[0]];

const INK = '#23324A', S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const e = (x: number, y: number, rx: number, ry: number, fill: string, more = S) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const p = (d: string, fill = 'none', more = S) => `<path d="${d}" fill="${fill}" ${more}/>`;
const mirror = (s: string) => `${s}<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;

/** What each friend is holding, about 34 across with its middle at (0, 0). */
const PROPS: Record<string, string> = {
  'rolling pin': `<g transform="rotate(-40)"><rect x="-13" y="-5" width="26" height="10" rx="4" fill="#D9A066" ${S}/>${p('M-19 0h6M13 0h6')}</g>`,
  ball: `${e(0, 0, 13, 13, '#E5484D')}${p('M-12-5Q0 3 12-5', 'none', `stroke="#FFFFFF" stroke-width="4"`)}`,
  cheese: p('M-14 8V-2L10-10q6 4 5 10v8z', '#FFD84D') + e(-3, 3, 2.5, 2.5, '#F5A524', '') + e(7, 0, 2, 2, '#F5A524', ''),
  spoon: `${p('M0 16V0', 'none', `stroke="#A86B3C" stroke-width="5" stroke-linecap="round"`)}${e(0, -7, 7, 9, '#D9A066')}`,
  whisk: `${p('M0 16V4', 'none', `stroke="#A86B3C" stroke-width="5" stroke-linecap="round"`)}${p('M0 4C-14-4-8-17 0-17S14-4 0 4C-4-4-3-12 0-17 3-12 4-4 0 4')}`,
  jam: `<rect x="-10" y="-7" width="20" height="21" rx="4" fill="#E5484D" ${S}/><rect x="-11" y="-13" width="22" height="7" rx="2" fill="#FFF8EC" ${S}/>`,
  sock: p('M-6-15H5V2l9 6q3 8-6 7L-6 8z', '#F2729B') + p('M-6-9H5', 'none', `stroke="#FFFFFF" stroke-width="4"`),
  bubbles: e(-6, 4, 7, 7, '#BFE6FF') + e(7, -3, 9, 9, '#BFE6FF') + e(-4, -12, 5, 5, '#BFE6FF'),
  'lily pad': p('M0 0L13-5A14 14 0 1 1 8-11z', '#86CC63') + e(-4, -2, 5, 5, '#F2729B', ''),
  music: p('M-6 10V-12L10-15V6', 'none') + e(-10, 10, 5, 4, INK) + e(6, 7, 5, 4, INK),
  pebble: e(0, 3, 14, 10, '#94A3B8') + e(-4, -1, 5, 2.5, '#CBD5E1', ''),
  umbrella: p('M0 0V13q0 5 6 4', 'none') + p('M-17 0A17 16 0 0 1 17 0Q11-5 6 0 0-5-6 0-11-5-17 0z', '#E5484D'),
  carrot: p('M0 16L-8-6q8-5 16 0z', '#F5A524') + p('M0-8l-6-9M0-8v-10M0-8l6-9', 'none', `stroke="#5DB143" stroke-width="4" stroke-linecap="round"`),
  trowel: p('M0 16q-10-8-7-16H7q3 8-7 16z', '#CBD5E1') + p('M0 0v-14', 'none', `stroke="#E5484D" stroke-width="6" stroke-linecap="round"`),
  flower: [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${e(0, -9, 5, 6, '#F2729B')}</g>`).join('') + e(0, 0, 5, 5, '#FFD84D'),
  acorn: p('M-8-2q0 14 8 17 8-3 8-17z', '#D9A066') + p('M-11-2q0-9 11-9T11-2zM0-11v-5', '#A86B3C'),
  leaf: p('M-14 10Q-12-14 14-14 14 10-14 10zM-14 10L8-9', '#5DB143'),
  'watering can': `<rect x="-8" y="-6" width="18" height="18" rx="3" fill="#2EC4B6" ${S}/>${p('M-8 6L-18-6M10-3q9 2 0 12M-22-4l8-5')}`,
  book: `<rect x="-14" y="-11" width="28" height="22" rx="3" fill="#E5484D" ${S}/>${p('M0-11v22', 'none')}`,
  trumpet: p('M-16 0H4l12-9V9L4 2h-20z', '#FFD84D') + p('M-8-1v-7M-2-1v-7'),
  'spinning top': p('M-14-4H14L0 14z', '#8B5CF6') + p('M0-4v-10', 'none') + e(0, -4, 14, 4, '#FFD84D'),
  paintbrush: p('M0 16V-2', 'none', `stroke="#D9A066" stroke-width="6" stroke-linecap="round"`) + p('M-6-2q-2-10 6-16 8 6 6 16z', '#F2729B'),
  scarf: p('M-14-8Q0 0 14-8v8Q0 8-14 0zM4 2h8v15H4z', '#E5484D'),
  duster: p('M0 16V2', 'none', `stroke="#A86B3C" stroke-width="5" stroke-linecap="round"`) + [[-6, -4], [6, -4], [0, -12], [0, -2]].map(([x, y]) => e(x, y, 7, 7, '#7DD3FC')).join(''),
  bow: p('M0 0L-15-9V9zM0 0L15-9V9z', '#FFD84D') + e(0, 0, 4, 5, '#F5A524'),
  sandwich: p('M-15 8L0-12 15 8z', '#FFF1A8') + p('M-13 4H13', 'none', `stroke="#5DB143" stroke-width="4"`),
  teacup: p('M-12-7H9V2q0 9-10 9T-12 2zM9-4q9 0 0 9', '#FFFFFF') + p('M-12-3H9', 'none', `stroke="#F2729B" stroke-width="4"`),
  bucket: p('M-12-8H12L8 13H-8z', '#3BA7E8') + p('M-12-8Q0-20 12-8'),
  'rubber ring': e(0, 0, 14, 14, '#FFFFFF') + e(0, 0, 14, 14, 'none', 'stroke="#E5484D" stroke-width="7" stroke-dasharray="11 11"') + e(0, 0, 6, 6, '#FFC2A1'),
  ribbon: p('M-4 0Q-20-12-14-16T0-2Q8-20 14-16T4 0L10 15M-2 0L-9 15', 'none', 'stroke="#F2729B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"'),
  pears: [[-9, 5], [9, 5], [0, -9]].map(([x, y]) => p(`M${x} ${y - 9}q-8 14-1 15t9-3q0-6-8-12z`, '#7BC74D')).join(''),
  balloon: p('M0 6q-4 5 0 10', 'none') + e(0, -5, 11, 13, '#E5484D'),
  ticket: `<g transform="rotate(-15)"><rect x="-16" y="-9" width="32" height="18" rx="3" fill="#FFD84D" ${S}/>${p('M6-9V9', 'none', `stroke="${INK}" stroke-width="2" stroke-dasharray="3 3"`)}</g>`,
  bell: p('M-13 7q4-3 4-11 1-10 9-10t9 10q0 8 4 11z', '#FFD84D') + e(0, 10, 4, 3, '#A86B3C'),
  'ice cream': p('M-8-2L0 16 8-2z', '#D9A066') + e(0, -6, 10, 9, '#F2729B'),
};

function draw(f: Friend): string {
  const c = f.colour, belly = c === '#FFF8EC' || c === '#FFFFFF' ? '#FFC2A1' : '#FFF8EC';
  const eyes = mirror(`${e(50, 48, 6.5, 7.5, '#FFFFFF', `stroke="${INK}" stroke-width="2"`)}${e(51.5, 49, 3.6, 4.6, INK, '')}${e(53, 47, 1.4, 1.4, '#FFFFFF', '')}`);
  const cheeks = mirror(e(40, 59, 4.5, 3, '#F2729B', 'opacity=".6"'));
  const ears: Record<Ears, string> = {
    round: mirror(e(37, 27, f.kind === 'elephant' ? 17 : 10, f.kind === 'elephant' ? 18 : 10, c) + e(37, 27, 5, 5, '#FFC2A1', '')),
    long: mirror(e(48, 14, 7, 18, c) + e(48, 14, 3, 12, '#FFC2A1', '')),
    point: mirror(p('M36 36L34 14 53 27z', c) + p('M40 30L39 21 47 27z', '#FFC2A1', '')),
    floppy: mirror(p('M38 34Q22 28 24 50q6 12 14 2z', c === '#FFF8EC' ? '#CBD5E1' : '#A86B3C')),
    horn: mirror(p('M50 28L47 12', 'none', `stroke="${f.kind === 'goat' ? '#A86B3C' : '#D9A066'}" stroke-width="7" stroke-linecap="round"`) + e(34, 34, 9, 5, c)),
    tuft: p('M52 24Q48 10 56 12 58 4 62 11 72 8 67 24z', c), none: '',
  };
  const faces: Record<Face, string> = {
    snout: e(60, 60, 9, 7, belly) + e(60, 57, 4, 3, f.kind === 'pig' ? '#B5523B' : INK, '') + p('M54 66q6 5 12 0', 'none', `stroke="${INK}" stroke-width="2.5" stroke-linecap="round"`),
    muzzle: e(60, 61, 14, 10, belly) + e(60, 56, 4.5, 3, INK, '') + p('M60 58v4q-5 5-8 1M60 62q5 5 8 1', 'none', `stroke="${INK}" stroke-width="2.5" stroke-linecap="round"`),
    beak: p('M48 57Q60 50 72 57 66 68 60 68 54 68 48 57z', '#F5A524') + p('M49 58q11 5 22 0', 'none', `stroke="${INK}" stroke-width="2"`),
    trunk: p('M53 56h14v14q0 14 12 10l-1 8Q58 92 55 72z', c) + p('M56 66h9M56 72h9', 'none', `stroke="${INK}" stroke-width="1.6"`),
    plain: p('M50 62q10 9 20 0', 'none', `stroke="${INK}" stroke-width="3" stroke-linecap="round"`),
  };
  const back = f.extra === 'spikes' ? p('M60 10l8 9 10-5 3 11 12 1-2 11 10 6-6 9 7 9-9 6 2 11-11 2-3 9H39l-3-9-11-2 2-11-9-6 7-9-6-9 10-6-2-11 12-1 3-11 10 5z', '#5B3FA8')
    : f.extra === 'mane' ? [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<g transform="rotate(${a} 60 48)">${e(60, 18, 13, 12, '#A86B3C')}</g>`).join('')
      : f.extra === 'wool' ? [[32, 80], [88, 80], [28, 94], [92, 94], [40, 28], [80, 28], [60, 20]].map(([x, y]) => e(x, y, 14, 13, c)).join('')
        : f.extra === 'shell' ? e(60, 88, 38, 28, '#A86B3C') : f.extra === 'fins' ? mirror(p('M34 84Q14 78 12 96 24 104 38 96z', c)) + (f.kind === 'fish' ? p('M48 30Q60 6 74 28z', c) : '')
          : f.extra === 'arms' ? mirror(f.kind === 'crab' ? p('M34 84Q16 80 16 64', 'none', `stroke="${c}" stroke-width="9" stroke-linecap="round"`) + p('M16 66q-12-6-6-20 4 8 8 8 0-8 6-10 6 16-8 22z', c) : p('M36 92Q16 92 14 108M44 98Q30 104 32 114', 'none', `stroke="${c}" stroke-width="11" stroke-linecap="round"`)) : '';
  const front = f.extra === 'wings' ? mirror(p('M34 78Q18 84 22 102q14 2 18-10z', c)) : '';
  const stalks = f.extra === 'stalks' || f.kind === 'bee' || f.kind === 'crab' ? mirror(p('M50 26Q46 14 42 12', 'none') + e(41, 11, 4.5, 4.5, c)) : '';
  const marks = f.extra === 'stripes' ? (f.kind === 'badger' ? p('M53 20h14l-3 26h-8z', '#FFFFFF', '') : p('M60 20v9M50 22l2 8M70 22l-2 8', 'none', 'stroke="#A86B3C" stroke-width="4" stroke-linecap="round"'))
    : f.extra === 'patches' ? (f.kind === 'panda' ? mirror(e(49, 49, 11, 12, '#66768D', '')) : [[42, 32], [77, 34], [38, 84], [82, 90], [60, 26]].map(([x, y]) => e(x, y, 5, 4, '#A86B3C', '')).join(''))
      : f.kind === 'bee' ? p('M34 88q26 10 52 0M34 98q26 10 52 0', 'none', `stroke="${INK}" stroke-width="6"`) : '';
  const limbs = f.extra === 'arms' ? '' : mirror(e(47, 113, 10, 6, f.face === 'beak' ? '#F5A524' : c)) + (f.extra === 'wings' ? '' : mirror(p('M38 84Q26 88 28 98', 'none', `stroke="${INK}" stroke-width="13" stroke-linecap="round"`) + p('M38 84Q26 88 28 98', 'none', `stroke="${c}" stroke-width="8" stroke-linecap="round"`)));
  return `${back}${limbs}${e(60, 90, 27, 23, c)}${f.kind === 'bee' ? '' : e(60, 94, 16, 16, belly, '')}${ears[f.ears]}${stalks}${e(60, 48, 29, 27, c)}${marks}${eyes}${cheeks}${faces[f.face]}${front}`
    + `<g transform="translate(94 92)">${PROPS[f.prop]}</g>`;
}
/** A friend's picture. Its Blender one takes its place when that has loaded. */
export function friendPic(id: string, pose: 'idle' | 'cheer' = 'idle'): string {
  const f = friendById(id) ?? FRIENDS[0];
  return layeredSvg(`<svg viewBox="0 0 120 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${draw(f)}</svg>`, `dt_${f.hood.replace('-', '_')}`, `${f.id.replace('-', '_')}_${pose}`, 60, 118, 0.4514);
}
