/** Mrs Thimbleby's outfits for Bobbin, bought with Buttons. */

export type OutfitId = 'classic' | 'berry' | 'bee' | 'acorn' | 'starry' | 'rainbow';

export interface Outfit {
  id: OutfitId;
  name: string;
  /** Buttons. */
  price: number;
  /** Scarf stripes, repeated along the scarf. */
  scarf: string[];
  /** Thimble helmet colour and its dimples. */
  thimble: string;
  dimple: string;
  /** A little extra on top. */
  topper: 'none' | 'leaf' | 'stalk' | 'star' | 'feather';
}

export const OUTFITS: Outfit[] = [
  { id: 'classic', name: 'Teal Scarf', price: 0, scarf: ['#2EC4B6', '#2EC4B6', '#1FA396'], thimble: '#C0C7D1', dimple: '#9AA3B2', topper: 'none' },
  { id: 'berry', name: 'Strawberry', price: 30, scarf: ['#F2545B', '#FFFFFF'], thimble: '#F2545B', dimple: '#FFE58A', topper: 'leaf' },
  { id: 'bee', name: 'Bumblebee', price: 50, scarf: ['#FFD23F', '#3A3045'], thimble: '#F5B83D', dimple: '#C98A12', topper: 'feather' },
  { id: 'acorn', name: 'Acorn Cap', price: 70, scarf: ['#7BAE4E', '#5E8F3A'], thimble: '#A0673A', dimple: '#7A4A26', topper: 'stalk' },
  { id: 'starry', name: 'Night Sky', price: 90, scarf: ['#3B4BA8', '#3B4BA8', '#FFE14D'], thimble: '#8B96C9', dimple: '#FFE14D', topper: 'star' },
  { id: 'rainbow', name: 'Rainbow', price: 120, scarf: ['#F2545B', '#F5A524', '#FFD23F', '#7BC74D', '#3BA7E8', '#8B5CF6'], thimble: '#FFF1F6', dimple: '#F2A0C0', topper: 'star' },
];

export const outfitById = (id: string): Outfit => OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
