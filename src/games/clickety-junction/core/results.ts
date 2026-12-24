/** The results card after a drive: what this visit was like. */
export interface Visit { jobs: number; stars: number; starStops: number; /** Jobs with all three stars. */ perfect: number }
export const STAR_STOPS = 'clickety-star-stops';

export function visitResult(v: Visit, coins: number) {
  const stars = v.jobs ? Math.max(1, Math.min(3, Math.floor(v.stars / v.jobs))) : undefined;
  const headline = v.jobs && v.perfect === v.jobs ? 'Star driver!' : v.jobs >= 5 ? 'What a busy day!' : 'Great driving!';
  return { coins, stars, headline, ...(v.jobs ? { score: { board: STAR_STOPS, value: v.starStops, label: 'Star stops' } } : {}) };
}
