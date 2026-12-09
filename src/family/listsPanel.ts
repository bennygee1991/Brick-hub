/**
 * Grown-ups: word lists for one child. Add a list by pasting words or
 * choosing a .txt or .csv file, check the cleaned list, then save. Each list
 * can be switched on or off, edited, printed as a test sheet (spellings) or
 * recorded word by word (tricky words), and shows how each word is going.
 */
import { button, h, toast } from '../ui/dom';
import { dayKey, progressFor, type Child, type WordList } from './family';
import { canRecord, hasRecording, playRecording, saveRecording, startRecording } from './recordings';
import { addList, cleanWordList, listsFor, updateList, type CleanedList } from './wordLists';

const keep = (...xs: (Node | string | null | undefined)[]) => xs.filter((x): x is Node | string => x != null);
const niceDate = (d?: string) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '');

export function listsPanel(c: Child, rerender: () => void): HTMLElement {
  const wrap = h('div', { class: 'lists-panel' });
  const defaultKind: WordList['kind'] = c.track === 'rocket' ? 'tricky' : 'spelling';
  let editing: WordList | null = null;
  let kind: WordList['kind'] = defaultKind;
  let preview: CleanedList | null = null;
  let open: string | null = null;

  function draw() {
    const lists = listsFor(c.key);
    const rows = lists.map((l) => listRow(l));
    wrap.replaceChildren(
      h('div', { class: 'label', style: 'margin-top:16px' }, 'Word lists'),
      h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, `Tricky words are for reading (say the word, pick the card). Spelling lists are for writing. Ticked lists are the ones ${c.displayName} practises.`),
      rows.length ? h('div', { class: 'list-rows' }, ...rows) : h('p', { class: 'install-hint', style: 'text-align:left' }, 'No lists yet.'),
      form(),
    );
  }

  // ---------------------------------------------------------------- one list
  function listRow(l: WordList): HTMLElement {
    const p = progressFor(c.key);
    const tick = h('input', { type: 'checkbox', class: 'list-active', 'aria-label': `Practise ${l.name}` }) as HTMLInputElement;
    tick.checked = l.active;
    tick.addEventListener('change', () => { updateList(l, { active: tick.checked }); rerender(); });
    const when = l.kind === 'spelling' ? (l.testDate ? `test ${niceDate(l.testDate)}` : '') : niceDate(l.date);
    const known = l.words.filter((w) => p.words[w.toLowerCase()]?.known || (p.words[w.toLowerCase()]?.streak ?? 0) >= 2).length;
    const head = h('div', { class: 'list-head' }, tick,
      h('div', {}, h('b', {}, l.name), h('div', { class: 'install-hint', style: 'text-align:left;margin:0' }, `${l.kind === 'tricky' ? 'Tricky words' : 'Spellings'} · ${l.words.length} words${when ? ` · ${when}` : ''} · ${known} going well`)),
      h('span', { class: 'seg' },
        button({ label: open === l.id ? 'Hide words' : 'Words', colour: 'white', onClick: () => { open = open === l.id ? null : l.id; draw(); } }),
        button({ label: 'Edit', colour: 'white', onClick: () => { editing = l; kind = l.kind; preview = null; draw(); (wrap.querySelector('.list-text') as HTMLTextAreaElement | null)?.focus(); } }),
        l.kind === 'spelling' ? button({ label: 'Print test sheet', colour: 'white', onClick: () => printSheet(c, l) }) : null,
        button({ label: 'Delete', colour: 'white', onClick: () => { if (confirm(`Delete the list "${l.name}"?`)) { updateList(l, { deleted: true, active: false }); rerender(); } } })));
    const row = h('div', { class: `list-row ${l.active ? '' : 'off'}`, 'data-list': l.id }, head);
    if (open === l.id) row.append(wordTable(l));
    return row;
  }

  function wordTable(l: WordList): HTMLElement {
    const p = progressFor(c.key);
    const rows = l.words.map((w) => {
      const st = p.words[w.toLowerCase()];
      const status = !st ? 'not tried yet' : st.known ? 'known' : st.pile ? 'tricky for now' : st.right >= 2 ? 'getting there' : 'learning';
      const cells = [h('td', {}, w), h('td', {}, `${st?.right ?? 0} right, ${st?.wrong ?? 0} wrong`), h('td', {}, status)];
      if (l.kind === 'tricky') cells.push(h('td', {}, recorder(w)));
      return h('tr', {}, ...cells);
    });
    return h('table', { class: 'word-table' }, h('tr', {}, h('th', {}, 'Word'), h('th', {}, 'Results'), h('th', {}, 'How it is going'), l.kind === 'tricky' ? h('th', {}, 'Your voice') : null), ...rows);
  }

  function recorder(w: string): HTMLElement {
    const box = h('span', { class: 'seg' });
    const draw2 = () => {
      const have = hasRecording(c.key, w);
      box.replaceChildren(...keep(
        canRecord() ? button({ label: have ? 'Record again' : 'Record', colour: have ? 'white' : 'orange', onClick: () => void rec() }) : h('span', { class: 'install-hint' }, 'tablet voice'),
        have ? button({ label: 'Play', colour: 'white', onClick: () => void playRecording(c.key, w) }) : null,
        have ? button({ label: 'Remove', colour: 'white', onClick: async () => { await saveRecording(c.key, w, null); draw2(); } }) : null));
    };
    async function rec() {
      try {
        const r = await startRecording(3);
        const stop = button({ label: 'Stop', colour: 'red', onClick: () => r.stop() });
        box.replaceChildren(h('span', { class: 'rec-dot' }), `Say "${w}"…`, stop);
        const blob = await r.done;
        const ok = await saveRecording(c.key, w, blob);
        toast(wrap, ok ? `"${w}" recorded` : 'Could not save the recording (is the home server on?)', ok ? 'tick' : 'cross');
      } catch {
        toast(wrap, 'The microphone is not available', 'cross');
      }
      draw2();
    }
    draw2();
    return box;
  }

  // ---------------------------------------------------------------- add or edit a list
  function form(): HTMLElement {
    const box = h('div', { class: 'list-form' });
    const kindSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Kind of list' }, ...(['tricky', 'spelling'] as const).map((k) => {
      const b = button({ label: k === 'tricky' ? 'Tricky words (reading)' : 'Spellings (writing)', colour: kind === k ? 'green' : 'white', onClick: () => { kind = k; draw(); } });
      b.setAttribute('aria-pressed', String(kind === k));
      return b;
    }));
    const name = h('input', { class: 'text-input list-name', maxlength: '60', 'aria-label': 'List name', placeholder: kind === 'tricky' ? 'e.g. Phase 3 set 2, week of 12 January' : 'e.g. Spellings for Friday 16 January', value: editing?.name ?? '' }) as HTMLInputElement;
    const date = h('input', { class: 'text-input list-date', type: 'date', 'aria-label': kind === 'tricky' ? 'Date of the list' : 'Test date (optional)', value: (kind === 'tricky' ? editing?.date : editing?.testDate) ?? (kind === 'tricky' ? dayKey() : '') }) as HTMLInputElement;
    const text = h('textarea', { class: 'report list-text', 'aria-label': 'Words', placeholder: 'One word per line, or separated by commas.\nTo add a sentence for Hear and spell:\nbecause: I wore a coat because it was cold.' }) as HTMLTextAreaElement;
    if (editing) text.value = editing.words.map((w) => (editing!.sentences?.[w] ? `${w}: ${editing!.sentences[w]}` : w)).join('\n');
    const file = h('input', { type: 'file', accept: '.txt,.csv,text/plain,text/csv', class: 'list-file', 'aria-label': 'Upload a .txt or .csv file' }) as HTMLInputElement;
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (!f) return;
      if (f.size > 100_000) { toast(wrap, 'That file is too big for a word list', 'cross'); return; }
      text.value = await f.text();
      if (!name.value) name.value = f.name.replace(/\.(txt|csv)$/i, '').replace(/[_-]+/g, ' ');
      check();
    });
    const out = h('div', { class: 'list-preview' });
    const check = () => {
      preview = cleanWordList(text.value);
      out.replaceChildren(...keep(
        h('div', { class: 'install-hint', style: 'text-align:left;margin:6px 0' }, preview.words.length ? `${preview.words.length} word${preview.words.length === 1 ? '' : 's'} ready to save:` : 'No words found yet.'),
        h('div', { class: 'chips' }, ...preview.words.map((w) => h('span', { class: `chip ${preview!.sentences[w] ? 'has-sentence' : ''}`, title: preview!.sentences[w] ?? '' }, w))),
        preview.rejected.length ? h('div', { class: 'install-hint rejected', style: 'text-align:left' }, `Left out: ${preview.rejected.map((x) => `"${x.text}" (${x.why})`).join(', ')}`) : null,
        preview.words.length ? h('div', { class: 'row', style: 'justify-content:flex-start;margin-top:8px' }, button({ label: editing ? 'Save changes' : 'Save list', colour: 'green', onClick: save })) : null,
      ));
    };
    const save = () => {
      if (!preview?.words.length) return;
      const nm = name.value.trim() || (kind === 'tricky' ? 'Tricky words' : 'Spellings');
      const dateField = date.value || undefined;
      if (editing) updateList(editing, { name: nm, words: preview.words, sentences: Object.keys(preview.sentences).length ? preview.sentences : undefined, ...(kind === 'tricky' ? { date: dateField } : { testDate: dateField }) });
      else addList({ child: c.key, kind, name: nm, words: preview.words, sentences: preview.sentences, ...(kind === 'tricky' ? { date: dateField } : { testDate: dateField }) });
      toast(wrap, `${nm}: ${preview.words.length} words saved`, 'tick');
      editing = null; preview = null;
      rerender();
    };
    const checkBtn = button({ label: 'Check list', colour: 'blue', onClick: check });
    box.append(...keep(
      h('div', { class: 'label', style: 'margin-top:10px' }, editing ? `Edit "${editing.name}"` : 'Add a list'),
      editing ? null : h('div', { class: 'setting' }, 'Kind', kindSeg),
      h('div', { class: 'setting' }, 'Name', name),
      h('div', { class: 'setting' }, kind === 'tricky' ? 'Date' : 'Test date', date),
      text,
      h('div', { class: 'row', style: 'justify-content:flex-start;margin-top:8px;gap:12px;flex-wrap:wrap' }, checkBtn, h('label', { class: 'btn white file-btn' }, 'Upload .txt or .csv', file), editing ? button({ label: 'Cancel', colour: 'white', onClick: () => { editing = null; preview = null; draw(); } }) : null),
      out,
    ));
    return box;
  }

  draw();
  return wrap;
}

/** A printable test sheet: numbered lines to write on, and the answers on a second page. */
export function printSheet(c: Child, l: WordList): void {
  document.querySelector('.print-sheet')?.remove();
  const sheet = h('div', { class: 'print-sheet' },
    h('h1', {}, l.name), h('p', {}, `${c.displayName}${l.testDate ? ` · test on ${niceDate(l.testDate)}` : ''}`),
    h('ol', { class: 'print-lines' }, ...l.words.map(() => h('li', {}, h('span')))),
    h('div', { class: 'print-answers' }, h('h2', {}, 'Answers (for the grown-up reading the words)'), h('ol', {}, ...l.words.map((w) => h('li', {}, w)))));
  document.body.append(sheet);
  const done = () => { sheet.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}
