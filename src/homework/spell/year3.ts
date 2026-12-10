/**
 * Year 3 content for the Word Workshop (Ebony-Rose), from the National
 * Curriculum's Year 3 and 4 spelling appendix: other ways to spell a sound,
 * prefixes and suffixes (and why the spelling changes), word families,
 * possessive apostrophes, and common mistakes to proofread. All written for
 * this app.
 */

export interface SoundItem { sound: string; right: string; wrong: string[]; tip: string; hint?: string }

// sound | right | wrong, wrong | tip  (one family per block; the tip is shown after)
const SOUNDS = `
"ay" | play | plai, plae | At the end of a word, "ay" is usually spelt ay.
"ay" | rain | rayn, rane | In the middle of a word, "ay" is often spelt ai.
"ay" | eight | aite, ayt | Some words spell "ay" with eigh: eight, weigh, neighbour.
"ay" | they | thay, thai | A few words spell "ay" with ey: they, grey, obey.
"ay" | vein | vayne, vayn | Some words spell "ay" with ei: vein, reign.
"ee" | beach | beetch, bich | "ee" can be ee or ea: tree, beach.
"ee" | happy | happee, happea | At the end of a longer word, "ee" is usually spelt y.
"ee" | field | feeld, feald | ie can say "ee": field, chief, shield.
"ee" | key | kee, kea | A few words end with ey: key, monkey, donkey.
"igh" | night | nite, nyt | igh is common in the middle: night, light, bright.
"igh" | fly | fligh, flie | At the end of a short word, "igh" is often spelt y: fly, cry, sky.
"igh" | kite | kight, kyte | a split e makes the i say its name: kite, time.
"oa" | snow | snoa, sno | At the end of a word, "oa" is often spelt ow: snow, grow.
"oa" | boat | bowt, bote | In the middle of a word, "oa" is often spelt oa: boat, coat.
"oa" | bone | boan, bown | a split e makes the o say its name: bone, home.
"oo" | blue | bloo, blu | ue at the end of a word: blue, glue, true.
"oo" | new | noo, nue | ew at the end of a word: new, flew, grew.
"or" | saw | sor, sau | aw at the end of a word: saw, draw, paw.
"or" | autumn | ortumn, awtumn | au in the middle of a word: autumn, author.
"ur" | bird | burd, berd | "ur" can be ir: bird, girl, first.
"ur" | her | hur, hir | "ur" can be er: her, term, person.
"air" | bear | bair, baer | ear can say "air": bear, pear, wear.
"i" | gym | jimm, gim | y can say "i" in the middle of a word: gym, myth, pyramid.
"i" | myth | mith, mythe | y can say "i": myth, mystery, Egypt.
"u" | young | yung, yong | ou can say "u": young, touch, double, trouble.
"u" | touch | tuch, toutch | ou can say "u": touch, country, cousin.
"k" | school | skool, scool | ch can say "k" in words from Greek: school, chorus, echo.
"k" | chorus | korus, corus | ch can say "k": chorus, chemist, character.
"sh" | chef | shef, scef | ch can say "sh" in words from French: chef, machine, brochure.
"sh" | machine | masheen, macheen | ch says "sh" and i says "ee" in machine.
"s" | science | sience, syence | sc can say "s": science, scene, fascinate.
"s" | city | sity, citty | c says "s" before e, i or y: city, circle, cycle.
"j" | giant | jiant, gient | g says "j" before e, i or y: giant, gem, energy.
"g" | league | leag, leeg | gue at the end of a word says "g": league, tongue.
"k" | unique | uneek, unik | que at the end of a word says "k": unique, antique.
"zh" | treasure | treazure, treshure | sure says "zhuh" at the end of a word: treasure, measure, pleasure.
"chuh" | picture | pikcher, pictcher | ture says "chuh" at the end of a word: picture, nature, adventure.
"f" | phone | fone, ffone | ph can say "f": phone, dolphin, alphabet.
"w" | whale | wayle, wheil | wh can say "w": whale, wheel, white.
`;
export const SOUND_ITEMS: SoundItem[] = SOUNDS.trim().split('\n').map((l) => {
  const [sound, right, wrong, tip] = l.split(' | ').map((x) => x.trim());
  return { sound: sound.replace(/"/g, ''), right, wrong: wrong.split(',').map((x) => x.trim()), tip };
});

export interface MorphItem { kind: 'join' | 'family'; a: string; b: string; right: string; wrong: string[]; why: string }

// base + suffix (or prefix + base) = right | wrong, wrong | why
const JOINS = `
hop + ing = hopping | hoping, hopeing | Hop has a short vowel and one last consonant, so double it: hopping.
hope + ing = hoping | hopeing, hopping | Drop the e before a suffix that starts with a vowel: hoping.
happy + ly = happily | happyly, happly | Change the y to i before adding ly: happily.
begin + ing = beginning | begining, beginnig | The last syllable is stressed (be-GIN), so double the n.
forget + ing = forgetting | forgeting, forgettin | The last syllable is stressed (for-GET), so double the t.
garden + ing = gardening | gardenning, gardning | The stress is on GAR-den, not the last syllable, so don't double.
limit + ed = limited | limitted, limmited | The stress is on LIM-it, so don't double the t.
prefer + ed = preferred | prefered, preferd | The last syllable is stressed (pre-FER), so double the r.
travel + ing = travelling | traveling, travelin | In British English, travel doubles the l: travelling.
un + happy = unhappy | unnhappy, onhappy | un means not: unhappy.
dis + appear = disappear | dissappear, disapear | dis + appear: one s from dis, then appear.
mis + spell = misspell | mispell, misspel | mis + spell: keep both s letters.
re + appear = reappear | reapear, reeappear | re means again: reappear.
in + active = inactive | unactive, inacktive | in means not: inactive.
im + possible = impossible | inpossible, imposible | Before p or m, in becomes im: impossible.
il + legal = illegal | ilegal, inlegal | Before l, in becomes il: illegal.
ir + regular = irregular | iregular, inregular | Before r, in becomes ir: irregular.
sub + marine = submarine | submareen, sumarine | sub means under: submarine.
super + market = supermarket | supamarket, supermarkit | super means above or more: supermarket.
anti + clockwise = anticlockwise | antyclockwise, anticlockwize | anti means against: anticlockwise.
auto + graph = autograph | autograf, ortograph | auto means self: autograph.
inter + national = international | internashonal, internatonal | inter means between: international.
inform + ation = information | informashun, informaton | ation turns a verb into a noun: information.
adore + ation = adoration | adoreation, adorashion | Drop the e before ation: adoration.
sad + ly = sadly | sadley, sadlly | Just add ly: sadly.
basic + ly = basically | basicly, basicaly | Words ending in ic add ally: basically.
gentle + ly = gently | gentlely, gentley | Words ending in le change le to ly: gently.
poison + ous = poisonous | poisonus, poisenous | Just add ous: poisonous.
fame + ous = famous | fameous, famus | Drop the e before ous: famous.
vary + ous = various | varyous, varius | Change the y to i: various.
courage + ous = courageous | couragous, curageous | Keep the e so the g stays soft ("j"): courageous.
invent + ion = invention | invension, inventtion | Words ending in t take tion: invention.
express + ion = expression | expresion, exprestion | Words ending in ss take ssion: expression.
extend + ion = extension | extention, extenshun | Words ending in d take sion: extension.
music + ian = musician | musition, musicion | Jobs from words ending in c take cian: musician.
magic + ian = magician | magition, majician | Jobs from words ending in c take cian: magician.
`;
// family: word | members, ... | odd one out | why
const FAMILIES = `
sign | signal, signature | sing | sign, signal and signature share the root sign. Sing only looks similar.
act | action, actor | cat | action and actor grow from act. Cat has the same letters but no link.
help | helpful, helpless | hello | helpful and helpless come from help. Hello isn't about helping.
child | children, childish | chill | children and childish come from child.
solve | solution, solver | sole | solution and solver are about solving.
medic | medical, medicine | meddle | medical and medicine come from medic, a doctor.
press | pressure, express | dress | pressure and express come from press. Dress just rhymes.
port | transport, portable | sport | port means carry: transport, portable.
graph | autograph, paragraph | giraffe | graph means writing: autograph, paragraph.
bio | biology, biography | bingo | bio means life: biology, biography.
`;
export const MORPH: MorphItem[] = [
  ...JOINS.trim().split('\n').map((l): MorphItem => {
    const [sum, wrong, why] = l.split(' | ');
    const [ab, right] = sum.split(' = ');
    const [a, b] = ab.split(' + ');
    return { kind: 'join', a: a.trim(), b: b.trim(), right: right.trim(), wrong: wrong.split(',').map((x) => x.trim()), why: why.trim() };
  }),
  ...FAMILIES.trim().split('\n').map((l): MorphItem => {
    const [a, members, odd, why] = l.split(' | ').map((x) => x.trim());
    return { kind: 'family', a, b: members, right: odd, wrong: members.split(',').map((x) => x.trim()), why };
  }),
];

export interface ApoItem { gap: string; note: string; right: string; wrong: string[]; why: string }
// sentence with ___ | (who) | right | wrong, wrong | why
const APOS = `
The ___ tail wagged. | one dog | dog's | dogs', dogs | One dog owns the tail: dog's.
The ___ tails wagged. | lots of dogs | dogs' | dog's, dogs | Lots of dogs own the tails: dogs'.
The ___ coats were on the pegs. | lots of children | children's | childrens', childrens | Children doesn't end in s, so add 's: children's.
My ___ bike is red. | one sister | sister's | sisters', sisters | One sister owns the bike: sister's.
The ___ nests were in the tree. | lots of birds | birds' | bird's, birds | Lots of birds own the nests: birds'.
The ___ crown was gold. | one king | king's | kings', kings | One king owns the crown: king's.
The ___ boots were muddy. | lots of men | men's | mens', mens | Men doesn't end in s, so add 's: men's.
The ___ door was open. | one class | class's | classes', class | One class: class's (or class').
I saw three ___ in the field. | more than one horse, nobody owns anything | horses | horse's, horses' | Nothing is owned, so no apostrophe: horses.
The ___ whiskers twitched. | one cat | cat's | cats', cats | One cat owns the whiskers: cat's.
`;
export const APOSTROPHES: ApoItem[] = APOS.trim().split('\n').map((l) => {
  const [gap, note, right, wrong, why] = l.split(' | ').map((x) => x.trim());
  return { gap, note, right, wrong: wrong.split(',').map((x) => x.trim()), why };
});

/** Common mistakes with Year 3 and 4 words (none of them are real words). */
export const MISTAKES: Record<string, string[]> = {
  accident: ['accidant', 'acident'], actual: ['actuel', 'akshual'], address: ['adress', 'addres'], answer: ['anser', 'awnser'],
  appear: ['apear', 'appeer'], arrive: ['arive', 'arrieve'], believe: ['beleive', 'belive'], bicycle: ['bicycel', 'bycycle'],
  build: ['biuld', 'bild'], busy: ['bizzy', 'buisy'], calendar: ['calender', 'calandar'], caught: ['cought', 'cawt'],
  century: ['centery', 'sentury'], certain: ['certin', 'sertain'], circle: ['circel', 'sircle'], complete: ['compleet', 'compleat'],
  consider: ['considder', 'concider'], continue: ['continu', 'contineu'], decide: ['deside', 'decied'], describe: ['discribe', 'descibe'],
  different: ['diffrent', 'diferent'], difficult: ['dificult', 'diffacult'], disappear: ['dissapear', 'disapear'], early: ['erly', 'urly'],
  earth: ['erth', 'urth'], eight: ['eigth', 'iet'], enough: ['enuff', 'enugh'], exercise: ['excercise', 'exersise'],
  experience: ['experiance', 'expeirence'], extreme: ['extreem', 'extream'], famous: ['famus', 'faymous'], favourite: ['favrite', 'favourit'],
  February: ['Febuary', 'Feburary'], forward: ['foward', 'forwerd'], fruit: ['froot', 'friut'], grammar: ['grammer', 'gramar'],
  group: ['groop', 'gruop'], guard: ['gard', 'gaurd'], guide: ['gide', 'giude'], height: ['hight', 'hieght'],
  history: ['histry', 'histery'], imagine: ['imagin', 'immagine'], interest: ['intrest', 'interist'], island: ['iland', 'ieland'],
  knowledge: ['knowlege', 'nowledge'], learn: ['lern', 'lurn'], length: ['lenth', 'lengh'], library: ['libary', 'librery'],
  medicine: ['medicin', 'medisine'], minute: ['minit', 'minnit'], natural: ['nacheral', 'naturel'], naughty: ['norty', 'naughtey'],
  notice: ['notise', 'notis'], occasion: ['ocasion', 'occassion'], often: ['offen', 'ofen'], opposite: ['oppasite', 'opposit'],
  ordinary: ['ordinery', 'ordenary'], particular: ['perticular', 'particuler'], peculiar: ['peculier', 'pecular'], perhaps: ['perhapps', 'praps'],
  popular: ['populer', 'poppular'], position: ['posision', 'possition'], possible: ['possable', 'posible'], potatoes: ['potatos', 'potattoes'],
  pressure: ['presure', 'preshure'], probably: ['probly', 'probabley'], promise: ['promis', 'promiss'], purpose: ['perpose', 'purpus'],
  quarter: ['quater', 'qwarter'], question: ['questoin', 'qestion'], regular: ['reguler', 'regguler'], remember: ['rember', 'remeber'],
  sentence: ['sentance', 'sentense'], separate: ['seperate', 'seprate'], special: ['spesial', 'specal'], strange: ['strainge', 'strang'],
  strength: ['strenth', 'strengh'], suppose: ['supose', 'suppoze'], surprise: ['suprise', 'surprize'], therefore: ['therfore', 'therefor'],
  though: ['tho', 'thogh'], although: ['althow', 'allthough'], thought: ['thort', 'thougt'], various: ['varius', 'vairious'],
  weight: ['wieght', 'wayt'], woman: ['womun', 'wooman'],
};
