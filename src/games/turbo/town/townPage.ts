/**
 * The /turbo-town.html test page: Turbo Town on its own, outside Brick Town.
 * Races open the /turbo-drive.html test page. (?at=<track id> starts outside
 * that circuit's gate.)
 */
import { input } from '../../../core/input';
import { openTown } from './freeRoam';
import { raceUrl } from './raceUrl';
import { artForTown } from '../art/toys';

input.attach();
await artForTown();
openTown(document.getElementById('app')!, {
  at: new URLSearchParams(location.search).get('at'),
  onRace: (p) => { location.href = raceUrl(p); },
  onExit: () => { location.href = '/'; },
});
