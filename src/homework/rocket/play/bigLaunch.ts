/**
 * The Big Launch: the finale. The mended rocket flies past all eight planets,
 * each with three star rings to choose from, and lands on the Moon.
 *
 * Nothing is timed. The rocket slows to a hover in front of the rings until the
 * child steers it, so it never chooses for them and never hurries them.
 */
import { sfx } from '../../../core/audio';
import { bits } from '../../../core/calm';
import { PAL } from '../../../core/palette';
import { sceneTimers } from '../../../core/timers';
import { avatarIcon } from '../../../ui/avatarIcon';
import { button, h, htmlEl } from '../../../ui/dom';
import { confettiBurst, fanfare } from '../../celebrate';
import { playBest, type PlayGame } from '../../play/play';
import { visualSvg } from '../../visuals';
import { trackOf } from '../../worlds/world';
import { crew as crewActor, crewPicture } from '../actors';
import { BEEP, NOVA, partSvg, planetSvg, rocketSvg } from '../art';
import { canvasPic, flamePic, isMade, skyPic, type SkyThing } from '../blender';
import { friendName, friendSvg } from '../friends';
import { partsMended } from '../mended';
import { PLANETS } from '../planets';
import { flightSkills, makeGate, route, type Gate } from './rings';

export const LAUNCH_ICON = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="42" r="34" fill="none" stroke="${PAL.orange}" stroke-width="12"/><circle cx="50" cy="42" r="34" fill="none" stroke="${PAL.butter}" stroke-width="5"/><path d="M50 6c10 9 14 22 12 40H38C36 28 40 15 50 6z" fill="${PAL.blue}" stroke="${PAL.ink}" stroke-width="4"/><path d="M41 18c2-6 5-10 9-13 4 3 7 7 9 13z" fill="${PAL.red}" stroke="${PAL.ink}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="29" r="5" fill="${PAL.white}" stroke="${PAL.ink}" stroke-width="3"/><path d="M38 36l-10 14h11zM62 36l10 14H61z" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M43 50l7 24 7-24z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="4" stroke-linejoin="round"/></svg>`;
export const launchStars = (score: number) => (score >= 8 ? 3 : score >= 6 ? 2 : 1) as 1 | 2 | 3;

type Phase = 'pad' | 'count' | 'lift' | 'fly' | 'land' | 'moon' | 'credits' | 'over';
/** Everything is laid out on a sky this tall, and as wide as the screen allows. */
const TALL = 600, LANES = [108, 300, 492], R = 84;

export const bigLaunch: PlayGame = {
  id: 'launch', name: 'The Big Launch', icon: LAUNCH_ICON, colour: PAL.orange, unlockAfter: 'stories',
  skills: (ctx) => PLANETS.flatMap((p) => flightSkills(p, ctx.track)),
  stars: launchStars,
  show: (n) => `${n} of 8 rings`,
  start(el, api, { young, calm, child }) {
    const track = trackOf(child.yearGroup), again = playBest(child, 'launch') !== undefined, way = route(Math.random, again), timers = sceneTimers();
    const canvas = h('canvas', { class: 'bl-sky', 'aria-hidden': 'true' }) as HTMLCanvasElement;
    const card = h('div', { class: 'bl-card', hidden: true, 'aria-live': 'polite' }), dots = h('div', { class: 'sc-pips', 'aria-hidden': 'true' }, ...way.map(() => h('i')));
    const box = h('div', { class: 'bl-box' }, canvas, card, dots);
    el.append(box);
    const g = canvas.getContext('2d');

    // ---------------------------------------------------------------- pictures
    const parts = partsMended(child, track);
    const pics = {
      flame: canvasPic(`<svg viewBox="0 0 60 72" xmlns="http://www.w3.org/2000/svg">${flamePic(30, -106, 1.25, '')}</svg>`, 120, 144),
      rocket: canvasPic(rocketSvg(parts), 320, 524), nova: canvasPic(NOVA, 240, 300), beep: canvasPic(BEEP, 200, 220), flag: canvasPic(partSvg('flag'), 240, 200), me: canvasPic(avatarIcon(child.animal, child.colour), 200, 200),
      planets: way.map((p) => canvasPic(planetSvg(p), 480, 480)), friends: way.map((p) => canvasPic(friendSvg(p.id), 300, 300)),
    };
    /** What is in the sky and under it. The plain shapes are drawn until these are made. */
    const sky = (name: SkyThing, w: number, hi: number, size: number, y = hi / 2) => canvasPic(`<svg viewBox="0 0 ${w} ${hi}" xmlns="http://www.w3.org/2000/svg">${skyPic(name, w / 2, y, size, '')}</svg>`, w, hi);
    const scene = { cloud: sky('cloud_1', 300, 160, 100), ring: sky('ring', 270, 270, 100), shine: sky('shine', 270, 270, 100), went: sky('went', 270, 270, 100), pad: sky('pad', 384, 144, 120, 101), land: sky('land', 1840, 260, 200, 65), bar: sky('bar', 1220, 60, 100), small: sky('small', 48, 48, 20) };
    // Nova and Beep as they are on the map, when their pictures have come. They are squarer than their drawings
    const made = new Set<HTMLImageElement>();
    for (const who of ['nova', 'beep'] as const) void crewPicture(who, `${who}_idle_00`).then((p) => { if (p) { pics[who].src = p.href; made.add(pics[who]); } });
    const put = (im: HTMLImageElement, x: number, y: number, w: number, hi: number) => { if (g && im.complete && im.naturalWidth) g.drawImage(im, x - w / 2, y - hi / 2, w, hi); };

    // ---------------------------------------------------------------- the flight
    let phase: Phase = 'pad', t = 0, W = 1000, k = 1, cam = 0, y = 300, aim = 1, tilt = 0, speed = 0, boost = 0, wobble = 0;
    let at = 0, gap = 0, gate: Gate | null = null, faces: (HTMLImageElement | null)[] = [], chose = false, passed = -1, score = 0, asked = 0, waited = 0, held = false, stopped = false, frame = 0, last = 0;
    const rx = () => W * 0.43;
    /** How far off the rings the rocket waits. */
    const hover = () => W * 0.33;
    const measure = () => {
      const w = el.clientWidth || 1000, hi = el.clientHeight || 600, dpr = Math.min(1.75, devicePixelRatio || 1);
      k = hi / TALL; W = w / k;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(hi * dpr);
      g?.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    };

    function ask() {
      gate = makeGate(Math.random, way[at], track);
      faces = gate.rings.map((r) => (r.visual ? canvasPic(visualSvg(r.visual), 200, 200) : null));
      gap = W * 1.05; chose = false; passed = -1; waited = 0; asked = performance.now();
      const q = gate.q;
      card.replaceChildren(q.visual ? h('div', { class: `bl-pic ${q.visual.kind}`, html: visualSvg(q.visual) }) : '', q.text ? h('b', {}, q.text) : '', !young && !q.text ? h('p', {}, q.ask ?? q.say) : '');
      card.classList.toggle('big', !q.visual);
      card.hidden = !card.textContent && !q.visual;
      api.say(q.say);
    }
    function through() {
      const r = gate!.rings[aim], ok = r.right;
      passed = aim;
      api.answer(gate!.q, r.text, ok, (performance.now() - asked) / 1000);
      card.hidden = true;
      if (ok) {
        score++; boost = 1.1;
        dots.children[at].classList.add('got');
        sfx('whoosh'); sfx('rescue');
        confettiBurst(box, { amount: 24 });
        api.say(['Whoosh! Brilliant flying!', 'Yes! Right through the ring!', 'Super boost!'][at % 3]);
      } else {
        wobble = 0.7;
        dots.children[at].classList.add('went');
        sfx('boing');
        const right = gate!.rings.find((x) => x.right)!;
        api.say(right.visual ? 'Nearly! The shining ring was the one.' : `Nearly! It was ${right.text}.`);
      }
    }
    const ready = () => phase === 'fly' && !!gate && passed < 0 && gap < W * 0.72;

    function step(dt: number) {
      t += dt;
      boost = Math.max(0, boost - dt); wobble = Math.max(0, wobble - dt);
      if (phase === 'lift') {
        speed += dt * 260; y = 420 - t * t * 150; cam += dt * 30;
        if (t > 1.9) { phase = 'fly'; t = 0; y = 300; tilt = 0; speed = 340; ask(); }
      } else if (phase === 'fly') {
        tilt = Math.min(1, tilt + dt * 1.6);
        // Slow to a hover until the child has steered
        const waiting = !chose && passed < 0, room = Math.max(0, gap - hover());
        const want = waiting ? Math.min(430, room * 1.6) : passed < 0 ? 400 : boost ? 820 : 520;
        speed += (want - speed) * Math.min(1, dt * 5);
        cam += speed * dt; gap -= speed * dt;
        y += (LANES[aim] - y) * Math.min(1, dt * 7);
        if (waiting && room < 30) { waited += dt; if (waited > 9) { waited = 0; api.say(gate!.q.say); } }
        if (passed < 0 && gap <= 0) through();
        if (passed >= 0 && gap < -W * 0.75) {
          at++;
          if (at < way.length) ask();
          else { phase = 'land'; t = 0; gate = null; api.say('Look! The Moon! Get ready to land.'); }
        }
      } else if (phase === 'land') {
        speed = Math.max(0, 420 * (1 - t / 3.2)); cam += speed * dt;
        tilt = Math.max(0, 1 - Math.max(0, t - 1.2) / 1.2);
        const down = Math.min(1, Math.max(0, t - 1.6) / 1.8);
        y = 300 - Math.min(1, t / 1.4) * 120 + (down * down * (3 - 2 * down)) * 220;
        if (t > 3.5) { phase = 'moon'; t = 0; sfx('land'); fanfare('part'); if (!calm) confettiBurst(box, { amount: 60 }); api.say(`Hooray! We did it, Captain ${child.displayName}!`); }
      } else if (phase === 'moon' && t > 5) credits();
    }

    // ---------------------------------------------------------------- drawing: four layers, far to near
    const far = Array.from({ length: 60 }, (_, i) => [(i * 137.5) % 1600, (i * 89.3) % 590, 2 + (i % 3) * 1.6] as const);
    const wrap = (x: number, by: number, span: number) => (((x - by) % span) + span) % span;
    function star(x: number, sy: number, r: number, fill: string) {
      if (!g) return;
      if (fill === PAL.butter && isMade(scene.small)) { put(scene.small, x, sy, r * 2.4, r * 2.4); return; }
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * d, sy + Math.sin(a) * d); }
      g.closePath(); g.fillStyle = fill; g.fill();
    }
    function draw() {
      if (!g) return;
      const sky = g.createLinearGradient(0, 0, 0, TALL);
      sky.addColorStop(0, PAL.night); sky.addColorStop(1, PAL.plum);
      g.fillStyle = sky; g.fillRect(0, 0, W, TALL);
      const span = Math.max(1600, W + 100);
      for (const [x, sy, r] of far) star(wrap(x, cam * 0.12, span) - 40, sy, r, PAL.butter);
      // Planets hang on strings, like the mobile in the classroom, from a wooden bar
      if (phase === 'fly' && isMade(scene.bar)) for (let x = -(cam * 0.8) % 1100 - 1100; x < W + 700; x += 1100) put(scene.bar, x, 6, 1160, 34);
      if (gate) {
        const px = rx() + gap * 0.8 + 90, bob = calm ? 0 : Math.sin(t * 1.2) * 6;
        if (px > -300 && px < W + 300) {
          g.strokeStyle = PAL.silver; g.lineWidth = 3; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, 140 + bob); g.stroke();
          put(pics.planets[at], px, 300 + bob, 400, 400);
        }
      }
      g.globalAlpha = 0.16; g.fillStyle = PAL.white;
      for (let i = 0; i < 5; i++) {
        const x = wrap(i * 420, cam * 0.55, Math.max(2100, W + 500)) - 220, cy = i % 2 ? 575 : 30;
        if (isMade(scene.cloud)) { g.globalAlpha = 0.42; put(scene.cloud, x, cy, 330, 150); continue; }
        g.beginPath(); g.ellipse(x, cy, 130, 34, 0, 0, 7); g.moveTo(x + 150, cy - 20); g.ellipse(x + 70, cy - 20, 80, 36, 0, 0, 7); g.moveTo(x, cy - 12); g.ellipse(x - 70, cy - 12, 70, 30, 0, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      if (phase === 'pad' || phase === 'count' || phase === 'lift') ground(0, phase === 'lift' ? t * t * 260 : 0);
      if (phase === 'land') ground(1, (1 - Math.min(1, t / 2.6)) * 340);
      if (phase === 'moon' || phase === 'credits') ground(1, 0);
      rings('back');
      rocket();
      rings('front');
      if (gate && passed >= 0 && gate.rings[passed].right) {
        const hop = calm ? 0 : Math.abs(Math.sin(t * 6)) * 26;
        put(pics.friends[at], rx() + gap + 120, 180 - hop, 150, 150);
      }
      if (phase === 'moon' || phase === 'credits') crew();
    }
    /** The launch pad (0), or the crayon Moon (1). */
    function ground(kind: 0 | 1, down: number) {
      if (!g || down > 400) return;
      g.save(); g.translate(0, down);
      if (kind === 0) {
        g.fillStyle = PAL.leaf; g.beginPath(); g.ellipse(W / 2, 700, W * 0.75, 170, 0, 0, 7); g.fill();
        if (isMade(scene.pad)) put(scene.pad, rx(), 534, 330, 124);
        else { g.fillStyle = PAL.steel; g.strokeStyle = PAL.ink; g.lineWidth = 5; g.beginPath(); g.roundRect(rx() - 110, 536, 220, 30, 12); g.fill(); g.stroke(); }
      } else if (isMade(scene.land)) {
        g.fillStyle = PAL.butter; g.fillRect(0, 590, W, 40);
        put(scene.land, W / 2, 566, W * 1.12, 180);
      } else {
        g.fillStyle = PAL.butter; g.strokeStyle = PAL.sand; g.lineWidth = 6; g.beginPath(); g.ellipse(W / 2, 760, W * 0.8, 250, 0, 0, 7); g.fill(); g.stroke();
        g.lineCap = 'round'; g.lineWidth = 7; g.globalAlpha = 0.7;
        for (let i = 0; i < 9; i++) { const x = W * (0.08 + i * 0.105); g.beginPath(); g.moveTo(x, 590); g.lineTo(x + 46, 552); g.stroke(); }
        g.globalAlpha = 1; g.fillStyle = PAL.sand;
        for (const [x, r] of [[0.16, 26], [0.62, 34], [0.86, 22]]) { g.beginPath(); g.ellipse(W * x, 575, r * 1.6, r * 0.5, 0, 0, 7); g.fill(); }
      }
      g.restore();
    }
    function rings(half: 'back' | 'front') {
      if (!g || !gate || phase !== 'fly') return;
      const x = rx() + gap;
      if (x < -160 || x > W + 160) return;
      gate.rings.forEach((r, i) => {
        const cy = LANES[i], hit = passed === i, shine = passed >= 0 && r.right, a = half === 'back' ? Math.PI / 2 : -Math.PI / 2;
        if (half === 'back' && passed < 0) {
          g.fillStyle = PAL.cream; g.beginPath(); g.arc(x, cy, R - 12, 0, 7); g.fill();
          const face = faces[i];
          if (face) put(face, x, cy, 104, 104);
          else {
            const size = r.text.length > 6 ? 30 : r.text.length > 3 ? 42 : 66;
            g.fillStyle = PAL.ink; g.font = `700 ${size}px Fredoka, ui-rounded, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
            const words = size === 30 ? r.text.split(' ') : [r.text];
            words.forEach((wd, n) => g.fillText(wd, x, cy + 3 + (n - (words.length - 1) / 2) * 30));
          }
        }
        // Half of each ring is behind the rocket and half in front, so it really flies through
        const pic = shine ? scene.shine : hit ? scene.went : i === aim && passed < 0 && chose ? scene.shine : scene.ring;
        if (isMade(pic)) {
          const s = (R * 2.7 + (shine && !calm ? Math.sin(t * 9) * 10 : 0)) / 270, left = half === 'back';
          g.drawImage(pic, left ? 0 : 135, 0, 135, 270, x - (left ? 135 * s : 0), cy - 135 * s, 135 * s, 270 * s);
          return;
        }
        g.lineWidth = 20; g.strokeStyle = shine ? PAL.yellow : hit ? PAL.silver : i === aim && passed < 0 && chose ? PAL.yellow : PAL.orange;
        g.beginPath(); g.arc(x, cy, R + (shine && !calm ? Math.sin(t * 9) * 4 : 0), a, a + Math.PI); g.stroke();
        g.lineWidth = 7; g.strokeStyle = PAL.butter; g.beginPath(); g.arc(x, cy, R, a, a + Math.PI); g.stroke();
        for (let n = 0; n < 3; n++) { const q = a + ((n + 0.5) / 3) * Math.PI; star(x + Math.cos(q) * R, cy + Math.sin(q) * R, 15, shine ? PAL.white : PAL.yellow); }
      });
    }
    function rocket() {
      if (!g) return;
      const bob = calm || phase !== 'fly' ? 0 : Math.sin(t * 2.4) * 5, shake = wobble > 0 && !calm ? Math.sin(wobble * 26) * 0.16 * wobble : 0;
      const s = phase === 'fly' || phase === 'land' ? 1 - tilt * 0.22 : 1, by = phase === 'pad' || phase === 'count' ? 420 : phase === 'moon' || phase === 'credits' ? 400 : y + bob;
      g.save(); g.translate(rx(), by); g.rotate((tilt * Math.PI) / 2 + shake + (phase === 'fly' ? Math.max(-0.3, Math.min(0.3, (LANES[aim] - y) / 400)) : 0)); g.scale(s, s);
      if (phase === 'lift' || phase === 'fly' || (phase === 'land' && t < 3.4)) {
        const f = (boost > 0 ? 1.7 : 1) * (calm ? 1 : 0.88 + Math.sin(t * 31) * 0.12);
        if (isMade(pics.flame)) put(pics.flame, 0, 100 + 34 * f, 66, 96 * f);
        else for (const [w, l, c] of [[26, 92, PAL.orange], [15, 56, PAL.butter]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(-w, 104); g.quadraticCurveTo(0, 104 + l * f * 2, w, 104); g.fill(); }
      }
      put(pics.rocket, 0, 0, 146, 240);
      g.restore();
      if (boost > 0 && !calm) for (let i = 0, n = bits(7); i < n; i++) star(rx() - 150 - ((cam * 1.3 + i * 67) % 260), y - 50 + ((i * 41) % 100), 9, i % 2 ? PAL.yellow : PAL.white);
    }
    function crew() {
      const up = (from: number) => { const q = Math.min(1, Math.max(0, (phase === 'credits' ? 9 : t) - from) / 0.6); return { on: q > 0, x: q, hop: Math.sin(q * Math.PI) * 90 + (q === 1 && !calm ? Math.abs(Math.sin(t * 4 + from)) * 12 : 0) }; };
      const list: [HTMLImageElement, number, number, number, number, number][] = [[pics.nova, 0.4, 190, 480, 104, 130], [pics.beep, 1, 300, 496, 86, 95], [pics.me, 1.6, 400, 490, 100, 100]];
      for (const [im, from, dx, by, w, hi] of list) { const q = up(from); if (q.on) put(im, rx() + dx * q.x, by - q.hop, made.has(im) ? hi * 1.12 : w, made.has(im) ? hi * 1.16 : hi); }
      const f = up(2.4);
      if (parts.has('flag') && f.on) put(pics.flag, rx() - 170, 490 - f.hop * 0.4, 132 * f.x, 110 * f.x);
    }

    // ---------------------------------------------------------------- before and after
    const start = h('div', { class: 'bl-start' }, crewActor('beep').el, button({ icon: 'play', label: 'Launch!', colour: 'orange', big: true, onClick: () => countdown() }));
    box.append(start);
    const count = h('div', { class: 'bl-count', 'aria-hidden': 'true' });
    function countdown() {
      if (phase !== 'pad') return;
      phase = 'count'; start.remove(); box.append(count);
      ['3', '2', '1'].forEach((n, i) => timers.after(i * 0.9, () => { count.textContent = n; count.classList.remove('in'); void count.offsetWidth; count.classList.add('in'); sfx('checkpoint'); api.say(['Three', 'Two', 'One'][i]); }));
      timers.after(2.7, () => { count.remove(); phase = 'lift'; t = 0; speed = 0; sfx('go'); sfx('whoosh'); api.say('Lift off!'); });
    }
    function credits() {
      phase = 'credits';
      const done = () => { if (phase !== 'credits') return; phase = 'over'; api.end(score); };
      const roll = h('div', { class: `bl-credits${calm ? ' still' : ''}` },
        h('div', { class: 'bl-roll' }, h('b', { class: 'bl-name' }, `Captain ${child.displayName}`), h('div', { class: 'bl-friends' }, ...PLANETS.map((p, i) => h('figure', { style: `--d:${i * 0.15}s` }, htmlEl(friendSvg(p.id)), h('figcaption', {}, friendName(p.id).replace(/^the /, '')))))),
        button({ icon: 'play', label: 'Finish', colour: 'green', big: true, onClick: done }));
      box.append(roll);
      api.say(`All the planet friends are waving. Thank you, Captain ${child.displayName}!`);
      timers.after(14, done);
    }

    // ---------------------------------------------------------------- steering
    const to = (lane: number, tapped: boolean) => { const l = Math.max(0, Math.min(2, lane)); if (!ready()) return; if (l !== aim || tapped) chose = true; aim = l; };
    const point = (e: PointerEvent, tapped: boolean) => { const r = box.getBoundingClientRect(); to(Math.floor(((e.clientY - r.top) / (r.height || 1)) * 3), tapped); };
    const down = (e: PointerEvent) => { held = true; point(e, true); }, move = (e: PointerEvent) => { if (held) point(e, false); }, up = () => { held = false; };
    box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') to(aim - 1, true); else if (e.key === 'ArrowDown') to(aim + 1, true); else if (e.key === 'ArrowRight') to(aim, true); else return;
      e.preventDefault();
    };
    addEventListener('keydown', key); addEventListener('resize', measure);
    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (document.hidden || stopped) return;
      step(dt); draw();
    }
    measure(); y = 420; draw(); frame = requestAnimationFrame(loop);
    api.say(young ? 'The rocket is ready, Captain! Press the big yellow button to launch!' : 'The rocket is ready, Captain! Steer up and down through the ring with the right answer. Press the button to launch!');
    if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__launch = { step, to, launch: countdown, credits, state: () => ({ phase, at, gap, aim, chose, passed, score, gate, ready: ready(), hover: hover(), W }) };
    return () => {
      stopped = true; cancelAnimationFrame(frame); timers.close();
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('resize', measure);
    };
  },
};
