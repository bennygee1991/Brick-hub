/** The French word topics (numbers, greetings, colours, how are you, names), used by French Town. */
export interface FrenchItem {
  fr: string;
  en: string;
  /** Say it like this (for English readers). */
  sound: string;
  pic: string;
}
export interface FrenchTopic { id: string; name: string; fr: string; colour: string; icon: string; items: (name: string) => FrenchItem[] }

const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const face = (mouth: string, extra = '', colour = '#FFD84D') => svg(`<circle cx="32" cy="32" r="26" fill="${colour}" stroke="#C98A12" stroke-width="3"/><circle cx="23" cy="27" r="3.5" fill="#2F3B52"/><circle cx="41" cy="27" r="3.5" fill="#2F3B52"/>${mouth}${extra}`);
const dots = (n: number) => {
  let b = `<text x="32" y="30" font-size="26" font-weight="700" text-anchor="middle" fill="#3B5BDB">${n}</text>`;
  for (let k = 0; k < n; k++) b += `<circle cx="${10 + (k % 5) * 11}" cy="${42 + Math.floor(k / 5) * 11}" r="4.2" fill="#E5484D"/>`;
  return svg(b);
};
const swatch = (c: string) => svg(`<path d="M32 6c14 0 26 10 26 22 0 9-7 12-13 11-5-1-8 3-6 8 2 6-2 11-8 11C17 58 6 46 6 32 6 17 17 6 32 6z" fill="${c}" stroke="#2F3B52" stroke-width="3"/>`);
const bubble = (inner: string) => svg(`<path d="M8 10h48a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H26l-12 10v-10H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#fff" stroke="#3B5BDB" stroke-width="3"/>${inner}`);

export const FRENCH_TOPICS: FrenchTopic[] = [
  {
    id: 'numbers', name: 'Numbers', fr: 'Les nombres', colour: '#3B5BDB', icon: dots(3),
    items: () => [
      ['un', 'one', 'uh'], ['deux', 'two', 'duh'], ['trois', 'three', 'twah'], ['quatre', 'four', 'katr'], ['cinq', 'five', 'sank'],
      ['six', 'six', 'seess'], ['sept', 'seven', 'set'], ['huit', 'eight', 'weet'], ['neuf', 'nine', 'nuhf'], ['dix', 'ten', 'deess'],
    ].map(([fr, en, sound], k) => ({ fr, en, sound, pic: dots(k + 1) })),
  },
  {
    id: 'greetings', name: 'Hello and goodbye', fr: 'Bonjour !', colour: '#F28C28',
    icon: svg(`<circle cx="32" cy="32" r="14" fill="#FFD84D"/><g stroke="#F5A524" stroke-width="4" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6"/></g>`),
    items: () => [
      { fr: 'Bonjour', en: 'Hello', sound: 'bon-zhoor', pic: svg(`<circle cx="32" cy="34" r="14" fill="#FFD84D"/><g stroke="#F5A524" stroke-width="4" stroke-linecap="round"><path d="M32 8v8M8 34h8M48 34h8M15 17l6 6M43 23l6-6"/></g><path d="M4 56h56" stroke="#7BC74D" stroke-width="6"/>`) },
      { fr: 'Salut', en: 'Hi', sound: 'sa-loo', pic: svg(`<path d="M22 54V26a4 4 0 0 1 8 0v14V14a4 4 0 0 1 8 0v26V18a4 4 0 0 1 8 0v24c0 8-6 14-14 14h-2c-6 0-10-4-12-8l-6-10c-2-4 3-7 6-4l4 4" fill="#FFD7B5" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/><path d="M50 8q6 4 6 10M54 4q8 6 8 14" stroke="#3B5BDB" stroke-width="3" fill="none" stroke-linecap="round"/>`) },
      { fr: 'Au revoir', en: 'Goodbye', sound: 'oh ruh-vwah', pic: svg(`<rect x="10" y="8" width="28" height="50" rx="3" fill="#A86B3C"/><circle cx="32" cy="34" r="2.5" fill="#FFD84D"/><path d="M42 50V30a3 3 0 0 1 6 0v8V20a3 3 0 0 1 6 0v18V24a3 3 0 0 1 6 0v18" stroke="#C98A12" stroke-width="3" fill="#FFD7B5"/>`) },
      { fr: 'Bonsoir', en: 'Good evening', sound: 'bon-swah', pic: svg(`<rect x="0" y="0" width="64" height="64" rx="10" fill="#FF8A5C"/><circle cx="32" cy="46" r="14" fill="#FFD84D"/><rect x="0" y="46" width="64" height="18" fill="#5B3FA8"/>`) },
      { fr: 'Bonne nuit', en: 'Good night', sound: 'bon nwee', pic: svg(`<rect x="0" y="0" width="64" height="64" rx="10" fill="#23324A"/><path d="M40 12a16 16 0 1 0 12 26 13 13 0 0 1-12-26z" fill="#FFF3C4"/><text x="14" y="24" font-size="14" fill="#fff">z</text><text x="20" y="14" font-size="10" fill="#fff">z</text>`) },
      { fr: 'Merci', en: 'Thank you', sound: 'mair-see', pic: svg(`<path d="M32 54C10 40 6 28 12 18c5-8 16-8 20 2 4-10 15-10 20-2 6 10 2 22-20 36z" fill="#F2729B" stroke="#C94F78" stroke-width="3"/>`) },
      { fr: 'S\'il te plaît', en: 'Please', sound: 'seel tuh play', pic: svg(`<path d="M30 56V24c0-6-10-6-10 0v14l-4-6c-3-4-9-1-7 3l9 16c2 5 6 9 12 9zM34 56V24c0-6 10-6 10 0v14l4-6c3-4 9-1 7 3l-9 16c-2 5-6 9-12 9z" fill="#FFD7B5" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`) },
    ],
  },
  {
    id: 'colours', name: 'Colours', fr: 'Les couleurs', colour: '#E5484D', icon: swatch('#E5484D'),
    items: () => ([
      ['rouge', 'red', 'roozh', '#E5484D'], ['bleu', 'blue', 'bluh', '#3B5BDB'], ['vert', 'green', 'vair', '#4E9A2A'], ['jaune', 'yellow', 'zhone', '#FFD84D'],
      ['orange', 'orange', 'o-ronzh', '#F28C28'], ['rose', 'pink', 'roz', '#FF8FB8'], ['violet', 'purple', 'vee-o-lay', '#8B5CF6'], ['noir', 'black', 'nwahr', '#22232B'],
      ['blanc', 'white', 'blon', '#FFFFFF'], ['marron', 'brown', 'ma-ron', '#8A5A2B'], ['gris', 'grey', 'gree', '#94A3B8'],
    ] as const).map(([fr, en, sound, c]) => ({ fr, en, sound, pic: swatch(c) })),
  },
  {
    id: 'howareyou', name: 'How are you?', fr: 'Comment ça va ?', colour: '#7BC74D', icon: face(`<path d="M20 40q12 10 24 0" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/>`),
    items: () => [
      { fr: 'Comment ça va ?', en: 'How are you?', sound: 'ko-mon sa va', pic: face(`<ellipse cx="32" cy="44" rx="5" ry="6" fill="#2F3B52"/>`, `<text x="50" y="18" font-size="20" font-weight="700" fill="#3B5BDB">?</text>`) },
      { fr: 'Ça va bien, merci', en: 'I\'m fine, thank you', sound: 'sa va bee-an, mair-see', pic: face(`<path d="M20 40q12 10 24 0" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/>`) },
      { fr: 'Super !', en: 'Great!', sound: 'soo-pair', pic: face(`<path d="M18 38q14 16 28 0z" fill="#2F3B52"/>`, `<path d="M8 8l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" fill="#F28C28"/>`) },
      { fr: 'Comme ci, comme ça', en: 'So-so', sound: 'kom see, kom sa', pic: face(`<path d="M21 43h22" stroke="#2F3B52" stroke-width="4" stroke-linecap="round"/>`) },
      { fr: 'Ça ne va pas', en: 'Not good', sound: 'sa nuh va pa', pic: face(`<path d="M20 46q12-10 24 0" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/>`, '', '#BFE6FF') },
      { fr: 'Et toi ?', en: 'And you?', sound: 'ay twah', pic: svg(`<path d="M6 36h26l-6-8 4-3 14 13-14 13-4-3 6-8H6z" fill="#7BC74D" stroke="#4E9A2A" stroke-width="2"/><circle cx="52" cy="38" r="9" fill="#FFD84D" stroke="#C98A12" stroke-width="3"/>`) },
    ],
  },
  {
    id: 'names', name: 'My name is…', fr: 'Je m\'appelle…', colour: '#8B5CF6', icon: bubble(`<rect x="14" y="20" width="36" height="14" rx="4" fill="#C9A7FF"/>`),
    items: (name) => [
      { fr: 'Comment tu t\'appelles ?', en: 'What\'s your name?', sound: 'ko-mon too ta-pell', pic: bubble(`<text x="32" y="38" font-size="24" font-weight="700" text-anchor="middle" fill="#3B5BDB">?</text>`) },
      { fr: `Je m'appelle ${name}`, en: `My name is ${name}`, sound: `zhuh ma-pell ${name}`, pic: svg(`<rect x="6" y="16" width="52" height="34" rx="6" fill="#E5484D"/><rect x="10" y="28" width="44" height="18" rx="3" fill="#fff"/><text x="32" y="26" font-size="9" font-weight="700" text-anchor="middle" fill="#fff">BONJOUR</text><path d="M16 40q6-8 10 0t10 0 10 0" stroke="#3B5BDB" stroke-width="3" fill="none"/>`) },
      { fr: 'Bonjour, je m\'appelle…', en: 'Hello, my name is…', sound: 'bon-zhoor, zhuh ma-pell', pic: bubble(`<circle cx="22" cy="28" r="6" fill="#FFD84D"/><rect x="32" y="22" width="20" height="12" rx="3" fill="#C9A7FF"/>`) },
      { fr: 'Et toi, comment tu t\'appelles ?', en: 'And what\'s your name?', sound: 'ay twah, ko-mon too ta-pell', pic: bubble(`<circle cx="22" cy="28" r="7" fill="#7BC74D"/><text x="42" y="36" font-size="20" font-weight="700" text-anchor="middle" fill="#3B5BDB">?</text>`) },
    ],
  },
];
