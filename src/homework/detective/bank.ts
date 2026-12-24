/**
 * The Word Detective Agency's word bank: the school lists, with what each
 * word's clues need. Ezra's words are his school booklet (Year R tricky words,
 * in the booklet's order), each with a short sentence. Ebony-Rose's are the
 * Year 3 and 4 statutory words, each with a meaning, a sentence with a gap
 * (___), its syllables (unless people say it more than one way) and, where it
 * has one, a prefix or suffix. Homophone sets are for the "crack the code"
 * finale. All written for this app.
 */

/** Ezra's booklet: word → a short sentence that uses it. */
export const YEAR_R: Record<string, string> = {
  is: 'The cat is big.', I: 'I can run.', the: 'The sun is hot.', put: 'Put it in the box.', pull: 'Pull the rope.',
  full: 'The cup is full.', as: 'As fast as a fox.', and: 'A cat and a dog.', has: 'She has a red hat.', his: 'This is his bag.',
  her: 'That is her pen.', go: 'Go to bed.', no: 'No, not that one!', to: 'We go to the park.', into: 'Hop into the box.',
  she: 'She can hop.', push: 'Push the door.', he: 'He is in the den.', of: 'A cup of milk.', we: 'We can sing.',
  me: 'Look at me!', be: 'Be quick!', was: 'It was a big dog.', you: 'I can see you.', they: 'They are at the shop.',
  my: 'This is my hat.', by: 'Sit by me.', all: 'We all clap.', are: 'We are big.', sure: 'Are you sure?',
  pure: 'The snow is pure white.', said: 'Mum said yes.', so: 'It is so hot!', have: 'I have a cat.', like: 'I like jam.',
  some: 'Have some milk.', come: 'Come and see.', love: 'I love my mum.', do: 'What do you see?', were: 'We were in the bath.',
  here: 'Come here!', little: 'A little red hen.', says: 'Dad says yes.', there: 'There is a bug.', when: 'When can we go?',
  what: 'What is that?', one: 'I have one sock.', out: 'Get out of the mud!', today: 'It is hot today.',
};
export const YEAR_R_WORDS = Object.keys(YEAR_R);

export interface Word3 {
  word: string;
  /** Syllables, split with |, or null if people say it more than one way. */
  syl: string[] | null;
  meaning: string;
  /** A sentence with ___ where the word goes. */
  gap: string;
  /** A prefix or suffix and its root, e.g. ['dis', 'appear', 'dis means the opposite']. */
  parts?: [string, string, string];
  /** Spelling chunks that help remember it, for a word said in more than one way. Not syllables: li|brar|y keeps both r's. */
  chunks?: string[];
}
const CHUNKS: Record<string, string> = {
  actual: 'act|ual', century: 'cent|ur|y', different: 'dif|fer|ent', favourite: 'fav|our|ite', February: 'Feb|ru|ary', history: 'hi|story', interest: 'in|ter|est',
  library: 'li|brar|y', medicine: 'med|i|cine', ordinary: 'ord|in|ary', probably: 'pro|bab|ly',
};
/** Beginnings and endings that change what a word means. */
export const PREFIXES = ['un', 'dis', 'mis', 're', 'pre', 'in', 'im', 'il', 'ir', 'sub', 'super', 'anti', 'auto', 'inter'];
export const SUFFIXES = ['ly', 'ous', 'ation', 'ment', 'ness', 'ful', 'less', 'er', 'ed', 'ing', 'ure', 'sion', 'tion'];
export const AFFIXES: string[] = [...PREFIXES, ...SUFFIXES];
/** A wrong tile for a word split in two: a beginning if it has one, an ending if it has one of those, and never one that is in the word. */
export function affixDecoy(word: string, parts: [string, string, string?], r: () => number): string {
  const kind = PREFIXES.includes(parts[0]) || parts[0] === 'bi' || parts[0] === 'al' ? PREFIXES : SUFFIXES;
  const ok = kind.filter((a) => !word.toLowerCase().includes(a));
  return ok[Math.floor(r() * ok.length)];
}
/** A chunk that could be the spelling, but isn't: two letters swapped, or a double letter dropped or added. */
export function chunkDecoy(chunks: string[], r: () => number): string {
  const all = chunks.flatMap((c) => {
    const out: string[] = [];
    for (let i = 0; i + 1 < c.length; i++) if (c[i] !== c[i + 1]) out.push(c.slice(0, i) + c[i + 1] + c[i] + c.slice(i + 2)); else out.push(c.slice(0, i) + c.slice(i + 1));
    if (/[aeiou]/.test(c)) out.push(c.replace(/[aeiou]/, (v) => ({ a: 'e', e: 'i', i: 'e', o: 'u', u: 'o' })[v]!));
    return out;
  }).filter((x) => !chunks.includes(x) && !chunks.join('').toLowerCase().includes(x.toLowerCase()) && /^[a-z]/.test(x));
  return all[Math.floor(r() * all.length)] ?? 'er';
}

// word: syllables (~ = more than one way to say it) | meaning | sentence | parts (prefix or suffix + root + note)
const Y3 = `
accident: ac|ci|dent | something that happens by mistake | I knocked the cup over by ___.
actual: ~ | real or true | Is that the ___ size of a whale?
address: ad|dress | where someone lives, written on a letter | Write the ___ on the envelope.
answer: an|swer | what you say back to a question | Put your hand up if you know the ___.
appear: ap|pear | to come into sight | Stars ___ in the sky at night.
arrive: ar|rive | to get to a place | The bus will ___ at ten o'clock.
believe: be|lieve | to think something is true | I ___ you can do it!
bicycle: bi|cy|cle | a bike with two wheels | She rode her ___ to the park. | bi+cycle: bi means two
breath: breath | the air you take in and let out | Take a deep ___ before you swim under the water.
breathe: breathe | to take air in and out | Fish ___ through their gills.
build: build | to make something by putting parts together | Let's ___ a tower with the bricks.
busy: bu|sy | having lots to do | The shop was very ___ today.
business: ~ | a shop or a company | Her ___ sells cakes. | busy+ness: the y changes to i
calendar: cal|en|dar | a chart of the days, weeks and months | Write the date on the ___.
caught: caught | took hold of something moving | He ___ the ball with one hand.
centre: cen|tre | the middle | The fountain is in the ___ of the square.
century: ~ | a hundred years | The castle is more than one ___ old.
certain: cer|tain | sure | Are you ___ the door is locked?
circle: cir|cle | a round flat shape | Draw a ___ around the right answer.
complete: com|plete | with nothing missing | The puzzle is ___ at last!
consider: con|sid|er | to think carefully about | Please ___ what you want to do.
continue: con|tin|ue | to keep going | After lunch, we will ___ our story.
decide: de|cide | to make up your mind | I can't ___ which book to read.
describe: de|scribe | to say what something is like | Can you ___ the animal you saw?
different: ~ | not the same | Every snowflake is ___.
difficult: dif|fi|cult | hard to do | This puzzle is very ___.
disappear: dis|ap|pear | to go out of sight | Watch the coin ___! | dis+appear: dis means the opposite
early: ear|ly | before the usual time | We got up ___ to see the sunrise.
earth: earth | the planet we live on | The ___ goes round the Sun.
eight: eight | the number 8 | A spider has ___ legs.
eighth: eighth | number 8 in order | She came ___ in the race.
enough: e|nough | as much as you need | Is there ___ cake for everyone?
exercise: ex|er|cise | moving your body to keep fit | Running is good ___.
experience: ex|pe|ri|ence | something that happens to you | Riding a camel was an amazing ___.
experiment: ex|per|i|ment | a test to find something out | We did an ___ with magnets.
extreme: ex|treme | very great, or at the very end | The desert has ___ heat.
famous: fa|mous | known by lots of people | The ___ singer waved to the crowd. | fame+ous: the e is dropped
favourite: ~ | the one you like best | Blue is my ___ colour.
February: ~ | the second month of the year | ___ comes after January.
forward: for|ward | towards the front | Take one step ___.
fruit: fruit | the part of a plant that holds the seeds | An apple is a ___.
grammar: gram|mar | the rules for putting words together | We learnt about ___ in English.
group: group | a few people or things together | Work in a ___ of four.
guard: guard | to keep something safe | The dog will ___ the house.
guide: guide | someone who shows the way | Our ___ took us round the museum.
heard: heard | listened to | I ___ a bird singing.
heart: heart | the part of your body that pumps blood | Your ___ beats faster when you run.
height: height | how tall something is | Measure the ___ of the plant.
history: ~ | what happened long ago | In ___ we learnt about castles.
imagine: im|ag|ine | to make a picture in your mind | ___ you could fly!
increase: in|crease | to make bigger or more | The noise will ___ as the band comes closer.
important: im|por|tant | it matters a lot | It is ___ to wash your hands.
interest: ~ | wanting to know more about something | She has an ___ in dinosaurs.
island: is|land | land with water all around it | We sailed to a tiny ___.
knowledge: know|ledge | everything you know | Test your ___ with a quiz! | know+ledge: it comes from know
learn: learn | to find out how to do something | I want to ___ to swim.
length: length | how long something is | What is the ___ of the table?
library: ~ | a place where you borrow books | I got three books from the ___.
material: ma|te|ri|al | what something is made of | Wood is a strong ___.
medicine: ~ | something you take to get better | The doctor gave me some ___.
mention: men|tion | to say something quickly | Did she ___ the picnic?
minute: min|ute | sixty seconds | Wait a ___, please.
natural: ~ | made by nature, not by people | A river is a ___ feature. | nature+al: the e is dropped
naughty: naugh|ty | behaving badly | The ___ puppy chewed my shoe.
notice: no|tice | to see or spot something | Did you ___ the rainbow?
occasion: oc|ca|sion | a special time or event | A wedding is a special ___.
often: of|ten | lots of times | We ___ go to the park.
opposite: op|po|site | as different as can be | Hot is the ___ of cold.
ordinary: ~ | normal, not special | It was just an ___ day.
particular: par|tic|u|lar | one special one | Is there a ___ book you want?
peculiar: pe|cu|li|ar | strange or odd | There was a ___ smell in the fridge.
perhaps: per|haps | maybe | ___ it will rain later.
popular: pop|u|lar | liked by lots of people | Football is a ___ game.
position: po|si|tion | the place where something is | Move the counter to the right ___.
possess: pos|sess | to own or have | Do you ___ a library card?
possible: pos|si|ble | it can happen | Is it ___ to jump that high?
potatoes: po|ta|toes | vegetables that grow under the ground | We had mashed ___ for tea.
pressure: pres|sure | pushing on something | Press the button with gentle ___. | press+ure: it comes from press
probably: ~ | very likely | It will ___ be sunny tomorrow.
promise: prom|ise | to say you really will do something | I ___ I will tidy my room.
purpose: pur|pose | the reason for something | What is the ___ of this button?
quarter: quar|ter | one of four equal parts | I ate a ___ of the pizza.
question: ques|tion | something you ask | Can I ask a ___?
recent: re|cent | not long ago | This is a ___ photo of me.
regular: reg|u|lar | happening often, at the same times | We have ___ swimming lessons.
reign: reign | the time a king or queen rules | The queen's ___ lasted many years.
remember: re|mem|ber | to keep something in your mind | Can you ___ my name?
sentence: sen|tence | words that make sense on their own | Start a ___ with a capital letter.
separate: sep|a|rate | apart, not together | Keep the red and blue paints ___.
special: spe|cial | not ordinary | Today is a ___ day.
straight: straight | not bent or curved | Draw a ___ line with a ruler.
strange: strange | odd, not what you expect | We heard a ___ noise in the attic.
strength: strength | how strong something is | It takes ___ to lift that box.
suppose: sup|pose | to think something is probably true | I ___ we could walk there.
surprise: sur|prise | something you did not expect | We made a ___ cake for Gran.
therefore: there|fore | so, for that reason | It was raining, ___ we stayed in. | there+fore: two words joined
though: though | even so | It was sunny, ___ it was cold.
although: al|though | even though | ___ he was tired, he kept running. | al+though: al means all
thought: thought | an idea in your mind | I had a good ___!
through: through | in one side and out the other | The train went ___ the tunnel.
various: var|i|ous | lots of different kinds | The shop sells ___ sweets.
weight: weight | how heavy something is | What is the ___ of the parcel?
woman: wom|an | a grown-up girl | The ___ waved at us.
women: wom|en | more than one woman | Three ___ sat on the bench.
`;

export const YEAR_3: Word3[] = Y3.trim().split('\n').map((line) => {
  const [head, meaning, gap, partsText] = line.split(' | ');
  const [word, sylText] = head.split(': ');
  const syl = sylText.trim() === '~' ? null : sylText.trim().split('|');
  let parts: Word3['parts'];
  if (partsText) {
    const [split, note] = partsText.split(': ');
    const [a, b] = split.split('+');
    parts = [a, b, note];
  }
  const chunks = CHUNKS[word.trim()]?.split('|');
  return { word: word.trim(), syl, meaning: meaning.trim(), gap: gap.trim(), parts, ...(chunks ? { chunks } : {}) };
});
export const YEAR_3_WORDS = YEAR_3.map((w) => w.word);
export const word3 = (w: string) => YEAR_3.find((x) => x.word.toLowerCase() === w.toLowerCase());

/**
 * Reading a word without hearing it first. Most words are read in their own sentence, and `pic` is the picture that
 * goes with it. Where a sentence can't be drawn, there are three short phrases for one picture (`pic`): the word is in
 * the one that makes sense, and `not` holds the words that take its place in the others.
 */
export const READ_ALONE: Record<string, { pic: string } | { phrase: string; pic: string; not: [string, string] }> = {
  is: { pic: 'cat' }, I: { pic: 'run' }, the: { pic: 'sun' }, put: { pic: 'box' }, pull: { pic: 'rope' }, full: { pic: 'cup' }, as: { pic: 'fox' },
  and: { phrase: 'a cat ___ a dog', pic: 'dog', not: ['go', 'she'] }, has: { pic: 'hat' }, his: { pic: 'bag' }, her: { pic: 'pen' }, go: { pic: 'bed' },
  no: { phrase: '___ hat on the cat', pic: 'cat', not: ['was', 'they'] }, to: { pic: 'park' }, into: { pic: 'box' }, she: { pic: 'hop' }, push: { pic: 'door' }, he: { pic: 'tent' },
  of: { phrase: 'a cup ___ milk', pic: 'milk', not: ['she', 'was'] }, we: { pic: 'sing' }, me: { phrase: 'the dog and ___', pic: 'dog', not: ['is', 'the'] },
  be: { phrase: 'I can ___ a cat', pic: 'cat', not: ['is', 'they'] }, was: { pic: 'dog' }, you: { phrase: 'Can ___ hop?', pic: 'hop', not: ['is', 'the'] }, they: { pic: 'shop' },
  my: { pic: 'hat' }, by: { pic: 'chair' }, all: { pic: 'clap' }, are: { phrase: 'We ___ in bed', pic: 'bed', not: ['my', 'of'] },
  sure: { phrase: 'I am ___ it is a pig', pic: 'pig', not: ['the', 'pull'] }, pure: { pic: 'snow' }, said: { pic: 'mum' }, so: { pic: 'sun' }, have: { pic: 'cat' }, like: { pic: 'jam' },
  some: { pic: 'milk' }, come: { phrase: '___ to the park', pic: 'park', not: ['My', 'Of'] }, love: { pic: 'mum' }, do: { phrase: 'We ___ a big hop', pic: 'hop', not: ['is', 'the'] },
  were: { pic: 'bath' }, here: { phrase: 'The cat is ___', pic: 'cat', not: ['to', 'my'] }, little: { pic: 'hen' }, says: { pic: 'dad' }, there: { pic: 'bug' },
  when: { phrase: '___ can I go to bed?', pic: 'bed', not: ['Of', 'My'] }, what: { phrase: '___ is in the box?', pic: 'box', not: ['To', 'Of'] },
  one: { pic: 'sock' }, out: { pic: 'mud' }, today: { pic: 'sun' },
};
export const readAlone = (word: string) => READ_ALONE[YEAR_R_WORDS.find((w) => w.toLowerCase() === word.toLowerCase()) ?? ''];

/** Homophones and near-homophones: each word with a sentence (___ = the gap). */
export const HOMOPHONES: [string, string][][] = [
  [['there', 'Put the box over ___.'], ['their', 'The children waved ___ flags.'], ["they're", "___ going to the beach."]],
  [['here', 'Come over ___!'], ['hear', 'Can you ___ the birds?']],
  [['to', 'We walked ___ school.'], ['too', 'Can I come ___?'], ['two', 'I have ___ hands.']],
  [['where', '___ is my coat?'], ['wear', 'I will ___ my hat.'], ['were', 'We ___ late for the bus.']],
  [['knew', 'I ___ the answer.'], ['new', 'I got ___ shoes.']],
  [['weather', 'The ___ is sunny today.'], ['whether', "I don't know ___ to laugh or cry."]],
  [['heard', 'I ___ a noise.'], ['herd', 'A ___ of cows walked by.']],
  [['meet', "Let's ___ at the park."], ['meat', 'The lion ate the ___.']],
  [['peace', 'We sat in ___ and quiet.'], ['piece', 'Can I have a ___ of cake?']],
  [['plain', 'She wore a ___ blue top.'], ['plane', 'The ___ flew over the clouds.']],
  [['sun', 'The ___ is shining.'], ['son', 'Their ___ is five years old.']],
  [['break', "Don't ___ the glass!"], ['brake', 'Press the ___ to stop the bike.']],
  [['eight', 'A spider has ___ legs.'], ['ate', 'I ___ my lunch.']],
  [['whole', 'I ate the ___ apple.'], ['hole', 'The rabbit went down a ___.']],
  [['write', '___ your name at the top.'], ['right', 'Turn ___ at the shop.']],
  [['sea', 'Fish swim in the ___.'], ['see', 'I can ___ you!']],
  [['blue', 'The sky is ___.'], ['blew', 'The wind ___ my hat off.']],
];

/** The sentence for a word, if the bank has one: Year R whole sentences, Year 3 with the word put in the gap. */
export function sentenceFor(word: string): string | null {
  const r = Object.entries(YEAR_R).find(([w]) => w.toLowerCase() === word.toLowerCase());
  if (r) return r[1];
  const y = word3(word);
  return y ? y.gap.replace('___', y.gap.startsWith('___') ? y.word[0].toUpperCase() + y.word.slice(1) : y.word) : null;
}
