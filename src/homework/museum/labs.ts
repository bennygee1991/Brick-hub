/**
 * Museum experiments: "change something and see what happens". Each lab is a
 * small scene with big choice buttons (touch and keyboard). Every new thing a
 * child tries calls `seen(key)` (notebook.ts knows what each key means, for the
 * Experiment Notebook's table and chart); once they have tried enough different ways,
 * the stage shows "What did we find out?".
 */
import { moonShape, type LabId } from '../../discovery/exhibits';
import { octopusBody, tigerBody } from '../../discovery/scenes';
import { h } from '../../ui/dom';
import { sfx } from '../../core/audio';
import { LAB_NEED2, LABS2 } from './labs2';
import { LAB_NEED3, LABS3 } from './labs3';
import { LAB_MAX4, LAB_NEED4, LABS4 } from './labs4';

const INK = '#23324A';
export interface LabHost { young: boolean; say(text: string): void; seen(key: string): void }
/** How many different things to try before the finding shows. */
export const LAB_NEED: Record<LabId, number> = { ...LAB_NEED2, ...LAB_NEED3, ...LAB_NEED4, grow: 2, hide: 2, tail: 2, daynight: 3, octopus: 3, phases: 4, planets: 4 };

/** The most different things there are to try. */
export const LAB_MAX: Record<LabId, number> = { ...LAB_MAX4, grow: 4, hide: 3, tail: 2, daynight: 4, octopus: 8, phases: 5, planets: 8, shadow: 9, magnet: 8, rockmaker: 3, weather: 6, seeds: 5, arm: 2, senses: 6, materials: 16 };

const art = (body: string, label: string) => `<svg class="mu-lab-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

/** The museum's night sky: deep blue down to plum, and never dark without stars. */
const NIGHT = '<defs><linearGradient id="muNight" x2="0" y2="1"><stop stop-color="#2B2F6B"/><stop offset="1" stop-color="#5B3FA8"/></linearGradient></defs>';
const STARS = [[16, 12], [52, 8], [96, 18], [118, 6], [122, 112], [44, 120], [104, 124], [188, 12], [190, 120], [20, 100]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${1 + (k % 3) * 0.4}" fill="#FFF1A8"/>`).join('');

/** A row of big options; one is chosen at a time. */
function choices<T>(name: string, opts: { label: string; value: T; pic?: string }[], start: number | null, onPick: (v: T, label: string) => void): { el: HTMLElement; set(i: number): void } {
  const btns = opts.map((o, i) => {
    const b = h('button', { class: 'mu-opt', type: 'button', 'aria-pressed': String(i === start) }, o.pic ? h('span', { class: 'mu-opt-pic', html: o.pic }) : null, h('b', {}, o.label));
    b.addEventListener('click', () => { sfx('tap'); set(i); onPick(o.value, o.label); });
    return b;
  });
  const set = (i: number) => btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  return { el: h('div', { class: 'mu-opts', role: 'group', 'aria-label': name }, ...btns), set };
}

function frame(scene: HTMLElement, note: HTMLElement, ...rows: HTMLElement[]): HTMLElement {
  return h('div', { class: 'mu-lab' }, h('div', { class: 'mu-lab-scene' }, scene, note), h('div', { class: 'mu-lab-controls' }, ...rows));
}
const noteEl = () => h('div', { class: 'mu-lab-note', role: 'status', 'aria-live': 'polite' });

// ---------------------------------------------------------------- sunflower: water and light
function grow(host: LabHost): HTMLElement {
  let water = true, sunny = true, week = 0;
  const scene = h('div', {}), note = noteEl();
  const draw = () => {
    const bg = sunny
      ? `<rect width="200" height="130" fill="#FFF8EC"/><rect x="20" y="10" width="70" height="60" rx="4" fill="#BFE6FF" stroke="${INK}" stroke-width="3"/><path d="M55 10v60M20 40h70" stroke="${INK}" stroke-width="3"/><circle cx="38" cy="26" r="9" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/>`
      : `<rect width="200" height="130" fill="#D9A066"/><rect x="8" y="6" width="184" height="118" rx="6" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><path d="M10 50h180" stroke="#D9A066" stroke-width="5"/><path d="M176 8L150 122h26z" fill="#FFF1A8" opacity=".35"/><rect x="172" y="8" width="6" height="114" fill="#FFF1A8"/><path d="M178 8h12v114h-12z" fill="#D9A066" stroke="${INK}" stroke-width="2"/><circle cx="184" cy="66" r="2.6" fill="${INK}"/>${[[30, 26], [58, 32], [122, 28]].map(([x, y]) => `<rect x="${x}" y="${y - 6}" width="16" height="${54 - y}" rx="3" fill="#B9AE9A" stroke="${INK}" stroke-width="2"/>`).join('')}`;
    const healthy = water && sunny;
    let plant = '';
    if (week >= 1) {
      const hgt = healthy ? [0, 18, 46, 72][week] : !water ? [0, 10, 12, 12][week] : [0, 16, 30, 38][week];
      const col = healthy ? '#5DB143' : !water ? '#D9A066' : sunny ? '#86CC63' : '#FFF1A8';
      const droop = !healthy && week >= 2;
      const top = 104 - hgt;
      plant += droop
        ? `<path d="M120 104Q120 ${top + 8} ${water ? 140 : 130} ${top + (water ? 14 : 6)}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/><ellipse cx="${water ? 142 : 132}" cy="${top + (water ? 16 : 8)}" rx="6" ry="3" fill="${col}"/>`
        : `<path d="M120 104V${top}" stroke="${col}" stroke-width="${healthy ? 5 : 3}" stroke-linecap="round"/><ellipse cx="112" cy="${top + 8}" rx="8" ry="4" fill="${col}" transform="rotate(-25 112 ${top + 8})"/><ellipse cx="128" cy="${top + 12}" rx="8" ry="4" fill="${col}" transform="rotate(25 128 ${top + 12})"/>`;
      if (healthy && week === 3) plant += `<circle cx="120" cy="${top}" r="13" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/><circle cx="120" cy="${top}" r="6" fill="#A86B3C"/>`;
    }
    const pot = `<path d="M104 104h32l-4 20h-24z" fill="#F5A524" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="102" y="100" width="36" height="6" rx="2" fill="#A86B3C"/>`;
    const can = water ? `<g transform="translate(150 84)"><path d="M0 8h22v20H0z" fill="#3BA7E8" stroke="${INK}" stroke-width="2"/><path d="M22 12l12-10" stroke="${INK}" stroke-width="3"/></g>` : '';
    scene.innerHTML = art(bg + plant + pot + can, `A pot ${sunny ? 'by a sunny window' : 'in a dark cupboard'}, ${water ? 'watered' : 'not watered'}, after ${week} ${week === 1 ? 'week' : 'weeks'}`);
    wait.disabled = week >= 3;
    weekEl.textContent = week ? `Week ${week}` : 'Just planted';
  };
  const weekEl = h('b', { class: 'mu-lab-week' });
  const reset = () => { week = 0; note.textContent = ''; draw(); };
  const wait = h('button', { class: 'btn green big', type: 'button' }, 'Wait a week');
  wait.addEventListener('click', () => {
    sfx('tap'); week = Math.min(3, week + 1); draw();
    if (week === 3) {
      const healthy = water && sunny;
      const t = healthy ? (host.young ? 'It grew big and strong!' : 'It grew strong and tall, and the flower opened!')
        : !water ? (host.young ? 'No water. It dried up and flopped.' : 'With no water, the seedling dried out and drooped.')
          : (host.young ? 'In the dark it grew thin and floppy.' : 'In the dark it grew pale, thin and weak, and flopped over.');
      note.textContent = t; host.say(t); host.seen(`${water}-${sunny}`);
    }
  });
  const again = h('button', { class: 'btn white', type: 'button' }, 'Start again');
  again.addEventListener('click', () => { sfx('tap'); reset(); });
  const w = choices('Water', [{ label: 'Water it', value: true }, { label: 'No water', value: false }], 0, (v) => { water = v; reset(); });
  const l = choices('Light', [{ label: 'Sunny window', value: true }, { label: 'Dark cupboard', value: false }], 0, (v) => { sunny = v; reset(); });
  const el = frame(scene, note, w.el, l.el, h('div', { class: 'row' }, weekEl, again, wait));
  draw();
  return el;
}

// ---------------------------------------------------------------- tiger: where can it hide?
function hide(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const places = [
    { label: 'Tall grass', value: 'grass', hidden: true, bg: '#FFD84D', front: Array.from({ length: 34 }, (_, k) => { const x = 4 + k * 6; return `<path d="M${x} 130Q${x + (k % 2 ? 4 : -4)} 80 ${x + (k % 3) - 1} ${40 + (k * 7) % 22}" stroke="${k % 4 === 0 ? '#A86B3C' : k % 2 ? '#D9A066' : '#A86B3C'}" stroke-width="${k % 4 === 0 ? 3 : 4}" fill="none" stroke-linecap="round"/>`; }).join('') },
    { label: 'Snowy field', value: 'snow', hidden: false, bg: '#FFFFFF', front: `<path d="M0 112q50-6 100 0t100 0v18H0z" fill="#BFE6FF"/>` },
    { label: 'Short green grass', value: 'lawn', hidden: false, bg: '#BFE6FF', front: `<rect y="100" width="200" height="30" fill="#7BC74D"/>` },
  ];
  const show = (i: number) => {
    const p = places[i];
    scene.innerHTML = art(`<rect width="200" height="130" fill="${p.bg}"/>${p.value === 'grass' ? `<rect y="60" width="200" height="70" fill="#F5A524"/>` : ''}` + tigerBody({ x: 12, y: 8, scale: 0.85 }) + p.front, `The tiger in ${p.label.toLowerCase()}`);
    const t = p.hidden ? (host.young ? 'Where did it go? The stripes help it hide!' : 'Hard to spot! The stripes blend in with the grass and its shadows.') : (host.young ? 'Easy to see!' : 'Easy to spot! Nothing here hides its stripes.');
    note.textContent = t; host.say(t); host.seen(p.value);
  };
  const c = choices('Place', places.map((p) => ({ label: p.label, value: 0 })), null, (_v, label) => show(places.findIndex((p) => p.label === label)));
  scene.innerHTML = art(`<rect width="200" height="130" fill="#FFF8EC"/>` + tigerBody({ x: 12, y: 8, scale: 0.85 }), 'A tiger, waiting for a place');
  return frame(scene, note, c.el);
}

// ---------------------------------------------------------------- monkey: which tail holds on?
function tail(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  let kind: 'grip' | 'short' = 'grip';
  const monkey = (x: number, y: number, flip = false) => `<g transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''}"><ellipse cx="0" cy="0" rx="12" ry="16" fill="#A86B3C" stroke="${INK}" stroke-width="2.5"/><circle cx="0" cy="-22" r="11" fill="#A86B3C" stroke="${INK}" stroke-width="2.5"/><ellipse cx="0" cy="-19" rx="7" ry="6" fill="#D9C9A8"/><circle cx="-3" cy="-23" r="1.8" fill="${INK}"/><circle cx="3" cy="-23" r="1.8" fill="${INK}"/><path d="M-10 -4l-10 10M10 -4l10 10" stroke="#A86B3C" stroke-width="6" stroke-linecap="round"/></g>`;
  const draw = (state: 'hold' | 'hang' | 'drop') => {
    const branches = `<rect width="200" height="130" fill="#9EE6C9"/><path d="M0 24h200" stroke="#A86B3C" stroke-width="9" stroke-linecap="round"/><path d="M90 112h110" stroke="#A86B3C" stroke-width="9" stroke-linecap="round"/>`;
    let body = '';
    if (state === 'hold') body = monkey(70, 66) + `<path d="M60 62L52 28M80 62L88 28" stroke="#A86B3C" stroke-width="6" stroke-linecap="round"/>` + (kind === 'grip' ? `<path d="M70 80C80 96 104 96 108 70C110 50 104 30 98 26C94 22 92 28 96 30" fill="none" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/>` : `<path d="M70 80l6 8" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/>`);
    if (state === 'hang') body = `<path d="M100 26C92 22 92 34 100 34C104 40 102 48 100 54" fill="none" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/>` + monkey(100, 80, true);
    if (state === 'drop') body = monkey(140, 92);
    scene.innerHTML = art(branches + body, state === 'hang' ? 'The monkey hangs by its tail' : state === 'drop' ? 'The monkey dropped down to the branch below' : `A monkey with a ${kind === 'grip' ? 'long gripping' : 'short'} tail, holding on with its hands`);
  };
  const c = choices('Tail', [{ label: 'Long gripping tail', value: 'grip' as const }, { label: 'Short tail', value: 'short' as const }], 0, (v) => { kind = v; note.textContent = ''; draw('hold'); });
  const go = h('button', { class: 'btn green big', type: 'button' }, 'Let go with hands!');
  go.addEventListener('click', () => {
    sfx('tap');
    draw(kind === 'grip' ? 'hang' : 'drop');
    const t = kind === 'grip' ? (host.young ? 'It hangs on with its tail!' : 'It hangs by its tail! A prehensile tail can hold on like a hand.') : (host.young ? 'Whoops! It drops to the branch below.' : 'It drops down to the branch below. A short tail cannot grip.');
    note.textContent = t; host.say(t); host.seen(kind);
  });
  draw('hold');
  return frame(scene, note, c.el, h('div', { class: 'row' }, go));
}

// ---------------------------------------------------------------- hamster: day and night
function daynight(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const times = [
    { label: 'Morning', sky: '#BFE6FF', sun: [40, 30], night: false },
    { label: 'Afternoon', sky: '#7DD3FC', sun: [100, 18], night: false },
    { label: 'Evening', sky: '#D9A066', sun: [170, 46], night: true },
    { label: 'Night', sky: '#2B2F6B', sun: null, night: true },
  ];
  const ham = (awake: boolean) => awake
    ? `<g transform="translate(120 84)"><circle cx="0" cy="0" r="28" fill="none" stroke="#94A3B8" stroke-width="4"/><path d="M0 0l20 20M0 0l-20 20M0 0V-28" stroke="#94A3B8" stroke-width="2"/><ellipse cx="0" cy="18" rx="16" ry="11" fill="#FFC2A1" stroke="${INK}" stroke-width="2"/><circle cx="10" cy="12" r="2" fill="${INK}"/><circle cx="-8" cy="8" r="5" fill="#FFC2A1" stroke="${INK}" stroke-width="2"/></g><path d="M80 118h80" stroke="#A86B3C" stroke-width="4"/>`
    : `<path d="M40 118q40-24 80 0z" fill="#FFF1A8" stroke="#D9A066" stroke-width="2"/><g transform="translate(80 106)"><ellipse cx="0" cy="0" rx="18" ry="11" fill="#FFC2A1" stroke="${INK}" stroke-width="2"/><path d="M6 -2q3 2 6 0" stroke="${INK}" stroke-width="2" fill="none"/></g><text x="100" y="86" font-size="14" font-weight="700" fill="#66768D">Z z z</text>`;
  const show = (i: number) => {
    const t = times[i];
    const sky = `${NIGHT}<rect width="200" height="130" fill="${t.sun ? t.sky : 'url(#muNight)'}"/>${t.sun ? `<circle cx="${t.sun[0]}" cy="${t.sun[1]}" r="11" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/>` : `<path d="M30 18a12 12 0 1 0 10 20 10 10 0 0 1-10-20z" fill="#FFF1A8"/>${STARS}`}<rect y="118" width="200" height="12" fill="#D9A066"/>`;
    scene.innerHTML = art(sky + ham(t.night), `${t.label}: the hamster is ${t.night ? 'awake and running' : 'asleep'}`);
    const msg = t.night ? (host.young ? 'Now it is awake! Time to run and eat.' : `${t.label}: the hamster wakes up and gets busy, running and finding food.`) : (host.young ? 'Shh! The hamster is asleep.' : `${t.label}: the hamster is fast asleep in its bedding.`);
    note.textContent = msg; host.say(msg); host.seen(t.label);
  };
  const c = choices('Time of day', times.map((t, i) => ({ label: t.label, value: i })), null, (v) => show(v));
  show(1); c.set(1);
  return frame(scene, note, c.el);
}

// ---------------------------------------------------------------- octopus: match the background
export const OCTO_PLACES = [{ label: 'Sand', bg: '#D9C9A8', match: 2 }, { label: 'Rocks', bg: '#94A3B8', match: 3 }];
export const OCTO_COLOURS = [{ label: 'Pink', c: '#F2729B' }, { label: 'Purple', c: '#8B5CF6' }, { label: 'Sandy', c: '#D9C9A8' }, { label: 'Rocky grey', c: '#94A3B8' }];
function octopus(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const places = OCTO_PLACES, colours = OCTO_COLOURS;
  let place = 0, colour = 0;
  const draw = () => {
    const p = places[place];
    const ground = place === 0 ? `<rect width="200" height="130" fill="${p.bg}"/>${Array.from({ length: 30 }, (_, k) => `<circle cx="${(k * 37) % 200}" cy="${(k * 53) % 130}" r="1.6" fill="#D9A066"/>`).join('')}`
      : `<rect width="200" height="130" fill="#66768D"/>${[[30, 30, 26], [160, 40, 30], [90, 110, 34], [20, 110, 20], [180, 115, 22]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="${p.bg}" stroke="#66768D" stroke-width="2"/>`).join('')}`;
    const matched = colours[colour] && p.match === colour;
    const fish = `<g transform="translate(${matched ? 168 : 150} 22)"><path d="M0 0c6-8 18-8 24 0l8-6v12l-8-6C18 8 6 8 0 0z" fill="#F5A524" stroke="${INK}" stroke-width="2"/><circle cx="6" cy="-1" r="1.6" fill="${INK}"/></g>`;
    scene.innerHTML = art(ground + `<g transform="translate(14 0) scale(.85)">${octopusBody(colours[colour].c)}</g>` + fish, `A ${colours[colour].label.toLowerCase()} octopus on ${p.label.toLowerCase()}`);
    return matched;
  };
  const test = () => {
    const matched = draw();
    const t = matched ? (host.young ? 'Hidden! The fish swims right past.' : 'Hidden! It matches the background, so the fish swims right past.') : (host.young ? 'The fish can see it! Try another colour.' : 'The fish spotted it. Try a colour that blends in.');
    note.textContent = t; host.say(t); host.seen(`${place}-${colour}`);
  };
  const pl = choices('Place', places.map((p, i) => ({ label: p.label, value: i })), 0, (v) => { place = v; test(); });
  const co = choices('Colour', colours.map((c, i) => ({ label: c.label, value: i, pic: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${c.c}" stroke="${INK}" stroke-width="2"/></svg>` })), 0, (v) => { colour = v; test(); });
  draw();
  return frame(scene, note, pl.el, co.el);
}

// ---------------------------------------------------------------- the Moon's phases
export const PHASES = [
  { young: 'No Moon to see', older: 'New Moon', lit: 0 },
  { young: 'Thin Moon', older: 'Crescent', lit: 0.2 },
  { young: 'Half Moon', older: 'Half Moon (first quarter)', lit: 0.5 },
  { young: 'Nearly full', older: 'Gibbous', lit: 0.8 },
  { young: 'Full Moon', older: 'Full Moon', lit: 1 },
];
function phases(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  // Positions round the orbit (waxing half): Sun on the left
  const pos = [0, 1, 2, 3, 4];
  const show = (i: number) => {
    const a = Math.PI - (i / 4) * Math.PI; // 0: between Earth and Sun (left), 4: far side (right)
    const mx = 70 + Math.cos(a) * 44, my = 66 - Math.sin(a) * 44;
    const orbit = `${NIGHT}<rect width="200" height="130" fill="url(#muNight)"/>${STARS}<path d="M0 0h10v130H0z" fill="#FFD84D"/><path d="M12 30h14M12 66h14M12 100h14" stroke="#FFD84D" stroke-width="2" stroke-dasharray="3 3"/><circle cx="70" cy="66" r="44" fill="none" stroke="#66768D" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="70" cy="66" r="11" fill="#3BA7E8" stroke="${INK}" stroke-width="2"/><path d="M70 55a11 11 0 0 1 0 22z" fill="#2B2F6B" opacity=".55"/>`;
    const moon = `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="7" fill="#66768D"/><path d="M${mx.toFixed(1)} ${(my - 7).toFixed(1)}a7 7 0 0 0 0 14z" fill="#FFF1A8"/>`;
    const view = `<rect x="128" y="22" width="66" height="86" rx="10" fill="#2F3B52" stroke="#C9A7FF" stroke-width="2"/><text x="161" y="36" font-size="9" fill="#fff" text-anchor="middle">From Earth</text><g transform="translate(129 44) scale(.9)">${moonShape(PHASES[i].lit).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>`;
    scene.innerHTML = `<svg class="mu-lab-art" viewBox="0 0 200 130" role="img" aria-label="The Moon in its orbit. From Earth it looks like: ${PHASES[i].older}" xmlns="http://www.w3.org/2000/svg">${orbit}${moon}${view}</svg>`;
    const name = host.young ? PHASES[i].young : PHASES[i].older;
    const t = host.young ? `${name}!` : `${name}. The Sun always lights half the Moon, but from here we see ${PHASES[i].lit === 0 ? 'none' : PHASES[i].lit === 1 ? 'all' : PHASES[i].lit < 0.5 ? 'only a little' : PHASES[i].lit === 0.5 ? 'half' : 'most'} of the lit half.`;
    note.textContent = t; host.say(t); host.seen(String(i));
  };
  const c = choices('Where the Moon is', pos.map((i) => ({ label: host.young ? PHASES[i].young : PHASES[i].older, value: i, pic: moonShape(PHASES[i].lit) })), 0, (v) => show(v));
  show(0);
  return frame(scene, note, c.el);
}

// ---------------------------------------------------------------- the planets: rocky or gas?
export const PLANET_FACTS = [
  { name: 'Mercury', rocky: true, size: 0.38, colour: '#94A3B8' },
  { name: 'Venus', rocky: true, size: 0.95, colour: '#FFD84D' },
  { name: 'Earth', rocky: true, size: 1, colour: '#3BA7E8' },
  { name: 'Mars', rocky: true, size: 0.53, colour: '#D9774B' },
  { name: 'Jupiter', rocky: false, size: 11.2, colour: '#D9A066' },
  { name: 'Saturn', rocky: false, size: 9.4, colour: '#D9C9A8' },
  { name: 'Uranus', rocky: false, size: 4, colour: '#BFE6FF' },
  { name: 'Neptune', rocky: false, size: 3.9, colour: '#3B5BDB' },
];
function planets(host: LabHost): HTMLElement {
  const scene = h('div', {}), note = noteEl();
  const show = (i: number) => {
    const p = PLANET_FACTS[i];
    const er = 8, pr = Math.max(3, er * p.size);
    const px = pr > 60 ? 200 - 10 + pr - 120 : 120;
    const body = `${NIGHT}<rect width="200" height="130" fill="url(#muNight)"/>${STARS}<circle cx="34" cy="66" r="${er}" fill="#3BA7E8" stroke="#fff" stroke-width="1.5"/><text x="34" y="92" font-size="9" fill="#fff" text-anchor="middle">Earth</text>` +
      (i === 2 ? '' : `<circle cx="${px}" cy="66" r="${pr}" fill="${p.colour}" stroke="#fff" stroke-width="1.5"/>${i === 5 ? `<ellipse cx="${px}" cy="66" rx="${pr * 1.8}" ry="${pr * 0.35}" fill="none" stroke="#D9A066" stroke-width="3"/>` : ''}<text x="${Math.min(px, 150)}" y="${Math.min(124, 66 + pr + 14)}" font-size="10" font-weight="700" fill="#fff" text-anchor="middle">${p.name}</text>`);
    scene.innerHTML = art(body, `${p.name} next to Earth`);
    const kind = p.rocky ? (host.young ? 'rocky' : 'a small, rocky planet') : (host.young ? 'a giant ball of gas' : 'a huge gas giant');
    const size = i === 2 ? '' : p.size > 1.5 ? (host.young ? ' Much bigger than Earth!' : ' It is much bigger than Earth.') : p.size < 0.9 ? (host.young ? ' Smaller than Earth.' : ' It is smaller than Earth.') : (host.young ? ' About as big as Earth.' : ' It is about the same size as Earth.');
    const t = host.young ? `${p.name} is ${kind}.${size}` : `${p.name} is planet number ${i + 1} from the Sun. It is ${kind}.${size}`;
    note.textContent = t; host.say(t); host.seen(p.name);
  };
  const c = choices('Planet', PLANET_FACTS.map((p, i) => ({ label: p.name, value: i, pic: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${Math.min(10, 4 + p.size)}" fill="${p.colour}" stroke="${INK}" stroke-width="1.5"/></svg>` })), null, (v) => show(v));
  scene.innerHTML = art(`${NIGHT}<rect width="200" height="130" fill="url(#muNight)"/>${STARS}<circle cx="34" cy="66" r="8" fill="#3BA7E8" stroke="#fff" stroke-width="1.5"/><text x="34" y="92" font-size="9" fill="#fff" text-anchor="middle">Earth</text>`, 'Earth, waiting for a planet to compare');
  return frame(scene, note, c.el);
}

export const LABS: Record<LabId, (host: LabHost) => HTMLElement> = { ...LABS2, ...LABS3, ...LABS4, grow, hide, tail, daynight, octopus, phases, planets };
