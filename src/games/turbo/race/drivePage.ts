/**
 * The /turbo-drive.html test page: one race on its own, outside Brick Town.
 * /turbo-drive.html?car=zoomer&track=sunny&layout=standard&weather=sun&tune=starter&mode=race
 * With &from=town it drives your own car from the wallet and returns to /turbo-town.html.
 */
import { input } from '../../../core/input';
import { openRace } from './testDrive';
import { artForRace } from '../art/toys';
import { trackById } from '../art/trackModel';
import { raceUrl } from '../town/raceUrl';

const q = new URLSearchParams(location.search);
input.attach();
await artForRace(trackById(q.get('track') ?? '').width);
openRace(document.getElementById('app')!, q, {
  fromTown: q.get('from') === 'town',
  onTown: (at) => { location.href = `/turbo-town.html?at=${at}`; },
  onNext: (p) => { location.href = raceUrl(p); },
  onExit: () => { location.href = '/'; },
});
