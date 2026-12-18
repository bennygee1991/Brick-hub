# Playing together (family multiplayer)

The family's tablets can see each other while they play. Everything goes
through the home server only: nothing leaves the house, and there is no chat
of any kind.

## Stage 1: see each other (built 18 Dec)

- **Brick Town:** each child walks round the village as their own animal.
  - A name tag shows their face, their name and a green two-figure "real player" mark. Computer drivers and pilots never have it.
  - When someone arrives, a short note says "Ebony is in Brick Town!".
  - Chips at the top say where the others are playing, for example "Ebony · Turbo Town". Tapping one walks you to that game's building.
- **Turbo Town:** while driving round town you see the other child's kart in their colour, with a name tag and a dot on the map. Races are still your own.
- **Comet Couriers:** while flying in the same world you see each other's ships with a bigger tag, and a ringed dot on the radar. Inside Comet Central (hangar, office, terminal) you're out of sight.
- **Grown-ups:** in Brick Town's grown-ups settings, "Play together" is On by default and can be turned off for each tablet.

## How it works

- **Server side** (`server/server.ts`): the home server speaks WebSocket at `api/together`. It's written by hand, with no outside packages.
  - It only accepts connections from its own pages at its own address, and at most 16 tablets.
  - Each frame is limited to 4 KB.
  - It drops tablets that go quiet for 60 seconds.
- **What travels:**
  - who is playing: name, animal, colour;
  - where they are, for example `village`, `turbo:town` or `comet:bloom`;
  - positions, about ten a second, and only to tablets in the same place;
  - game moments: short ids and numbers only, never words with spaces, so they can't carry messages.
- **Tablet side** (`src/core/together.ts`): it reconnects by itself with a growing wait. With no home server, or with the switch off, nothing is sent and the games play as before.
- **Showing the others** (`src/core/peers3d.ts`): each other child is drawn as a character, car or ship that glides smoothly to the latest position and never gets merged into the scenery.
- **Security policy:** the pages' Content Security Policy now allows WebSockets back to the same host only.

## Checked

- **Tests** (`tests/together.test.ts`) use real WebSockets against the server. They check:
  - the roster;
  - positions only within one place;
  - game moments: short ids get through, words are refused;
  - name tidying;
  - refusal from another site;
  - frame reading and limits.
- **Two separate browsers** on one server (built app), as two children:
  - **Village:** each sees the other, and walking shows on the other tablet.
  - **Chips:** "Ebony · Turbo Town" appears, and tapping it walks to the garage.
  - **Turbo Town:** each sees the other's kart, and it moves when she drives.
  - **Comet:** each sees the other's ship in Bloom Market. When one goes to another world, the other stops seeing her.
- **Not tested on the real tablets.**

## Stage 2: racing each other in Turbo Town (built 18 Dec)

- At any circuit gate, each family member driving in town gets a green **Race [name]** button, with their face.
- Their tablet shows "[name] wants to race you!" with **Race!** and **Not now**. No answer within 30 seconds counts as not now.
- Both tablets go to the same race and wait for each other. The one that asked starts the lights for both.
- Each car is shown on the other tablet with its name tag. Family cars pass through each other.
- Each tablet sends how far round the track it is, so both show the right place while racing.
- When a car crosses the line, **the home server** decides the place (first to arrive). No tablet's clock decides.
- Coins work as in a normal race: the server checks the time and pays for the place.
- If the other tablet doesn't arrive within 25 seconds, the race carries on against the computer drivers.
- **Checked in two browsers** against the home server: invite, yes, both racing, places shown live; Ebony finished 1st and Ezra 2nd on both screens. The finishes were moved forward in the test, so the server rightly refused coins.
- **Not tested on the real tablets.**

### Stage 2b: computer drivers and the Family Cup (built 18 Dec)

- **Computer drivers in family races.** The grid is filled to six cars. The tablet that asked runs the computer drivers. It sends their positions to the other tablet ten times a second (cars and names, nothing typed). Each computer driver has the robot tag, so the children can tell them from family.
- The home server gives every finisher a place, computer drivers too, so both screens show the same order.
- The weather is chosen from the race's code, so both tablets have the same sky.
- **Family Cup.** In the **Race Club**, each cup has a **With [name]** button for each family member in town. The same buttons are in the **Cups Hall**. Three races in a row, with the same computer drivers each race. After each race both tablets show the same points table, and **Next race** takes both on together.
- Each child has their own cup entry on the home server, so cup coins are paid and checked as before.
- **Checked in two browsers** against the home server:
  - invite card shown and accepted;
  - both raced with the same four computer drivers;
  - the race 1 points table was the same on both screens;
  - both went on to race 2 together.
- In race 2, the computer cars appeared on the second tablet about 9 seconds after the start. These test browsers draw very slowly, so that is the likely cause. Worth watching on the tablets.
- **Not tested on the real tablets.**

## Stage 3: flying a delivery together in Comet (built 18 Dec)

- While flying a cargo contract, there's an **Ask [name] to fly with you** button for each family member flying in the same world.
- Their tablet asks "Fly with Ezra?" with **Fly together** and **Not now**. No answer within 30 seconds counts as not now.
- The helper gets the same arrow and trail to the same destination, through the Star Lanes. A **Stop helping** button lets them leave.
- When the leader delivers, their report says who flew with them. The helper's tablet is told, and once the helper reaches the destination, **the home server** pays them a helper's share.
  - The share is 40% of the contract's pay, plus 1 reputation, within the usual daily limit.
  - The server only pays for a delivery it has already checked and paid, never to the leader themselves, and only once per helper.
  - It won't pay for deliveries more than 2 hours old.
- If the leader takes too long, the helper waits 3 minutes at the destination, then flies on.
- Needs the home server. On a tablet using its own wallet, the helper is thanked but not paid.
- **Checked in two browsers** against the home server:
  - Ezra took a Fizz contract and asked Ebony. She said yes, and both autopiloted there.
  - Ezra got a super delivery report saying "Ebony flew with you". Ebony got "You helped Ezra! +105 +1", and her wallet on the server showed 105 credits and 1 reputation.
- **Not tested on the real tablets.**
- **Seen while testing:** in my very slow test browsers, both wallets first fell back to the tablet's own wallet, because the home server's first answer took over 5 seconds. A test-only hook reconnected them. Worth watching on the real tablets.
