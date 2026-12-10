# Bible Quest

A calm, quiet section on the home screen, next to Homework Hub and Brick Town.
Inside: **Colouring Corner**, the **Scripture Garden** and **My pictures**.
All three are completely silent.

![Home screen with the Bible Quest door](screenshots/bible-quest/bq-01-home.png)

## What was added

- **A Bible Quest door** on the home screen (after a child picks themselves). It
  is always open (no ticket needed) and, unlike the other doors, makes no sound.
  The existing doors and the rest of the home screen are unchanged; only the row
  of doors is a little narrower so three fit side by side.
- **Bible Quest's own page** (`bible/`), like `homework/` and `bricktown/`, with
  two doors: Colouring Corner and My pictures.
- **Colouring Corner**: ten original pictures, one for each of the family's
  scriptures. Each page follows the agreed layout: a short title at the top, the
  picture in the middle, the scripture reference underneath, and one little
  question below that.
- **The colouring screen**: the picture fills the whole screen. Only four
  things sit in the corners: Back, Undo, a big **colour button** (it shows the
  colour and tool in use) and **Finished**. The colour button opens a menu with
  Fill, Brush and Rubber, three brush sizes, 16 colours (including three skin
  tones), Redo, Print and Close. Choosing a colour, a size or Fill closes the
  menu straight away, so Ezra can tap a colour and then tap the picture to
  fill. Every control is at least 64 px.
- **Finished** saves the picture, then shows it with its scripture underneath:
  the title, the reference and the little question. From there: Keep
  colouring, Print, My pictures, or Colour another. (Once the Scripture Garden
  is built, a button there will lead to the matching scripture's plant.)
- **My pictures**: every picture the child has saved, newest first. Tap one to
  carry on colouring it. The bin asks "Throw away …?" with **Keep it** as the
  first (focused) choice.

![Bible Quest's front room](screenshots/bible-quest/bq-02-hub.png)
![Choosing a picture](screenshots/bible-quest/bq-03-pages.png)
![Colouring: the picture fills the screen](screenshots/bible-quest/bq-04-colouring-phone.png)
![The colour and brush menu](screenshots/bible-quest/bq-05-menu.png)
![Finished: the scripture under the picture](screenshots/bible-quest/bq-06-finished.png)
![My pictures](screenshots/bible-quest/bq-07-my-pictures.png)
![The printed sheet (A4, landscape)](screenshots/bible-quest/bq-08-print.png)

## The ten pages

| Scripture | Title | Picture | Little question |
| --- | --- | --- | --- |
| Revelation 4:11 | Jehovah Made Everything | Noah's ark, animals, birds, flowers, trees, rainbow and hills | Can you name three things that Jehovah made? |
| Psalm 83:18 | God's Name Is Jehovah | A child looking up at the moon and stars over the mountains | What is the name of the God who made the stars? |
| Ephesians 4:32 | Be Kind to Each Other | Two children sharing a teddy | How can you be kind to someone today? |
| 1 Thessalonians 5:18 | Always Say Thank You | A child picking flowers in a sunny meadow | What would you like to thank Jehovah for? |
| Psalm 23:1 | Jehovah Takes Care of Us | A shepherd with his sheep in a green meadow | Who looks after us just like a shepherd looks after his sheep? |
| Ephesians 6:1 | Listen to Your Parents | A family in the garden, the children helping | How can you help your mum or dad today? |
| Joshua 1:9 | Be Brave | A child standing tall on the path to the mountains | Who is with us when we feel scared? |
| Colossians 3:13 | Forgive One Another | Two friends side by side, friends again, with hearts above | What could you say to make friends again? |
| Acts 20:35 | Giving Makes Us Happy | A child carrying the shopping for an older neighbour | What could you share with someone? |
| Matthew 6:9 | Talk to Jehovah in Prayer | A child kneeling to pray in a quiet bedroom at night | What would you like to say to Jehovah? |

![All ten pictures](screenshots/bible-quest/bq-10-all-ten-line-art.png)

The scriptures live in one list (`src/bible/scriptures.ts`) so the Scripture
Garden can use the same ten.

### Copyright

- Every picture was drawn for this app from simple shapes (`src/bible/pictures.ts`).
  Nothing was traced, copied or downloaded, and there are no logos.
- Only the **reference** is shown, with an original title and question.
  No Bible translation text is stored. If you want verse wording shown, you
  supply the text you are happy to include.

### Easy to colour

Thick outlines, and every part (hair, face, sleeves, trousers, shoes, the sky,
the hills) is its own closed space. Each figure is drawn back to front with
white-filled shapes, so the paint bucket fills one part at a time. A check
filled every space on all ten pages with a different colour: no colour leaked
into the next space.

![Every space filled](screenshots/bible-quest/bq-09-all-ten-filled.png)

## Quiet by design

- No music, sound effects, speaking or autoplay. The Bible Quest page doesn't
  load the app's sound system at all, and its buttons are its own quiet ones. A
  test checks the code for sounds, and the browser check watched for any sound
  or speech starting: none did.
- No timers, scores, stars, coins, rewards, competitions or leaderboards. No
  sharing.
- No animations. The only movement is the press-down when a button is tapped.

## Saving and privacy

- A picture is saved as its colour layer (a PNG). The outlines are added back
  from the page each time.
- Saved on the tablet (its offline storage, IndexedDB), so it survives closing
  the app and works offline.
- Copied to the family's **home server** (`api/hh/art`, a new table in the
  existing Homework Hub database), so another tablet in the house sees it.
  Newest copy wins; a thrown-away picture is forgotten on both.
- Pictures are kept per child (the child chosen on "Who's here?"). Nothing is
  sent anywhere else. The server only accepts PNG pictures under 4 MB with
  plain-word ids.
- Leaving a picture with Back saves it, so nothing is lost.

## Printing

Print opens the printer with one landscape sheet: the title, the coloured
picture, the reference and the question. It uses the app's existing
`print-sheet` (the same one the grown-ups' word lists use), so only the sheet
prints.

## Keyboard

Everything works with Tab and Enter (Esc closes the menu). On the picture, the arrow keys move a
ring (hold Shift for small steps). Enter fills the space under the ring. With
the brush or rubber, Enter puts the pen down, the arrows draw, and Enter (or
Esc) lifts it.

## Files

New:
- `bible/index.html`: the page
- `src/bible/main.ts`: Bible Quest's front room, the picture list, My pictures
- `src/bible/colouring.ts`: the colouring screen, saving and printing
- `src/bible/fill.ts`: the paint bucket, tucking colour under lines, and undo/redo history
- `src/bible/pictures.ts`: the ten line drawings (people, animals, scenery)
- `src/bible/scriptures.ts`: the family's ten scriptures (shared with the garden)
- `src/bible/store.ts`: saving on the tablet and on the home server
- `src/bible/ui.ts`: quiet buttons and icons
- `src/bible/art.ts`: the door pictures
- `src/bible/garden.ts`: Scripture Garden rules (steps, review days, choices, fading words)
- `src/bible/gardenUi.ts`: the garden, plant, step and grown-ups screens
- `src/bible/gardenArt.ts`: the plants and trees at each stage, and the door picture
- `src/bible/gate.ts`: the quiet grown-up check (hold 3 seconds, then the PIN if set)
- `src/bible/bible.css`: styles
- `tests/bible.test.ts`: paint bucket, undo/redo, the scriptures, every picture, the garden rules, every plant drawing, quietness, no outside calls

Changed (small additions only):
- `src/launcher/main.ts`: the third door
- `src/ui/styles.css`: a narrower door row when there are three doors
- `src/family/sync.ts`: knows the `bible` page address
- `src/family/family.ts`: the family save has room for each child's garden
- `vite.config.ts`: builds `bible/` and caches it for offline use
- `server/server.ts`: stores pictures (`GET/POST api/hh/art`, `GET api/hh/art/:id`)
- `tests/server.test.ts`: picture storage tests

## How it was checked

- Vitest: 31 files, all tests pass. TypeScript is clean, and the build is OK.
- Browser (Playwright, Chromium):
  - **Ezra**, touch only, phone-sized landscape (844×390).
  - **Ebony-Rose**, keyboard only, tablet size (1280×800).
  - The route each time: home screen → Bible Quest → Colouring Corner → Psalm 23:1
    → bucket fills chosen through the corner menu (sky, grass, robe; neighbouring
    spaces stay untouched) → brush → undo → redo → menu closes → rubber (touch run)
    → Finished (saved, also on the home server; the scripture and question are
    shown) → Print → Keep colouring → colour more → Back (auto-save) → My pictures
    → reopen (colours kept) → bin, then Keep it → reload (still there) → Throw
    away (keyboard run) → home.
  - 24 checks passed in each run. No page errors, and no button smaller than 56 px.
  - Bible Quest opened in about 0.3 s.
- Homework Hub and Brick Town were opened afterwards and load without errors.
- Not tested on a real iPad or Android tablet, or on a real printer (the print
  sheet was checked as a PDF).

---

## Scripture Garden

A quiet garden where each of the ten scriptures is a plant. A child grows a
plant by getting to know its scripture. Built from the proposal, with your
answers: **no verse text**, **completely silent**, and **a grown-up confirms
"Said it!"**.

![The garden, all bare soil](screenshots/bible-quest/sg-01-garden.png)

### The garden

- **Ten beds**, one for each scripture, each with a wooden sign showing the
  reference. A plant has six looks: bare soil → a seed → a shoot → leaves → a
  bud → in flower. It moves on one look for each learning step finished, never
  on a timer.
- **Key scriptures grow as trees** (shoot → sapling → young tree → tree → tree
  in blossom) in the same bed, with a yellow sign. You hadn't picked which ones
  yet, so they all start as flowers, and you can mark any of them as key in the
  grown-ups panel at any time.
- Once learnt, a plant stays in flower. After 1 day, 3 days, 1 week, 2 weeks
  and then every month, it leans a little and shows a water drop. "Water it" is
  a short say-it-again. It never wilts or dies, and nothing is lost.
- Every plant has "Colour this picture", which opens the page in Colouring
  Corner (the child's saved copy if there is one) and comes back to the plant.
  The Colouring Corner's Finished screen also has a "Scripture Garden" button
  that opens that page's plant.

### The five steps

1. **Read it**: read the verse together from your own Bible. The app shows the
   reference, the title and what it teaches (the family's own words, no Bible
   wording). The grown-up taps "We read it".
2. **Match it**: find the picture for the reference (Ezra 2 pictures,
   Ebony-Rose 3). Ebony-Rose then also picks the reference for the picture
   from 3. A wrong choice just greys out: "Not that one. Try another."
3. **Build it**: Ezra picks the book from 2 big cards, with the chapter and
   verse already shown. Ebony-Rose puts the book, chapter and verse in order
   from 5 tiles (two are spares).
4. **Remember it**: the "what it teaches" line, said out loud, with more words
   hidden each go (Ezra 3 goes, Ebony-Rose 5, ending with first letters only).
   Tap a gap to peek.
5. **Say it to a grown-up**: the child taps "Said it!", and a grown-up checks:
   hold a button for 3 seconds (and type the family PIN if one is set). The
   flower opens.

| | |
|---|---|
| ![Read it](screenshots/bible-quest/sg-02-read.png) | ![Match it, Ezra](screenshots/bible-quest/sg-03-match-ezra.png) |
| ![Match it, Ebony-Rose](screenshots/bible-quest/sg-04-match-ebony.png) | ![Build it, Ezra](screenshots/bible-quest/sg-05-build-ezra.png) |
| ![Build it, Ebony-Rose](screenshots/bible-quest/sg-06-build-ebony.png) | ![Remember it](screenshots/bible-quest/sg-07-remember.png) |
| ![Grown-up check](screenshots/bible-quest/sg-08-grown-up-check.png) | ![In flower](screenshots/bible-quest/sg-09-in-flower.png) |
| ![Grown-ups panel](screenshots/bible-quest/sg-10-grownups.png) | ![A key scripture as a tree](screenshots/bible-quest/sg-11-key-tree.png) |

### Grown-ups panel

Opened from the garden with the same 3-second hold (and PIN). For each
scripture, it shows how far it has grown, when it was learnt and when the
next review is due, plus:
- **Make it a key one** / **Key: a tree**: switch between a flower and a tree.
- **Start again**: back to bare soil (asks first, with "Keep it" as the first
  choice). A key scripture stays a tree.

### Calm, like Colouring Corner

No sound, no scores, coins, stars, timers or competitions. The growing garden is
the only progress. There is no animation beyond the hold bar filling. Progress
is kept per child in the family save, so it syncs through the home server
like homework progress. Nothing leaves the home.

### How the garden was checked

- Unit tests: steps only count in order; the review gaps are 1, 3, 7, 14, 30,
  30 days; Start again keeps a tree a tree; every reference splits into book,
  chapter and verse; the right answer is always among the choices; words fade
  a bit more each go; every stage draws as a flower and a tree, thirsty or not;
  and the quiet check covers the garden files.
- Browser (Playwright, Chromium), Psalm 23:1 from bare soil to flower:
  - **Ezra**, touch only, 844×390.
  - **Ebony-Rose**, keyboard only, 1280×800 (holding Space for the grown-up
    check).
  - Each run covers: a wrong picture greys out; a peek; "Not yet" closes the
    check; a quick tap does **not** pass it; a full hold does; all six looks
    appear in order; Practise again; reload (the flower is still there, also
    after a fresh browser through the home server); grown-ups → make it a key
    one (it becomes a tree); Start again → Keep it; Colour this picture and back.
  - Ezra's second run started with grown-ups → Start again (back to bare soil).
  - No page errors, no sound of any kind, and no button smaller than 56 px.
- Colouring Corner checks re-run afterwards: 24 of 24 passed for each child.
  Finished → Scripture Garden opens the right plant with the coloured picture.
- Not tested on a real tablet.
