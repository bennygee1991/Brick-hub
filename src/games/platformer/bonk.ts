/** Does B do a Bolt Bonk (in the air) or a spin (on the ground)? Works at any height, so levels can go below zero. */
export function canBonk(o: { grounded: boolean; bonking: boolean; airTime: number; above: number; rising: number }): boolean {
  return !o.grounded && !o.bonking && (o.airTime > 0.08 || o.above > 0.6) && o.rising < 8;
}
