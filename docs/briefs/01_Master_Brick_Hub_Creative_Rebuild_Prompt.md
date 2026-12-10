# BRICK HUB — THE BIG CREATIVE REBUILD
## Master development brief for Claude Code

Website: https://brick-hub-gamma.vercel.app/
GitHub repository: https://github.com/bennygee1991/Brick-hub

This is a major creative and educational development project. Transform Brick Hub from a collection of activities and games that currently share a similar visual style into a rich, interconnected world of learning.

I don't want a superficial visual refresh. I want each area to feel thoughtfully designed, full of personality, rewarding to explore, educationally valuable and genuinely fun.

**The overall vision: One Brick Hub universe. One recognisable identity. Lots of completely different worlds within it.**

Every world should have its own:
- Art direction and visual identity.
- Characters and personalities.
- Setting, atmosphere and environmental details.
- Story and sense of purpose.
- Gameplay mechanics.
- Progression and rewards.
- Learning opportunities where appropriate.
- Sound and animation personality.
- Secrets, surprises and reasons to return.

Work in stages. Do not rebuild everything simultaneously.

---

# 1. IMPORTANT DEVELOPMENT RULES

Before changing anything:

1. Thoroughly inspect the existing codebase and understand how the website, homework activities, games, shared components, save systems, player profiles and progression work.
2. Identify existing features worth preserving.
3. Identify bugs, limitations, duplicated systems and opportunities for reusable architecture.
4. Check the current Git branch and working tree.
5. Do not overwrite or remove existing functionality without understanding its purpose.
6. Do not replace working systems with simplified versions just to make development easier.
7. Do not introduce placeholder screens where a functioning feature is expected.
8. Do not make every game use the same templates, controls, layouts or gameplay.
9. Keep changes incremental, testable and reversible.
10. Maintain compatibility with existing saved progress wherever possible.

Before implementing a substantial feature, explain:
- What currently exists.
- What you propose to change.
- Which files and systems are affected.
- How existing functionality will be protected.

Work in small, complete stages. Test each stage before moving on. Do not claim a feature is complete until it has actually been implemented and tested.

---

# 2. THE OVERALL BRICK HUB IDENTITY

Brick Hub needs a recognisable identity of its own. It should feel like a welcoming creative universe for children, with a central place that connects all the different worlds.

The overall design should be:
- Friendly and inviting.
- Colourful without being visually overwhelming.
- Playful and imaginative.
- High quality and carefully crafted.
- Accessible for younger children.
- Easy for children to navigate independently.
- Consistent in quality but not repetitive in appearance.

Establish a small shared visual language:
- Recognisable Brick Hub branding.
- Consistent navigation conventions.
- A shared approach to buttons and interactions.
- Consistent accessibility controls.
- A recognisable reward and progression system.
- A common approach to saving progress and player identity.

However, individual worlds must NOT all look the same. The shared interface should connect the worlds, while the actual worlds have their own distinct art direction.

---

# 3. PRIORITY ONE: REBUILD THE HOMEWORK HUB

Turn the Homework Hub into a proper collection of interactive learning worlds rather than a simple list of educational activities.

Each subject should have a strong identity, visual environment, progression system and meaningful learning structure.

## 3.1 Number Rocket — The Maths Adventure

**Identity:** A colourful space exploration adventure.

Children are young space explorers travelling between planets, each representing a different mathematical skill.

Visual direction:
- Colourful planets.
- Animated rockets.
- Space stations.
- Friendly alien characters.
- Stars, moons, asteroids and cosmic scenery.
- Collectible rocket components.

Gameplay and learning:
- Number recognition.
- Counting.
- Number bonds.
- Addition and subtraction.
- Multiplication and division.
- Place value.
- Fractions.
- Patterns.
- Mental arithmetic.
- Estimation and reasoning.

Every planet should introduce a concept visually before asking children to answer questions.

Examples:
- Show multiplication using groups of objects.
- Show fractions using pieces of planets or space supplies.
- Show place value using hundreds, tens and ones.
- Show number bonds through objects that combine to make a target number.

Add short missions, worked examples, guided practice, independent challenges, optional harder missions, unlockable planets and rocket parts, and a visible learning map.

Wrong answers should trigger helpful explanations, not just a red cross.

## 3.2 Times Tables — Multiplication Workshop

**Identity:** A colourful invention workshop.

Children operate machines, build arrays and solve multiplication problems.

Visual direction:
- Mechanical contraptions.
- Moving gears.
- Conveyor belts.
- Number machines.
- Colourful workshop characters.

Gameplay:
- Build multiplication arrays.
- Group objects.
- Animate repeated addition.
- Complete missing-number challenges.
- Explore multiplication and division fact families.
- Practise individual times tables.
- Complete mixed-table challenges.
- Optional timed arcade challenges.

Show children WHY multiplication works, not just how to memorise answers.

Include progress by individual table and confidence in each fact.

## 3.3 Maths Quest — The Mathematical World

**Identity:** A large fantasy map with different mathematical regions.

Create distinct regions such as:
- Number Valley.
- Addition Harbour.
- Multiplication Woods.
- Fraction Falls.
- Measure Mountain.
- Shape City.
- Data Island.

Each region should contain:
1. A short introduction to the skill.
2. A visual explanation.
3. A worked example.
4. Guided practice.
5. Independent challenges.
6. Reasoning problems.
7. A creative application.
8. A final challenge.

Children should feel that they are exploring and unlocking a world, not completing a worksheet.

Include real-world problems involving money, measuring, building, sharing and planning.

## 3.4 Spellings — The Word Workshop

**Identity:** A magical word-making workshop.

Visual direction:
- Letter tiles.
- Bookshelves.
- Word machines.
- Friendly characters.
- A magical library.
- Animated letters and phonics symbols.

Gameplay:
- Hear and Spell.
- Look, Say, Cover, Write, Check.
- Missing Letters.
- Unjumble.
- Practice Test.
- Tricky Word challenges.
- Word Detective.
- Build a Sentence.
- Word Families.

Develop learning around:
- Phonics.
- Graphemes and phonemes.
- Syllables.
- Prefixes and suffixes.
- Spelling patterns.
- Vocabulary.
- Sentence construction.
- Punctuation.

Children should understand spelling patterns rather than simply repeat words. Include helpful explanations and repeated practice of words they find difficult.

## 3.5 Tricky Words — Word Detective

**Identity:** A friendly detective adventure.

Children investigate clues, listen carefully and discover hidden words.

Gameplay:
- Listen and identify.
- Select the correct word.
- Find the missing word in a sentence.
- Reveal hidden letters.
- Build words from letter tiles.
- Recall words after a delay.
- Complete little detective missions.

Use a gradual learning system that helps children remember words over time. Make mistakes feel like clues that help solve the mystery.

## 3.6 French — The Little French World

**Identity:** A colourful French town.

Children explore:
- A café.
- A market.
- A home.
- A park.
- A school.
- A train station.

Each location introduces useful French vocabulary and phrases.

Gameplay:
- Listen to native or high-quality French pronunciation.
- Match pictures and words.
- Repeat phrases.
- Build sentences.
- Order food.
- Introduce themselves.
- Ask simple questions.
- Complete conversations.
- Learn numbers, colours, animals, food and everyday vocabulary.

Progress from individual words to simple conversations. Use audio wherever possible. Do not rely on text alone.

## 3.7 Discovery Table — The Discovery Museum

**Identity:** A beautiful interactive museum and investigation centre.

Each subject should feel like entering a miniature exhibition.

Initial subjects include:
- Sunflowers.
- Tigers.
- Monkeys.
- Hamsters.
- Octopuses.
- The Moon.
- The planets.

Give each topic a consistent learning structure:

1. MEET — Introduce the subject.
2. EXPLORE — Discover interesting facts.
3. INVESTIGATE — Answer questions and examine details.
4. CREATE — Complete a related activity.
5. QUIZ — Test understanding.
6. SHARE — Save or display what was discovered.

Examples:

**Sunflowers:** Seed-to-flower life cycle; what plants need to grow; roots, stems, leaves and petals; build a sunflower life cycle.

**Tigers:** Habitats; stripes and camouflage; hunting adaptations; conservation.

**Octopuses:** Camouflage; intelligence; movement; underwater habitats.

**The Moon:** Moon phases; craters; gravity; lunar exploration.

**Planets:** Solar system; planet sizes; orbits; atmospheres; interesting comparisons.

Build a Discovery Museum where completed exhibitions are displayed. Allow new topics to be added without rebuilding the entire system.

## 3.8 Speed Run — The Learning Arcade

**Identity:** A fun arcade-style challenge area.

It should be optional and should never become the only measure of learning.

Include:
- Warm-up rounds.
- Personal bests.
- Accuracy scores.
- Short themed rounds.
- Mixed challenges.
- Untimed alternatives.
- Practice based on previous mistakes.

Reward improvement and confidence, not just speed. Never make children feel embarrassed about being slower.

---

# 4. PRIORITY TWO: CREATE BRICK TOWN

Once the Homework Hub has its new identity and structure, develop Brick Town.

Brick Town should become the central home of the Brick Hub universe: a living, welcoming little town that children want to return to.

Visual identity:
- A beautifully crafted miniature town.
- Charming buildings.
- Colourful gardens.
- Roads and pathways.
- A railway station.
- A town square.
- Shops and interesting places.
- Friendly characters.
- Animated environmental details.
- Different weather and times of day where appropriate.

Possible locations:
- Homework Hub.
- Number Rocket launch centre.
- Word Workshop.
- Discovery Museum.
- French Town travel station.
- Game Arcade.
- Creative Building Studio.
- Railway Station.
- Character homes.
- Community garden.

Each location should have a reason to visit. Children should see their progress reflected in Brick Town:
- New decorations appear.
- Buildings develop.
- Characters celebrate achievements.
- New areas unlock.
- Discoveries are displayed.
- Collectibles can be viewed.
- Completed learning missions contribute to the town.

Do not make the town a complicated menu disguised as a game. It should be a genuinely enjoyable little environment, while navigation remains easy.

Create a small number of memorable recurring characters who can connect the wider universe. Characters should have distinct personalities, appearances and roles.

---

# 5. PRIORITY THREE: REBUILD EACH GAME INDIVIDUALLY

Develop the games ONE AT A TIME. Do not give every game the same art style or gameplay framework. Treat each as an individual creative project.

Every game needs:
- A clear identity.
- A distinct visual art direction.
- An interesting setting.
- Memorable characters.
- A story with purpose.
- A satisfying gameplay loop.
- Progression.
- Secrets and discoveries.
- Meaningful rewards.
- Different challenges.
- A reason to replay.
- Age-appropriate learning opportunities where natural.

Do not force educational questions into every game. Some games should primarily be creative, imaginative and entertaining.

## GAME 1 — BOLT'S BIG RESCUE

**Identity:** A mechanical adventure in a world of friendly robots.

Art style:
- Handcrafted painted-plastic toy world.
- Chunky mechanical shapes.
- Visible bolts and panels.
- Glowing lights.
- Workshop machinery.
- Sparks, steam and moving components.
- Expressive robot characters.

Story: Bolt is a small but brave robot exploring a mechanical world where other robots have become stranded, lost or trapped. With help from Pip and other characters, Bolt explores different environments, solves mechanical puzzles and rescues the missing robots.

Gameplay:
- Platforming.
- Running and jumping.
- Double jumps.
- Mechanical switches.
- Gears and levers.
- Moving platforms.
- Optional routes.
- Hidden rooms.
- Rescue missions.
- Collectible parts.

Develop a living workshop hub. Every rescued robot should return to the workshop and add something new: a character, machine, decoration, new activity or useful ability.

Learning:
- Sequencing.
- Cause and effect.
- Patterns.
- Mechanical reasoning.
- Problem solving.
- Basic engineering ideas.

Bolt should have personality. Give him expressive animations, reactions and interactions.

## GAME 2 — TUMBLEDOWN TOWER

**Identity:** A cosy, mysterious storybook fantasy adventure.

Art style:
- Warm candlelight.
- Rich illustrated textures.
- Crooked furniture.
- Old books.
- Dusty corridors.
- Magical details.
- Cosy but mysterious environments.

Story: Wick explores a strange tower filled with unusual rooms, forgotten characters and magical secrets. Each floor should reveal something about the tower and its history.

Distinct floor themes:
- The Library.
- The Kitchen.
- The Attic.
- The Greenhouse.
- The Clock Room.
- The Cellar.
- The Observatory.

Gameplay:
- Exploration.
- Roguelike progression.
- Charms and upgrades.
- Hidden rooms.
- Environmental puzzles.
- Enemy patterns.
- Boss challenges.
- Discoverable objects.
- Collectible story fragments.

Make each floor visually and mechanically distinct. Let the camp or central resting area grow as the adventure progresses.

Learning:
- Logic.
- Patterns.
- Memory.
- Spatial reasoning.
- Reading and story comprehension.

Give Wick and supporting characters memorable personalities.

## GAME 3 — COMET COURIERS

**Identity:** A colourful interplanetary delivery adventure.

Art style:
- Distinctive planets.
- Different surface materials.
- Atmospheric skies.
- Rings and moons.
- Nebulae.
- Space stations.
- Strange and friendly creatures.

Story: Children become space couriers delivering parcels, helping inhabitants and exploring a solar system. Each planet should have its own ecosystem, characters and personality.

Gameplay:
- Deliveries.
- Route planning.
- Ship upgrades.
- Collecting cosmic creatures.
- Rescuing stranded travellers.
- Space races.
- Asteroid challenges.
- Exploring moons and stations.

Allow children to customise their spacecraft.

Learning:
- Direction.
- Distance.
- Route planning.
- Estimation.
- Astronomy.
- Classification.
- Resource management.

Create a sense that the universe is alive.

## GAME 4 — TURBO TOWN

**Identity:** A toy-car racing world.

Art style:
- High-quality collectible toy cars.
- Distinctive paint finishes.
- Detailed tyres and wheels.
- Charming miniature environments.
- Bright racing districts.

Story: Children are new drivers in Turbo Town, building their reputation through races, challenges and friendly competitions.

Districts:
- Seaside.
- Countryside.
- City.
- Mountains.
- Industrial area.

Gameplay:
- Races.
- Time trials.
- Delivery challenges.
- Obstacle courses.
- Rally events.
- Cop Chase.
- Turbo Cup.
- Rewind mechanics.
- Car customisation.
- Track design.

Learning:
- Speed, distance and time.
- Direction.
- Route planning.
- Estimation.
- Basic physics.
- Road safety.

Make each race type feel different.

## GAME 5 — PEBBLE HOLLOW

**Identity:** A cosy handcrafted underground village builder.

Art style:
- Felt.
- Clay.
- Moss.
- Rounded stone.
- Mushrooms.
- Warm lanterns.
- Underground streams.
- Soft natural lighting.

Story: Children help a group of little Pebblings build a thriving underground home.

Gameplay:
- Building rooms.
- Growing food.
- Gathering resources.
- Decorating homes.
- Creating paths and gardens.
- Helping villagers.
- Discovering new biomes.
- Festivals.
- Trading.
- Village expansion.

Pebblings should have individual names, personalities and roles. They should move around, interact with each other and respond to the environment.

Learning:
- Counting.
- Resource management.
- Planning.
- Seasons.
- Plant growth.
- Ecosystems.
- Spatial reasoning.
- Problem solving.

Avoid harsh failure states. The game should be gentle and forgiving.

## GAME 6 — BLOCK BUILDER

**Identity:** A creative toy-brick building sandbox.

Art style:
- Distinctive toy-brick materials.
- Satisfying block placement.
- Clear shapes.
- Rich environments.
- Decorative blocks.
- Plants, water, crystals and structures.

Gameplay:
- Free building.
- Digging.
- Discovering gems.
- Building houses and structures.
- Creative challenges.
- Blueprint mode.
- Themed environments.
- Saved builds.
- Gallery.
- Photo mode.

Add creative prompts such as:
- Build a bridge.
- Create a castle.
- Design a robot home.
- Build a village.
- Create a garden.

Learning:
- Shapes.
- Symmetry.
- Measurement.
- Patterns.
- Spatial awareness.
- Engineering.
- Design thinking.

Allow children to revisit and improve their creations.

## GAME 7 — DREAM HOUSE

**Identity:** A creative interior design and home-building world.

Art style:
- Beautifully detailed miniature furniture.
- Warm lighting.
- Soft shadows.
- Rich materials.
- Colourful fabrics.
- Plants and decorations.

Gameplay:
- Design rooms.
- Choose furniture.
- Change walls and floors.
- Decorate gardens.
- Create themes.
- Complete design briefs.
- Welcome visitors.
- Save and photograph designs.

Expand beyond the initial rooms over time.

Learning:
- Colours.
- Patterns.
- Symmetry.
- Spatial planning.
- Measurement.
- Creativity.
- Design choices.

Make decorating satisfying, expressive and easy to use.

## GAME 8 — DRAGON'S SECRET

**Identity:** A beautiful fantasy adventure with a distinctive illustrated world.

Art style:
- Hand-drawn storybook-inspired 2D environments.
- Rich foreground and background layers.
- Distinct kingdoms.
- Detailed foliage.
- Waterfalls.
- Magical skies.
- Beautiful character animation.

Story: Wren and Ember explore a world of secrets, forgotten places and mysterious dragon history. Each kingdom should reveal a new part of the story.

Gameplay:
- Exploration.
- Platforming.
- Environmental puzzles.
- Dragon abilities.
- Hidden paths.
- Dragon Coins.
- Clue stones.
- Multiple endings.
- Collectible discoveries.

Give Ember a strong personality and meaningful abilities.

Learning:
- Patterns.
- Sequencing.
- Spatial reasoning.
- Memory.
- Story comprehension.
- Ecosystems and habitats.

## GAME 9 — BOBBIN AND THE MOONSCALE DOOR

**Identity:** A handcrafted felt-and-paper storybook platform adventure.

Art style:
- Layered paper scenery.
- Felt characters.
- Visible stitching.
- Fabric textures.
- Cut-out shapes.
- Beautiful page transitions.
- Soft handmade lighting.

Story: Bobbin travels through a magical world searching for the secrets of the Moonscale Door. The world should feel like a living illustrated storybook.

Gameplay:
- Platforming.
- Scarf gliding.
- Thimble helmet abilities.
- Environmental puzzles.
- Collectible Dragon Coins.
- Story Pages.
- Checkpoints.
- Hidden areas.
- Optional challenges.

Build a memorable cast of woodland and village characters.

Learning:
- Story sequencing.
- Reading comprehension.
- Vocabulary.
- Spatial reasoning.
- Problem solving.

Make story pages into an illustrated collection children can revisit.

## GAME 10 — CLICKETY JUNCTION

**Identity:** A beautifully detailed miniature model railway world.

Art style:
- Miniature railway scenery.
- Detailed sleepers and tracks.
- Ballast.
- Platforms.
- Signals.
- Station signs.
- Tiny people.
- Hedges, sheep and fences.
- Steam and warm station lights.

Story: Children help Toot develop a railway network connecting little towns and villages.

Gameplay:
- Drive trains.
- Carry passengers.
- Deliver goods.
- Operate signals.
- Manage routes.
- Build tracks.
- Customise trains.
- Create timetables.
- Explore scenic routes.
- Complete railway jobs.

Learning:
- Counting.
- Time.
- Direction.
- Sequencing.
- Signals and logic.
- Route planning.
- Stopping distances.
- Sorting and categorisation.

Make the railway feel alive, with passengers, station activity and scenery.

---

# 6. ESSENTIAL: INDIVIDUAL DIFFICULTY FOR EACH CHILD

This is a major requirement across Brick Hub.

Every child must have their own learning experience and difficulty settings. Do not assume all children of the same age have the same ability, or that a child is equally confident in every subject.

## Child profiles

Each child should have an individual profile containing:
- Name or nickname.
- Age or school year, where provided.
- Individual subject settings.
- Current skill level.
- Learning progress.
- Areas of confidence.
- Skills needing more practice.
- Accessibility preferences.
- Preferred level of assistance.

Profiles must be properly separated so one child's progress does not affect another child's learning.

## Difficulty levels

Create flexible difficulty levels:

1. **Explore** — Very gentle introduction, visual demonstrations and lots of support.
2. **Learning** — Guided activities with helpful hints.
3. **Growing** — More independent practice and varied questions.
4. **Challenge** — More complex problems and fewer hints.
5. **Mastery** — Advanced reasoning, multi-step problems and extension challenges.

These are not simply question-speed settings. Difficulty should change:
- Question complexity.
- Number range.
- Number of steps.
- Vocabulary.
- Amount of visual support.
- Number of answer choices.
- Amount of scaffolding.
- Whether examples are provided.
- Whether hints are available.
- Complexity of game challenges.

## Adaptive learning

Build an adaptive system that can adjust difficulty based on demonstrated understanding.

For example:
- If a child answers correctly consistently, gradually introduce harder questions.
- If a child struggles, offer a simpler explanation or visual example.
- If a child makes repeated mistakes, revisit the underlying skill.
- If a child improves, gradually reduce assistance.
- Revisit previously difficult skills after a suitable interval.

Do not make difficulty jump suddenly. Do not punish children for mistakes. Do not make children feel they have been moved down a level.

Use positive language such as:
- Let's try another way.
- Here's a helpful clue.
- You're getting closer.
- Let's practise this together.
- Ready for a new challenge?

## Separate settings by subject

A child's maths difficulty must be independent of their spelling difficulty.

Allow parents or grown-ups to:
- View each child's progress.
- See strengths and areas needing practice.
- Set a starting difficulty.
- Adjust difficulty manually.
- Enable or disable automatic adjustment.
- See what skills have been covered.
- See improvements over time.

The system should recommend next steps without making diagnostic or educational claims it cannot support.

## Difficulty in games

Game difficulty should also be considered individually:
- Platforming assistance.
- Slower or faster game speed.
- More forgiving checkpoints.
- Puzzle hints.
- Reduced enemy pressure.
- Optional harder routes.
- Different challenge settings.

Accessibility settings must be separate from ability settings. A child needing reduced motion or larger text should not automatically be given easier gameplay.

## Technical requirement

Inspect the existing player/profile and save architecture first.

Implement the smallest reliable shared system that can support individual settings across all learning activities and games.

Avoid creating a completely different difficulty system for every activity. However, each activity and game must interpret difficulty in a way that makes sense for its own gameplay.

Do not destroy existing progress or reset children's saved data.

---

# 7. MAKE THE WORLDS FEEL CONNECTED

Children should feel part of one larger universe.

Use recurring characters, discoveries and collectibles where it makes sense.

Examples:
- A discovery made in the Discovery Museum could appear in Brick Town.
- A rescued robot from Bolt's adventure could appear in the workshop.
- Pebblings could visit a garden or building created by a child.
- A train from Clickety Junction could appear at Brick Town station.
- Collectibles could be displayed in a child's personal collection.
- Learning achievements could unlock decorations or optional activities.

Do not force every game to share the same characters or mechanics. Each game must retain its own identity. The connection should be subtle, charming and rewarding.

---

# 8. REWARDS AND MOTIVATION

Develop a positive reward system.

Potential rewards:
- Collectibles.
- Stickers.
- Decorations.
- Character interactions.
- New areas.
- Personal galleries.
- Achievements.
- Unlockable cosmetic items.
- New activities.

Preserve the existing train-ticket reward for completing homework where possible.

Make rewards reflect effort, improvement, exploration and learning.

Avoid:
- Punishment.
- Public rankings between children.
- Pressure to complete daily streaks.
- Excessive notifications.
- Making children feel they have failed if they stop.

Give children natural stopping points.

---

# 9. ART AND ANIMATION QUALITY

The current games share too much of the same visual language. That must change.

Use these distinct art directions:

| World | Visual identity |
|---|---|
| Number Rocket | Colourful space adventure |
| Times Tables | Mechanical invention workshop |
| Maths Quest | Illustrated fantasy map |
| Spellings | Magical word workshop |
| Tricky Words | Friendly detective world |
| French | Colourful French town |
| Discovery Museum | Beautiful interactive museum |
| Speed Run | Bright arcade |
| Brick Town | Handcrafted miniature town |
| Bolt | Painted mechanical toy world |
| Tumbledown Tower | Cosy candlelit fantasy |
| Comet Couriers | Colourful interplanetary adventure |
| Turbo Town | Collectible toy-car racing |
| Pebble Hollow | Felt, clay and moss miniature world |
| Block Builder | Toy-brick sandbox |
| Dream House | Detailed miniature interior design |
| Dragon's Secret | Illustrated fantasy adventure |
| Bobbin | Felt and layered-paper storybook |
| Clickety Junction | Detailed miniature model railway |

For every world, create an art direction document containing:
- Colour palette.
- Materials.
- Lighting.
- Character style.
- Environment style.
- Animation principles.
- UI treatment.
- Sound direction.
- Reference screenshots or visual references where useful.

Prioritise expressive character animation, idle animations, reactions to children, environmental movement, visual feedback, background life, beautiful transitions and detailed environments.

Do not simply apply different colours to the same underlying art.

---

# 10. IMPLEMENTATION ROADMAP

## Phase 1 — Audit and architecture
- Inspect the existing project.
- Document existing features.
- Identify reusable systems.
- Identify risks.
- Plan profile-specific difficulty architecture.
- Establish overall Brick Hub design principles.

Do not start a large visual rebuild yet.

## Phase 2 — Homework Hub
Develop the new Homework Hub experience. Work through each learning world individually.

Start with Number Rocket as the first complete exemplar. Then develop the remaining learning areas using the agreed quality standard.

Ensure each has meaningful content, learning progression and appropriate difficulty.

## Phase 3 — Brick Town
Create the central Brick Town experience. Establish the visual identity, locations, recurring characters and connection to the other worlds.

## Phase 4 — Games
Rebuild each game one at a time.

Recommended order:
1. Pebble Hollow.
2. Bolt's Big Rescue.
3. Bobbin and the Moonscale Door.
4. Clickety Junction.
5. Tumbledown Tower.
6. Comet Couriers.
7. Turbo Town.
8. Block Builder.
9. Dream House.
10. Dragon's Secret.

This order is a starting point, not permission to rush. Each game should be completed to a strong standard before starting the next.

## Phase 5 — Connected universe
Introduce shared collectibles, character appearances, discoveries and world connections.

## Phase 6 — Polish and testing
Test the full experience on:
- Desktop.
- Tablets.
- Mobile.
- Touch controls.
- Different child profiles.
- Different difficulty settings.
- Existing saved progress.

Test both functionality and visual presentation.

---

# 11. HOW I WANT YOU TO WORK WITH ME

Act as a senior game designer, educational designer, art director and experienced developer.

Be creative. Bring ideas to the project rather than simply following the brief literally. If you see an opportunity to make a world more imaginative, educational or fun, suggest it.

But don't make major creative or architectural decisions that could undermine the overall vision without explaining them.

For each phase:

1. Audit what already exists.
2. Present the proposed design.
3. Explain the gameplay and learning experience.
4. Explain the visual identity.
5. Identify the code changes.
6. Implement the work.
7. Test it.
8. Report what has actually been completed.
9. Identify anything still outstanding.

Do not try to implement all of this in one enormous change. Keep the code maintainable and the worlds capable of growing.

I want each game to feel like a game someone has genuinely designed, not an AI-generated collection of generic screens.

I want children to be excited to explore, learn, create and return.

**The ultimate goal: Brick Hub should feel like a little universe of its own — a place where learning is an adventure, creativity is encouraged, every child has their own journey, and every world has a personality worth remembering.**

Start with Phase 1. Audit the current project and come back with a concrete implementation plan for the Homework Hub and individual child difficulty system. Do not begin rebuilding all the games yet.
