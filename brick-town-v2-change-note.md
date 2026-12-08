# Brick Town Phase 2 – Change note (8 December 2026)

Add this file to the Brick Town repository next to `BRIEF_V2.md`. It overrides any earlier copy of `BRIEF_V2.md` or `games/06-bobbin-and-the-moonscale-door.md` where they differ.

## Why

The family doesn't want any Christmas-style themes in Brick Town. **Don't use elves, wrapped presents, gift-unwrapping animations, Santa-style sleighs, stockings or Christmas decorations anywhere in the village or the games.** Snow and winter levels are fine.

## What changes

### 1. Wish Box: Delivery Day (BRIEF_V2.md, section 6)

Replace the parcel and unwrapping with a **crate reveal by the Tinkerbots** (the little helper robots from Bolt's Big Rescue).

- **Saturday morning, 09:00 (guess):** the delivery train arrives at Brick Town Station pulling a flatbed wagon. There is a **wooden crate** for each child, stamped with their avatar.
- A **Tinkerbot helper wheels each crate onto the platform.** When the child taps it, the lid pops off with a spring and a puff of sawdust, and each new item rises out on a little lift platform with sparkles.
- Wishes that came true get an "It came true!" stamp on the wish wall, as before.
- A wish that isn't ready yet says **"The Tinkerbots are still building it,"** with a picture of a Tinkerbot hammering away.
- *Deliver now* in the grown-ups area does the same crate reveal.

### 2. Wish Box: the parent's "kindly say no" card

Replace the reply card text with:

> "The Tinkerbots can't build a real pony, but how about a pony hat?"

Any other reply cards should use the Tinkerbots as the makers too, never elves.

### 3. Wish drop data format

In the `wish_drop` item JSON, change `"unlock": "gift"` to **`"unlock": "wish"`**. Use `"wish"` for every item that comes from the Wish Box.

### 4. Milestone 2E check

Change the check to: "a wish made by tapping pictures **arrives in a crate** after a parent approves a (fake) Night Shift drop."

### 5. Bobbin and the Moonscale Door (games/06)

In the story, change "Marmalade gave those coins to the valley folk as presents" to **"Marmalade shared those coins with the valley folk."** Nothing else in the game changes.

## What stays the same

- Everything else in `BRIEF_V2.md`, `FAMILY_LINK.md` and the game 6 concept file.
- The wizard hat and all other outfits, patterns and stickers in the parts library.
- The Wish Post building, Penny the post-pigeon, the wish wall and the parent's wish queue.
