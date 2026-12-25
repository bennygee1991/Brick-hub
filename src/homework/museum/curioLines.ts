/**
 * Everything Curio says that isn't a fact, grouped by the moment, for both
 * children. He gets excited, muddles along and loves a pun. A line isn't said
 * twice in a visit until its set has run out. A guess is never "wrong", and
 * jokes only come between stages. `{x}` is filled in by the screen.
 */
import type { Two } from '../../discovery/exhibits';

const t = (young: string, older: string): Two => ({ young, older });

export const CURIO_LINES = {
  hello: [
    t('Welcome to the museum! Tap a door!', 'Welcome to the Discovery Museum, {name}! Walk through a door to see what is inside.'),
    t('Hoot hoot! You came back! Tap a door!', 'Hoot hoot, {name}! I was hoping you would come. Which door shall we try?'),
    t('Ooh, hello! Where shall we go?', 'Ooh, hello {name}! I have dusted every case. Well, nearly every case. Where shall we go?'),
  ],
  helloMap: [
    t('Welcome to the museum! Tap a room!', 'Welcome to the Discovery Museum, {name}! Here is the map. Pick a room to visit.'),
    t('Hoot hoot! You came back! Tap a room!', 'Hoot hoot, {name}! Back again? Good. Which room shall we try?'),
  ],
  followMe: [t('Follow me!', 'Follow me! {pack} next.'), t('This way! Come on!', 'This way! {pack} would love a visit.'), t('Hop hop! Over here!', 'Over here! I want to show you {pack}.')],
  nextStage: [t("Let's {do}!", 'Next: {stage}. {about}.'), t("Ready? Let's {do}!", 'Ready for the next bit? {stage}: {about}.')],
  allDone: [t('You did it all! Well done!', "You've finished this exhibit: {pack}. It's on show in My Museum.")],
  rightAnswer: [t('Yes, you found it!', 'Yes, you found it!'), t('Well spotted!', 'Well spotted!'), t('Great looking!', 'Great looking!'), t('Hoot! That is it!', 'Hoot! Sharp eyes!')],
  allFound: [t('You found them all!', 'You found them all!')],
  hint: [t('Look for the glow!', 'Here is a hint. Look for the glow.'), t('Try the shiny one!', 'Stuck? I get stuck too. Try the glowing one.')],
  predictionRight: [t('You guessed right!', 'Your prediction was right!')],
  /** Any other guess: a guess is a good thing to have made. */
  prediction: [
    t("Good guess! Let's see...", 'Good thinking! Scientists test their ideas. Here is what happens:'),
    t("Ooh, good idea! Let's see...", 'I thought that too! Let us find out what really happens:'),
    t("Great guess! Let's look...", 'An interesting idea! Testing it is the best part. Here is what happens:'),
  ],
  experimentStart: [t('Try it out!', 'Experiment'), t("Let's test it!", 'Time to test it')],
  foundOut: [t("Ooh! Here's what we found out.", "Ooh! Here's what we found out."), t('Ooh! Look what we found out!', 'Ooh! Write this down! We found something out.')],
  quizStart: [t('What can you remember?', 'Show me what you remember!'), t('Quiz time! You can do it!', 'Quiz time! Take as long as you like.')],
  quizRight: [t('Yes!', 'Yes!'), t('Well done!', 'Well done!'), t('Brilliant!', 'Brilliant!'), t('You got it!', 'You got it!'), t('Hoot hooray!', 'Hoot hooray!')],
  sticker: [t('You earned the {pack} sticker!', 'You earned the {pack} sticker!')],
  crateArrives: [t('And a crate for you!', 'Pip has a Mystery Crate for you.'), t('Look! Pip brought you a crate!', 'Look what Pip has brought: a Mystery Crate, just for you.')],
  cratesArrive: [t('And two crates for you!', 'Pip has two Mystery Crates for you.')],
  goodbye: [t('Bye bye! Come back soon!', 'Goodbye! Mind the step, and come back soon.'), t('Hoot hoot! See you soon!', 'Hoot hoot! I will keep your exhibits dusted.')],
} satisfies Record<string, Two[]>;
export type Moment = keyof typeof CURIO_LINES;

/** Clean, silly, and about what is in the museum. */
export const JOKES: Two[] = [
  t('Why did the owl come here? To see the hoot-ifacts!', 'Why did the owl go to the museum? To see the hoot-ifacts!'),
  t('What do you call a sleepy bone? Lazy bones!', 'What do you call a skeleton who stays in bed? Lazy bones!'),
  t('What is a skeleton\'s best music? The trom-bone!', 'What instrument does a skeleton play? The trom-bone!'),
  t('Knock knock! Who\'s there? Owls. Owls who? Yes, they do!', 'Knock knock. Who\'s there? Owls. Owls who? Yes, they do!'),
  t('How does the Moon cut its hair? Eclipse it!', 'How does the Moon cut its hair? Eclipse it!'),
  t('What does a planet like to read? Comet books!', 'What does a planet like to read? Comet books!'),
  t('How do you get a baby moon to sleep? Rock-et!', 'How do you get a baby astronaut to sleep? You rock-et!'),
  t('Why did the Sun go to school? To get brighter!', 'Why did the Sun go to school? To get even brighter!'),
  t('What is a rock\'s best treat? Marble cake!', 'What does a rock have for tea? Marble cake!'),
  t('What do rocks like? Rock and roll!', 'What music do pebbles like? Rock and roll, of course!'),
  t('What did one magnet say? I find you very attractive!', 'What did one magnet say to the other? I find you very attractive!'),
  t('What does a cloud wear? Thunder-pants!', 'What does a cloud wear under its coat? Thunder-pants!'),
  t('What falls but never gets hurt? Rain!', 'What falls down all day and never gets hurt? Rain!'),
  t('What bow can you never tie? A rainbow!', 'What kind of bow can nobody tie? A rainbow!'),
  t('What did the big flower say? Hello, bud!', 'What did the big flower say to the little one? Hello there, bud!'),
  t('What does a plant do in maths? It grows square roots!', 'Why was the plant good at maths? It had square roots!'),
  t('Why did the leaf go to the doctor? It felt green!', 'Why did the leaf go to the doctor? It was feeling green!'),
  t('What do tigers sing in the bath? Stripe a tune!', 'Where do tigers do their shopping? At the stripe shop!'),
  t('What time is it when a tiger comes? Time to say hello!', 'What is a tiger\'s favourite day? Chews-day!'),
  t('What key opens a banana? A mon-key!', 'What kind of key opens a banana? A mon-key!'),
  t('What do monkeys do? They hang around!', 'Why do monkeys have so many friends? They love to hang around!'),
  t('What says squeak and sleeps all day? A ham-snorer!', 'What do you call a hamster who sleeps all day? A ham-snore!'),
  t('How does an octopus say hello? It waves and waves and waves!', 'How does an octopus say hello? It waves. And waves. And waves. Eight times!'),
  t('What makes an octopus laugh? Ten tickles!', 'How do you make an octopus laugh? Ten-tickles!'),
  t('What do torches say? You light up my day!', 'What did the torch say to the mirror? You make me reflect!'),
  t('What did the shadow say? I will follow you!', 'Why is a shadow such a good friend? It always follows you home!'),
  t('What can smell but has no nose? My old socks!', 'What smells but has no nose? My old gym socks!'),
  t('What has hands but cannot clap? A clock!', 'What has hands but cannot clap? The museum clock!'),
  t('What did the spoon say? I feel all bendy!', 'Why was the rubber band so relaxed? It knew how to stretch!'),
  t('What do you call a dizzy owl? A spinning hoot!', 'What do you call an owl doing magic? Hoo-dini!'),
];
/** Never more than one joke in this long. */
export const JOKE_GAP = 3 * 60 * 1000;

/** Picks lines and jokes for one visit. */
export function curioVoice(young: boolean, rng: () => number, now: () => number = () => Date.now()) {
  const used = new Map<string, Set<Two>>();
  let joked = -Infinity;
  const pick = (id: string, list: readonly Two[]): string => {
    let gone = used.get(id);
    if (!gone || gone.size >= list.length) used.set(id, gone = new Set());
    const left = list.filter((x) => !gone.has(x));
    const x = left[Math.min(left.length - 1, Math.floor(rng() * left.length))];
    gone.add(x);
    return young ? x.young : x.older;
  };
  return {
    line: (m: Moment, fill: Record<string, string> = {}): string => pick(m, CURIO_LINES[m]).replace(/\{(\w+)\}/g, (_, k: string) => fill[k] ?? ''),
    /** Between stages only, and now and then: a joke, or nothing. */
    joke(): string | null {
      if (now() - joked < JOKE_GAP || rng() > 0.45) return null;
      joked = now();
      return pick('joke', JOKES);
    },
  };
}
export type CurioVoice = ReturnType<typeof curioVoice>;
