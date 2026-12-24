/**
 * French Town's words, by place. Each word has its French, the English, a
 * "say it like" guide for English readers and a picture. Sentences for the
 * Year 3 sentence builder are lists of word tiles in the right order.
 *
 * Year R (Ezra) gets the `young` words only; Year 3 (Ebony-Rose) gets them all.
 */
import { FRENCH_TOPICS, type FrenchItem } from './topics';
import * as A from './art';

export type { FrenchItem };
/** Lucie, Monsieur Miette the baker, Madame Prune at the market and Monsieur Tic-Tac the station master. */
export type KeeperId = 'lucie' | 'miette' | 'prune' | 'tictac';
export type PlaceId = 'ecole' | 'boulangerie' | 'marche' | 'parc' | 'gare' | 'maison';

export interface WordSet { id: string; name: string; fr: string; items: (name: string) => FrenchItem[]; young?: boolean; youngCount?: number }
export interface Sentence { tiles: string[]; en: string; pic: string }

export const NUMBERS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'];

const topic = (id: string) => FRENCH_TOPICS.find((t) => t.id === id)!;
const w = (fr: string, en: string, sound: string, pic: string): FrenchItem => ({ fr, en, sound, pic });

export const FOOD: FrenchItem[] = [
  w('un croissant', 'a croissant', 'uh krwah-son', A.CROISSANT),
  w('un pain au chocolat', 'a chocolate pastry', 'uh pan oh shoko-lah', A.PAIN_CHOC),
  w('une baguette', 'a baguette (a long loaf)', 'oon ba-get', A.BAGUETTE),
  w('un gâteau', 'a cake', 'uh ga-toh', A.GATEAU),
  w('une tarte aux fraises', 'a strawberry tart', 'oon tart oh frez', A.TARTE),
  w('un macaron', 'a macaron', 'uh ma-ka-ron', A.MACARON),
];

/** More than one of each ("deux croissants"). */
export const FOOD_PLURAL: Record<string, string> = {
  'un croissant': 'croissants', 'un pain au chocolat': 'pains au chocolat', 'une baguette': 'baguettes', 'un gâteau': 'gâteaux', 'une tarte aux fraises': 'tartes aux fraises', 'un macaron': 'macarons',
};

export const FRUIT: FrenchItem[] = [
  w('une pomme', 'an apple', 'oon pom', A.POMME),
  w('une banane', 'a banana', 'oon ba-nan', A.BANANE),
  w('une fraise', 'a strawberry', 'oon frez', A.FRAISE),
  w('une poire', 'a pear', 'oon pwahr', A.POIRE),
  w('une orange', 'an orange', 'oon o-ronzh', A.ORANGE_FRUIT),
  w('des cerises', 'some cherries', 'day suh-reez', A.CERISES),
];
/** Plural names for the market ("trois pommes"). */
export const FRUIT_PLURAL: Record<string, string> = {
  'une pomme': 'pommes', 'une banane': 'bananes', 'une fraise': 'fraises', 'une poire': 'poires', 'une orange': 'oranges', 'des cerises': 'cerises',
};
export const FRUIT_ONE: Record<string, string> = {
  'une pomme': 'une pomme', 'une banane': 'une banane', 'une fraise': 'une fraise', 'une poire': 'une poire', 'une orange': 'une orange', 'des cerises': 'une cerise',
};

export const ANIMALS: FrenchItem[] = [
  w('le chien', 'the dog', 'luh shee-an', A.animalPic('chien')),
  w('le chat', 'the cat', 'luh shah', A.animalPic('chat')),
  w('le canard', 'the duck', 'luh ka-nar', A.animalPic('canard')),
  w("l'oiseau", 'the bird', 'lwah-zoh', A.animalPic('oiseau')),
  w('le lapin', 'the rabbit', 'luh la-pan', A.animalPic('lapin')),
  w('le poisson', 'the fish', 'luh pwah-son', A.animalPic('poisson')),
];

/** The Year 3 park: two colours of each animal ("le chat noir"). */
const COL: Record<string, [string, string, string]> = {
  noir: ['#23324A', 'noir', 'black'], blanc: ['#FFFFFF', 'blanc', 'white'], marron: ['#A86B3C', 'marron', 'brown'], gris: ['#94A3B8', 'gris', 'grey'],
  jaune: ['#FFD84D', 'jaune', 'yellow'], bleu: ['#3B5BDB', 'bleu', 'blue'], rouge: ['#E5484D', 'rouge', 'red'], vert: ['#4E9A2A', 'vert', 'green'], orange: ['#F5A524', 'orange', 'orange'],
};
const PAIRS: [A.AnimalKind, [string, string]][] = [['chien', ['noir', 'marron']], ['chat', ['noir', 'orange']], ['canard', ['jaune', 'blanc']], ['oiseau', ['bleu', 'rouge']], ['lapin', ['blanc', 'gris']], ['poisson', ['orange', 'vert']]];
export const colouredAnimals = () => PAIRS.flatMap(([k, cols], i) => cols.map((c) => ({
  k, col: c, label: `${ANIMALS[i].fr} ${COL[c][1]}`, en: `the ${COL[c][2]} ${ANIMALS[i].en.replace('the ', '')}`, art: A.animalPic(k, COL[c][0]) })));

/** La famille Lapin: dressed and standing up, so nobody mistakes them for le lapin in the park. */
export const FAMILY: FrenchItem[] = [
  w('maman', 'mum', 'ma-mon', A.rabbitPic({ fur: '#D9A066', top: '#F2729B', beads: true })),
  w('papa', 'dad', 'pa-pa', A.rabbitPic({ fur: '#A86B3C', top: '#3BA7E8', tie: true })),
  w('le bébé', 'the baby', 'luh bay-bay', A.rabbitPic({ fur: '#FFF8EC', top: '#FFD84D', baby: true })),
  w('le frère', 'the brother', 'luh frair', A.rabbitPic({ fur: '#94A3B8', top: '#7BC74D', small: true, flop: true })),
  w('la sœur', 'the sister', 'la sur', A.rabbitPic({ fur: '#D9A066', top: '#8B5CF6', small: true, bow: true })),
  w('grand-mère', 'grandma', 'gron-mair', A.rabbitPic({ fur: '#CBD5E1', top: '#2EC4B6', glasses: true, bun: true })),
  w('grand-père', 'grandad', 'gron-pair', A.rabbitPic({ fur: '#CBD5E1', top: '#F5A524', glasses: true, whiskers: true })),
];

/** Said when the right person has been found. */
export const THEIRS: Record<string, string> = { maman: "C'est ma maman", papa: "C'est mon papa", 'le bébé': "C'est le bébé", 'le frère': "C'est mon frère", 'la sœur': "C'est ma sœur", 'grand-mère': "C'est ma grand-mère", 'grand-père': "C'est mon grand-père" };
export const bareFamily = (f: string) => f.replace(/^(le|la) /, '');

export const DIRECTIONS: FrenchItem[] = [
  w('à gauche', 'left', 'ah gohsh', A.LEFT),
  w('à droite', 'right', 'ah drwat', A.RIGHT),
  w('tout droit', 'straight on', 'too drwah', A.STRAIGHT),
  w('le train', 'the train', 'luh tran', A.TRAIN),
  w('le billet', 'the ticket', 'luh bee-yay', A.BILLET),
  w('la gare', 'the station', 'la gar', A.GARE),
];

export const LIKES: FrenchItem[] = [
  w("J'aime les chats", 'I like cats', 'zhem lay shah', A.animalPic('chat')),
  w("J'aime les chiens", 'I like dogs', 'zhem lay shee-an', A.animalPic('chien')),
  w("J'aime le foot", 'I like football', 'zhem luh foot', A.FOOT),
  w("J'aime la musique", 'I like music', 'zhem la moo-zeek', A.MUSIQUE),
  w("J'aime le dessin", 'I like drawing', 'zhem luh day-san', A.DESSIN),
  w("J'aime les fraises", 'I like strawberries', 'zhem lay frez', A.FRAISE),
];

export const COLOURS = topic('colours');

export interface Place {
  id: PlaceId;
  name: string;
  /** What Ezra hears (the French name), and the English. */
  fr: string;
  en: string;
  colour: string;
  sign: string;
  /** Lucie's welcome, in English, then the place in French. */
  hello: { young: string; older: string };
  sets: WordSet[];
  sentences: (name: string) => Sentence[];
  /** Who looks after it: they say what is said here. */
  keeper: KeeperId;
  /** The little job to do here. */
  job: { young: string; older: string };
}

export const PLACES: Place[] = [
  {
    id: 'ecole', name: "L'école", fr: "l'école", en: 'the school', colour: '#E5484D', sign: A.SIGN.ecole, keeper: 'lucie',
    hello: { young: 'This is the school! Let\'s say hello in French.', older: 'Welcome to the school. Here you can say hello, count, and introduce yourself.' },
    sets: [
      { ...topic('greetings'), young: true, youngCount: 3 },
      { ...topic('howareyou'), young: true, youngCount: 3 },
      { ...topic('numbers'), young: true, youngCount: 5 },
      topic('names'),
    ].map((t) => ({ id: t.id, name: t.name, fr: t.fr, items: t.items, young: (t as WordSet).young, youngCount: (t as WordSet).youngCount })),
    sentences: (name) => [
      { tiles: ['Je', "m'appelle", name], en: `My name is ${name}.`, pic: topic('names').icon },
      { tiles: ['Bonjour', 'Lucie', '!'], en: 'Hello Lucie!', pic: LUCIE_SMALL() },
      { tiles: ['Ça', 'va', 'bien', 'merci'], en: 'I am fine, thank you.', pic: topic('howareyou').icon },
      { tiles: ["J'aime", 'les', 'chats'], en: 'I like cats.', pic: A.animalPic('chat') },
    ],
    job: { young: 'Say hello to Lucie', older: 'Introduce yourself to Lucie' },
  },
  {
    id: 'boulangerie', name: 'La boulangerie', fr: 'la boulangerie', en: 'the bakery', colour: '#F5A524', sign: A.SIGN.boulangerie, keeper: 'miette',
    hello: { young: 'Mmm, the bakery! Let\'s buy something yummy.', older: 'The bakery smells lovely! Learn the cakes and breads, then ask for what you would like.' },
    sets: [{ id: 'food', name: 'Bread and cakes', fr: 'Le pain et les gâteaux', items: () => FOOD, young: true, youngCount: 4 }],
    sentences: () => [
      { tiles: ['Je', 'voudrais', 'un', 'croissant', "s'il vous plaît"], en: 'I would like a croissant, please.', pic: A.CROISSANT },
      { tiles: ['Je', 'voudrais', 'une', 'baguette', "s'il vous plaît"], en: 'I would like a baguette, please.', pic: A.BAGUETTE },
      { tiles: ['Je', 'voudrais', 'un', 'gâteau', "s'il vous plaît"], en: 'I would like a cake, please.', pic: A.GATEAU },
    ],
    job: { young: 'Help the baker', older: 'Buy what each customer wants' },
  },
  {
    id: 'marche', name: 'Le marché', fr: 'le marché', en: 'the market', colour: '#7BC74D', sign: A.SIGN.marche, keeper: 'prune',
    hello: { young: 'The market! Let\'s count some fruit.', older: 'At the market, learn the fruit, then buy the right number of each.' },
    sets: [{ id: 'fruit', name: 'Fruit', fr: 'Les fruits', items: () => FRUIT, young: true, youngCount: 4 }],
    sentences: () => [
      { tiles: ['Je', 'voudrais', 'trois', 'pommes'], en: 'I would like three apples.', pic: A.POMME },
      { tiles: ['Je', 'voudrais', 'deux', 'bananes'], en: 'I would like two bananas.', pic: A.BANANE },
      { tiles: ['Cinq', 'fraises', "s'il vous plaît"], en: 'Five strawberries, please.', pic: A.FRAISE },
    ],
    job: { young: 'Fill the basket', older: 'Do the shopping' },
  },
  {
    id: 'parc', name: 'Le parc', fr: 'le parc', en: 'the park', colour: '#2EC4B6', sign: A.SIGN.parc, keeper: 'lucie',
    hello: { young: 'The park! Can you find the animals?', older: 'In the park, learn the animals and the colours. In French, the colour comes after the animal: un chat noir.' },
    sets: [
      { id: 'animals', name: 'Animals', fr: 'Les animaux', items: () => ANIMALS, young: true, youngCount: 4 },
      { id: 'colours', name: 'Colours', fr: 'Les couleurs', items: COLOURS.items, young: true, youngCount: 5 },
    ],
    sentences: () => [
      { tiles: ['Le', 'chat', 'est', 'noir'], en: 'The cat is black.', pic: A.animalPic('chat', '#22232B') },
      { tiles: ['Je', 'vois', 'un', 'canard'], en: 'I can see a duck.', pic: A.animalPic('canard') },
      { tiles: ['Le', 'lapin', 'est', 'blanc'], en: 'The rabbit is white.', pic: A.animalPic('lapin') },
    ],
    job: { young: 'Find the animals', older: 'Find the right animal' },
  },
  {
    id: 'gare', name: 'La gare', fr: 'la gare', en: 'the station', colour: '#3B5BDB', sign: A.SIGN.gare, keeper: 'tictac',
    hello: { young: 'The station! Left or right? Let\'s find the way.', older: 'At the station, learn left, right and straight on, then follow the directions.' },
    sets: [{ id: 'directions', name: 'Directions', fr: 'Les directions', items: () => DIRECTIONS, young: true, youngCount: 3 }],
    sentences: () => [
      { tiles: ['Tournez', 'à', 'gauche'], en: 'Turn left.', pic: A.LEFT },
      { tiles: ['Allez', 'tout', 'droit'], en: 'Go straight on.', pic: A.STRAIGHT },
      { tiles: ['Où', 'est', 'la', 'gare', '?'], en: 'Where is the station?', pic: A.GARE },
    ],
    job: { young: 'Find the way', older: 'Follow the directions' },
  },
  {
    id: 'maison', name: 'La maison', fr: 'la maison', en: 'the house', colour: '#8B5CF6', sign: A.SIGN.maison, keeper: 'lucie',
    hello: { young: 'This is a house. Let\'s meet a family!', older: 'Meet a French family, and learn how to say who is who.' },
    sets: [{ id: 'family', name: 'The family', fr: 'La famille', items: () => FAMILY, young: true, youngCount: 3 }],
    sentences: () => [
      { tiles: ['Voici', 'ma', 'maman'], en: 'Here is my mum.', pic: FAMILY[0].pic },
      { tiles: ["J'ai", 'un', 'frère'], en: 'I have a brother.', pic: FAMILY[3].pic },
      { tiles: ["C'est", 'mon', 'papa'], en: 'This is my dad.', pic: FAMILY[1].pic },
    ],
    job: { young: 'Who is who?', older: 'Who is who?' },
  },
];

function LUCIE_SMALL() { return A.LUCIE; }

/** The words a child learns in a set: the first few for Year R, all for Year 3. */
export function setItems(set: WordSet, young: boolean, name: string): FrenchItem[] {
  const all = set.items(name);
  return young ? all.slice(0, set.youngCount ?? all.length) : all;
}
/** The sets a child sees at a place. */
export const setsFor = (p: Place, young: boolean) => p.sets.filter((s) => !young || s.young);
/** Tiles joined into a sentence the voice can say ("Je voudrais un croissant, s'il vous plaît"). */
export const sentenceText = (tiles: string[]) => tiles.join(' ').replace(/ (s'il vous plaît|merci)(?=$|,)/g, ', $1');
