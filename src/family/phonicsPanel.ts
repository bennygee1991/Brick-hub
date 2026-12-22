/**
 * Grown-ups: phonics for the Word Workshop (Reception and Year 1). Choose how
 * far school has got with its sounds (Little Wandle order), or let it go by
 * the date. Each sound can be recorded in a grown-up's voice so it sounds the
 * way school says it ("mmm", not "muh"); recordings stay on the home server.
 */
import { formKey, SETS, setByDate, soundKey } from '../homework/spell/phonics';
import { workshopOf } from '../homework/spell/workshop';
import { button, h, toast } from '../ui/dom';
import { settingsFor, touchFamily, type Child } from './family';
import { canRecord, hasRecording, playRecording, saveRecording, startRecording } from './recordings';

export function phonicsPanel(c: Child, rerender: () => void): HTMLElement {
  const s = settingsFor(c.key);
  const chosen = s.phonicsUpTo;
  const now = chosen ?? setByDate();
  const wrap = h('div', {});
  const sel = h('select', { 'aria-label': 'Sounds taught so far', class: 'phonics-select' },
    h('option', { value: 'date' }, `By the date (now: ${SETS[setByDate()].name})`),
    ...SETS.map((st, i) => h('option', { value: String(i) }, `Up to ${st.name} (${st.when})`)));
  sel.value = chosen === undefined ? 'date' : String(chosen);
  sel.addEventListener('change', () => {
    const v = sel.value;
    if (v === 'date') delete settingsFor(c.key).phonicsUpTo; else settingsFor(c.key).phonicsUpTo = Number(v);
    touchFamily(); rerender();
  });

  const sounds = workshopOf(c).sounds;
  /** Record, play and remove, for one thing. */
  const recorder = (key: string, prompt: string, name: string, seconds: number) => {
    const box = h('span', { class: 'seg' });
    const draw = () => {
      const have = hasRecording(c.key, key);
      box.replaceChildren(...[
        canRecord() ? button({ label: have ? 'Record again' : 'Record', colour: have ? 'white' : 'orange', onClick: () => void rec() }) : h('span', { class: 'install-hint' }, 'tablet voice'),
        have ? button({ label: 'Play', colour: 'white', onClick: () => void playRecording(c.key, key) }) : null,
        have ? button({ label: 'Remove', colour: 'white', onClick: async () => { await saveRecording(c.key, key, null); draw(); } }) : null,
      ].filter((x): x is HTMLElement => !!x));
    };
    async function rec() {
      try {
        const r = await startRecording(seconds);
        box.replaceChildren(h('span', { class: 'rec-dot' }), prompt, button({ label: 'Stop', colour: 'red', onClick: () => r.stop() }));
        const ok = await saveRecording(c.key, key, await r.done);
        toast(wrap, ok ? `${name} recorded` : 'Could not save the recording (is the home server on?)', ok ? 'tick' : 'cross');
      } catch {
        toast(wrap, 'The microphone is not available', 'cross');
      }
      draw();
    }
    draw();
    return box;
  };
  const letters = [...'abcdefghijklmnopqrstuvwxyz'].map((l) => h('tr', {}, h('td', {}, h('b', {}, l)), h('td', {}, recorder(formKey(l), `Say how school writes "${l}"…`, `How we write "${l}"`, 6))));
  const rows = SETS.slice(0, now + 1).flatMap((st) => st.sounds).map((sd) => {
    const rec = sounds[sd.id], box = recorder(soundKey(sd.id), `Say the sound "${sd.g}" (as in ${sd.key})…`, `"${sd.g}"`, 2);
    return h('tr', {}, h('td', {}, h('b', {}, sd.g), ` as in ${sd.key}`), h('td', {}, rec ? `${rec.right} right, ${rec.wrong} not yet` : '–'), h('td', {}, box));
  });

  wrap.append(
    h('div', { class: 'label', style: 'margin-top:16px' }, 'Phonics (Word Workshop)'),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, `The Word Workshop only uses sounds ${c.displayName} has been taught, in the Little Wandle order (the order of the school's tricky-word booklet). Choose how far school has got, or leave it to go by the date.`),
    h('div', { class: 'setting' }, 'Sounds taught so far', sel),
    h('details', { class: 'disc-admin-facts' }, h('summary', {}, 'Record the sounds in your voice'),
      h('p', { class: 'install-hint', style: 'text-align:left' }, 'The tablet voice can only get close to pure sounds. Record each one the way school says it ("mmm", not "muh") and the Workshop will play yours. Recordings stay on the home server.'),
      h('table', { class: 'word-table' }, h('tr', {}, h('th', {}, 'Sound'), h('th', {}, 'First sound games'), h('th', {}, 'Your voice')), ...rows)),
    h('details', { class: 'disc-admin-facts' }, h('summary', {}, 'Record how school writes each letter'),
      h('p', { class: 'install-hint', style: 'text-align:left' }, 'For Trace it. School has a little saying for each letter. Record it and Pipkin plays yours; without one he says "Start at the dot and follow the arrow."'),
      h('table', { class: 'word-table' }, h('tr', {}, h('th', {}, 'Letter'), h('th', {}, 'Your voice')), ...letters)),
  );
  return wrap;
}
