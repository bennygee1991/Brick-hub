# Discovery Table (now the Discovery Museum)

The table has grown into the museum: see [discovery-museum.md](discovery-museum.md). The packs, rules and checks below still apply.

Each classroom has a **Discovery Table** at the back, with a globe and a magnifying glass. It has its own button in the side dock. It holds one object for each topic. Opening an object shows picture cards, then a "try it at home" idea, then a small quiz.

## How topics get there (no API, nothing fetched)

New topics are **written together in a chat**, with facts checked against trusted sites, and added to the app as a file in `src/discovery/packs/`. Nothing is fetched on the tablets or the server. A pack is just part of the app.

Before a pack can ship, `npm test` checks that it follows the rules (`checkPack` in `src/discovery/types.ts`):

- **Sources:** 4 to 6 cards, every card has at least one source, and every source is on the trusted list. The list is BBC, National Geographic Kids, the Natural History Museum, the Science Museum, Royal Museums Greenwich, NASA, the Met Office, the RSPB, the British Museum and Britannica Kids, plus the **RHS**, added for gardening topics.
- **Reading level:** every sentence for Ezra is 12 words or fewer, and every key word for Ebony-Rose has a meaning.
- **Quiz answers come from the cards:** each quiz answer has to appear in the words of the card it's about.
- **No links** anywhere in what the children see. Pictures must be plain drawings, with no scripts and no outside images.
- **Quiz length:** Ezra's quiz has 3 or 4 questions, and Ebony-Rose's has 5 and mixes the question kinds.

To add a new topic every few weeks, tell me the subject. I'll check the facts on the trusted sites, write the pack, and you read it before it goes in.

## The first seven topics

Sunflowers, Tigers (kept gentle: stripes, swimming, cubs and keeping tigers safe), Monkeys, Hamsters, Octopuses, The Moon, The planets.

## Ezra

- Every card is **read aloud** automatically, with a big speaker button to hear it again.
- The sentences are very short.
- The quiz is spoken, and he answers by tapping pictures.

## Ebony-Rose

- The cards are at Year 3 reading level, and **key words** are highlighted. Tapping one shows and says its meaning.
- The speaker button is there if she wants a card read aloud.
- The "try it at home" card lists **Where we found this** (site names as text, never links).
- The quiz has 5 questions: tap the answer, true or false, and put in order.

## Stars, stickers and reviews

- Every answer counts towards today's goal and the train ticket, the same as the other tables.
- Getting all but one right fills the object with **gold** and earns the topic's sticker.
- New topics sparkle with a "New" badge for three weeks or until opened.
- Three weeks after a sticker, the object asks for a **quick quiz again**, so the facts come back.

## Grown-ups

The grown-ups' area (Homework settings, then Discovery Table) shows each pack for the chosen child:

- how they got on;
- a button to take the pack off that child's table, or put it back;
- **Facts, quiz and sources**: every card, the quiz answers, and the source addresses, as plain text.

## Screenshots

| | |
|---|---|
| ![](screenshots/disc-01-classroom.png) The table at the back of Ezra's classroom | ![](screenshots/disc-02-table-ezra.png) The seven topics |
| ![](screenshots/disc-03-card-ezra.png) A card for Ezra (read aloud) | ![](screenshots/disc-04-quiz-ezra.png) Ezra's picture quiz |
| ![](screenshots/disc-05-sticker.png) Sticker earned | ![](screenshots/disc-06-gold.png) Tigers filled with gold |
| ![](screenshots/disc-07-card-keyword.png) Ebony-Rose: tap a key word | ![](screenshots/disc-08-try-sources.png) Try it at home, and where we found this |
| ![](screenshots/disc-09-order.png) Put in order | ![](screenshots/disc-10-truefalse.png) True or false |
| ![](screenshots/disc-11-grownups.png) Grown-ups: facts, quiz and sources | |
