# French Town

French is now **French Town**: a sunny town square to walk round, for both children. It takes
the place of the old French topic list. Ebony-Rose (Year 3) and Ezra (Year R) both have it in the
classroom.

**Lucie** is the guide. She is a girl in a beret and a striped top. She says hello, explains
each place, and asks the questions in the jobs.

## The square

- The square is 3D, with pastel town houses (slate roofs, shutters, flower boxes, striped
  awnings), a fountain, lamp posts, a café terrace, red, white and blue bunting, and rooftops
  beyond.
- You walk with the thumb stick, the arrow keys, or by tapping where to go. Tapping a building
  walks you to its door. Walking into a door takes you inside.
- The row of place buttons at the bottom does the same, for touch and for the keyboard (Tab,
  then Enter).
- **My passport** (top bar) shows a stamp for each place whose job is done (0 to 18: bronze, silver and gold in six places).
- The train at the station has no face.

## Six places

Each place has its own page:

- **Learn** cards. Each card has the picture, the French, the English and a "say it like" guide
  (Year 3). **Hear it** says it in French. **Your turn** says it, then waits while the child
  says it out loud. Nothing is recorded: the tablet never listens.
- **Listen**: hear a word, then tap its picture.
- **Read** (Year 3): read the French and pick the picture, or see a picture and pick the French.
- **Make a sentence** (Year 3): tap word tiles in order. After two slips, the next tile glows.
- **The job**: a little scene. Doing it gives a stamp.

| Place | Words | Ezra's job | Ebony-Rose's job |
|---|---|---|---|
| L'école (school) | hello and goodbye, how are you, numbers, my name | Lucie says Bonjour, Comment ça va? and Au revoir. Tap what each means. | Answer Lucie: your name, how you feel, your age, what you like. Then "Ma carte" shows it all written in French. |
| La boulangerie (bakery) | croissant, pain au chocolat, baguette, cake, tart, macaron | Lucie would like… Tap it on the shelf. | "Vous désirez ?" Pick the right "Je voudrais …, s'il vous plaît." |
| Le marché (market) | apple, banana, strawberry, pear, orange, cherries | Listen for how many, and fill the basket. | Read and listen ("Je voudrais sept fraises…"), fill the basket, then say "Voilà !" |
| Le parc (park) | dog, cat, duck, bird, rabbit, fish; colours | Find the animal in the park picture. | Find the animal of the right colour ("le chat noir"). |
| La gare (station) | left, right, straight on, train, ticket, station | Left or right? Follow Lucie along the map. | Follow five directions to the station. |
| La maison (house) | the family | Où est maman? Tap them on the photo wall. | Où est…? and Qui est-ce? ("C'est ma sœur.") |

- Answers count towards today's goal, like every other table. A round can earn a train ticket.
- Best scores are kept per place (`ft-…`). Stamps are kept in the child's progress
  (`frenchTown.stamps`) and sync through the home server.
- French is recorded (below). The tablet's own French voice is used if a clip can't be fetched, or if a grown-up picks
  it. With neither, the place page says so and the "say it like" guides show.

## The rebuild

- **M1.** Words are dealt from one shuffled pack, so a round never repeats a word while others wait. Questions with
  no wrong answer ("How do you feel?") aren't counted as right ones. Lucie gives her whole welcome once a visit.
  Leaving a screen stops anything still waiting to be said. The ages offered follow the child's school year.
- **The station map** turns like a satnav: the walker always faces up, so "à gauche" is always the left-hand road.
  Only the road walked and the next junction show; the station appears after the last turn. Six routes each.

- **M2, recorded French.** `lines.ts` lists every line the town says and `npm run french-audio` says which have no
  recording; `-- --make` records them on this machine with Piper's "siwis" voice (nothing is sent anywhere). Several
  takes are made of each and a listening program keeps the one it hears best. A test plays every activity for both
  children and fails if anything is said that isn't recorded. A child's name is never recorded: "Je m'appelle" is a
  clip and the app's own voice says the name. Grown-ups can choose a tablet voice instead (voice settings).
  **Nobody has listened to all of them yet:** to replace one, drop in an .mp3 with the same name.
- **M2, levels.** French is a live subject. The level sets how many answers there are, how many tries, whether a slow
  replay comes after the first miss, how long rounds are, and (top two levels, readers only) whether English shows.
- **M2, word memory** (`memory.ts`): met, heard, known (right first time on two days), star (still right after three
  days or more). Rounds are mostly words that are due, with a few new.
- **M3, passport version 2** (`save.ts`, `passport.ts`, `src/family/frenchMerge.ts`): three stamps a place. Bronze is the
  job, silver the harder job (all by listening for Ebony-Rose; without the pointing hand for Ezra), and gold comes when
  every word of the place is known. An old save's stamps each become a bronze. Two tablets' stamps are joined, with
  the earlier day kept, and each word follows whichever tablet has practised it more.
- **M3, Mon carnet** (`carnet.ts`): a sticker for every word, a page a place, from the top bar or from any place.
- **M3, Little Explorer**: Ezra's tiles say what they are and then open; no English on his cards; never more than four
  answers, 96 px or more; after two wrong tries Lucie's hand shows him, and he taps it himself; a calmer camera.
- **M4, La liste de Lucie** (`errands.ts`, `liste.ts`): three errands a day, made once from the words that are due and
  saved, so both tablets agree. Walking in does the errand first (one step of that place's job), with "Do more here"
  for the rest. All three done brings Lucie's postcard and counts as a round. A missed day is never mentioned.
- **M4, inside the places** (`scenes.ts`): a picture behind, and somebody behind the counter who moves while they
  talk: Monsieur Miette, Madame Prune, Monsieur Tic-Tac, and Lucie. `MADE` lists the pictures that exist; anything
  else is drawn in code. The house family are now la famille Lapin, dressed and in frames. On a phone, what is
  being said goes up beside the place's name so the game has the rest of the screen.

- **The art** (`art/blender/french`): the square, its six buildings and the street pieces are Blender models
  (`public/models/french`, 1.8 MB); the rooms, the people behind the counters, the cakes and fruit and the faces in the
  bubbles are pictures made from Blender models (`public/assets/sprites/french`). The town goes up under a cover
  that waits up to five seconds for the models. Whatever has not come by then is built in code, as before, and every
  picture has a drawing under it.
- **32, speed** (measured here, in a desktop browser with no graphics chip, at 844 x 390 with the battery saver on; not on a
  tablet): the town opens in 1.7 to 2.5 s; a place opens in under 40 ms once its room has been fetched; the square is
  97,000 triangles and 34 draw calls, shadows included (the targets were 200,000 and 100). Rooms are 25 to 42 KB each.
  The battery saver also stills the fountain. The scene merger already draws the street as one, so the far-away
  versions of the buildings are not used: the whole square is within 25 units of the camera.
- **33, the play-through**: `npm run french-autoplay` plays the town as both children (three errands, every
  place, every activity, the passport and the album), and fails on an error or a button that is too small.
  `-- --pictures` makes `docs/screenshots/ft2-*.jpg` again.

## Files

- `art/blender/french/` (`buildings.py`, `street.py`, `sprites/`): the originals of all the art.

- `src/core/frenchClips.ts`, `src/homework/french/say.ts` and `lines.ts`: the recorded French.
- `src/homework/french/memory.ts`: which words a child knows and when they come back.

- `src/homework/french/route.ts` and `satnav.ts`: the routes and the turning map.

- `src/homework/french/town.ts`: the 3D square, walking, the passport, the dock.
- `src/homework/french/place.ts`: a place's page, Learn, Listen, Read, Make a sentence, and the six jobs.
- `src/homework/french/words.ts`: the places, their word sets and sentences.
- `src/homework/french/topics.ts`: the first word topics (numbers, greetings, colours, how are you, names).
- `src/homework/french/art.ts`: Lucie, the food, fruit, animals, people, arrows, signs and stamps (all drawn for this app).
- `tests/frenchTown.test.ts`: word data, safe pictures, sentences, each place and job opens for both children.

## Tested

- Ezra (844 x 390, touch only): tapped Lucie's words away, tapped the bakery (walked there and went
  in), then every place: Learn cards with "Your turn", Listen in the park, and all six jobs. Six
  stamps, the passport shows them, still there after a reload, back to the classroom. No button
  smaller than 56 px, no errors.
- Ebony-Rose (1280 x 800, keyboard only): walked into the market with the arrow keys, then every
  place from the place buttons: Learn cards, Listen in the park, Make a sentence and Read at the
  bakery, and all six jobs (number keys, Tab, Enter and Escape; in the park, Tab and Enter reach
  the animals past 9). Six stamps, still there after a reload, back to the classroom. No button
  smaller than 56 px, no errors.
- Opening time, from tapping French to the town on screen: 1.9 s at 1280 x 800 and 1.6 s at
  844 x 390, with the whole page loading in about 2.5 s. This was in a desktop browser drawing with
  software graphics (no graphics chip), which is slower than a tablet. It has not been tried on a
  real tablet.
- Screenshots: `docs/screenshots/ft-01` to `ft-09` (Ezra), `ft-10` to `ft-15` (Ebony-Rose).
