import type { DiscoveryPack } from '../types';
import * as P from '../pics';
import * as Q from '../pics2';

export const weather: DiscoveryPack = {
  id: 'weather', title: 'Weather', added: '2026-12-10', colour: '#3BA7E8', icon: Q.PIC_SUN_RAIN,
  sources: [
    { site: 'Met Office', title: 'Weather words', url: 'https://weather.metoffice.gov.uk/learn-about/met-office-for-schools/other-content/other-resources/weather-words' },
    { site: 'Met Office', title: 'Water cycle', url: 'https://weather.metoffice.gov.uk/learn-about/met-office-for-schools/other-content/other-resources/water-cycle' },
    { site: 'Met Office', title: 'Rainbows', url: 'https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows' },
    { site: 'Met Office', title: 'Snow', url: 'https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/snow' },
    { site: 'Met Office', title: 'Wind', url: 'https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/wind' },
  ],
  cards: [
    {
      pic: Q.PIC_CLOUD, src: [0],
      young: { title: 'Clouds', text: ['Clouds are made of tiny drops of water.', 'Dark clouds carry lots of water.'], wow: 'Dark clouds often bring rain!' },
      older: { title: 'Clouds', text: ['Clouds are made of lots of tiny drops of water that float in the air.', 'The darker a cloud, the more water it is carrying, and the more likely it is to rain.', 'Fluffy white clouds are called **cumulus** clouds.'], wow: 'Fog is really a cloud on the ground!' },
      words: { cumulus: 'white, fluffy clouds, like cotton wool' },
    },
    {
      pic: Q.PIC_VAPOUR, src: [1, 0],
      young: { title: 'Where rain comes from', text: ['The Sun warms the sea.', 'Water rises up and makes clouds.', 'Then it falls as rain.'], wow: 'The same water goes round and round!' },
      older: { title: 'The water cycle', text: ['The Sun turns some sea water into **vapour**, which rises into the sky.', 'As it cools, it turns back into drops of water and makes clouds.', 'The clouds drop their water as rain, sleet or snow, and rivers carry it back to the sea.'], wow: 'A puddle dries up in the sunshine because its water turns into vapour.' },
      words: { vapour: 'water as tiny droplets floating in the air' },
    },
    {
      pic: Q.PIC_RAINBOW, src: [2, 0],
      young: { title: 'Rainbows', text: ['Sunshine and rain together can make a rainbow.', 'Stand with the Sun behind you.'], wow: 'A rainbow has seven colours!' },
      older: { title: 'Rainbows', text: ['A rainbow appears when sunlight shines through raindrops, and the light splits into colours.', 'To see one, the Sun must be behind you and the raindrops in front.'], wow: 'Red, orange, yellow, green, blue, indigo and violet!' },
    },
    {
      pic: Q.PIC_SNOWFLAKE, src: [3, 0],
      young: { title: 'Snow', text: ['Snow is made of tiny bits of ice.', 'They stick together to make snowflakes.'], wow: 'No two snowflakes are the same!' },
      older: { title: 'Snow', text: ['Snow forms when tiny **ice crystals** in clouds stick together to become snowflakes.', 'When enough crystals stick together, the snowflake is heavy enough to fall to the ground.'], wow: 'No snowflake is the same as another.' },
      words: { 'ice crystals': 'tiny pieces of frozen water' },
    },
    {
      pic: Q.PIC_WIND, src: [0, 4],
      young: { title: 'Wind', text: ['Wind is air moving around.', 'You cannot see it, but you can feel it.'], wow: 'Some winds are as fast as a racing car!' },
      older: { title: 'Wind', text: ['Wind is air moving around.', 'Forecasters measure how fast it blows using the **Beaufort scale**, from 0 for no wind to 12 for hurricane force.'], wow: 'Wind can make you feel cold, because your body loses heat faster.' },
      words: { 'Beaufort scale': 'numbers from 0 to 12 that show how strong the wind is' },
    },
  ],
  tryAtHome: {
    young: 'Look out of the window every day for a week. Draw the weather you see.',
    older: 'Keep a weather diary for a week. Each day, draw the sky, and leave a jar outside to see how much rain falls.',
    grownUp: 'Rain is measured with a rain gauge; a straight-sided jar works for a home version.',
    pic: Q.PIC_RAIN_GAUGE,
  },
  youngQuiz: [
    { q: 'What are clouds made of?', options: [{ label: 'Tiny drops of water', pic: P.PIC_DROP }, { label: 'Cotton wool', pic: Q.PIC_PAPER }], answer: 0, card: 0, evidence: 'tiny drops of water' },
    { q: 'What do sunshine and rain make together?', options: [{ label: 'A rainbow', pic: Q.PIC_RAINBOW }, { label: 'A snowman', pic: Q.PIC_SNOWMAN }], answer: 0, card: 2, evidence: 'Sunshine and rain together can make a rainbow' },
    { q: 'What is snow made of?', options: [{ label: 'Tiny bits of ice', pic: Q.PIC_SNOWFLAKE }, { label: 'Sand', pic: Q.PIC_SANDCASTLE }], answer: 0, card: 3, evidence: 'tiny bits of ice' },
    { q: 'What is wind?', options: [{ label: 'Air moving around', pic: Q.PIC_WIND }, { label: 'Falling leaves', pic: P.PIC_LEAF }], answer: 0, card: 4, evidence: 'air moving around' },
  ],
  olderQuiz: [
    { kind: 'tf', q: 'The darker a cloud, the more water it is carrying.', answer: true, card: 0, evidence: 'the more water it is carrying' },
    { kind: 'order', q: 'Put the water cycle in order.', steps: ['The Sun turns sea water into vapour', 'It cools and makes clouds', 'Rain falls', 'Rivers carry it back to the sea'], cards: [1, 1, 1, 1], extra: { at: 1, step: 'The vapour rises into the sky', card: 1 } },
    { kind: 'pick', q: 'Where must the Sun be for you to see a rainbow?', options: ['Behind you', 'In front of you', 'Under the ground'], answer: 0, card: 2, evidence: 'the Sun must be behind you' },
    { kind: 'pick', q: 'How does snow form?', options: ['Ice crystals in clouds stick together', 'Rain is painted white', 'Clouds fall down'], answer: 0, card: 3, evidence: 'stick together to become snowflakes' },
    { kind: 'tf', q: 'On the Beaufort scale, 12 means there is no wind.', answer: false, card: 4, evidence: '0 for no wind' },
  ],
};
