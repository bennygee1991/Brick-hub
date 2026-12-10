/**
 * Number Rocket: the maths universe. A space map of six planets with Captain
 * Nova and Beep. On each planet: Watch Beep (a worked example, step by step),
 * Together (guided practice, clues straight away), On my own (the mission:
 * do well to mend a rocket part and open the next planet) and Extra (an
 * optional stretch). Free flight mixes every open planet.
 *
 * Year R and Year 3 see the same planets with their own maths and stories.
 */
import { sfx } from '../../core/audio';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { button, confetti, h, htmlEl, iconEl } from '../../ui/dom';
import { ACTIVITY_ICONS } from '../activities';
import { pickSkill } from '../adaptive';
import { shell } from '../practice';
import { skillById, type Question, type Rng, type Skill } from '../questions';
import { openRound, type RoundSummary } from '../round';
import { hush, speak } from '../speech';
import { visualSvg } from '../visuals';
import { BEEP, MISSION_ICONS, NOVA, planetSvg, rocketSvg } from './art';
import { PASS, PLANETS, trackOf, type Example, type PlanetRecord, type Track } from './planets';
import './skills';

type Mission = 'together' | 'own' | 'extra';
const MISSION_SIZE: Record<Mission, number> = { together: 5, own: 6, extra: 4 };
/** Where each planet sits on the map, as % of the map's width and height. */
const SPOTS: [number, number][] = [[12, 66], [28, 30], [45, 64], [61, 26], [77, 58], [90, 22]];

/** Reads a planet's record without creating one. */
const peek = (c: Child, track: Track, id: string): PlanetRecord => progressFor(c.key).rocket?.[`${track}:${id}`] ?? {};

export function recordFor(c: Child, track: Track, id: string): PlanetRecord {
  const p = progressFor(c.key);
  p.rocket ??= {};
  return (p.rocket[`${track}:${id}`] ??= {});
}

/** A planet is open when it is the first, the one before has been mended, or a grown-up opened them all. */
export function planetOpen(c: Child, track: Track, i: number): boolean {
  if (i === 0 || settingsFor(c.key).rocketOpen) return true;
  return !!progressFor(c.key).rocket?.[`${track}:${PLANETS[i - 1].id}`]?.part;
}

export function partsMended(c: Child, track: Track): Set<string> {
  const r = progressFor(c.key).rocket ?? {};
  return new Set(PLANETS.filter((p) => r[`${track}:${p.id}`]?.part).map((p) => p.part.id));
}

const skillsOf = (ids: string[]): Skill[] => ids.map((id) => skillById(id)).filter((s): s is Skill => !!s);

export function openNumberRocket(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const track = trackOf(c.yearGroup);
  const young = track === 'R';
  const set = settingsFor(c.key);
  let ticket: Ticket | null = null;
  let sub: (() => void) | null = null;
  const s = shell(parent, { title: 'Number Rocket', icon: ACTIVITY_ICONS.rocket, colour: '#3BA7E8', cls: `nr-world ${set.access?.calm ? 'calm' : ''} ${set.access?.bigText ? 'access-big' : ''}`, young, onClose: () => leave() });
  const leave = () => { sub?.(); hush(); s.close(); o.onClose({ ticket }); };
  const stars = h('div', { class: 'nr-stars', 'aria-hidden': 'true' });
  for (let i = 0; i < 70; i++) { const st = h('i'); st.style.left = `${(i * 37.3) % 100}%`; st.style.top = `${(i * 61.7) % 100}%`; st.style.opacity = String(0.35 + ((i * 13) % 6) / 10); if (i % 9 === 0) st.classList.add('big'); stars.append(st); }
  s.box.prepend(stars);

  /** Captain Nova (or Beep) says something: written for readers, always spoken. */
  const bubble = h('div', { class: 'nr-bubble', 'aria-live': 'polite' });
  function say(text: string) { bubble.textContent = text; s.setAgain(() => speak(text)); speak(text); }

  // ---------------------------------------------------------------- the map
  function map() {
    s.main.className = 'hw-main nr-map-main';
    const area = h('div', { class: 'nr-map' });
    const pts = SPOTS.map(([x, y]) => `${x},${y}`).join(' ');
    area.append(htmlEl(`<svg class="nr-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-dasharray="1.5 2.2" vector-effect="non-scaling-stroke" style="stroke-width:5px"/></svg>`));
    let current = 0;
    PLANETS.forEach((p, i) => {
      const open = planetOpen(c, track, i);
      const rec = peek(c, track, p.id);
      if (open && !rec.part) current = current || i;
      const done = !!rec.part;
      const btn = h('button', { class: `nr-planet ${open ? '' : 'locked'} ${done ? 'done' : ''}`, type: 'button', style: `left:${SPOTS[i][0]}%;top:${SPOTS[i][1]}%`, 'aria-label': `${p.name}${open ? '' : ', locked'}${done ? ', mended' : ''}`, 'data-planet': p.id },
        htmlEl(planetSvg(p, !open)), h('span', { class: 'nr-pname' }, p.name.replace(' Planet', '')), done ? h('i', { class: 'nr-done', html: MISSION_ICONS.own }) : null);
      btn.addEventListener('click', () => {
        sfx('tap');
        if (!open) { say(young ? 'That planet is locked. Mend the rocket on the planet before it first!' : `Locked! Finish "On my own" on ${PLANETS[i - 1].name} to fly here.`); return; }
        planet(i);
      });
      area.append(btn);
    });
    // Our rocket waits by the planet to visit next
    const firstOpenUndone = PLANETS.findIndex((p, i) => planetOpen(c, track, i) && !peek(c, track, p.id).part);
    current = firstOpenUndone < 0 ? PLANETS.length - 1 : firstOpenUndone;
    const ship = htmlEl(`<svg class="nr-ship" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#F2F5FA" stroke="#2F3B52" stroke-width="3"/><circle cx="32" cy="22" r="6" fill="#7CE3FF" stroke="#2F3B52" stroke-width="3"/><path d="M20 30l-9 12h10zM44 30l9 12H43z" fill="#E5484D" stroke="#2F3B52" stroke-width="3"/><path d="M25 40c0 8 3 14 7 18 4-4 7-10 7-18z" fill="#F5A524"/></svg>`);
    ship.style.left = `calc(${SPOTS[current][0]}% + 46px)`; ship.style.top = `calc(${SPOTS[current][1]}% - 52px)`;
    area.append(ship);

    const parts = partsMended(c, track);
    const crew = h('div', { class: 'nr-crew' }, htmlEl(NOVA), htmlEl(BEEP), bubble);
    const fly = h('button', { class: 'nr-fly', type: 'button', 'aria-label': 'Free flight: a mix of every open planet' }, htmlEl(MISSION_ICONS.fly), h('span', {}, 'Free flight'));
    fly.addEventListener('click', () => { sfx('tap'); freeFlight(); });
    const dock = h('div', { class: 'nr-dock' }, h('div', { class: 'nr-rocket-box' }, htmlEl(rocketSvg(parts)), h('b', {}, `${parts.size} / 6`)), fly);
    s.main.replaceChildren(area, crew, dock);
    s.head.querySelector('.hw-title b')!.textContent = 'Number Rocket';
    if (parts.size === 6) say(young ? 'The rocket is mended! Visit any planet, or try a free flight.' : 'Every part is mended! Replay any planet, try Extra missions, or go on a free flight.');
    else if (parts.size === 0) say(young ? `Hello! I'm Captain Nova, and this is Beep. Our rocket is broken! Tap ${PLANETS[0].name} to start.` : `Captain Nova here, with Beep. Our rocket is in pieces. Mend it planet by planet: start with ${PLANETS[0].name}!`);
    else say(young ? `Let's fly to ${PLANETS[current].name}!` : `Next stop: ${PLANETS[current].name}. ${6 - parts.size} parts to go!`);
    (area.querySelector('.nr-planet:not(.locked)') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- a planet
  function planet(i: number) {
    const p = PLANETS[i];
    const side = p[track];
    const rec = peek(c, track, p.id);
    s.main.className = 'hw-main nr-planet-main';
    s.head.querySelector('.hw-title b')!.textContent = p.name;
    const mission = (id: 'watch' | Mission, label: string, note: string, fn: () => void, extraCls = '') => {
      const b = h('button', { class: `nr-mission ${id} ${extraCls}`, type: 'button', 'aria-label': `${label}. ${note}` }, htmlEl(MISSION_ICONS[id]), h('span', {}, h('b', {}, label), h('small', {}, note)));
      b.addEventListener('click', () => { sfx('tap'); fn(); });
      return b;
    };
    const best = (n?: number, _total?: number) => (n === undefined ? '' : `Best: ${n} right`);
    const missions = h('div', { class: 'nr-missions' },
      mission('watch', 'Watch Beep', rec.watched ? 'Watched' : 'See how it works', () => example(i), rec.watched ? 'ticked' : 'next'),
      mission('together', 'Together', best(rec.together, MISSION_SIZE.together) || 'Practise with clues', () => run(i, 'together'), rec.together !== undefined ? 'ticked' : rec.watched ? 'next' : ''),
      mission('own', 'On my own', rec.part ? `Mended ${p.part.name}! ${best(rec.own, MISSION_SIZE.own)}` : `Mend ${p.part.name}`, () => run(i, 'own'), rec.part ? 'ticked' : rec.together !== undefined ? 'next' : ''),
      rec.part ? mission('extra', 'Extra', best(rec.extra, MISSION_SIZE.extra) || 'A tricky bonus mission', () => run(i, 'extra'), rec.extra !== undefined ? 'ticked' : '') : null,
    );
    const back = button({ icon: 'back', label: 'Map', colour: 'white', onClick: () => { sfx('tap'); map(); } });
    const art = h('div', { class: 'nr-planet-big' }, htmlEl(planetSvg(p)), h('div', { class: 'nr-crew small' }, htmlEl(NOVA), htmlEl(BEEP)));
    s.main.replaceChildren(h('div', { class: 'nr-planet-left' }, art, bubble, young ? null : h('p', { class: 'nr-about' }, side.about), back), missions);
    say(side.story);
    (missions.querySelector('.next') as HTMLElement | null ?? missions.querySelector('button'))?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- Watch Beep
  function example(i: number) {
    const p = PLANETS[i];
    const ex: Example = p[track].example;
    let step = 0;
    let timers: number[] = [];
    const pic = h('div', { class: 'nr-ex-pic' });
    const words = h('div', { class: 'nr-ex-text', 'aria-live': 'polite' });
    const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => go(step + 1) });
    const again = button({ icon: 'again', label: 'Again', colour: 'white', onClick: () => go(step) });
    const dots = h('div', { class: 'hw-pips' }, ...ex.steps.map(() => h('i')));
    s.main.className = 'hw-main nr-ex-main';
    s.main.replaceChildren(h('div', { class: 'nr-ex' }, h('div', { class: 'nr-crew small' }, htmlEl(BEEP)), dots, pic, words, h('div', { class: 'row' }, again, next)));
    let visual = ex.visual;
    function draw() { pic.replaceChildren(htmlEl(visualSvg(visual))); }
    function go(n: number) {
      timers.forEach(clearTimeout); timers = [];
      if (n >= ex.steps.length) {
        recordFor(c, track, p.id).watched = true;
        touchProgress(c.key);
        sfx('cheer');
        return planet(i);
      }
      step = n;
      // Replay from the start of the story so the picture is right for this step
      visual = ex.visual;
      for (let k = 0; k <= n; k++) if (ex.steps[k].visual) visual = ex.steps[k].visual!;
      draw();
      [...dots.children].forEach((d, k) => d.classList.toggle('now', k === n));
      const st = ex.steps[n];
      words.textContent = st.text ?? '';
      words.hidden = !st.text || (young && !/\d/.test(st.text));
      const lbl = n === ex.steps.length - 1 ? 'Got it!' : 'Next';
      next.lastChild!.textContent = lbl; next.setAttribute('aria-label', lbl);
      if (st.count) {
        // Beep counts the items one by one, lighting each
        const items = [...pic.querySelectorAll<SVGElement>('.it:not(.gone)')];
        hush();
        items.forEach((it, k) => timers.push(window.setTimeout(() => { it.classList.add('lit'); words.hidden = false; words.textContent = String(k + 1); speak(String(k + 1)); sfx('tap'); }, 500 + k * 900)));
        timers.push(window.setTimeout(() => next.focus(), 500 + items.length * 900));
      } else if (st.say) say(st.say);
      next.focus({ preventScroll: true });
    }
    go(0);
  }

  // ---------------------------------------------------------------- missions
  function source(i: number | null, kind: Mission | 'fly') {
    const p = i === null ? null : PLANETS[i];
    const ids = p ? (kind === 'extra' ? p[track].extra : p[track].skills) : PLANETS.filter((_, k) => planetOpen(c, track, k)).flatMap((x) => x[track].skills);
    const skills = skillsOf([...new Set(ids)]);
    const order = [...skills].sort(() => Math.random() - 0.5);
    const total = kind === 'fly' ? 8 : MISSION_SIZE[kind as Mission];
    return {
      name: p ? `${p.name}: ${{ together: 'Together', own: 'On my own', extra: 'Extra', fly: '' }[kind]}` : 'Free flight',
      colour: p ? p.look[1] : '#3BA7E8',
      icon: ACTIVITY_ICONS.rocket,
      total,
      guided: kind === 'together',
      cls: 'nr-round',
      intro: kind === 'together' ? 'Let\'s do these together. If you get stuck, Beep will give you a clue.' : kind === 'own' ? 'Your turn, Captain! Get most of them right to mend the rocket.' : kind === 'extra' ? 'An extra tricky mission. Good luck!' : 'Free flight! A mix from every planet.',
      next: (index: number, rng: Rng): Question => {
        // Together goes round every skill in turn; On my own follows what the child needs next
        if (kind === 'together') return order[index % order.length].gen(rng);
        // (half of them the skill the child needs most, half going round the planet, so every skill gets a turn)
        if (kind === 'own' || kind === 'fly') return (index % 2 ? order[Math.floor(index / 2) % order.length] : pickSkill(progressFor(c.key), skills, rng)).gen(rng);
        return skills[Math.floor(rng() * skills.length)].gen(rng);
      },
    };
  }

  function run(i: number, kind: Mission) {
    const src = source(i, kind);
    s.box.hidden = true;
    sub = openRound(parent, { child: c, activity: 'rocket', source: src, onClose: (sum) => { sub = null; s.box.hidden = false; done(i, kind, sum); } });
  }

  function freeFlight() {
    s.box.hidden = true;
    const onClose = (sum: RoundSummary) => { sub = null; s.box.hidden = false; if (sum.ticket) ticket = sum.ticket; map(); };
    // Year R's free flight is the long Number Rocket journey (stages to Deep Space); Year 3 mixes the open planets
    sub = young ? openRound(parent, { child: c, activity: 'rocket', onClose }) : openRound(parent, { child: c, activity: 'rocket', source: source(null, 'fly'), onClose });
  }

  function done(i: number, kind: Mission, sum: RoundSummary) {
    if (sum.ticket) ticket = sum.ticket;
    if (sum.early) return planet(i);
    const p = PLANETS[i];
    const rec = recordFor(c, track, p.id);
    const total = sum.total ?? MISSION_SIZE[kind];
    rec[kind] = Math.max(rec[kind] ?? 0, sum.right);
    const passed = sum.right >= PASS(total);
    const mended = kind === 'own' && passed && !rec.part;
    if (mended) rec.part = new Date().toISOString().slice(0, 10);
    touchProgress(c.key);

    s.main.className = 'hw-main nr-end-main';
    const starRow = h('div', { class: 'hw-stars' });
    for (let k = 0; k < sum.right; k++) { const st = iconEl('star'); st.style.animationDelay = `${k * 0.08}s`; starRow.append(st); }
    const parts = partsMended(c, track);
    const headline = mended ? `You mended ${p.part.name}!` : kind === 'own' && !passed ? 'Good try!' : sum.right === total ? 'Every one right!' : 'Brilliant work!';
    const line = mended
      ? parts.size === 6 ? 'The rocket is ready! Every planet is mended. Blast off!' : `${PLANETS[i + 1] && !settingsFor(c.key).rocketOpen ? `${PLANETS[i + 1].name} is open now!` : 'Back to the map for the next planet!'}`
      : kind === 'own' && !passed ? `${sum.right} right. Get ${PASS(total)} right to mend ${p.part.name}. Try Together first, then have another go!`
        : kind === 'together' ? 'Now try it on your own!' : `${sum.right} out of ${total}.`;
    const back = button({ icon: 'back', label: p.name.replace(' Planet', ''), colour: 'blue', big: true, onClick: () => planet(i) });
    const again = button({ icon: 'again', label: 'Again', colour: 'white', big: true, onClick: () => run(i, kind) });
    const toMap = button({ icon: 'play', label: 'Map', colour: 'green', big: true, onClick: () => map() });
    s.main.replaceChildren(h('div', { class: 'hw-end nr-end' },
      mended ? h('div', { class: 'nr-end-rocket' }, htmlEl(rocketSvg(parts, p.part.id))) : null,
      h('div', { class: 'hw-big' }, headline), starRow, h('p', { class: 'nr-end-line' }, line),
      h('div', { class: 'row' }, mended ? toMap : back, again, mended ? null : toMap)));
    if (sum.right > 0) confetti(s.box, mended ? 120 : 50);
    sfx('cheer');
    say(`${headline} ${line}`);
    (mended ? toMap : kind === 'together' ? back : again).focus();
  }

  if (location.search.includes('test')) (window as any).__rocket = { map, planet, example, run, done, track };
  map();
  return leave;
}
