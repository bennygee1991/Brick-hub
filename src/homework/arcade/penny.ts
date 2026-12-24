/** What Penny says on the arcade floor. Short and warm: never "wrong", never about being slow. */
import type { Rng } from '../questions';

const YOUNG = ['Ding-ding! Welcome back!', 'Pick a game!', 'Hello! Which one shall we play?', "I've polished all the buttons. Pick a game!", 'Round and round and here you are! What shall we play?'];
const OLDER = ['Ding-ding! Welcome back!', 'Which cabinet today?', 'Good to see you. Fancy beating your own best?', "I've polished every button in the arcade. Which one first?", 'Round and round and here you are! Which cabinet shall we play?'];

export const FIRST = {
  young: "Hi! I'm Penny. Welcome to the Learning Arcade! Pick a game.",
  older: "Hello! I'm Penny. Welcome to the Learning Arcade. Pick a cabinet, warm up, then see if you can beat your own best!",
};

export function greeting(o: { young: boolean; played: boolean; tokens: number; r: Rng }): string {
  if (!o.played) return o.young ? FIRST.young : FIRST.older;
  const lines = [...(o.young ? YOUNG : OLDER)];
  if (o.tokens > 0) lines.push(`You've got ${o.tokens} ${o.tokens === 1 ? 'token' : 'tokens'} in your jar. Ding-ding!`);
  return lines[Math.floor(o.r() * lines.length)];
}

export const JAR_FULL = 'Your token jar is full for today. Come back tomorrow for more!';
