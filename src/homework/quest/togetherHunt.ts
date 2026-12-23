/**
 * The Together Hunt: both children on one tablet, once both maps are finished.
 * The two maps lie side by side with a bridge between them. Turns go one after
 * the other, each child with a Quest from their own year, counted for their own
 * goal and ticket. At a team stop the older one reads the story and the younger
 * one taps the answer. Nobody wins: both pawns reach the chest together.
 */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { sceneTimers } from '../../core/timers';
import { fam, progressFor, touchProgress, type Child, type HuntSave, type Ticket } from '../../family/family';
import { mergeHunt } from '../../family/merge';
import { avatarIcon } from '../../ui/avatarIcon';
import { button, h, htmlEl } from '../../ui/dom';
import { avatarFor } from '../look';
import { shell } from '../practice';
import { seeded } from '../questions';
import { openRound } from '../round';
import { play } from '../skins/skin';
import { hush, speak } from '../speech';
import { starRow, starsFor } from '../stars';
import { award } from '../stickers';
import { trackOf, type Track } from '../worlds/world';
import { friendSvg } from './friends';
import { bridgePic } from './blender';
import { finale, findsOf, friendsAt, HUNT_ICON, HUNT_LOOK, huntLid, huntOf, huntStops, newSeed, over, placesOf, saveHunt, type Lid, type Stop } from './hunt';
import { FIDGET_PAWN, PIPPA_PAWN } from './pawns';
import { HUNT_STICKERS } from './stickers';
import { storySource } from './story';

/** Four turns each. */
export const TURNS = 8;
export interface Turn extends Stop { /** 0 or 1: who answers. */ who: number; /** The other one reads the story out. */ team: boolean }

/** The two who hunt together, the younger one first. */
export function pair(): [Child, Child] | null {
  const two = fam().family.children.slice(0, 2);
  if (two.length < 2) return null;
  return [...two].sort((a, b) => (trackOf(a.yearGroup) === 'R' ? 0 : 1) - (trackOf(b.yearGroup) === 'R' ? 0 : 1)) as [Child, Child];
}
export const mapDone = (c: Child): boolean => { const t = trackOf(c.yearGroup), w = progressFor(c.key).quest; return placesOf(t).every((r) => w?.[`${t}:${r.id}`]?.part); };
export const bothDone = (): boolean => !!pair()?.every(mapDone);

/** The whole of a Together Hunt from its seed. Every other turn of the youngest one's is a team stop, if the other one is a reader. */
export function turns(seed: number, tracks: [Track, Track]): Turn[] {
  const r = seeded(seed), own = tracks.map((t) => huntStops(1 + Math.floor(r() * 2 ** 30), t, TURNS / 2));
  return Array.from({ length: TURNS }, (_, i) => { const who = i % 2, k = Math.floor(i / 2); return { ...own[who][k], who, team: who === 0 && k % 2 === 1 && tracks[0] === 'R' && tracks[1] === '3' }; });
}

export function openTogether(parent: HTMLElement, o: { child: Child; spots: Record<Track, [number, number][]>; onClose(sum: { ticket: Ticket | null; again?: boolean }): void }): () => void {
  const kids = pair()!, tracks = kids.map((k) => trackOf(k.yearGroup)) as [Track, Track], names = kids.map((k) => k.displayName), timers = sceneTimers();
  let save = mergeHunt(huntOf(kids[0], 'questTogether'), huntOf(kids[1], 'questTogether')) as HuntSave;
  let plan: Turn[], lids: Lid[] = [], ticket: Ticket | null = null, round: (() => void) | null = null, show: (() => void) | null = null;
  const at = [0, 0];
  const s = shell(parent, { title: 'Together Hunt', icon: HUNT_LOOK.icon, colour: HUNT_LOOK.colour, cls: `nr-world mq-land hunt together${isCalm() ? ' calm' : ''}`, young: true, onClose: () => leave() });
  const shut = () => { timers.close(); show?.(); round?.(); hush(); s.close(); };
  const leave = () => { shut(); o.onClose({ ticket }); };
  /** Always kept for both. */
  const keep = (x: HuntSave) => { save = x; for (const k of kids) saveHunt(k, x, 'questTogether'); };
  const say = (t: string) => { s.setAgain(() => speak(t)); speak(t); };
  const face = (i: number) => { const a = avatarFor(kids[i]); return htmlEl(avatarIcon(a.animal, a.colour)); };
  const idx = (t: Turn) => placesOf(tracks[t.who]).indexOf(t.region);

  function begin() {
    if (save.seed === undefined) keep({ ...save, seed: newSeed(), stop: 0, right: 0, asked: 0 });
    plan = turns(save.seed!, tracks);
    for (const who of [0, 1]) { const last = plan.slice(0, save.stop).filter((t) => t.who === who).pop(); at[who] = last ? idx(last) : 0; }
    board();
  }

  function maps() {
    lids = tracks.map((t, i) => huntLid(t, o.spots[t], { from: at[i], pawn: i ? PIPPA_PAWN : FIDGET_PAWN, timers }));
    plan.slice(0, save.stop).forEach((t) => lids[t.who].mark(idx(t)));
    lids.forEach((l, i) => l.el.append(h('div', { class: 'hunt-name' }, face(i), h('b', {}, names[i]))));
    const bridge = h('div', { class: 'hunt-bridge', 'aria-hidden': 'true' }, htmlEl(HUNT_ICON));
    bridgePic(bridge);
    return h('div', { class: 'hunt-two' }, lids[0].el, bridge, lids[1].el);
  }

  function board() {
    if (save.stop >= plan.length) return finish();
    const t = plan[save.stop], me = names[t.who], other = names[1 - t.who];
    const go = button({ icon: 'play', label: 'Go', colour: 'green', big: true, onClick: () => { go.disabled = true; sfx('ding'); hush(); lids[t.who].walk(idx(t), () => { at[t.who] = idx(t); if (t.team) read(t); else quest(t); }); } });
    s.main.className = 'hw-main hunt-main';
    const two = maps();
    lids[t.who].el.classList.add('turn'); lids[t.who].places[idx(t)].classList.add('next');
    s.main.replaceChildren(two, h('div', { class: `hunt-clue turn-card${t.team ? ' team' : ''}` },
      h('span', { class: 'hunt-faces', 'aria-hidden': 'true' }, face(t.who), t.team ? face(1 - t.who) : null),
      h('span', {}, h('small', {}, `Turn ${save.stop + 1} of ${plan.length} · ${t.region.name}`), h('b', { 'aria-live': 'polite' }, t.team ? 'Team stop!' : `${me}'s turn!`), t.team ? h('span', { class: 'hunt-who' }, `${other} reads, ${me} taps`) : null), go));
    say(t.team ? `Team stop! ${other} reads the story, and ${me} taps the answer.` : `${me}'s turn! Off to ${t.region.name}.`);
    go.focus({ preventScroll: true });
  }

  /** The story, big, for one child to read to the other. The app keeps quiet, unless they ask it for help. */
  function read(t: Turn) {
    const story = t.template.intro(seeded(t.seed)).say, reader = names[1 - t.who], ear = names[t.who];
    const ready = button({ icon: 'play', label: 'Ready!', colour: 'green', big: true, onClick: () => { sfx('tap'); hush(); quest(t); } });
    s.main.className = 'hw-main hunt-read-main';
    s.main.replaceChildren(h('div', { class: 'hunt-read' }, h('div', { class: 'hunt-faces' }, face(1 - t.who), htmlEl(friendSvg(t.template.friend)), face(t.who)), h('small', {}, `${reader}, read this to ${ear}`), h('p', {}, story), ready));
    s.setAgain(() => speak(story));
    ready.focus({ preventScroll: true });
  }

  function quest(t: Turn) {
    const c = kids[t.who];
    s.box.hidden = true;
    round = openRound(parent, { child: c, activity: 'maths3',
      source: storySource([t], HUNT_LOOK, { name: `${c.displayName}: ${t.region.short}`, place: t.region.id, readByHand: t.team, heading: () => (t.team ? `${names[1 - t.who]} reads, ${c.displayName} taps` : `${c.displayName}'s turn`) }),
      onClose(sum) {
        round = null; s.box.hidden = false;
        // The other child's ticket is saved with them, and waits in their own classroom
        if (sum.ticket && c.key === o.child.key) ticket = sum.ticket;
        if (!sum.early) keep({ ...save, stop: save.stop + 1, right: save.right + sum.right, asked: save.asked + (sum.total ?? 0) });
        board();
      } });
  }

  function finish() {
    const { right, asked } = save, st = HUNT_STICKERS.together;
    keep(over(save));
    // Shown to whoever's classroom this is; the other one finds theirs in the book
    for (const k of kids) { award(k, st.id, k.key === o.child.key ? { art: st.art, kind: 'special' } : null); touchProgress(k.key); }
    s.setAgain(null);
    s.main.className = 'hw-main hunt-main';
    const two = maps();
    two.classList.add('both');
    s.main.replaceChildren(two);
    // Both step on to the bridge at the same moment
    say('To the bridge, both together!');
    lids.forEach((l, i) => { const p = l.el.querySelector<HTMLElement>('.hunt-pawn')!, from = { left: p.style.left, top: p.style.top }, to = { left: i ? '4%' : '96%', top: '56%' }; Object.assign(p.style, to); play(p, [from, to], 1600, { easing: 'ease-in-out' }); });
    if (!isCalm()) timers.after(1.7, () => lids.forEach((l) => l.cheer()));
    timers.after(isCalm() ? 2.8 : 2.6, () => {
      show = finale(s, { finds: [...new Set(tracks.flatMap(findsOf))], friends: friendsAt(tracks), timers, say: 'You found it together! Hooray for both of you!', then() {
        const done = button({ icon: 'play', label: 'Map', colour: 'green', big: true, onClick: leave });
        const more = button({ icon: 'again', label: 'New Hunt', colour: 'white', big: true, onClick: () => begin() });
        s.main.className = 'hw-main nr-end-main';
        s.main.replaceChildren(h('div', { class: 'hw-end nr-end' }, h('div', { class: 'hunt-faces' }, face(0), h('span', { class: 'hunt-token', html: st.art }), face(1)), h('div', { class: 'hw-big' }, 'You found it together!'), starRow(starsFor(right, asked, true)), h('p', { class: 'nr-end-line' }, `A Together Hunt sticker for ${names[0]}, and one for ${names[1]}!`), h('div', { class: 'row' }, more, done)));
        say(`You found it together! A sticker for ${names[0]}, and a sticker for ${names[1]}!`);
        done.focus();
      } });
    });
  }

  if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__together = { save: () => ({ ...save }), plan: () => plan.map((t) => ({ place: t.region.id, who: t.who, team: t.team })) };
  begin();
  return shut;
}
