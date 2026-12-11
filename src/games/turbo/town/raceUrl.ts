/** The test page address for a race (used by the Turbo Town test pages only). */
import type { RaceParams } from './freeRoam';

export function raceUrl(p: RaceParams): string {
  const u = new URLSearchParams({ track: p.track, layout: p.layout, car: p.car, from: 'town', mode: p.mode });
  if (p.cup) u.set('cup', p.cup);
  if (p.ct) u.set('ct', p.ct);
  if (p.weather) u.set('weather', p.weather);
  return `/turbo-drive.html?${u}`;
}
