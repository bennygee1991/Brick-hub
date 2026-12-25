/**
 * Experiments for the science exhibitions: shadows, magnets, the rock maker and
 * the weather window. Same rules as the first labs: big choice buttons, every
 * new thing tried calls `seen(key)`, and the words come from the pack's cards.
 */
import { sfx } from '../../core/audio';
import * as Q from '../../discovery/pics2';
import { teddy, torchAt } from '../../discovery/scenes2';
import { h } from '../../ui/dom';
import type { LabHost } from './labs';

const INK = '#23324A';
const art = (body: string, label: string) => `<svg class="mu-lab-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const noteEl = () => h('div', { class: 'mu-lab-note', role: 'status', 'aria-live': 'polite' });
const frame = (scene: HTMLElement, note: HTMLElement, ...rows: HTMLElement[]) => h('div', { class: 'mu-lab' }, h('div', { class: 'mu-lab-scene' }, scene, note), h('div', { class: 'mu-lab-controls' }, ...rows));

function choices(name: string, opts: { label: string; pic?: string }[], start: number | null, onPick: (i: number) => void) {
  const btns = opts.map((o, i) => {
    const b = h('button', { class: 'mu-opt', type: 'button', 'aria-pressed': String(i === start) }, o.pic ? h('span', { class: 'mu-opt-pic', html: o.pic }) : null, h('b', {}, o.label));
    b.addEventListener('click', () => { sfx('tap'); btns.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); onPick(i); });
    return b;
  });
  return h('div', { class: 'mu-opts', role: 'group', 'aria-label': name }, ...btns);
}

// ---------------------------------------------------------------- shadows: what blocks light, and how big?
export const SHADOW_THINGS = [
  { label: 'Teddy', pic: Q.PIC_TEDDY, opaque: true },
  { label: 'Book', pic: Q.PIC_BOOK, opaque: true },
  { label: 'Clear glass', pic: Q.PIC_WINDOW, opaque: false },
];

export const SHADOW_PLACES = [{ label: 'Near the torch', x: 62 }, { label: 'In the middle', x: 100 }, { label: 'Far from the torch', x: 138 }];
/** How tall the shadow on the wall (at 176) is, from the torch (at 30): similar triangles. */
export const shadowHeight = (x: number) => 22 * ((176 - 30) / (x - 30));

function shadow(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const things = SHADOW_THINGS, places = SHADOW_PLACES;
  let thing = 0, place = 1;
  const draw = () => {
    const t = things[thing], x = places[place].x;
    const hgt = shadowHeight(x), k = hgt / 22;
    const obj = thing === 0 ? teddy(x, 78, 1)
      : thing === 1 ? `<rect x="${x - 10}" y="62" width="20" height="28" rx="2" fill="#3B5BDB" stroke="${INK}" stroke-width="2"/><path d="M${x - 6} 70h12" stroke="#fff" stroke-width="2"/>`
        : `<rect x="${x - 10}" y="62" width="20" height="28" rx="3" fill="#BFE6FF" fill-opacity=".55" stroke="${INK}" stroke-width="2"/><path d="M${x - 5} 68l6-4" stroke="#fff" stroke-width="2"/>`;
    const sh = t.opaque ? `<rect x="168" y="${76 - hgt / 2}" width="${Math.min(30, 14 * k / 1.6)}" height="${hgt}" rx="${thing === 0 ? 10 : 2}" fill="#23324A" opacity=".85"/>` : `<rect x="168" y="${76 - hgt / 2}" width="${Math.min(30, 14 * k / 1.6)}" height="${hgt}" rx="2" fill="#23324A" opacity=".12"/>`;
    scene.innerHTML = art(`<rect width="200" height="130" fill="#23324A"/><rect x="164" width="36" height="130" fill="#D9C9A8"/><rect y="112" width="164" height="18" fill="#A86B3C"/><path d="M32 76L164 22V130z" fill="#FFF1A8" opacity=".8"/>${torchAt(30, 76)}${sh}${obj}`, `${t.label}, ${places[place].label.toLowerCase()}`);
    const msg = !t.opaque
      ? (host.young ? 'Light shines through the glass. Hardly any shadow!' : 'Clear glass is transparent: light passes through, so there is hardly any shadow.')
      : place === 0 ? (host.young ? 'Close to the torch: a big shadow!' : `Close to the light source, the ${t.label.toLowerCase()} casts a big shadow.`)
        : place === 2 ? (host.young ? 'Far away: a small shadow.' : `Further from the light source, the ${t.label.toLowerCase()}'s shadow gets smaller.`)
          : (host.young ? 'A middle-sized shadow.' : `The ${t.label.toLowerCase()} is opaque, so it blocks the light and makes a shadow.`);
    note.textContent = msg; host.say(msg); host.seen(`${thing}-${place}`);
  };
  const a = choices('Object', things, 0, (i) => { thing = i; draw(); });
  const b = choices('Place', places, 1, (i) => { place = i; draw(); });
  scene.innerHTML = art(`<rect width="200" height="130" fill="#23324A"/><rect x="164" width="36" height="130" fill="#D9C9A8"/>${torchAt(30, 76)}`, 'A torch and a wall');
  return frame(scene, note, a, b);
}

// ---------------------------------------------------------------- magnets: what does it pull?
export const MAGNET_ITEMS = [
  { label: 'Paper clip', pic: Q.PIC_PAPERCLIP, pulls: true, what: 'steel' },
  { label: 'Iron nail', pic: Q.PIC_NAIL, pulls: true, what: 'iron' },
  { label: 'Wooden block', pic: Q.PIC_WOOD, pulls: false, what: 'wood' },
  { label: 'Plastic brick', pic: Q.PIC_BRICK_TOY, pulls: false, what: 'plastic' },
  { label: 'Steel screw', pic: Q.PIC_SCREW, pulls: true, what: 'steel' },
  { label: 'Paper', pic: Q.PIC_PAPER, pulls: false, what: 'paper' },
  { label: 'Rubber', pic: Q.PIC_RUBBER, pulls: false, what: 'rubber' },
  { label: 'Cork', pic: Q.PIC_CORK, pulls: false, what: 'cork' },
];

function magnet(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const items = MAGNET_ITEMS;
  const show = (i: number | null) => {
    const it = i === null ? null : items[i];
    const up = it?.pulls;
    const mag = `<g transform="translate(76 ${up ? 10 : 22}) scale(1.6)"><path d="M0 0h10v20a5 5 0 0 0 10 0V0h10v20a15 15 0 0 1-30 0z" fill="#E5484D" stroke="${INK}" stroke-width="1.6"/><path d="M0 0h10v6H0zM20 0h10v6H20z" fill="#CBD5E1" stroke="${INK}" stroke-width="1.6"/></g>`;
    const thing = it ? `<g transform="translate(${up ? 82 : 82} ${up ? 62 : 86}) scale(.6)">${it.pic.replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g>` : '';
    scene.innerHTML = art(`<rect width="200" height="130" fill="#FFFFFF"/><rect y="112" width="200" height="18" fill="#D9A066"/>${mag}${up ? `<path d="M60 58l-6-4M140 58l6-4" stroke="#5DB143" stroke-width="3" stroke-linecap="round"/>` : ''}${thing}`, it ? `${it.label}: ${it.pulls ? 'pulled up by the magnet' : 'stays on the table'}` : 'A magnet over the table');
    if (!it) return;
    sfx(it.pulls ? 'clink' : 'tap');
    const msg = it.pulls
      ? (host.young ? `Click! The magnet pulls the ${it.label.toLowerCase()}.` : `The magnet pulls the ${it.label.toLowerCase()}: it is made of ${it.what}.`)
      : (host.young ? `The ${it.label.toLowerCase()} stays still. No pull!` : `Nothing happens: the magnet does not pull on ${it.what}.`);
    note.textContent = msg; host.say(msg); host.seen(it.label);
  };
  show(null);
  return frame(scene, note, choices('Test an object', items, null, (i) => show(i)));
}

// ---------------------------------------------------------------- rock maker: three ways rock forms
export const ROCK_WAYS = [
  { label: 'Cool the lava', pic: Q.PIC_VOLCANO, rock: 'igneous', example: 'granite', out: Q.PIC_GRANITE, bg: '#23324A' },
  { label: 'Press the layers', pic: Q.PIC_LAYERS, rock: 'sedimentary', example: 'sandstone', out: Q.PIC_SANDSTONE, bg: '#BFE6FF' },
  { label: 'Heat and squeeze', pic: Q.PIC_MARBLE, rock: 'metamorphic', example: 'marble', out: Q.PIC_MARBLE, bg: '#66768D' },
];

function rockmaker(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const ways = ROCK_WAYS;
  const inner = (p: string) => p.replace(/<svg[^>]*>/, '').replace('</svg>', '');
  const show = (i: number) => {
    const w = ways[i];
    scene.innerHTML = art(`<rect width="200" height="130" fill="${w.bg}"/><g transform="translate(14 22) scale(1.3)">${inner(w.pic)}</g><path d="M106 65h22M120 57l8 8-8 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="160" cy="65" r="34" fill="#fff" opacity=".9"/><g transform="translate(128 33)">${inner(w.out)}</g>`, `${w.label} makes ${w.rock} rock`);
    const msg = host.young
      ? [`The hot lava cools and goes hard. New rock!`, `The layers squash down. They turn to rock!`, `Heat and squeeze! The rock changes into marble.`][i]
      : `${w.label}: that makes ${w.rock} rock, like ${w.example}.`;
    note.textContent = msg; host.say(msg); host.seen(w.rock); sfx('coin');
  };
  scene.innerHTML = art('<rect width="200" height="130" fill="#FFF8EC"/>', 'The rock maker, waiting');
  return frame(scene, note, choices('Rock maker', ways.map((w) => ({ label: w.label, pic: w.pic })), null, show));
}

// ---------------------------------------------------------------- weather window
export const SKIES = [
  { label: 'Sunny', pic: Q.PIC_SUNSHINE, young: 'Sunny! The puddles dry up.', older: 'Sunshine warms the puddles, and their water slowly turns into vapour.' },
  { label: 'Cloudy', pic: Q.PIC_CLOUD, young: 'Big dark clouds. Rain is coming!', older: 'Dark clouds are carrying lots of water, so rain is likely.' },
  { label: 'Rainy', pic: Q.PIC_RAIN, young: 'Rain! Time for an umbrella.', older: 'The clouds drop their water as rain.' },
  { label: 'Snowy', pic: Q.PIC_SNOWFLAKE, young: 'Snow! Tiny bits of ice stuck together.', older: 'Ice crystals in the clouds stick together and fall as snowflakes.' },
  { label: 'Windy', pic: Q.PIC_WIND, young: 'Whoosh! The air is moving.', older: 'Wind is air moving around. Look at the kite fly!' },
  { label: 'Sun and rain', pic: Q.PIC_SUN_RAIN, young: 'Sun and rain together. A rainbow!', older: 'Sunlight shining through raindrops makes a rainbow. The Sun is behind you, and the rain is in front.' },
];

function weather(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const skies = SKIES;
  const draw = (i: number, quiet = false) => {
    const sunny = i === 0 || i === 5, raining = i === 2 || i === 5, snow = i === 3, dark = i === 1 || i === 2 || i === 3;
    let b = `<rect width="200" height="130" fill="${dark ? '#94A3B8' : '#BFE6FF'}"/><rect y="104" width="200" height="26" fill="${snow ? '#FFFFFF' : '#7BC74D'}"/>`;
    if (sunny) b += `<circle cx="30" cy="26" r="13" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/>`;
    if (i === 5) b += `<g transform="translate(130 104)">${Q.rainbowArcs(0, 0, 50, 5)}</g>`;
    if (i !== 0) b += Q.cloud(100, 30, 1.6, dark ? '#66768D' : '#fff') + (i === 1 ? Q.cloud(150, 40, 1.2, '#66768D') : '');
    if (raining) b += [[86, 56], [100, 64], [114, 56], [92, 76], [108, 80], [122, 70]].map(([x, y]) => `<path d="M${x} ${y}l-3 7" stroke="#3BA7E8" stroke-width="3" stroke-linecap="round"/>`).join('');
    if (snow) b += [[80, 60], [100, 70], [120, 58], [90, 86], [112, 90], [134, 78], [60, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#94A3B8" stroke-width="1"/>`).join('');
    if (i === 4) b += `<path d="M10 50h60M20 64h80M6 78h50" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M160 20l12 12-12 14-12-14z" fill="#F2729B" stroke="${INK}" stroke-width="2"/><path d="M160 46c-8 10 6 16-6 28" fill="none" stroke="${INK}" stroke-width="2"/>`;
    b += i === 0 ? `<ellipse cx="60" cy="116" rx="8" ry="2.5" fill="#7DD3FC"/>` : raining ? `<ellipse cx="60" cy="116" rx="24" ry="6" fill="#7DD3FC" stroke="${INK}" stroke-width="2"/>` : '';
    scene.innerHTML = art(b, skies[i].label);
    if (quiet) return;
    const msg = host.young ? skies[i].young : skies[i].older;
    note.textContent = msg; host.say(msg); host.seen(skies[i].label);
  };
  draw(1, true);
  return frame(scene, note, choices('Weather', skies, 1, (i) => draw(i)));
}

export const LABS2 = { shadow, magnet, rockmaker, weather };
export const LAB_NEED2 = { shadow: 3, magnet: 4, rockmaker: 3, weather: 4 };
