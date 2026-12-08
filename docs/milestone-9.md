# Milestone 9 – Homework Hub and the train

Built in December 2026. The app opens on a front door with two choices:
**Homework Hub** and **Brick Town**. Homework earns a train ticket, and the
train takes you to Brick Town. When the ticket runs out, the conductor
calls everyone back.

The family's choices for this milestone:

- Homework Hub comes first.
- Each child has their own tablet, so tickets, saves and scores sync through the home server.
- Classrooms and core practice:
  - Ezra gets adaptive maths, from counting up to times tables.
  - Ebony-Rose gets times tables, Year 3 maths, and spellings typed in by a grown-up.
- Phonics is left for later.

## Three pages, one app

The app is called "Learn & Play" on the home screen.

| Address | What it is | Code |
| --- | --- | --- |
| `/` | Front door: "Who's here?", then the two big doors | `src/launcher/main.ts` |
| `/homework/` | Homework Hub: a 3D classroom for each child | `src/homework/` |
| `/bricktown/` | Brick Town, as before, with a train station | `src/main.ts` |

- **Who's here?** shows a tile for Ezra and one for Ebony-Rose.
  - "Someone else" (a friend visiting) goes through the grown-ups hold button and then to plain Brick Town, with no tickets.
- **The doors screen** says "Hello Ezra!".
  - The Homework Hub door has a ring that fills up as today's goal is done.
  - The Brick Town door shows a padlock and a ticket until a ticket is earned. Tapping it then gives a shake and says what to do.
  - With a ticket, the Brick Town door starts the train ride.
- One service worker covers all three pages, so everything still works offline.

![Who's here](screenshots/m9-01-whos-here.png)
![Doors, Brick Town locked](screenshots/m9-02-doors-locked.png)

## The classrooms

Code: `src/homework/classroom.ts`, `activities.ts`, `round.ts`.

- Each child has their own room: a whiteboard, a red door to the station, and a table for each activity.
- Walk with the stick or the arrow keys, or tap a table button on the right. Walking up to a table opens it.
- **The whiteboard** shows the day and 10 stars that fill as the goal is done.
  - It shows "15 / 25" for Ebony-Rose. Ezra gets stars only, because Ezra is only just starting to read.
- **Speaker button:** says what to do next, out loud.
- **Speech** uses the tablet's own British English voice. Nothing goes online. It is quiet when the sound is off.

| Table | Ezra (Number Rocket track) | Ebony-Rose (Maths Quest track) |
| --- | --- | --- |
| Number Rocket | Yes | |
| Times Tables | Yes (2, 5, 10 to start) | Yes (3, 4, 8 to start) |
| Maths Quest (Year 3) | | Yes |
| Spellings | Once a grown-up types some in | Yes |
| Speed Run (60 seconds) | Yes | Yes |

![Ezra's classroom](screenshots/m9-03-classroom.png)

### Number Rocket: adaptive maths for Ezra

Code: `src/homework/questions.ts` (`ROCKET`) and `src/homework/adaptive.ts`.

- **8 stages, about 30 skills:**
  1. counting and "how many?";
  2. more and less;
  3. number bonds;
  4. adding and taking away;
  5. doubles and halves;
  6. place value;
  7. counting in 2s, 5s and 10s;
  8. the first times tables.
- **Pictures for every question:** dots, ten-frames, blocks, arrays, sharing, coins, clocks, fractions.
  - Answers are picture-sized buttons, or a number pad for bigger numbers.
  - Each question is read aloud.
- **How it adapts:**
  - A skill is **mastered** at 90% right over the last 20 tries (at least 10 tries). For number facts, the answers also need to be quick: a median under 5 seconds (8 seconds for Ezra).
  - **Fast track:** the first 6 answers all right and quick also counts as mastered, so Ezra never has to repeat things already known.
  - **Struggling** (under 70% right over the last 10) brings in easier questions and more pictures.
  - Mastered skills come back for review after 1, 3, 7, 14 and 30 days.
  - Practice comes from the first 3 skills not yet mastered.
- A grown-up can set the highest stage Number Rocket may reach.

![A Number Rocket question](screenshots/m9-04-number-rocket.png)

### Times tables, Year 3 maths, spellings and Speed Run

- **Times tables:** grown-ups pick which tables (2 to 12). Ebony-Rose also gets some division facts (about 1 in 4). Ezra's come with pictures of groups.
- **Maths Quest (Year 3):** 15 skills from the Year 3 curriculum:
  - place value to 1,000, and 10 or 100 more or less;
  - counting in 4s, 8s, 50s and 100s;
  - adding and taking away 3-digit numbers;
  - the 3, 4 and 8 tables, and dividing by them;
  - fractions of amounts, and equivalent fractions;
  - money and change;
  - telling the time;
  - Roman numerals to XII;
  - perimeter;
  - length, mass and capacity;
  - word problems.
- **Spellings:** a grown-up types this week's words (one per line) in the grown-ups area.
  - Each word goes **Look, Say, Cover, Write, Check**: the word is shown and spoken, "Cover it" hides it, and the child types it on a big a–z letter keyboard.
  - Each letter turns green or red at the check.
  - A word spelled right twice becomes a quick test: it is only spoken, not shown.
- **Speed Run:** as many facts as possible in 60 seconds, with a best score to beat.
- **In every activity:**
  - After a second wrong answer, the right answer and a hint are shown.
  - Rounds are 8 questions (6 for the first Rocket stages).
  - There is a star for each right answer and a cheer at the end.

![Spellings: look](screenshots/m9-09-phone-spell-look.png)
![Spellings: write](screenshots/m9-10-phone-spell-write.png)

## Train tickets

Code: `src/family/family.ts`, `train.ts`, `ticketClock.ts`, `btPanels.ts`.

- **What earns a ticket** is set by a grown-up for each child, as a number of right answers, minutes of practice, or finished rounds.
  - It starts at 15 right answers for Ezra and 25 for Ebony-Rose.
- When the goal is done, a ticket card pops up with the child's face, "Brick Town" and the length (30 minutes to start).
  - "Go to Brick Town" starts the ride.
  - "Not now" keeps the ticket for later.
- **Bonus ticket** (can be turned off): doing the goal twice in a day earns one more ticket, at most once a day.
- **The ticket clock** is only running while Brick Town is on screen.
  - Closing the tablet or going back to homework pauses it.
  - A small ticket badge at the top shows a clock face going down (and minutes for Ebony-Rose).
- **The train ride** takes 5 seconds: a little train chugs past hills and sheep with the child's face in the window. After the first ride a tap skips it.
- **Arriving:** you step off at the new **Train Station** in the village (where "coming soon: train" used to be).
- **5 minutes left:** the conductor (a badger in a cap) waves and says so.
- **Time's up:**
  - **In the village,** the conductor's card says "All aboard for Homework Hub!" and can't be closed. The button rides the train back to the classroom.
  - **In a game,** the current level is allowed to finish. A note says "Last go! Then the train goes back".
    - The results card then has one button, "All aboard!", with a "Train time!" badge. Coins and scores from that level are saved first.
    - If a level runs on for more than 5 minutes after the ticket ends, the game saves and leaves by itself.
- **Without a ticket:**
  - The village, Shop and Town Hall stay open.
  - Game doors show a padlock. Tapping one brings the conductor: "You need a train ticket".
  - The village's gold dots lead to the station.

![Ticket earned](screenshots/m9-05-ticket.png)
![Train ride](screenshots/m9-06-train-ride.png)
![Arriving at the station](screenshots/m9-07-station.png)
![Ticket over in the village](screenshots/m9-08-all-aboard.png)
![Ticket over during a game](screenshots/m9-12-phone-last-go.png)
![Results with train time](screenshots/m9-13-phone-results-train-time.png)

### Ticket rules

Set in the grown-ups area, for each child.

| Rule | What happens |
| --- | --- |
| **On** (default) | Brick Town games need a ticket |
| **Gentle** | Games are always open. A ticket adds a gold carriage to the train and **double coins** |
| **Off** | No tickets at all |
| Weekends: Free play | Saturday and Sunday count as Off |

## Grown-ups area

Code: `src/family/settingsPanel.ts` and `gate.ts`.

- **Opening it:** the round grown-ups button (front door, classroom, or the Brick Town grown-ups area). Hold "Hold me" for 3 seconds, then enter the PIN if one is set.
- **Per child:**
  - name and school year;
  - what earns a ticket, and how many;
  - which times tables;
  - how far Number Rocket may go;
  - this week's spellings;
  - ticket rule, length (15 to 60 minutes), bonus ticket and weekends;
  - **Grant a ticket now** (15, 30 or 60 minutes);
  - a plain-text **homework report**: today, the last 7 days, skills mastered, tricky facts and spellings. It has a Copy button.
- **Grown-ups PIN** (4 digits, optional): only a scrambled copy is stored.
- **Server status line:** shows whether this tablet can reach the home server and when it last synced.
- In Brick Town's grown-ups area, each player can be **linked** to Ezra or Ebony-Rose (or left as a guest). The train always brings a child to their own player.

![Settings on a phone](screenshots/m9-11-phone-settings.png)

## A tablet each: the home server

Code: `server/server.ts`, `src/family/sync.ts`, `merge.ts`, `btSync.ts`. How to run it: `docs/hosting.md`.

- **A small server** in Node.js 22, with no extra packages. It serves the app and keeps two small databases:
  - `hh.db` for homework and tickets;
  - `bt.db` for Brick Town players.
- **When tablets sync:**
  - when the app opens;
  - every 30 seconds;
  - when a tablet wakes up;
  - a couple of seconds after anything changes.
- **Offline first.** Without the server everything still works on the tablet, and it catches up later.
- **Merging two tablets' copies:**
  - Ticket time used takes the larger number, so time can't be "won back".
  - Homework days keep the higher counts.
  - Brick Town players keep the newer copy, but scores, play log and weekly wins from both tablets are kept.
  - A deleted player stays deleted everywhere.
  - A brand-new tablet never overwrites the server's family settings.
- **Privacy:**
  - Names, answers and spellings stay on the tablets and the home server.
  - The server makes no outside calls.
  - The pages load nothing from outside, and a strict content security policy blocks anything else.
  - A test checks the built app for outside web addresses.

## Phones, tablets and keyboards

- Everything was checked with touch on a tablet (1180×820) and a phone held sideways (844×390).
  - On short screens the classroom's table buttons go into two columns.
- Everything was also checked with a keyboard only:
  - Tab and Enter to pick a child and a door;
  - arrow keys or WASD to walk;
  - digits, 1–4 for picture choices, and letters for spellings;
  - Enter to check, Backspace to rub out, Escape to leave a round.
- Touch targets are at least 56 px.

![Classroom on a phone](screenshots/m9-14-phone-classroom.png)

## Loading times

Measured on the built app from the home server, with software graphics (slower than a real tablet):

| Page | Ready in |
| --- | --- |
| Front door | 0.1 s |
| Homework Hub classroom | 2.4 s |
| Brick Town village | 3.0 s |

## Tests

`npm test`: 120 tests pass, including:

- `tests/homework.test.ts`:
  - question generators;
  - the adaptive rules;
  - tickets, rules and weekends;
  - merging tablets' copies.
- `tests/server.test.ts`:
  - the API, sync and PIN-protected ticket grants;
  - static files, path tricks and security headers;
  - a scan of the built app for outside web addresses.

## Not in this milestone

- Phonics, as agreed.
- A grown-ups view of the homework report on the server itself. For now, copy it from any tablet.
