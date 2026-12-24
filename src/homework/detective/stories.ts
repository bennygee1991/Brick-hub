/**
 * Puzzle Lane: six neighbourhoods, and 42 little mysteries (six cases and a big one in each).
 * Every mystery is a kind mix-up with a happy reason. Nobody is ever in trouble.
 *
 * A word label can sit on any of a neighbourhood's ten things. Their places are in percent of its
 * picture (1600 x 900), and the art (scenes.ts, art/blender) is made to fit them.
 */
export interface Spot { x: number; y: number; name: string }
export interface Hood { id: string; name: string; colour: string; dark: string; scene: string; hotspots: Spot[] }
export interface Story { id: string; hood: string; title: string; intro: string; friend: string; reveal: string; big?: boolean; hotspots: Spot[] }

/** The same ten places in every picture, so a label is never under the case board or the guide. */
const PLACES: [number, number][] = [[10, 50], [28, 53], [46, 49], [64, 53], [82, 50], [37, 70], [55, 72], [73, 70], [91, 72], [66, 89]];
const spots = (names: string): Spot[] => names.split(', ').map((name, i) => ({ x: PLACES[i][0], y: PLACES[i][1], name }));

export const HOODS: Hood[] = [
  { id: 'bakery-row', name: 'Bakery Row', colour: '#FFC2A1', dark: '#D9A066', scene: 'scene_bakery', hotspots: spots('oven, jars, cake, bread, teapot, buns, tarts, flour sack, bicycle, basket') },
  { id: 'pond-park', name: 'Pond Park', colour: '#7DD3FC', dark: '#3BA7E8', scene: 'scene_pond', hotspots: spots('tree, kite, duck house, bench, bridge, lily pad, toy boat, log, flowers, picnic rug') },
  { id: 'garden-patch', name: 'Garden Patch', colour: '#86CC63', dark: '#5DB143', scene: 'scene_garden', hotspots: spots('shed, bean poles, washing line, pumpkin, beehive, carrots, watering can, flower pots, wheelbarrow, boots') },
  { id: 'toy-square', name: 'Toy Shop Square', colour: '#F2729B', dark: '#B5523B', scene: 'scene_toys', hotspots: spots('drum, teddy, shop window, doll house, rocking horse, ball pit, fountain, blocks, toy train, spinning top') },
  { id: 'harbour', name: 'Harbour Steps', colour: '#2EC4B6', dark: '#3BA7E8', scene: 'scene_harbour', hotspots: spots('lighthouse, sail, little boat, café, flags, crates, fishing net, rope, bucket, shells') },
  { id: 'fair', name: 'Hilltop Fair', colour: '#FFD84D', dark: '#F5A524', scene: 'scene_fair', hotspots: spots('helter-skelter, hot-air balloon, big wheel, tent, bunting, teacups, hook-a-duck, popcorn, drum, balloons') },
];

// hood: title | intro | friend | reveal. The last of each seven is the big case.
const TEXT: Record<string, string> = {
  'bakery-row': `
The missing bun | A bun has gone from the bakery! | puppy-pip | It was Pip! He took it to a hungry little bird.
The floury footprints | Who left floury footprints on the floor? | hedgehog-hattie | It was Hattie! She was baking a surprise cake for Dot.
The tiny crumbs | Someone left a trail of tiny crumbs. | mouse-crumbs | It was Crumbs! She left them to find her way home.
The jam on the door | Who put sticky jam on the door? | bear-barnaby | It was Barnaby! He was carrying ten jam tarts to his gran.
The upside-down cake | Who turned the big cake upside down? | cat-marmite | It was Marmalade! She thought cakes slept that way.
The bubbling mixing bowl | The mixing bowl is full of bubbles! | pig-truffle | It was Truffle! He was washing up to be helpful.
The bakery band | What is making that music in the bakery? | hedgehog-hattie | It was all the bakers! They made a band to welcome you.`,
  'pond-park': `
Footprints by the pond | Who left webbed footprints by the pond? | duck-dabble | It was Dabble! She was showing her ducklings how to dance.
The big splash | What made that big splash? | fish-fizz | It was Fizz! He jumped up to say hello.
The song at sunrise | Who woke the whole park with a song? | bird-bramble | It was Bramble! She was singing for her friend.
The missing sock | A sock has gone from the picnic rug! | frog-flip | It was Flip! He needed a sleeping bag for one cold toe.
The stones in a row | Who put the pebbles in a neat row? | otter-ollie | It was Ollie! He made stepping stones for the snails.
The upside-down umbrella | There is an umbrella floating on the pond! | turtle-toby | It was Toby! He was giving the ladybirds a boat ride.
The great kite muddle | Six kites are stuck in one tree! | duck-dabble | It was all the pond friends! They were making the tree a hat.`,
  'garden-patch': `
The nibbled carrots | Who nibbled the carrots in the garden? | rabbit-roo | It was Roo! He was checking if they were ready to share.
The heaps of mud | Who made little hills in the grass? | mole-mo | It was Mo! He was digging a pond for the frogs.
The knocked-over flowers | Who knocked over the flowers? | bee-betty | It was Betty! She gave them such a big hug.
The buried acorns | Why are there acorns in the flower pots? | squirrel-hazel | It was Hazel! She is growing a tree for everyone.
The holes in the leaves | Who made the holes in the leaves? | caterpillar-clem | It was Clem! He was cutting out paper stars, but in green.
The muddy boots | Whose muddy boots are by the door? | badger-bertie | They were Bertie's! He watered every plant before breakfast.
The giant pumpkin | A giant pumpkin has rolled down the path! | rabbit-roo | It was all the gardeners! They were rolling it to the soup party.`,
  'toy-square': `
The wrong way round books | Who put all the books back to front? | owl-olive | It was Olive! She was reading them in a mirror.
The loud toot | What made that very loud toot? | elephant-ellis | It was Ellis! He was practising a tune for a friend.
The spinning top | The spinning top will not stop! | monkey-milo | It was Milo! He wound it up to cheer up a sad teddy.
The spotty window | Who painted spots on the shop window? | panda-poppy | It was Poppy! She wanted every day to look like a party.
The very long scarf | There is a scarf all round the square! | giraffe-gigi | It was Gigi! She knitted it to keep the fountain warm.
The tidy toys | Who tidied all the toys in the night? | lion-rory | It was Rory! He wanted to say thank you to the shop.
The toy parade | All the toys have marched outside! | owl-olive | It was all the toy friends! They were taking the toys to see the sun.`,
  harbour: `
The knots in the ropes | Who tied bows in all the ropes? | crab-clawdia | It was Clawdia! She made the boats look pretty.
The bouncing ball | A ball keeps bouncing up the steps! | seal-sandy | It was Sandy! She was playing catch with the waves.
The missing sandwich | A sandwich has gone from the café! | gull-gus | It was Gus! He swapped it for his best shell.
The eight wet cups | Who left eight cups out to dry? | octopus-otto | It was Otto! He made tea for everyone at once.
The bucket on the lamp | There is a bucket on the lamp! | pelican-pearl | It was Pearl! She was making the light softer for bedtime.
The rubber rings | Who put rubber rings on every post? | penguin-percy | It was Percy! He was teaching the posts to swim.
The mystery boat | A boat full of flowers has come in! | crab-clawdia | It was all the harbour friends! They grew a garden that floats.`,
  fair: `
The ribbon on the wheel | Who tied ribbons on the big wheel? | alpaca-alfie | It was Alfie! He wanted the wheel to look its best.
The juggling pears | Why are pears flying over the tent? | fox-freddie | It was Freddie! He was learning to juggle his lunch.
The floating basket | A basket is floating over the fair! | sheep-shona | It was Shona! She tied on too many balloons.
The tickets in the tree | Who hung tickets all over the tree? | goat-gilbert | It was Gilbert! He was giving away free rides.
The echo in the tent | Who says hello back in the tent? | parrot-pico | It was Pico! She loves to say hello to everyone.
The melted ice cream | There is an ice cream on the slide! | hippo-hetty | It was Hetty! She was making a slide for the ants.
The lights on the hill | The whole hill is twinkling! | alpaca-alfie | It was all the fair friends! They lit it up to say well done.`,
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
export const STORIES: Story[] = HOODS.flatMap((hood) => TEXT[hood.id].trim().split('\n').map((line, i): Story => {
  const [title, intro, friend, reveal] = line.split(' | ');
  return { id: slug(title), hood: hood.id, title, intro, friend, reveal, hotspots: hood.hotspots, ...(i === 6 ? { big: true } : {}) };
}));
export const storiesIn = (hood: number): Story[] => STORIES.filter((s) => s.hood === HOODS[hood].id);
export const storyById = (id: string): Story | undefined => STORIES.find((s) => s.id === id);
export const hoodOf = (s: Story): number => HOODS.findIndex((h) => h.id === s.hood);
