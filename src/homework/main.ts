/**
 * Homework Hub: each child's own classroom. Opened from the family launcher
 * (?child=ezra) or by the train back from Brick Town (&arrive=train).
 */
import '../ui/styles.css';
import { initAudio } from '../core/audio';
import { input } from '../core/input';
import { applyCalm, calmFrom } from '../core/calm';
import { homeworkCalm } from '../family/calmLink';
import { initState } from '../core/state';
import { rotatePrompt } from '../ui/rotate';
import { child } from '../family/family';
import { grownupsGate } from '../family/gate';
import { familySettings } from '../family/settingsPanel';
import { go, registerSW, startSync } from '../family/sync';
import { classroom } from './classroom';
import { avatarFor } from './look';
import { loadAnimals } from '../core/avatarParts';
import { addSchoolLists, moveOldSpellings } from '../family/wordLists';
import { SCHOOL_SPELL } from './spell/workshop';
import { SCHOOL } from './detective/agency';
import { installDismiss } from '../ui/dismiss';
import { perfReadout } from '../core/perf';

installDismiss();
perfReadout();

const root = document.getElementById('app')!;
initState();
initAudio();
input.attach();
rotatePrompt(document.body);
registerSW();
startSync();

const params = new URLSearchParams(location.search);
moveOldSpellings();
addSchoolLists([...SCHOOL, ...SCHOOL_SPELL]);
const c = child(params.get('child'));
if (!c) go('launcher');
else {
  calmFrom(() => !!homeworkCalm(c.key));
  applyCalm();
  // Tidy the address so a reload doesn't replay the arrival
  if (params.has('arrive')) history.replaceState(null, '', location.pathname + `?child=${encodeURIComponent(c.key)}${params.has('test') ? '&test' : ''}`);
  const open = (arrived: boolean) => classroom(root, {
    child: c,
    arrived,
    onLeave: (to) => (to === 'bricktown' ? go('bricktown', { child: c.key, arrive: 'train' }) : go('launcher', { child: c.key })),
    onGrownups: () => grownupsGate(root.firstElementChild as HTMLElement, () => familySettings(root.firstElementChild as HTMLElement, () => {}, c.key)),
  });
  // Their own animal first (a small file, and never a long wait)
  void loadAnimals([avatarFor(c).animal], 2500).then(() => open(params.get('arrive') === 'train'));
}

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
