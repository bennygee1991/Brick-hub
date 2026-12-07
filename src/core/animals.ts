import type { AnimalId } from './types';

export interface AnimalDef {
  id: AnimalId;
  name: string;
  /** Default colour; children can repaint. */
  colour: string;
  /** Second colour for muzzle, belly, ear insides. */
  accent: string;
  ears: 'pointy' | 'round' | 'long' | 'none' | 'horn' | 'fin' | 'antenna' | 'mane';
}

export const ANIMALS: AnimalDef[] = [
  { id: 'fox', name: 'Fox', colour: '#F07B2E', accent: '#FFF4E6', ears: 'pointy' },
  { id: 'panda', name: 'Panda', colour: '#F4F1EA', accent: '#2B2B33', ears: 'round' },
  { id: 'lion', name: 'Lion', colour: '#F5B53C', accent: '#B8621B', ears: 'mane' },
  { id: 'frog', name: 'Frog', colour: '#7BC74D', accent: '#E9F7D4', ears: 'none' },
  { id: 'tiger', name: 'Tiger', colour: '#F59331', accent: '#FFF4E6', ears: 'round' },
  { id: 'rabbit', name: 'Rabbit', colour: '#E9E2EC', accent: '#FFB4C8', ears: 'long' },
  { id: 'koala', name: 'Koala', colour: '#A7AFBD', accent: '#E8EBF0', ears: 'round' },
  { id: 'unicorn', name: 'Unicorn', colour: '#FBF6FF', accent: '#C9A7FF', ears: 'horn' },
  { id: 'octopus', name: 'Octopus', colour: '#F2729B', accent: '#FFD1DF', ears: 'none' },
  { id: 'dragon', name: 'Dragon', colour: '#4CC38A', accent: '#FFE08A', ears: 'fin' },
  { id: 'robot', name: 'Robot', colour: '#7AA7D9', accent: '#FFD84D', ears: 'antenna' },
  { id: 'penguin', name: 'Penguin', colour: '#2F3B52', accent: '#FBFBF8', ears: 'none' },
];

export const PAINTS = [
  '#F07B2E', '#F5B53C', '#FFD84D', '#7BC74D', '#4CC38A', '#3BA7E8',
  '#7AA7D9', '#8B5CF6', '#C9A7FF', '#F2729B', '#E9E2EC', '#2F3B52',
];

export function animal(id: AnimalId): AnimalDef {
  return ANIMALS.find((a) => a.id === id) ?? ANIMALS[0];
}

/** Old prototype avatars were emoji; map them to the nearest animal. */
const EMOJI_TO_ANIMAL: Record<string, AnimalId> = {
  '🦊': 'fox', '🐼': 'panda', '🦁': 'lion', '🐸': 'frog', '🐯': 'tiger', '🐅': 'tiger',
  '🐰': 'rabbit', '🐇': 'rabbit', '🐨': 'koala', '🦄': 'unicorn', '🐙': 'octopus',
  '🐉': 'dragon', '🐲': 'dragon', '🦖': 'dragon', '🦕': 'dragon', '🤖': 'robot', '🐧': 'penguin',
  '🐶': 'fox', '🐱': 'tiger', '🐻': 'koala', '🐵': 'lion', '🐷': 'octopus', '🐮': 'panda',
  '🐔': 'penguin', '🐳': 'octopus', '🐬': 'octopus', '🦋': 'unicorn', '🐝': 'tiger',
  '🚀': 'robot', '👾': 'robot', '⭐': 'unicorn', '🌟': 'unicorn',
};

export function animalFromLegacy(avatar: unknown, index: number): AnimalId {
  if (typeof avatar === 'string') {
    const lower = avatar.toLowerCase();
    const byName = ANIMALS.find((a) => a.id === lower);
    if (byName) return byName.id;
    for (const [emoji, id] of Object.entries(EMOJI_TO_ANIMAL)) {
      if (avatar.includes(emoji)) return id;
    }
  }
  return ANIMALS[index % ANIMALS.length].id;
}
