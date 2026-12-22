/**
 * Names children can give the things they make. A typed one is letters only,
 * short, and checked against a small list of words nobody wants on a robot.
 * It is kept on the home server with the rest of their progress, nowhere else.
 */
export const ROBOT_NAMES = ['Rivet', 'Nutmeg', 'Widget', 'Pickle', 'Zippy', 'Bobble', 'Clank', 'Sparky'];
export const NAME_MAX = 10;

/** Rude anywhere in a name. A grown-up can add to either list. */
const NEVER = ['fuck', 'shit', 'cunt', 'bitch', 'bastard', 'wank', 'twat', 'nigg', 'faggot', 'slut', 'whore', 'bollock', 'arsehole', 'asshole', 'penis', 'vagina', 'porn', 'retard', 'nazi'];
/** Rude or unkind by itself, but fine inside another word ("Classic", "Peacock"). */
const ALONE = ['arse', 'ass', 'cock', 'dick', 'prick', 'piss', 'crap', 'damn', 'sex', 'sexy', 'boob', 'boobs', 'tit', 'tits', 'fag', 'spaz', 'paki', 'hate', 'kill', 'die', 'dead', 'stupid', 'idiot', 'dumb', 'ugly', 'loser', 'moron', 'fatty'];

/** Letters only, no longer than it may be, with a capital. */
export const tidyName = (raw: string): string => { const t = raw.replace(/[^a-z]/gi, '').slice(0, NAME_MAX).toLowerCase(); return t && t[0].toUpperCase() + t.slice(1); };
export function nameAllowed(name: string): boolean {
  const t = tidyName(name).toLowerCase(), single = t.replace(/(.)\1+/g, '$1');
  return t.length >= 2 && !NEVER.some((w) => t.includes(w) || single.includes(w.replace(/(.)\1+/g, '$1'))) && !ALONE.includes(t);
}
