/**
 * Every speech box, hint bubble and toast can be tapped (or clicked) away.
 * One listener for the whole page, so each game's bubbles work the same way.
 * Tapping a box also stops it being read aloud.
 */
import { hush } from '../core/speak';

/** Boxes that slide in and out with an `on` class. */
const SLIDING = '.ds-bubble, .turbo-bubble';
/** Boxes shown with an inline display style. */
const INLINE = '.pip-bubble';
/** Boxes removed once read. */
const GONE = '.toast';
export const DISMISSABLE = `${SLIDING}, ${INLINE}, ${GONE}`;

export function dismiss(el: HTMLElement): void {
  if (el.matches(GONE)) el.remove();
  else if (el.matches(INLINE)) el.style.display = 'none';
  else el.classList.remove('on');
  hush();
}

let installed = false;
export function installDismiss(doc: Document = document): void {
  if (installed) return;
  installed = true;
  doc.addEventListener('pointerdown', (e) => {
    const el = (e.target as HTMLElement | null)?.closest?.(DISMISSABLE) as HTMLElement | null;
    // "Say it again" works from inside a box without putting it away
    // (and a box nobody has heard yet is read aloud by the first tap)
    if (!el || (e.target as HTMLElement).closest('.say-again, [data-tap-to-hear]')) return;
    e.preventDefault();
    e.stopPropagation();
    dismiss(el);
  }, true);
}
