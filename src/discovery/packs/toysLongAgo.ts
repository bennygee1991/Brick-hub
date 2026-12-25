import type { DiscoveryPack } from '../types';
import * as S from '../pics5';
import * as R from '../pics3';

export const toysLongAgo: DiscoveryPack = {
  id: 'toys-long-ago', title: 'Old Toys, New Toys', added: '2026-12-25', colour: '#D9A066', icon: S.PIC_TOY_SHELF,
  sources: [
    { site: 'British Museum', title: 'Rag doll from Roman Egypt', url: 'https://research.britishmuseum.org/research/collection_online/collection_object_details.aspx?images=true&objectId=400067&partId=1' },
    { site: 'British Museum', title: 'Toy horse that ran on wheels', url: 'https://www.britishmuseum.org/collection/object/G_1906-1022-14' },
    { site: 'British Museum', title: 'Toy on wheels from Mesopotamia', url: 'https://www.britishmuseum.org/collection/object/W_1930-1213-330' },
    { site: 'British Museum', title: 'Spinning tops with a stick', url: 'https://www.britishmuseum.org/collection/object/E_Af1985-17-87-a-b' },
    { site: 'British Museum', title: 'Spinning top with a nail in the end', url: 'https://www.britishmuseum.org/collection/object/E_Am-VAN-159-a' },
    { site: 'Science Museum', title: 'A brief history of DIY', url: 'https://www.sciencemuseum.org.uk/objects-and-stories/everyday-wonders/brief-history-diy' },
    { site: 'Science Museum', title: 'The Age of Plastic', url: 'https://www.sciencemuseum.org.uk/objects-and-stories/chemistry/age-plastic-parkesine-pollution' },
    { site: 'British Museum', title: 'Print of a boy on a rocking horse, 1792', url: 'https://www.britishmuseum.org/collection/object/P_1868-0808-6228' },
  ],
  cards: [
    {
      pic: S.PIC_RAG_DOLL, src: [0, 2],
      young: { title: 'A very old doll', text: ['Children played with toys long, long ago.', 'This doll is made of old rags.'], wow: 'One doll like this is more than a thousand years old!' },
      older: { title: 'A very old doll', text: ['Children have played with toys for thousands of years.', 'The British Museum looks after a rag doll from **Roman** Egypt. It is stuffed with rags and papyrus, an old kind of paper.'], wow: 'The doll is well over a thousand years old, and only as tall as a banana is long.' },
      words: { Roman: 'from the time when people from Rome ruled many lands' },
    },
    {
      pic: S.PIC_WHEEL_HORSE, src: [1, 2],
      young: { title: 'Wooden toys', text: ['Old toys were often made of wood.', 'This horse rolls along on wheels.'], wow: 'Children long ago pulled toy animals along, just like you!' },
      older: { title: 'Wooden toys', text: ['Long ago, many toys were made of wood, because it was easy to find and to carve.', 'The British Museum has a wooden toy horse that once ran on wheels.'], wow: 'Very old wooden toys are rare, because wood **rots** away. Clay ones last longer.' },
      words: { rots: 'slowly goes soft and falls to bits' },
    },
    {
      pic: S.PIC_TOP, src: [3, 4],
      young: { title: 'Spinning tops', text: ['Whizz! A spinning top spins on its point.', 'It does not need a battery. You spin it!'], wow: 'People all over the world made spinning tops.' },
      older: { title: 'Spinning tops', text: ['Spinning tops were carved from wood in many different countries.', 'Some were kept spinning by tapping them with a stick, and one had a metal nail for its point.'], wow: 'Some tops hum while they spin!' },
    },
    {
      pic: S.PIC_NEEDLE, src: [5, 7],
      young: { title: 'Made at home', text: ['Shop toys cost a lot of money.', 'So families made toys at home.'], wow: 'Children rode on rocking horses over 200 years ago!' },
      older: { title: 'Made at home', text: ['In the **19th century**, toys were expensive to buy, so many families made them at home.', 'They used what they had: scraps of cloth, wood and string.'], wow: 'A picture from 1792 shows a little boy on a rocking horse. That is more than 200 years ago!' },
      words: { '19th century': 'the years from 1801 to 1900' },
    },
    {
      pic: S.PIC_PLASTIC_CAR, src: [6],
      young: { title: 'Toys now', text: ['Lots of toys now are made of plastic.', 'Some need a battery to go.'], wow: 'When toys were old, nobody had plastic!' },
      older: { title: 'Toys now', text: ['Plastic was invented in the 1800s, and today lots of toys are made from it.', 'Some toys now have a **battery** inside to make them move, light up or talk.'], wow: 'A thousand years ago there was no plastic at all, so a plastic toy must be newer.' },
      words: { battery: 'a small store of electricity' },
    },
  ],
  tryAtHome: {
    young: 'Ask a grown-up: what toy did you love when you were little?',
    older: 'Be a toy detective: ask the oldest person you know what toys they had. What were they made of? Draw one of theirs next to one of yours.',
    pic: S.PIC_ROCKING_HORSE,
  },
  youngQuiz: [
    { q: 'What were old toys often made of?', options: [{ label: 'Wood', pic: S.PIC_WHEEL_HORSE }, { label: 'Plastic', pic: S.PIC_PLASTIC_CAR }], answer: 0, card: 1, evidence: 'Old toys were often made of wood' },
    { q: 'Which toy spins on its point?', options: [{ label: 'Rag doll', pic: S.PIC_RAG_DOLL }, { label: 'Spinning top', pic: S.PIC_TOP }], answer: 1, card: 2, evidence: 'A spinning top spins on its point' },
    { q: 'What do some new toys need to go?', options: [{ label: 'A battery', pic: S.PIC_BATTERY }, { label: 'Honey', pic: R.PIC_HONEY }], answer: 0, card: 4, evidence: 'Some need a battery to go' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'What is the very old doll stuffed with?', options: ['Rags and papyrus', 'Plastic beads', 'Feathers'], answer: 0, card: 0, evidence: 'stuffed with rags and papyrus' },
    { kind: 'tf', q: 'A wooden toy lasts longer than a clay one.', answer: false, card: 1, evidence: 'Clay ones last longer' },
    { kind: 'pick', q: 'Why did many families make toys at home in the 19th century?', options: ['Toys were expensive to buy', 'There was no wood', 'Children did not like shops'], answer: 0, card: 3, evidence: 'toys were expensive to buy' },
    { kind: 'tf', q: 'A toy made of plastic could be a thousand years old.', answer: false, card: 4, evidence: 'a plastic toy must be newer' },
    { kind: 'pick', q: 'How were some spinning tops kept spinning?', options: ['By tapping them with a stick', 'With a battery', 'By putting them in water'], answer: 0, card: 2, evidence: 'kept spinning by tapping them with a stick' },
  ],
};
