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
  { id: 'classic', name: 'Teal Scarf', price: 0, scarf: ['#2EC4B6', '#2EC4B6', '#2EC4B6'], thimble: '#CBD5E1', dimple: '#94A3B8', topper: 'none' },
  { id: 'berry', name: 'Strawberry', price: 30, scarf: ['#E5484D', '#FFFFFF'], thimble: '#E5484D', dimple: '#FFD84D', topper: 'leaf' },
  { id: 'bee', name: 'Bumblebee', price: 50, scarf: ['#FFD84D', '#2F3B52'], thimble: '#F5A524', dimple: '#F5A524', topper: 'feather' },
  { id: 'acorn', name: 'Acorn Cap', price: 70, scarf: ['#86CC63', '#5DB143'], thimble: '#A86B3C', dimple: '#7A5233', topper: 'stalk' },
  { id: 'starry', name: 'Night Sky', price: 90, scarf: ['#2B2F6B', '#2B2F6B', '#FFD84D'], thimble: '#C9A7FF', dimple: '#FFD84D', topper: 'star' },
  { id: 'rainbow', name: 'Rainbow', price: 120, scarf: ['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6'], thimble: '#FFF8EC', dimple: '#F2729B', topper: 'star' },
];

export const outfitById = (id: string): Outfit => OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
