/** Batch 3 exhibitions: bees, minibeasts, food and teeth, the seasons, soil, and toys through time. Checked by `checkExhibit` like the rest. */
import type { Exhibit } from './exhibits';
import * as P from './pics';
import * as R from './pics3';
import * as S from './pics5';

export const BATCH3_EXHIBITS: Exhibit[] = [
  {
    pack: 'bee-and-flower', gallery: 'plants',
    greet: { young: 'Bzzz! Hello! Have you seen any flowers?', older: 'Bzzz! Sorry, I am covered in pollen. I am very busy today!' },
    meet: { young: "Hello! I'm Curio. Let's follow a busy bee!", older: "Welcome back to the Plant Lab! I'm Curio. Today we're finding out why flowers and bees need each other." },
    find: { young: ['bee', 'apple'], older: ['bee', 'nectar', 'next', 'apple'] },
    predict: {
      q: { young: 'The furry bee pushes into a flower. What sticks to it?', older: 'A furry bee pushes into a flower to drink. What do you predict it will look like when it comes out?' },
      options: [{ label: 'Clean and shiny', pic: R.PIC_BEE }, { label: 'Dusty with pollen', pic: S.PIC_POLLEN_BEE }],
      answer: 1, card: 1, evidence: "sticks to a bumblebee's hairy body",
      result: { young: 'It is all dusty! Yellow pollen sticks to the bee.', older: "Dusty with pollen! It sticks to a bumblebee's hairy body, and the bee combs it into baskets on its legs." },
    },
    experiment: {
      lab: 'bee', card: 2, evidence: 'when the bee visits the next flower, some of the pollen rubs off',
      how: { young: 'Pick a flower for the bee. Then pick another one!', older: 'Send the bee from flower to flower. Watch the pollen it carries, and what happens to each flower.' },
      found: { young: 'The bee takes pollen from flower to flower. Then seeds can grow!', older: 'When a bee visits the next flower, some of the pollen rubs off. That is pollination, and it lets the flower make seeds.' },
    },
    why: { q: 'Why could the second flower make seeds?', options: ['Some pollen rubbed off on it', 'The bee watered it', 'The bee sang to it'], answer: 0, evidence: 'some of the pollen rubs off' },
    create: {
      kind: 'order', title: 'From flower to apple',
      ask: { young: 'Put them in order. The flower comes first!', older: 'How does an apple grow? Put each step in order.' },
      steps: [{ label: 'The blossom opens', pic: S.PIC_BLOSSOM }, { label: 'A bee brings pollen', pic: S.PIC_POLLEN_BEE }, { label: 'A tiny apple starts', pic: S.PIC_TINY_APPLE }, { label: 'The apple is ripe', pic: S.PIC_APPLE }, { label: 'There are seeds inside', pic: S.PIC_APPLE_SEEDS }],
      young: [0, 1, 3],
    },
  },
  {
    pack: 'minibeasts', gallery: 'animals',
    greet: { young: 'Hello down here! Can you count my legs?', older: 'Hello down here! We are small, but there are an awful lot of us.' },
    meet: { young: "Hello! I'm Curio. Let's find some tiny animals!", older: "Welcome back to Animal World! I'm Curio. Today we're lifting a log, very gently, to meet the minibeasts." },
    find: { young: ['snail', 'spider', 'ladybird'], older: ['snail', 'woodlouse', 'worm', 'spider', 'ladybird'] },
    predict: {
      q: { young: 'A bird frightens the snail. What does it do?', older: 'A shadow passes over the snail. It cannot run away. What do you predict it will do?' },
      options: [{ label: 'Hide in its shell', pic: S.PIC_SNAIL }, { label: 'Fly away', pic: R.PIC_BIRD }],
      answer: 0, card: 2, evidence: 'pulls back inside its shell',
      result: { young: 'It hides in its shell! Safe and snug.', older: 'It pulls back inside its shell. A snail carries its hiding place everywhere it goes.' },
    },
    experiment: {
      lab: 'legs', card: 0, evidence: 'six short legs, so it is an insect',
      how: { young: 'Tap an animal. Let us count its legs!', older: 'Look at each animal and count its legs. Which one is an insect?' },
      found: { young: 'Six legs for a ladybird. Eight for a spider. None for a worm!', older: 'Counting legs helps us sort minibeasts: six legs means an insect, eight means an arachnid, and worms and snails have none.' },
    },
    why: { q: 'How do you know that a ladybird is an insect?', options: ['It has six legs', 'It is red', 'It lives outside'], answer: 0, evidence: 'six legs means an insect' },
    create: {
      kind: 'sort', title: 'Legs or no legs', bins: ['Has legs', 'No legs'],
      ask: { young: 'Does it have legs? Sort them.', older: 'Sort the animals: which have legs, and which have none at all?' },
      hint: { young: 'Look underneath. Can you see any legs?', older: 'Look at how it moves. Does it walk, or does it slide?' },
      items: [
        { label: 'Spider', pic: S.PIC_SPIDER, bin: 0, young: true }, { label: 'Ladybird', pic: S.PIC_LADYBIRD6, bin: 0, young: true }, { label: 'Woodlouse', pic: S.PIC_WOODLOUSE, bin: 0 }, { label: 'Ant', pic: R.PIC_ANT, bin: 0 },
        { label: 'Snail', pic: S.PIC_SNAIL, bin: 1, young: true }, { label: 'Worm', pic: S.PIC_WORM, bin: 1, young: true }, { label: 'Fish', pic: P.PIC_FISH, bin: 1 },
      ],
    },
  },
  {
    pack: 'food-and-teeth', gallery: 'body',
    greet: { young: 'Yum, yum! What shall we eat today?', older: 'Is it lunchtime yet? Help me to fill up my plate!' },
    meet: { young: "Hello! I'm Curio. Let's find out about food and teeth!", older: "Welcome back to the Human Body! I'm Curio. Today: what different foods do for you, and why your teeth need looking after." },
    find: { young: ['milk', 'broccoli', 'brush'], older: ['pasta', 'egg', 'milk', 'broccoli', 'brush'] },
    predict: {
      q: { young: 'Sugar sits on your teeth all night. Who likes that?', older: 'Somebody eats something sweet and goes to bed without brushing. What do you predict happens to the sugar?' },
      options: [{ label: 'Tiny germs eat it', pic: S.PIC_TOOTH }, { label: 'It turns into milk', pic: S.PIC_MILK }],
      answer: 0, card: 4, evidence: 'bacteria feed on sugar left on your teeth',
      result: { young: 'The germs do! So we brush them away.', older: 'Tiny bacteria feed on the sugar, and over time that can make holes. Brushing cleans them away.' },
    },
    experiment: {
      lab: 'plate', card: 0, evidence: 'main fuel for running, playing and thinking',
      how: { young: 'Tap foods to put on the plate. What does each one do?', older: 'Build a balanced plate. Choose foods until every part of the plate is filled.' },
      found: { young: 'Different foods do different jobs. We need a mix!', older: 'A balanced plate has a mix: food for energy, food for growing, food for strong bones, and fruit and vegetables to keep you well.' },
    },
    why: { q: 'Why is a plate of only pasta not balanced?', options: ['Your body needs a mix of foods', 'Pasta has no energy in it', 'Pasta is too yellow'], answer: 0, evidence: 'a balanced plate has a mix' },
    create: {
      kind: 'sort', title: 'Everyday or sometimes', bins: ['Everyday food', 'Sometimes food'],
      ask: { young: 'Everyday food, or a sometimes food? Sort them.', older: 'Sort the foods. Which can we eat every day, and which are for sometimes?' },
      hint: { young: 'Is it very sweet? Then it is a sometimes food.', older: 'Think about sugar and your teeth. Very sweet foods are for sometimes.' },
      items: [
        { label: 'Broccoli', pic: S.PIC_BROCCOLI, bin: 0, young: true }, { label: 'Bread', pic: S.PIC_BREAD, bin: 0 }, { label: 'Egg', pic: S.PIC_EGG, bin: 0, young: true }, { label: 'Apple', pic: S.PIC_APPLE, bin: 0, young: true }, { label: 'Water', pic: S.PIC_WATER, bin: 0 },
        { label: 'Sweets', pic: S.PIC_SWEETS, bin: 1, young: true }, { label: 'Cake', pic: R.PIC_CAKE, bin: 1, young: true },
      ],
    },
  },
  {
    pack: 'seasons', gallery: 'earth',
    greet: { young: 'Hello! What shall I wear today?', older: 'Hello! I have four different outfits every year. Can you name them?' },
    meet: { young: "Hello! I'm Curio. Let's watch a tree all year long!", older: "Welcome back to Planet Earth! I'm Curio. Today we're travelling through a whole year in just a few minutes." },
    find: { young: ['summer', 'winter'], older: ['spring', 'summer', 'autumn', 'winter'] },
    predict: {
      q: { young: 'It is winter. The tree has no leaves. What comes next?', older: 'In winter this tree has no leaves at all. What do you predict will happen to it in spring?' },
      options: [{ label: 'New leaves grow', pic: S.PIC_SPRING }, { label: 'It stays bare', pic: S.PIC_WINTER }],
      answer: 0, card: 1, evidence: 'new leaves sprout',
      result: { young: 'New leaves grow! The tree was only resting.', older: 'The buds swell and new leaves sprout. The tree was alive all along.' },
    },
    experiment: {
      lab: 'season', card: 2, evidence: 'the hottest and sunniest days',
      how: { young: 'Tap a season. Watch the tree and the Sun!', older: 'Change the season. Watch the tree, and see how many hours of daylight there are.' },
      found: { young: 'Summer days are long and hot. Winter days are short and cold.', older: 'Summer has the hottest and sunniest days, with the most daylight. Winter has the shortest days, and many trees are bare.' },
    },
    why: { q: 'Which season has the most daylight?', options: ['Summer', 'Winter', 'They are all the same'], answer: 0, evidence: 'with the most daylight' },
    create: {
      kind: 'order', title: 'Round the year',
      ask: { young: 'Put the seasons in order. Start with spring!', older: 'Put the seasons in order, starting with spring.' },
      steps: [{ label: 'Spring', pic: S.PIC_SPRING }, { label: 'Summer', pic: S.PIC_SUMMER }, { label: 'Autumn', pic: S.PIC_AUTUMN }, { label: 'Winter', pic: S.PIC_WINTER }],
      young: [0, 1, 2, 3],
    },
  },
  {
    pack: 'soil-sandwich', gallery: 'earth',
    greet: { young: 'Mind your feet! I am down here!', older: 'Hello! Everybody walks on me, but hardly anybody says thank you.' },
    meet: { young: "Hello! I'm Curio. What is under the ground? Let's dig!", older: "Welcome back to Planet Earth! I'm Curio. Today we're cutting the ground open like a sandwich to see its layers." },
    find: { young: ['leaves', 'worm', 'rock'], older: ['leaves', 'roots', 'worm', 'stones', 'rock'] },
    predict: {
      q: { young: 'Old leaves lie on the ground. Where do they go?', older: 'Dead leaves lie on the ground all winter. By summer most have gone. What do you predict happened to them?' },
      options: [{ label: 'Worms pull them down', pic: S.PIC_WORM }, { label: 'They turn into stones', pic: P.PIC_ROCK }],
      answer: 0, card: 4, evidence: 'pull dead leaves down into the soil and eat them',
      result: { young: 'Worms pull them down and eat them. Yum!', older: 'Earthworms pull dead leaves down into the soil and eat them, which feeds the soil.' },
    },
    experiment: {
      lab: 'soil', card: 3, evidence: 'at the very bottom is solid bedrock',
      how: { young: 'Fill the jar! Tap each layer to put it in.', older: 'Build the layers in the jar. Tap each one to see where it belongs, and what it is made of.' },
      found: { young: 'Rock at the bottom. Old leaves on top!', older: 'Soil lies in layers: humus on top, then topsoil, then subsoil, with solid bedrock at the very bottom.' },
    },
    why: { q: 'Which layer is at the very bottom?', options: ['Bedrock', 'Topsoil', 'Humus'], answer: 0, evidence: 'bedrock at the very bottom' },
    create: {
      kind: 'order', title: 'My soil sandwich',
      ask: { young: 'Build it from the top. Old leaves first!', older: 'Build the soil sandwich, from the top layer down to the bottom.' },
      steps: [{ label: 'Old leaves (humus)', pic: S.PIC_OLD_LEAVES }, { label: 'Topsoil', pic: S.PIC_TOPSOIL }, { label: 'Subsoil', pic: S.PIC_SUBSOIL }, { label: 'Bedrock', pic: S.PIC_BEDROCK }],
      young: [0, 1, 3],
    },
  },
  {
    pack: 'toys-long-ago', gallery: 'past',
    greet: { young: 'Hello! I am very old. Will you play with me?', older: 'Hello! I was somebody\'s favourite toy, a very long time ago.' },
    meet: { young: "Hello! I'm Curio. Let's play with toys from long ago!", older: "Welcome to Toys Through Time! I'm Curio. What did children play with before plastic and batteries? Let's find out." },
    find: { young: ['doll', 'top', 'horse'], older: ['doll', 'top', 'car', 'horse', 'lights'] },
    predict: {
      q: { young: 'Spin the top! It has no battery. What happens?', older: 'You flick a wooden spinning top. It has no battery inside. What do you predict will happen?' },
      options: [{ label: 'It does nothing', pic: S.PIC_WHEEL_HORSE }, { label: 'It spins on its point', pic: S.PIC_TOP }],
      answer: 1, card: 2, evidence: 'hum while they spin',
      result: { young: 'Whizz! It spins! You made it go.', older: 'It spins on its point! Your fingers gave it all the push it needed, and some tops even hum while they spin.' },
    },
    experiment: {
      lab: 'oldnew', card: 4, evidence: 'a plastic toy must be newer',
      how: { young: 'Pick a toy. What is it made of? Is it old or new?', older: 'Pick a toy and look for clues. What is it made of? Then decide: long ago, or now?' },
      found: { young: 'Wood and rags are from long ago. Plastic and batteries are new!', older: 'What a toy is made of is a clue to its age. A plastic toy must be newer, because long ago there was no plastic.' },
    },
    why: { q: 'How do you know that the plastic car is not from long ago?', options: ['Long ago there was no plastic', 'It is blue', 'It is small'], answer: 0, evidence: 'long ago there was no plastic' },
    create: {
      kind: 'sort', title: 'My toy museum', bins: ['Long ago', 'Now'],
      ask: { young: 'Long ago, or now? Put the toys away.', older: 'Sort the toys for your museum: long ago, or now?' },
      hint: { young: 'Is it wood, or is it plastic?', older: 'Look at what it is made of. Is it plastic, or does it need a battery?' },
      items: [
        { label: 'Rag doll', pic: S.PIC_RAG_DOLL, bin: 0, young: true }, { label: 'Wooden horse', pic: S.PIC_WHEEL_HORSE, bin: 0, young: true }, { label: 'Wooden top', pic: S.PIC_TOP, bin: 0 }, { label: 'Rocking horse', pic: S.PIC_ROCKING_HORSE, bin: 0 },
        { label: 'Plastic car', pic: S.PIC_PLASTIC_CAR, bin: 1, young: true }, { label: 'Light-up toy', pic: S.PIC_LIGHT_TOY, bin: 1, young: true }, { label: 'Plastic duck', pic: S.PIC_PLASTIC_DUCK, bin: 1 },
      ],
    },
  },
];
