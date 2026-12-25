import type { DiscoveryPack } from '../types';
import * as R from '../pics3';
import * as S from '../pics5';

export const foodAndTeeth: DiscoveryPack = {
  id: 'food-and-teeth', title: 'Food and Teeth', added: '2026-12-25', colour: '#F2729B', icon: S.PIC_PLATE,
  sources: [
    { site: 'NASA', title: 'Human adaptation to spaceflight: food', url: 'https://www.nasa.gov/wp-content/uploads/2023/03/human-adaptation-2020-final.pdf' },
    { site: 'RHS', title: 'Broccoli facts', url: 'https://www.rhs.org.uk/advice/grow-your-own/features/fascinating-facts-broccoli' },
    { site: 'RHS', title: 'Peaches', url: 'https://www.rhs.org.uk/advice/grow-your-own/features/fascinating-facts-peaches' },
    { site: 'National Geographic Kids', title: 'The human digestive system', url: 'https://www.natgeokids.com/uk/discover/science/general-science/your-digestive-system/' },
    { site: 'National Geographic Kids', title: '15 facts about the human body', url: 'https://www.natgeokids.com/nz/discover/science/general-science/15-facts-about-the-human-body/' },
    { site: 'British Museum', title: 'What tooth decay can tell us about the past', url: 'https://www.britishmuseum.org/blog/ancient-wisdom-what-tooth-decay-can-tell-us-about-past' },
    { site: 'Natural History Museum', title: 'Analysing the bones', url: 'https://www.nhm.ac.uk/discover/analysing-the-bones-what-can-a-skeleton-tell-you.html' },
  ],
  cards: [
    {
      pic: S.PIC_PASTA, src: [0],
      young: { title: 'Food to go', text: ['Food gives you energy to run and play.', 'Bread, pasta and rice give lots.'], wow: 'Even your brain needs energy to think!' },
      older: { title: 'Food for energy', text: ['Foods like bread, pasta, rice and potatoes are full of **carbohydrates**.', 'They are your body\'s main fuel for running, playing and thinking.'], wow: 'Your brain needs that fuel too, so you are using energy just by reading this.' },
      words: { carbohydrates: 'the part of food that gives you energy' },
    },
    {
      pic: S.PIC_EGG, src: [0],
      young: { title: 'Food to grow', text: ['Eggs, beans and fish help you grow.', 'Milk and cheese help make strong bones.'], wow: 'Your bones are growing right now!' },
      older: { title: 'Food for growing', text: ['Eggs, beans, fish and meat have **protein**, which your body uses to build itself.', 'Milk, cheese and broccoli have calcium, which is good for bones and teeth.'], wow: 'Astronauts have to choose their food carefully to look after their bones in space.' },
      words: { protein: 'the part of food your body uses to grow and mend' },
    },
    {
      pic: S.PIC_BROCCOLI, src: [1, 2],
      young: { title: 'Fruit and vegetables', text: ['Fruit and vegetables keep you well.', 'Try lots of colours!'], wow: 'Broccoli looks like a tiny tree!' },
      older: { title: 'Fruit and vegetables', text: ['Fruit and vegetables are everyday foods, packed with **vitamins**.', 'The vitamins in a peach help to look after your bones, teeth and skin.'], wow: 'Broccoli even has some protein in it.' },
      words: { vitamins: 'tiny amounts of things in food that keep your body working well' },
    },
    {
      pic: S.PIC_CHEW, src: [3, 4],
      young: { title: 'Chomp!', text: ['Your teeth chop your food up small.', 'Then it is easy to swallow.'], wow: 'Your mouth makes a big bottle of spit every day!' },
      older: { title: 'Chomp!', text: ['Teeth break food into small pieces, and your tongue moves it to the best teeth for chewing.', 'Spit, called **saliva**, makes the food soft and easy to swallow.'], wow: 'Most grown-ups have 32 teeth, and your mouth makes about a litre of saliva a day!' },
      words: { saliva: 'the watery spit in your mouth' },
    },
    {
      pic: S.PIC_TOOTHBRUSH, src: [5, 6],
      young: { title: 'Brush, brush!', text: ['Tiny germs like the sugar on your teeth.', 'Brushing cleans them away.'], wow: 'Long ago people cleaned their teeth with twigs!' },
      older: { title: 'Brush, brush!', text: ['Tiny **bacteria** feed on sugar left on your teeth, and that can make holes.', 'Brushing cleans them away, so sweets are a "sometimes" food.'], wow: 'Long ago, people cleaned their teeth with twigs and feathers.' },
      words: { bacteria: 'living things too small to see' },
    },
  ],
  tryAtHome: {
    young: 'Brush your teeth tonight. Can you brush every single one?',
    older: 'Plan a lunch: draw a plate with something for energy, something for growing, something for strong bones, and some fruit or vegetables. Can you help to make it?',
    grownUp: 'Always watch out for any food your child must not have.',
    pic: S.PIC_TOOTH,
  },
  youngQuiz: [
    { q: 'What cleans your teeth?', options: [{ label: 'A brush', pic: S.PIC_TOOTHBRUSH }, { label: 'A sweet', pic: S.PIC_SWEETS }], answer: 0, card: 4, evidence: 'Brushing cleans them away' },
    { q: 'What do your teeth do?', options: [{ label: 'Chop food', pic: S.PIC_CHEW }, { label: 'Hear sounds', pic: R.PIC_BELL }], answer: 0, card: 3, evidence: 'Your teeth chop your food up small' },
    { q: 'Which one helps make strong bones?', options: [{ label: 'Sweets', pic: S.PIC_SWEETS }, { label: 'Milk', pic: S.PIC_MILK }], answer: 1, card: 1, evidence: 'Milk and cheese help make strong bones' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'Which part of food is your body\'s main fuel?', options: ['Carbohydrates', 'Calcium', 'Saliva'], answer: 0, card: 0, evidence: 'full of carbohydrates' },
    { kind: 'pick', q: 'What does your body use protein for?', options: ['To build itself', 'To see in the dark', 'To make a noise'], answer: 0, card: 1, evidence: 'protein, which your body uses to build itself' },
    { kind: 'tf', q: 'Most grown-ups have 32 teeth.', answer: true, card: 3, evidence: 'Most grown-ups have 32 teeth' },
    { kind: 'pick', q: 'What do the bacteria on your teeth feed on?', options: ['Sugar', 'Water', 'Toothpaste'], answer: 0, card: 4, evidence: 'bacteria feed on sugar' },
    { kind: 'tf', q: 'Fruit and vegetables are everyday foods.', answer: true, card: 2, evidence: 'Fruit and vegetables are everyday foods' },
  ],
};
