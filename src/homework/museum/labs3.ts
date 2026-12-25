/**
 * Experiments for batch 2: how seeds travel, a working arm, the senses, and
 * choosing a material for a job. Same rules as the other labs: big choice
 * buttons, every new thing tried calls `seen(key)`, and the words come from
 * the pack's cards.
 */
import { sfx } from '../../core/audio';
import * as P from '../../discovery/pics';
import * as Q from '../../discovery/pics2';
import * as R from '../../discovery/pics3';
import { h } from '../../ui/dom';
import type { LabHost } from './labs';

const INK = '#23324A';
const art = (body: string, label: string) => `<svg class="mu-lab-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const noteEl = () => h('div', { class: 'mu-lab-note', role: 'status', 'aria-live': 'polite' });
const frame = (scene: HTMLElement, note: HTMLElement, ...rows: HTMLElement[]) => h('div', { class: 'mu-lab' }, h('div', { class: 'mu-lab-scene' }, scene, note), h('div', { class: 'mu-lab-controls' }, ...rows));
/** Put a 64 x 64 picture into a scene at x, y (top left), at scale s. */
const place = (pic: string, x: number, y: number, s = 0.5) => `<g transform="translate(${x} ${y}) scale(${s})">${pic.replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g>`;

function choices(name: string, opts: { label: string; pic?: string }[], start: number | null, onPick: (i: number) => void) {
  const btns = opts.map((o, i) => {
    const b = h('button', { class: 'mu-opt', type: 'button', 'aria-pressed': String(i === start) }, o.pic ? h('span', { class: 'mu-opt-pic', html: o.pic }) : null, h('b', {}, o.label));
    b.addEventListener('click', () => { sfx('tap'); btns.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); onPick(i); });
    return b;
  });
  return h('div', { class: 'mu-opts', role: 'group', 'aria-label': name }, ...btns);
}

// ---------------------------------------------------------------- how seeds travel
function seeds(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const sky = `<rect width="200" height="130" fill="#BFE6FF"/>`;
  const land = `<rect y="100" width="200" height="30" fill="#7BC74D"/>`;
  const path = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="3 4"/>`;
  const list = [
    { label: 'Dandelion', pic: R.PIC_DANDELION, how: 'wind',
      draw: () => sky + land + place(R.PIC_DANDELION, 10, 52, 0.8) + path('M40 60C80 20 120 30 170 80') + `<path d="M180 20h-30M186 32h-24" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` + place(R.PIC_DANDELION.replace(/<path d="M32 62V30"[^>]*>/, ''), 150, 66, 0.35),
      young: 'Whoosh! The wind blows the little parachute far away.', older: 'The wind carries the dandelion seed on its fluffy parachute, far from the parent plant.' },
    { label: 'Sycamore', pic: R.PIC_SYCAMORE, how: 'wind',
      draw: () => sky + land + `<rect x="18" y="40" width="10" height="60" fill="#A86B3C"/><circle cx="23" cy="34" r="22" fill="#5DB143"/>` + path('M40 40c20 10 10 20 30 30s10 20 40 26') + place(R.PIC_SYCAMORE, 100, 80, 0.4),
      young: 'Spin, spin! The wings spin it away on the wind.', older: 'Its two wings make the sycamore seed spin like a helicopter, so the wind can carry it away.' },
    { label: 'Coconut', pic: R.PIC_COCONUT, how: 'water',
      draw: () => `<rect width="200" height="130" fill="#BFE6FF"/><rect y="70" width="200" height="60" fill="#3BA7E8"/><path d="M150 72c10-14 40-14 50 0z" fill="#D9C9A8"/><path d="M178 60v-30" stroke="#A86B3C" stroke-width="4"/><path d="M178 30c-10-4-16 0-20 6M178 30c10-4 16 0 20 6" stroke="#5DB143" stroke-width="4" fill="none"/>` + path('M20 76c40-6 80 6 120-2') + `<ellipse cx="120" cy="76" rx="10" ry="8" fill="#A86B3C" stroke="${INK}" stroke-width="2"/>`,
      young: 'Splash! The coconut floats across the sea.', older: 'A coconut can float, so the sea carries it to a new beach where it can grow.' },
    { label: 'Burr', pic: R.PIC_BURR, how: 'animal fur',
      draw: () => sky + land + place(P.PIC_TREE, 4, 40, 0.9) + place(R.PIC_DOG, 90, 54, 1) + place(R.PIC_BURR, 128, 64, 0.22) + path('M60 70c20-10 40-10 64 0'),
      young: 'The spiky burr sticks to the dog. It goes for a ride!', older: 'Hooks on the burr catch in the dog\'s fur, so the animal carries the seed somewhere new.' },
    { label: 'Cherry', pic: R.PIC_CHERRY, how: 'animals eating fruit',
      draw: () => sky + land + `<rect x="18" y="50" width="10" height="50" fill="#A86B3C"/><circle cx="23" cy="44" r="22" fill="#5DB143"/><circle cx="16" cy="44" r="3" fill="#E5484D"/><circle cx="30" cy="38" r="3" fill="#E5484D"/>` + place(R.PIC_BIRD, 84, 20, 0.7) + path('M50 40c30-20 60-10 80 10s10 30 20 46') + `<ellipse cx="152" cy="98" rx="4" ry="3" fill="#D9A066" stroke="${INK}" stroke-width="1.5"/>`,
      young: 'A bird eats the cherry. The seed drops far away.', older: 'A bird eats the cherry and later drops the seed far away. Animals help spread seeds.' },
  ];
  const show = (i: number) => {
    const s = list[i];
    scene.innerHTML = art(s.draw(), `The ${s.label.toLowerCase()} seed travels by ${s.how}`);
    const msg = host.young ? s.young : s.older;
    note.textContent = msg; host.say(msg); host.seen(s.label);
  };
  scene.innerHTML = art(`<rect width="200" height="130" fill="#BFE6FF"/><rect y="100" width="200" height="30" fill="#7BC74D"/>`, 'A field, waiting for a seed');
  return frame(scene, note, choices('Seed', list, null, show));
}

// ---------------------------------------------------------------- the arm: muscles in a pair
function armLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const ways = [
    { label: 'Tighten the biceps', pic: R.PIC_ARM_BENT, bent: true, young: 'The biceps gets short and fat. Your arm bends!', older: 'The biceps tightens and gets shorter, pulling the forearm up: the elbow bends. The triceps relaxes.' },
    { label: 'Tighten the triceps', pic: R.PIC_ARM_STRAIGHT, bent: false, young: 'The triceps pulls. Your arm goes straight!', older: 'The triceps tightens and pulls the arm straight, while the biceps relaxes and gets longer.' },
  ];
  const show = (i: number) => {
    const w = ways[i];
    scene.innerHTML = art(`<rect width="200" height="130" fill="#FFF8EC"/><g transform="translate(${w.bent ? 50 : 30} ${w.bent ? 20 : 30}) scale(${w.bent ? 3 : 2.5})">${R.arm(w.bent)}</g><text x="10" y="122" font-size="11" font-weight="700" fill="${INK}">${w.bent ? 'Biceps: short. Triceps: long.' : 'Triceps: short. Biceps: long.'}</text>`, w.bent ? 'The arm bends at the elbow' : 'The arm is straight');
    const msg = host.young ? w.young : w.older;
    note.textContent = msg; host.say(msg); host.seen(w.bent ? 'bend' : 'straight');
  };
  scene.innerHTML = art(`<rect width="200" height="130" fill="#FFF8EC"/><g transform="translate(30 30) scale(2.5)">${R.arm(false)}</g>`, 'An arm, ready to move');
  return frame(scene, note, choices('Muscle', ways, null, show));
}

// ---------------------------------------------------------------- which sense?
export const SENSE_THINGS = [
  { label: 'Lemon', pic: R.PIC_LEMON, part: R.PIC_TONGUE, sense: 'taste', young: 'Taste it with your tongue. Sour!', older: 'Your tongue\'s taste buds tell you the lemon is sour.' },
  { label: 'Bell', pic: R.PIC_BELL, part: P.PIC_EAR, sense: 'hearing', young: 'Ding! You hear it with your ears.', older: 'The ringing sound travels through the air into your ears.' },
  { label: 'Rose', pic: R.PIC_ROSE, part: P.PIC_NOSE, sense: 'smell', young: 'Sniff! You smell it with your nose.', older: 'Your nose picks up the sweet smell of the rose.' },
  { label: 'Ice', pic: R.PIC_ICE, part: R.PIC_HAND, sense: 'touch', young: 'Brr! Your skin feels the cold.', older: 'The skin on your hand senses that the ice is cold.' },
  { label: 'Rainbow', pic: Q.PIC_RAINBOW, part: P.PIC_EYE, sense: 'sight', young: 'Look at the colours! You see with your eyes.', older: 'Light from the rainbow goes into your eyes, so you see its colours.' },
  { label: 'Teddy', pic: Q.PIC_TEDDY, part: R.PIC_HAND, sense: 'touch', young: 'So soft! You feel it with your skin.', older: 'Your skin tells you the teddy is soft.' },
];

function sensesLab(host: LabHost): HTMLElement {
  const things = SENSE_THINGS;
  const scene = h('div', {}), note = noteEl();
  const show = (i: number) => {
    const t = things[i];
    scene.innerHTML = art(`<rect width="200" height="130" fill="#FFF8EC"/>${place(t.pic, 14, 20, 1.3)}<path d="M104 64h20" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M118 56l10 8-10 8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="164" cy="62" r="34" fill="#FFF1A8" stroke="${INK}" stroke-width="2.5"/>${place(t.part, 136, 34, 0.88)}<text x="164" y="122" font-size="13" font-weight="800" text-anchor="middle" fill="${INK}">${t.sense}</text>`, `${t.label}: ${t.sense}`);
    const msg = host.young ? t.young : t.older;
    note.textContent = msg; host.say(msg); host.seen(t.label);
  };
  scene.innerHTML = art(`<rect width="200" height="130" fill="#FFF8EC"/>${place(R.PIC_SENSES, 68, 18, 1.4)}`, 'A face, ready to sense things');
  return frame(scene, note, choices('Thing to sense', things, null, show));
}

// ---------------------------------------------------------------- the right material for the job
export const JOBS = [
  { label: 'A window', pic: Q.PIC_WINDOW, best: 3, need: 'it must be see-through' },
  { label: 'A pan', pic: R.PIC_PAN, best: 1, need: 'it must let heat through' },
  { label: 'A raincoat', pic: R.PIC_RAINCOAT, best: 2, need: 'it must be waterproof and bendy' },
  { label: 'A chair', pic: R.PIC_CHAIR, best: 0, need: 'it must be strong' },
];

export const MATERIALS = [
  { label: 'Wood', pic: Q.PIC_WOOD, fill: '#D9A066' },
  { label: 'Metal', pic: R.PIC_SPOON_METAL, fill: '#CBD5E1' },
  { label: 'Plastic', pic: R.PIC_CUP_PLASTIC, fill: '#2EC4B6' },
  { label: 'Glass', pic: R.PIC_GLASS_JAR, fill: '#BFE6FF' },
];

// What happens with each material for each job: [young, older]
export const MATERIAL_SAYS: Record<string, [string, string]> = {
  '0-0': ['A wooden window? It is dark inside!', 'Wood is not see-through, so no light gets in.'],
  '0-1': ['A metal window? You cannot see out!', 'Metal is not see-through, so the room stays dark.'],
  '0-2': ['Hmm, cloudy and bendy. Not great.', 'Some plastic lets light through, but it scratches and goes cloudy. Glass is better.'],
  '0-3': ['Glass! Light comes in. Perfect!', 'Glass is transparent, so light shines in and you can see out. A good choice!'],
  '1-0': ['A wooden pan would burn!', 'Wood is an insulator and it can burn, so the food would not cook.'],
  '1-1': ['Metal! The heat cooks the food. Perfect!', 'Heat moves through metal easily, so a metal pan cooks the food. A good choice!'],
  '1-2': ['Oh no, the plastic melts!', 'Most plastic melts when it gets very hot, so it is no good on a cooker.'],
  '1-3': ['Glass can crack on the cooker.', 'Ordinary glass can crack when it is heated suddenly. Metal is better.'],
  '2-0': ['A wooden coat? You cannot bend your arms!', 'Wood is strong but stiff, so you could not move in it.'],
  '2-1': ['A metal coat is too heavy!', 'Metal keeps rain out, but it is heavy and stiff to wear.'],
  '2-2': ['Plastic! It keeps you dry. Perfect!', 'Plastic is waterproof and can bend, so it keeps you dry. A good choice!'],
  '2-3': ['A glass coat would break!', 'Glass is waterproof, but it breaks easily and cannot bend.'],
  '3-0': ['Wood! Strong for sitting. Perfect!', 'Wood is strong, so it is a good choice for a chair.'],
  '3-1': ['A metal chair works too!', 'Metal is strong too, so some chairs are made of metal. A good choice!'],
  '3-2': ['A plastic chair works too!', 'Thick, strong plastic is used for some chairs. A good choice!'],
  '3-3': ['A glass chair could break!', 'Ordinary glass breaks easily, so it is not safe to sit on.'],
};
/** Is this material a good choice for this job? */
export const goodMaterial = (job: number, mat: number) => MATERIAL_SAYS[`${job}-${mat}`][1].includes('good choice');

function materialsLab(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const jobs = JOBS, mats = MATERIALS, say = MATERIAL_SAYS;
  let job = 0, mat: number | null = null;
  const draw = () => {
    const j = jobs[job];
    if (mat === null) { scene.innerHTML = art(`<rect width="200" height="130" fill="#FFF8EC"/>${place(j.pic, 68, 20, 1)}<text x="100" y="118" font-size="12" font-weight="800" text-anchor="middle" fill="${INK}">${j.label}: ${j.need}</text>`, j.label); return; }
    const m = mats[mat];
    const good = goodMaterial(job, mat);
    const tinted = j.pic.replace(/fill="#[0-9A-Fa-f]{6}"/, `fill="${m.fill}"`);
    scene.innerHTML = art(`<rect width="200" height="130" fill="${good ? '#9EE6C9' : '#FFF8EC'}"/>${place(tinted, 30, 22, 1.1)}<text x="34" y="118" font-size="12" font-weight="800" fill="${INK}">${j.label} made of ${m.label.toLowerCase()}</text>${good ? `<circle cx="160" cy="56" r="24" fill="#5DB143" stroke="${INK}" stroke-width="2.5"/><path d="M148 56l9 9 16-18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : `<circle cx="160" cy="56" r="24" fill="#F5A524" stroke="${INK}" stroke-width="2.5"/><text x="160" y="65" font-size="26" font-weight="800" text-anchor="middle" fill="#fff">?</text>`}`, `${j.label} made of ${m.label.toLowerCase()}: ${good ? 'a good choice' : 'not a good choice'}`);
    const msg = say[`${job}-${mat}`][host.young ? 0 : 1];
    note.textContent = msg; host.say(msg); host.seen(`${job}-${mat}`);
    if (good) sfx('coin');
  };
  const a = choices('Job', jobs, 0, (i) => { job = i; mat = null; matRow.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); draw(); });
  const matRow = choices('Material', mats, null, (i) => { mat = i; draw(); });
  draw();
  return frame(scene, note, h('div', { class: 'mu-lab-row' }, h('small', {}, host.young ? '1. Pick a job' : '1. Choose a job'), a), h('div', { class: 'mu-lab-row' }, h('small', {}, host.young ? '2. Pick a material' : '2. Choose a material to make it from'), matRow));
}

export const LABS3 = { seeds, arm: armLab, senses: sensesLab, materials: materialsLab };
export const LAB_NEED3 = { seeds: 4, arm: 2, senses: 4, materials: 4 };
