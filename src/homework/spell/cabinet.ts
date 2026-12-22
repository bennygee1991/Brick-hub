/** The Workshop's front page: the cabinet, with its five machines, Pipkin's jar and the cupboard (or Rulebook). */
import { sfx } from '../../core/audio';
import { activeLists } from '../../family/wordLists';
import { h, htmlEl, iconEl } from '../../ui/dom';
import { speak } from '../speech';
import * as A from './art';
import { CABINET, CUPBOARD, RULEBOOK, THEATRE } from './cabinetArt';
import { partyDue } from './cosmetics';
import { openCupboard } from './cupboard';
import { jarParty, jarPic, openJar, paintOf } from './jar';
import { openRulebook } from './rulebook';
import type { Shop } from './shop';
import { STATIONS } from './stations';

export function openCabinet(shop: Shop, say?: string): void {
  const { kit } = shop, w = shop.w(), { s, young, c } = kit;
  shop.go('home');
  const line = say ?? (w.rounds === 0
    ? (young ? "Hello! I'm Pipkin. Let's play with sounds and words! Pick a machine!" : "Welcome to the Word Workshop! I'm Professor Quill. Pick a machine and we'll find out how words are spelt.")
    : (young ? 'Pick a machine!' : 'Which machine today?'));
  let ready = false;
  const spots = STATIONS.map((st, i) => {
    const stars = w.stars[st.id] ?? 0, lists = !young && st.id === 'builder';
    const b = h('button', { class: `ww-station ww-spot ${st.id}`, type: 'button', 'data-station': st.id, style: `--i:${i}` },
      h('span', { class: 'ww-spot-pic' }, htmlEl(lists ? THEATRE : st.icon)), h('b', {}, st.name),
      lists ? h('i', {}, st.old) : h('span', { class: 'ww-stars', 'aria-label': `${stars} of 3 stars` }, ...[1, 2, 3].map((k) => h('span', { class: k <= stars ? 'on' : '', html: A.STAR }))));
    b.addEventListener('click', () => { sfx('tap'); shop.station(st.id); });
    // Moving along with the keys says each one's name
    b.addEventListener('focus', () => { if (ready && b.matches(':focus-visible')) void kit.talk(() => speak(st.name)); });
    return b;
  });
  const door = young
    ? h('button', { class: 'ww-door', type: 'button', 'data-act': 'cupboard', 'aria-label': 'Sound Cupboard' }, htmlEl(CUPBOARD), h('b', {}, 'Sound Cupboard'))
    : h('button', { class: 'ww-door', type: 'button', 'data-act': 'rulebook', 'aria-label': 'Rulebook' }, htmlEl(RULEBOOK), h('b', {}, 'Rulebook'));
  door.addEventListener('click', () => {
    sfx('tap');
    if (young) openCupboard(shop); else openRulebook(shop);
  });
  const jar = h('button', { class: 'ww-jar', type: 'button', 'data-act': 'jar', 'aria-label': `${w.jarTotal} words in the jar` }, h('span', { html: jarPic(w.jar) }), h('b', {}, String(w.jarTotal), h('small', {}, w.jarTotal === 1 ? ' word' : ' words')));
  jar.addEventListener('click', () => { sfx('tap'); openJar(shop); });
  const school = young && activeLists(c.key, 'spelling').length ? h('button', { class: 'ww-extra', type: 'button', 'data-act': 'lists' }, iconEl('book'), h('b', {}, 'School spellings')) : null;
  school?.addEventListener('click', () => { sfx('tap'); shop.lists(); });
  const cab = h('div', { class: 'ww-home ww-cab', style: paintOf(shop) },
    h('div', { class: 'ww-cab-back', html: CABINET }),
    h('div', { class: 'ww-cab-top' }, door, h('div', { class: 'spacer' }), jar),
    h('div', { class: 'ww-stations' }, ...spots),
    h('div', { class: 'ww-cab-foot' }, kit.guide(line, young ? 'pipkin' : 'quill'), h('div', { class: 'spacer' }), school));
  s.main.replaceChildren(cab);
  if (partyDue(w)) { jarParty(shop, cab); return; }
  const tell = () => void kit.talk(() => speak(line));
  s.setAgain(tell); tell();
  spots[0].focus();
  ready = true;
}
