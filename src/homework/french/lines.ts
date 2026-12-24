/**
 * Every French line the town can say, so each has a recorded clip
 * (scripts/french-audio.mjs makes them). A test plays every activity and checks
 * nothing is said that isn't here. A child's own name is never in a clip: "Je
 * m'appelle" is recorded, and the tablet says the name.
 */
import { ANIMALS, FAMILY, FOOD, FOOD_PLURAL, FRUIT, FRUIT_PLURAL, LIKES, NUMBERS, PLACES, THEIRS, bareFamily, colouredAnimals, sentenceText, setItems, type PlaceId } from './words';
import { lineKey } from '../../core/frenchClips';

export const MY_NAME = "Je m'appelle";

const NAME = 'NAME';
const COMMON = ['Bonjour !', 'Très bien !', 'Parfait !', 'Bravo !', 'Merci !', 'Oui !', 'Non !'];
/** Said out in the town: the list, and the postcard for finishing it. */
export const TOWN_LINES = ['La liste de Lucie', "C'est fait !", 'Merci !', 'À demain !', 'À bientôt !', 'Bonne journée !'];

/** What is only said in one place's job. */
const JOB: Record<PlaceId, () => string[]> = {
  ecole: () => ['Bonjour Lucie !', 'Au revoir !', 'Au revoir Lucie !', 'Comment ça va ?', "Bonjour ! Comment tu t'appelles ?", 'Tu as quel âge ?', "Qu'est-ce que tu aimes ?", MY_NAME,
    ...NUMBERS.slice(5, 15).map((n) => `J'ai ${n} ans`), ...LIKES.map((l) => l.fr)],
  boulangerie: () => ['Bonjour ! Vous désirez ?', ...FOOD.flatMap((f) => [2, 3].map((n) => `Achète ${NUMBERS[n]} ${FOOD_PLURAL[f.fr]}`)), 'Voilà ! Merci !', 'Voilà ! Merci, au revoir !', ...FOOD.flatMap((f) => [`${f.fr} !`, `Je voudrais ${f.fr}, s'il vous plaît.`])],
  marche: () => [...NUMBERS.slice(0, 11), ...FRUIT.flatMap((f) => [`Non, ${f.fr}.`,
    ...[2, 3, 5].map((n) => `${NUMBERS[n]} ${FRUIT_PLURAL[f.fr]} !`),
    ...[4, 6, 7].map((n) => `Je voudrais ${NUMBERS[n]} ${FRUIT_PLURAL[f.fr]}, s'il vous plaît.`),
    ...[2, 3, 4, 5, 6, 7].map((n) => `${NUMBERS[n]} ${FRUIT_PLURAL[f.fr]}. Merci !`)])],
  parc: () => ['Non, écoute !', ...[...ANIMALS.map((x) => x.fr), ...colouredAnimals().map((x) => x.label)].flatMap((a) => [`Trouve ${a} !`, `Bravo ! C'est ${a}.`])],
  gare: () => ['Tournez à gauche !', 'Tournez à droite !', 'Allez tout droit !', 'Voilà la gare !'],
  maison: () => ['Qui est-ce ?', ...FAMILY.flatMap((f) => [`Où est ${f.fr} ?`, THEIRS[f.fr] ?? `C'est ${bareFamily(f.fr)}`])],
};

/** Everything a place can say, to fetch on the way to its door. */
export function placeLines(id: PlaceId): string[] {
  const p = PLACES.find((x) => x.id === id)!;
  return [p.name, ...COMMON, ...p.sets.flatMap((s) => setItems(s, false, NAME).map((i) => i.fr)), ...p.sentences(NAME).flatMap((s) => [...s.tiles, sentenceText(s.tiles)]), ...JOB[id]()]
    .filter((t) => !t.includes(NAME) && /\p{L}/u.test(t)).map((t) => t.replace(/…/g, '').trim());
}
/** Every line, once each, in order. */
export function frenchLines(): string[] {
  const out = new Map<string, string>();
  for (const t of [...PLACES.flatMap((p) => placeLines(p.id)), ...NUMBERS, ...TOWN_LINES]) if (!out.has(lineKey(t))) out.set(lineKey(t), t);
  return [...out.values()].sort((a, b) => a.localeCompare(b, 'fr'));
}
