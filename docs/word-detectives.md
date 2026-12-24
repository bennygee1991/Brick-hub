# Word Detectives (Tricky Words)

For both children. **Detective Dot**, a ladybird in a checked deerstalker hat, has a wooden kiosk on
**Puzzle Lane**: a road through six neighbourhoods with seven little mysteries in each. Every word is a
clue, and every mystery ends with a new friend who had a kind reason. Nobody is ever naughty.

## The front page

- **Next case**: the biggest button, with the name of the mystery.
- **Map**: Puzzle Lane. Bakery Row is open at first. Solving a neighbourhood's seven mysteries opens the
  next; the others are wrapped up like presents. When all seven are solved, any of them can be played again.
- **The badge**: Junior Detective, then Clue Finder (3 mysteries), Sharp Eye (9), Super Sleuth (18), Master
  Detective (27) and Chief of Puzzle Lane (42). Each new badge comes with a gadget.
- **My casebook**: a sticker for every word, on the page of the place it was first met. Gold is solved (five
  right in a row), cream is on the case, a dotted ring is still to find. Tap one to hear it.
- **Who's Who**: the 36 friends, in grey until they are found.
- **The clue board** on the kiosk: photos of who it was, for the last eight mysteries.

## A case

**Cold cases** first: solved words that are due to come back (one for Ezra, up to two for Ebony-Rose). A cold
word is never also one of the case's words. Then, for each word:

| | Ezra (Year R) | Ebony-Rose (Year 3) |
|---|---|---|
| 1 | **Read it alone** (words tried twice or more, from Practise up): the word is written and nobody says it; which picture goes with it? | **Meaning clue**: which word is it? |
| 2 | **Magnifier hunt**: words are stuck on things in the picture. Find the one Dot says, by tapping or by dragging the magnifier | **In context**: which word fits the gap? |
| 3 | **In a sentence**: tap the word in it | **Secret note** (from Practise up): hear it and spell it on the letter pad |
| 4 | | **How it is built**: its parts, its spelling chunks, or its syllables |
| End | **Footprint trail** | **Crack the code**: homophones |

- The **case board** along the top has a place for each word, and whoever did it fills with colour as they are found.
- A wrong card wobbles and fades with an orange edge (never red). At Explore and Practise the right one glows
  straight away, otherwise after two slips. In the picture it twinkles after five seconds.
- **Secret notes**: after a wrong first try the right letters stay, in green. After a second, the word is shown
  letter by letter, covered up, and written once more. A miss goes on her pile, which the Word Workshop uses too.
- There is always a Next case button. If a train ticket has just been earned, a line says so.

## The school's words

- **Ezra**: his school booklet's 49 tricky words, in the booklet's order. Each has a short
  sentence written for this app, for example "Mum said yes."
- **Ebony-Rose**: the Year 3 and 4 statutory words from the National Curriculum, about 100 of
  them. Each has:
  - a meaning in child-friendly words;
  - a sentence with a gap;
  - its syllables (left out where people say a word more than one way, like "library");
  - for words with a prefix or suffix, the parts and what they mean.
- These are added once as lists called "School tricky words (booklet)" and "Year 3 and 4 words
  (reading)". Grown-ups can switch them off or delete them like any other list. A deleted one is
  not added back.
- Lists a grown-up adds still work. Their words use the list's own sentences if it has them.
- "Christmas" (on the Year 2 list) is not used: no holiday themes.

## Files

- `src/homework/detective/agency.ts`: the front page, moving between pages, the school's lists.
- `case.ts`: a case from first page to friend. `plan.ts`: the recipes (lists of clue names). `clues/`: one file for each kind of clue.
- `stories.ts`: the neighbourhoods and 42 mysteries. `friends.ts`: the 36 friends and their drawings. `scene.ts`, `scenes.ts`: the pictures.
- `map.ts`, `album.ts`, `caseBoard.ts`, `ranks.ts`: the map, the two albums, the board, the badges.
- `save.ts`: what is remembered (version 2), and bringing an older save up to date. Joining two tablets: `mergeDetective` in `src/family/merge.ts`.
- `bank.ts`: words, sentences, meanings, parts, chunks, homophones, and Read it alone. `art.ts`, `pics.ts`: other drawings. `sounds.ts`: footsteps, stamp, shimmer and fanfare, made in code.
- `src/homework/letterPad.ts`: the letter pad, shared with the Word Workshop.

## Pictures

Made in Blender by `art/blender/homework/sprites/dt_*.py` (`npm run sprites -- homework --only dt_scenes`). Each takes the
place of its drawing when it has loaded, and the drawing stays if it does not.

- `dt_people` (Dot), `dt_bits` (kiosk, neighbourhoods, badges, small things): on opening. One sheet of friends for each neighbourhood.
- `dt_scene_bakery`, `dt_scene_pond`: a whole place, and each thing in it by itself. `MADE` in `scenes.ts` lists the places that have one.
- `dt_pics`: the pictures for Read it alone. The classroom table is `art/blender/homework/dt_table_set.py`.

## Tested

- `tests/detective.test.ts` (12) and `tests/detective2.test.ts` (22): every picture asked for is on its sheet, the word bank, the stories (kind words only), old saves,
  joining two tablets, all 42 mysteries in order, and whole cases played for both children at Explore, Develop and Master.
- In a desktop browser at 844 x 390 and 1280 x 800: every page opened and a whole case played as each child. No button smaller
  than 56 px (72 px for Ezra, except the two in the header), nothing cut off, no errors.
- Not tried on a real tablet, and nobody has listened to the spoken lines.
