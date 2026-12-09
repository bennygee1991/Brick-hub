import type { DiscoveryPack } from '../types';
import * as P from '../pics';

export const hamsters: DiscoveryPack = {
  id: 'hamsters', title: 'Hamsters', added: '2026-12-09', colour: '#E89A4E', icon: P.PIC_HAMSTER,
  sources: [
    { site: 'Britannica Kids', title: 'Hamster', url: 'https://kids.britannica.com/kids/article/hamster/400292' },
    { site: 'Britannica Kids', title: 'Hamster (students)', url: 'https://kids.britannica.com/students/article/hamster/274753' },
  ],
  cards: [
    {
      pic: P.PIC_HAMSTER, src: [0, 1],
      young: { title: 'Hello, hamster!', text: ['Hamsters are small, furry animals.', 'Lots of people keep them as pets.'], wow: 'Hamsters are cousins of mice!' },
      older: { title: 'Small and furry', text: ['Hamsters are small, furry **rodents**, related to mice and rats.', 'The golden hamster is the most popular pet hamster, and it first came from Syria.'], wow: 'Most pet hamsters live for about two or three years.' },
      words: { rodents: 'animals with big front teeth for gnawing, like mice' },
    },
    {
      pic: P.PIC_HAMSTER_CHEEKS, src: [0],
      young: { title: 'Stuffed cheeks', text: ['Hamsters have big pockets in their cheeks.', 'They fill them with food to carry home.'], wow: 'Their cheeks stretch really big!' },
      older: { title: 'Cheek pouches', text: ['Hamsters have large **pouches** inside their cheeks.', 'They stuff them with food and carry it back to their burrow to store.'], wow: 'Hamsters keep a secret store of food to eat later.' },
      words: { pouches: 'stretchy pockets' },
    },
    {
      pic: P.PIC_NIGHT, src: [0],
      young: { title: 'Awake at night', text: ['Hamsters sleep in the day.', 'They wake up at night to play and eat.'], wow: "Hamsters are busy when you're in bed!" },
      older: { title: 'Busy at night', text: ['Hamsters are **nocturnal**: they sleep in the day and are busy at night.', 'If you have a pet hamster, let it sleep in the daytime.'], wow: "A hamster's busiest time is when you are fast asleep!" },
      words: { nocturnal: 'awake and busy at night' },
    },
    {
      pic: P.PIC_NOSE, src: [0],
      young: { title: 'Super sniffers', text: ["Hamsters can't see very well.", 'But they smell and hear really well!'], wow: 'They sniff to find their food.' },
      older: { title: 'Senses', text: ['Hamsters have weak **eyesight**.', 'Their senses of smell and hearing are very strong, which helps them find food and stay safe.'], wow: 'A hamster trusts its nose more than its eyes!' },
      words: { eyesight: 'how well you can see' },
    },
    {
      pic: P.PIC_TEETH, src: [1],
      young: { title: 'Teeth that grow', text: ['Hamsters have big front teeth.', 'Their teeth never stop growing!'], wow: 'Chewing keeps their teeth short.' },
      older: { title: 'Growing teeth', text: ['Like all rodents, hamsters have front teeth that never stop growing.', '**Gnawing** on hard things wears their teeth down, so they stay the right length.'], wow: 'Pet hamsters need things to chew to keep their teeth healthy.' },
      words: { Gnawing: 'chewing again and again' },
    },
  ],
  tryAtHome: {
    young: 'Be a hamster! Fill a bag with toys and carry them to a burrow under a blanket.',
    older: 'Make a hamster fact poster. Draw a hamster and label its cheek pouches, teeth, nose and ears.',
    pic: P.PIC_PENCIL,
  },
  youngQuiz: [
    { q: 'Where do hamsters carry their food?', options: [{ label: 'In their cheeks', pic: P.PIC_HAMSTER_CHEEKS }, { label: 'In their ears', pic: P.PIC_EAR }, { label: 'On their back', pic: P.PIC_HAMSTER }], answer: 0, card: 1, evidence: 'pockets in their cheeks' },
    { q: 'When do hamsters wake up?', options: [{ label: 'At night', pic: P.PIC_NIGHT }, { label: 'In the morning', pic: P.PIC_DAY }], answer: 0, card: 2, evidence: 'wake up at night' },
    { q: 'What are hamsters really good at?', options: [{ label: 'Smelling', pic: P.PIC_NOSE }, { label: 'Seeing far away', pic: P.PIC_EYE }], answer: 0, card: 3, evidence: 'smell and hear really well' },
    { q: 'What never stops growing?', options: [{ label: 'Their teeth', pic: P.PIC_TEETH }, { label: 'Their ears', pic: P.PIC_EAR }], answer: 0, card: 4, evidence: 'teeth never stop growing' },
  ],
  olderQuiz: [
    { kind: 'pick', q: "What are a hamster's cheek pouches for?", options: ['Carrying food', 'Breathing', 'Keeping warm'], answer: 0, card: 1, evidence: 'stuff them with food' },
    { kind: 'tf', q: 'Hamsters are nocturnal.', answer: true, card: 2, evidence: 'nocturnal' },
    { kind: 'tf', q: 'Hamsters have excellent eyesight.', answer: false, card: 3, evidence: 'weak eyesight' },
    { kind: 'pick', q: 'Where did the golden hamster first come from?', options: ['Syria', 'Australia', 'Iceland'], answer: 0, card: 0, evidence: 'syria' },
    { kind: 'pick', q: 'Why do hamsters need to gnaw?', options: ['To wear their growing teeth down', 'To make music', 'To dig for water'], answer: 0, card: 4, evidence: 'wears their teeth down' },
  ],
};
