/**
 * Word lists from the grown-ups: tricky words for reading (Ezra) and
 * spelling lists (Ebony-Rose). Pasted or uploaded, cleaned, shown back to
 * the grown-up, then kept on the tablets and the home server.
 */
import { dayKey, fam, nowIso, progressFor, saveFamily, settingsFor, touchFamily, touchProgress, type ChildKey, type WordList, type WordState } from './family';

export interface CleanedList {
  words: string[];
  /** Things that were left out, and why. */
  rejected: { text: string; why: string }[];
  sentences: Record<string, string>;
}

const MAX_WORDS = 60;

/**
 * Cleans pasted text or a .txt/.csv file: one word per line, or separated by
 * commas, semicolons or tabs. "word: sentence" or "word - sentence" lines add
 * an example sentence. Keeps British spelling as typed, removes repeats, and
 * refuses links, numbers and long text.
 */
export function cleanWordList(text: string): CleanedList {
  const words: string[] = [];
  const rejected: CleanedList['rejected'] = [];
  const sentences: Record<string, string> = {};
  const seen = new Set<string>();
  const add = (raw: string, sentence?: string) => {
    const w = raw.replace(/^["'\s]+|["'\s]+$/g, '').replace(/\s+/g, ' ').trim();
    if (!w) return;
    let why = '';
    if (/:\/\/|www\.|@|\.(com|co|uk|org|net)\b/i.test(w)) why = 'looks like a link';
    else if (/\d/.test(w)) why = 'has numbers in it';
    else if (w.length > 30 || w.split(' ').length > 3) why = 'too long for one word';
    else if (!/^[\p{L}][\p{L}'’\- ]*$/u.test(w)) why = 'not a word';
    if (why) { rejected.push({ text: w.slice(0, 40), why }); return; }
    const key = w.toLowerCase();
    if (seen.has(key)) return;
    if (words.length >= MAX_WORDS) { rejected.push({ text: w, why: `only ${MAX_WORDS} words in a list` }); return; }
    seen.add(key);
    words.push(w.replace(/’/g, "'"));
    if (sentence) sentences[w.replace(/’/g, "'")] = sentence.replace(/\s+/g, ' ').trim().slice(0, 140);
  };
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const l = line.trim();
    if (!l) continue;
    const pair = l.match(/^([^:\t,;]{1,40}?)\s*(?::|\s-\s|\t)\s*(.{6,})$/);
    if (pair && /\s/.test(pair[2])) { add(pair[1], pair[2]); continue; }
    for (const part of l.split(/[,;\t]+/)) add(part);
  }
  return { words, rejected, sentences };
}

export const listsFor = (key: ChildKey, kind?: WordList['kind']) =>
  fam().lists.filter((l) => l.child === key && !l.deleted && (!kind || l.kind === kind)).sort((a, b) => ((b.date ?? b.createdAt) > (a.date ?? a.createdAt) ? 1 : -1));
export const activeLists = (key: ChildKey, kind: WordList['kind']) => listsFor(key, kind).filter((l) => l.active);

/** Every active word for a child, without repeats. */
export function activeWords(key: ChildKey, kind: WordList['kind']): string[] {
  const out = new Map<string, string>();
  for (const l of activeLists(key, kind)) for (const w of l.words) if (!out.has(w.toLowerCase())) out.set(w.toLowerCase(), w);
  return [...out.values()];
}

const rid = () => `list-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

export function addList(o: { child: ChildKey; kind: WordList['kind']; name: string; words: string[]; sentences?: Record<string, string>; date?: string; testDate?: string }): WordList {
  const l: WordList = { id: rid(), child: o.child, kind: o.kind, name: o.name.trim().slice(0, 60) || 'My list', words: o.words, sentences: o.sentences && Object.keys(o.sentences).length ? o.sentences : undefined, date: o.date || undefined, testDate: o.testDate || undefined, active: true, createdAt: nowIso(), updatedAt: nowIso() };
  fam().lists.push(l);
  saveFamily();
  return l;
}

export function updateList(l: WordList, change: Partial<Pick<WordList, 'name' | 'words' | 'active' | 'date' | 'testDate' | 'sentences' | 'deleted'>>): void {
  Object.assign(l, change, { updatedAt: nowIso() });
  saveFamily();
}

/** Phase 1 kept one weekly spellings list in the settings: move it into a list once. */
export function moveOldSpellings(): void {
  for (const c of fam().family.children) {
    const s = settingsFor(c.key);
    if (!s.spellings?.length) continue;
    if (!fam().lists.some((l) => l.child === c.key && l.name === "This week's spellings")) {
      addList({ child: c.key, kind: c.track === 'rocket' ? 'tricky' : 'spelling', name: "This week's spellings", words: s.spellings, date: dayKey() });
    }
    s.spellings = [];
    touchFamily();
  }
}

// ---------------------------------------------------------------- how each word is going

export const wordState = (key: ChildKey, word: string): WordState => {
  const p = progressFor(key);
  return (p.words[word.toLowerCase()] ??= { right: 0, wrong: 0 });
};

const plusDays = (n: number, now = new Date()) => { const d = new Date(now); d.setDate(d.getDate() + n); return dayKey(d); };

/**
 * Records one try. Tricky words: five right in a row and the word is known
 * (it comes back now and then); a miss brings it back tomorrow. Spellings: a
 * miss puts it on the "tricky for me" pile until it is spelt right twice running.
 */
export function recordWord(key: ChildKey, word: string, right: boolean, now = new Date()): WordState {
  const w = wordState(key, word);
  w.last = dayKey(now);
  if (right) {
    w.right++;
    w.streak = (w.streak ?? 0) + 1;
    if (w.streak >= 5 && !w.known) { w.known = true; w.due = plusDays(7, now); }
    else if (w.known) w.due = plusDays(14, now);
    if (w.pile && w.streak >= 2) w.pile = false;
  } else {
    w.wrong++;
    w.streak = 0;
    w.known = false;
    w.pile = true;
    w.due = plusDays(1, now);
  }
  touchProgress(key);
  return w;
}

/**
 * The order to practise words in: due and missed ones first, then ones still
 * being learnt (fewest right first), known words last.
 */
export function practiseOrder(key: ChildKey, words: string[], now = new Date()): string[] {
  const today = dayKey(now);
  const p = progressFor(key);
  const rank = (w: string) => {
    const s = p.words[w.toLowerCase()];
    if (!s) return 2;
    if (s.pile || (s.due && s.due <= today && !s.known)) return 0;
    if (s.known) return s.due && s.due <= today ? 3 : 5;
    return 1 + Math.min(0.9, s.right / 10);
  };
  return [...words].sort((a, b) => rank(a) - rank(b));
}

/** Spelling lists with a test in the next few days: they get a quest slot. */
export function testSoon(key: ChildKey, now = new Date(), days = 4): WordList | null {
  const today = dayKey(now), until = plusDays(days, now);
  return activeLists(key, 'spelling').filter((l) => l.testDate && l.testDate >= today && l.testDate <= until).sort((a, b) => (a.testDate! < b.testDate! ? -1 : 1))[0] ?? null;
}

// ---------------------------------------------------------------- the school's own lists

/** The school word lists, built in. Each child gets theirs once, with a fixed id (so tablets never add it twice, and a grown-up can switch it off or delete it). */
export interface SchoolList { id: string; child: ChildKey; kind: WordList['kind']; name: string; words: () => string[]; sentences?: Record<string, string> }

export function addSchoolLists(lists: SchoolList[]): void {
  let changed = false;
  for (const s of lists) {
    if (!fam().family.children.some((c) => c.key === s.child)) continue;
    if (fam().lists.some((l) => l.id === s.id)) continue;
    fam().lists.push({ id: s.id, child: s.child, kind: s.kind, name: s.name, words: s.words(), ...(s.sentences ? { sentences: { ...s.sentences } } : {}), active: true, createdAt: nowIso(), updatedAt: nowIso() });
    changed = true;
  }
  if (changed) saveFamily();
}
