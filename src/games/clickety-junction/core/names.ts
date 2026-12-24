/**
 * Names for the brass plate. Ezra picks a picture. Ebony-Rose may type one:
 * letters and spaces, up to 12, checked here on the tablet against a short
 * list of rude words. Nothing typed leaves the home server.
 */
export const PLATE_NAMES = ['Puffin', 'Bramble', 'Sunny', 'Pebble', 'Comet', 'Clover', 'Acorn', 'Bluebell', 'Biscuit', 'Button', 'Skipper', 'Conker'] as const;
export const NAME_MOST = 12;

/** Rude anywhere in a name, however it is spaced out. */
const ANYWHERE = ['fuck', 'shit', 'bitch', 'bastard', 'wank', 'bollock', 'cunt', 'piss', 'dickhead', 'twat', 'arsehole', 'asshole', 'nigg', 'faggot', 'slut', 'whore', 'penis', 'vagina', 'boob', 'bugger'];
/** Rude only as a whole word (they hide harmlessly inside others, like Grassy or Scrap). */
const WHOLE = ['arse', 'ass', 'bum', 'bums', 'crap', 'cock', 'dick', 'fart', 'farts', 'poo', 'poop', 'wee', 'willy', 'tit', 'tits', 'sex', 'sexy', 'stupid', 'idiot', 'hate', 'kill', 'die', 'dead', 'damn', 'hell', 'nazi', 'gay', 'fat', 'ugly', 'dumb', 'loser', 'butt'];

/** Tidied up, or null when it can't go on an engine. */
export function plateName(typed: string): string | null {
  const s = typed.replace(/\s+/g, ' ').trim();
  if (!s || s.length > NAME_MOST || !/^[A-Za-z ]+$/.test(s)) return null;
  const low = s.toLowerCase();
  // Doubled letters and spaces don't hide a rude word
  const squash = low.replace(/ /g, ''), single = squash.replace(/(.)\1+/g, '$1');
  if (ANYWHERE.some((w) => squash.includes(w) || single.includes(w.replace(/(.)\1+/g, '$1')))) return null;
  if (low.split(' ').some((w) => WHOLE.includes(w)) || WHOLE.includes(squash)) return null;
  return low.replace(/(^| )[a-z]/g, (c) => c.toUpperCase());
}
