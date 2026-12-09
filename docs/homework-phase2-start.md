# Homework Hub, Phase 2-Start

Times Tables Picker, Tricky Words, Spelling Lists, the French table, the maths check and written maths questions.

## Times Tables Picker (both children)

- The picker shows tables 1 to 10, each with a picture: 2 is socks, 3 is a clover, 4 is car wheels and so on. Tap the tables you want, then pick a mode:
  - **Learn**: the table built up one step at a time, with a picture and a number line.
  - **Practise**: 10 questions from the tables picked.
  - **Speed run**: one minute. The best score is kept for each set of tables.
  - **Mix**: all the tables shown, mixed together.
- **Multiplication only.** The questions come in three forms: `7 × 4`, `7 × ? = 28` and `? × 4 = 28`. There is never a ÷ sign, and never the words "divide", "share", "half" or "quarter". An automated test checks this over 10,000 generated questions.
- Facts a child gets wrong come back more often in the next rounds.
- Each table gets bronze, silver and gold stars, from the child's results.
- **Grown-up settings** (Grown-ups → Homework):
  - **Show on the picker**: which tables appear. The default is "All ten".
  - **Doing at school**: these tables glow. Any tables set in Phase 1 were moved here.
  - **Each table goes up to**: × 10 or × 12.
- The old Speed Run table in the classroom is gone, because Speed run is now a mode inside Times Tables.

## Word lists (grown-ups)

- Paste words or upload a `.txt` or `.csv` file, then press **Check list**. The preview shows the cleaned words and lists anything it left out, with the reason: a link, numbers, or too long for one word. Nothing is saved until you press **Save list**.
- To add a sentence for "Hear and spell", write the word, a colon, then the sentence. For example: `because: I wore a coat because it was cold.`
- Each list can be:
  - ticked on or off;
  - edited or deleted;
  - opened to show its words with the child's results.
- Spelling lists can also print a test sheet.
- Tricky words can have a grown-up's own voice recorded. This needs the hub on HTTPS (see `hosting.md`); until then the tablet voice reads the words.
- Lists and recordings are kept on the home server and stay in the house. Each list is synced on its own, so two tablets editing different lists don't overwrite each other.

## Tricky Words (Ezra)

- The word is spoken, and Ezra picks it from 4 cards. A round is 8 words.
- The wrong cards are always real words: first from Ezra's own lists, then from a built-in list of common words. They are never made-up words.
- A wrong tap makes the right card glow, and the word is said again.
- A word is "known" after 5 right in a row. A missed word comes back first the next day.

## Spelling Lists (Ebony-Rose)

- Pick a list, then one of five games:
  - Hear and spell
  - Look, say, cover, write, check
  - Missing letters
  - Unjumble
  - Practice test (marked at the end)
- Missed words go on a **"tricky for me"** pile. A word leaves the pile after it is spelt right twice in a row.
- If a list has a test date within the next 4 days, the Spellings table glows and the classroom mentions the test.

## French (Ebony-Rose)

- Five topics:
  - numbers 1 to 10;
  - hello and goodbye;
  - colours;
  - how are you?;
  - my name is… / what's your name?
- **Learn** cards show a picture, the French, the English and a "say it like" guide.
- **Quiz** has 8 questions. They switch between "listen, pick the picture" and "see the picture, pick the French". Each topic earns stars.
- Only the tablet's own French voice is used. If the tablet has none, a note says so, and the "say it like" guide carries the sound.

## Maths check and written questions

- `tests/mathsAudit.test.ts` creates 3,000 questions per skill and works out each answer again from the question text. It checks:
  - choices are all different, include the answer, and are never negative;
  - number-pad answers are digits only;
  - pictures match the answer;
  - fractions are spoken as words ("three quarters", not "3 4ths").
- Ebony-Rose's place-value, counting, time, Roman numeral, perimeter, money and fraction questions now show a **written question**, such as "What is the tens digit worth?". In place-value questions, the digit being asked about is highlighted.

## Screenshots

| | |
|---|---|
| ![](screenshots/hw2-01-paste-preview.png) Paste and check a list | ![](screenshots/hw2-02-tables-settings.png) Times tables settings |
| ![](screenshots/hw2-03-tables-picker-ezra.png) Ezra's picker (2, 5, 10 glow) | ![](screenshots/hw2-04-tables-picker-ebony.png) Ebony-Rose's picker (3, 4, 8 glow) |
| ![](screenshots/hw2-05-tables-learn.png) Learn | ![](screenshots/hw2-06-tables-practise.png) Practise |
| ![](screenshots/hw2-07-tricky-words.png) Tricky Words: the right card glows after a miss | ![](screenshots/hw2-08-spelling-lists.png) Spelling lists (test soon) |
| ![](screenshots/hw2-09-missing-letters.png) Missing letters | ![](screenshots/hw2-10-unjumble.png) Unjumble |
| ![](screenshots/hw2-11-french-topics.png) French topics | ![](screenshots/hw2-12-french-learn.png) French Learn |
| ![](screenshots/hw2-13-french-quiz.png) French quiz | ![](screenshots/hw2-14-place-value-written.png) Written place-value question |
