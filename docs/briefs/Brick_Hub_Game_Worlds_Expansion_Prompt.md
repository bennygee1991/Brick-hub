# Brick Hub — Complete Game Worlds, Bosses, Vehicles, Spaceflight & Solar System Expansion Prompt

## Your role

Act as a senior game designer, children's learning-game specialist, creative director, systems designer, and careful software engineer working on **Brick Hub**.

Website: https://brick-hub-gamma.vercel.app/  
GitHub repository: https://github.com/bennygee1991/Brick-hub

Your task is to turn the existing Brick Hub games into a collection of memorable, polished, interconnected game worlds. Expand the ideas below into a practical design and implementation plan, then implement the work incrementally in the existing project.

This is a children's platform. Keep the experience welcoming, imaginative, safe, readable, age-appropriate, accessible, and rewarding. Avoid manipulative monetisation, frightening intensity, punishing failure, or progression that pressures children to play for long periods.

## Non-negotiable project rules

1. **Inspect before changing anything.** Review the existing repository, architecture, game implementations, assets, save systems, player profiles, controls, and tests. Identify what already exists and what is only proposed.
2. Preserve working functionality. Do not replace existing systems just because a new approach seems easier.
3. Do not claim a feature is complete unless it is implemented and tested. Distinguish clearly between existing, partially implemented, planned, and completed features.
4. Work in small, reviewable phases. Avoid a giant rewrite.
5. Reuse shared systems where appropriate, but give every game a distinctive identity, mechanics, environments, characters, and visual language.
6. Do not make every world look like the same reskinned environment. Shared Brick Hub branding may unify navigation and accessibility, but each game must feel like its own place.
7. Keep controls usable on touchscreens, keyboards, and other currently supported input methods.
8. Keep saves reliable and scoped to the correct child profile.
9. Add or update tests for meaningful changes. Run the relevant checks after each phase and report their actual results.
10. If a design decision depends on an unclear existing implementation, inspect it and explain the options before making a risky change.

## Overall creative direction

Brick Hub should feel like a lovingly made universe of toy-like worlds. The central brand can share friendly typography, clear menus, readable buttons, accessible settings, consistent profile handling, and a common reward language. However, the art direction of each game should be individually recognisable.

Give every world:
- A clear visual identity, palette, materials, lighting, atmosphere, and environmental shape language.
- A recognisable cast with expressive idle, movement, reaction, and interaction animations.
- Environmental life: weather, moving foliage, water, lights, background creatures, machinery, passing vehicles, and other small details where appropriate.
- Strong feedback for actions: sounds, particles, animation, controller/touch feedback where supported, and clear visual confirmation.
- Secrets, optional discoveries, and meaningful reasons to revisit.
- A gentle progression loop that rewards curiosity, creativity, learning, and mastery.
- Age-appropriate reading and control options.

### Distinct art identities

- **Bolt's Big Rescue:** painted toy-mechanical world; chunky friendly robots, workshop materials, gears, warm metal, painted wood, and lively machinery.
- **Tumbledown Tower:** cosy illustrated fantasy; candlelight, aged books, soft shadows, rounded architecture, magical objects, and a storybook atmosphere.
- **Comet Couriers:** colourful, adventurous space-world identity; expressive planets, readable orbital maps, playful spacecraft, cosmic weather, and distinct planetary environments.
- **Turbo Town:** collectible toy-car aesthetic; bold vehicle silhouettes, tactile tracks, clear racing lines, bright districts, and satisfying vehicle reactions.
- **Pebble Hollow:** handmade miniature world; natural textures, tiny homes, moss, pebbles, roots, mushrooms, lanterns, and a lived-in village.
- **Block Builder:** toy-brick construction aesthetic; clear modular pieces, satisfying placement, readable materials, and large creative spaces.
- **Dream House:** warm design-play identity; tactile interiors, expressive colour and material choices, gardens, furniture, and welcoming neighbourhoods.
- **Dragon's Secret:** magical adventure identity; atmospheric kingdoms, dragon-scale motifs, strong environmental silhouettes, and expressive fantasy creatures.
- **Bobbin and the Moonscale Door:** tactile felt, paper, fabric, stitched details, folded-paper structures, and illustrated storybook presentation.
- **Clickety Junction:** model-railway identity; miniature scenery, tactile tracks, detailed stations, trains, signals, and changing landscapes.

## Game-by-game expansion plans

Treat the following as a proposed creative framework, not as a demand to build every level immediately. First map it against the current code and assets. Adjust counts where scope, performance, or existing architecture makes a better solution necessary, but explain the reason.

### 1. Bolt's Big Rescue

**Suggested structure:** 6 worlds, approximately 3 levels per world, with 6 major boss encounters.

Worlds:
1. **Rusty Workshop** — movement basics, switches, simple machinery, and the rescue premise.
2. **Gearwood Forest** — rotating gears, moving platforms, natural-mechanical hazards, and timing.
3. **Steamworks** — steam pressure, valves, lifts, pipes, and environmental cause-and-effect.
4. **Clockwork City** — timed machinery, moving structures, precision platforming, and interconnected mechanisms.
5. **Crystal Caverns** — light, energy, reflections, crystals, and new puzzle interactions.
6. **The Great Machine** — a finale combining the skills and mechanics learned across the game.

Suggested bosses/major encounters:
- Scrapjaw
- Gear Guardian
- Boiler Beast
- Clockwork Knight
- Crystal Golem
- The Broken Core

Core mechanics to explore:
- Double jump.
- Magnetic hands or magnetic surfaces.
- Electric pulse to activate machinery.
- Temporary power boost.
- Wall grip or safe climbing sections.
- Companion-robot abilities.
- Switches, levers, pulleys, gears, pressure systems, and sequence puzzles.

Make bosses readable and fair. Use telegraphed patterns, safe recovery windows, optional assistance, and puzzle-solving as well as action. A boss should test skills taught in its world rather than introduce an unfair surprise.

**World consequence:** rescued robots should return to the workshop and visibly change it. They might repair machines, open a training corner, run a shop, decorate the hub, or offer small optional challenges. Make the hub feel more alive as the rescue progresses.

### 2. Tumbledown Tower

**Suggested structure:** 8 floors, with several rooms and one memorable floor event or encounter per floor.

Floors:
1. Entrance Hall
2. Grand Library
3. Forgotten Kitchen
4. Overgrown Greenhouse
5. Clockwork Floor
6. Attic of Whispers
7. Observatory
8. Lantern Chamber

Use each floor to introduce a distinct visual setting and puzzle language:
- Library: sorting, symbols, patterns, and clues in books.
- Kitchen: ingredients, sequence, heat, and timing.
- Greenhouse: plant growth, light, water, and routes.
- Clockwork: gears, timing, and moving platforms.
- Attic: memory, sound, and hidden-object clues.
- Observatory: constellations, rotation, and spatial reasoning.
- Lantern Chamber: combine the tower's learned mechanics.

Suggested major characters or encounters:
- The Librarian
- The Clockmaker
- The Root Queen
- The Shadow Collector
- The Lantern Keeper

These need not all be combat bosses. Use puzzle duels, chase sequences, character choices, and multi-stage environmental encounters. Expand the charm system with understandable combinations and clear descriptions. Let the camp or safe room grow as the player progresses. Preserve the cosy tone even when the tower is mysterious.

### 3. Comet Couriers — spaceflight and solar-system adventure

This game should make space travel feel exciting and understandable, while keeping astronomy broadly accurate and age-appropriate.

**Suggested destination network:**
- Mercury
- Venus
- Earth
- Mars
- Jupiter
- Saturn
- Uranus
- Neptune
- Luna (the Moon)
- Europa (moon of Jupiter)
- A space station
- An asteroid belt route

This is a suggested network of destinations, not a requirement to land on every celestial body. Some destinations should be fly-through missions, orbital deliveries, moon expeditions, or station visits.

**Important science accuracy:**
- Mercury is rocky, cratered, and has extreme temperature differences.
- Venus has thick clouds and extreme surface heat. Prefer cloud-station or probe missions rather than a normal surface delivery.
- Earth has varied environments and familiar weather.
- Mars has deserts, canyons, and a history of exploration.
- Jupiter is a gas giant. Do not depict a solid surface landing; use atmospheric probes, orbital missions, and its moons.
- Saturn is a gas giant with spectacular rings. Use orbital missions and icy moons.
- Uranus is an ice giant with a distinctive pale-blue appearance and unusual seasonal conditions.
- Neptune is an ice giant with powerful winds. Use probes or orbital missions.
- The Moon is a low-gravity rocky world with craters and a research base.
- Europa is an icy moon with a hidden ocean beneath its surface; use safe science-station and probe missions.
- Include asteroids, comets, dwarf planets such as Pluto, telescopes, satellites, and space stations as optional discoveries.

**Spaceflight mechanics:**
- Accelerate and brake.
- Turn and bank.
- Controlled boost.
- Gentle drift around asteroids.
- Gravity-assist routes and slingshot challenges, explained visually.
- Fly through rings and beacon gates.
- Follow route markers and delivery signals.
- Approach and dock with stations.
- Land on suitable rocky worlds or moons.
- Manage cargo space and understand that heavy cargo can affect handling.
- Avoid hazards with clear warning cues and forgiving recovery.

Provide a **Flight Assist** mode with generous guidance and a more advanced mode with greater manual control. Do not make advanced flight the only way to progress.

**Suggested ships:**
- **Comet Bug:** starter ship, balanced and forgiving.
- **Star Dart:** quick and nimble racing ship.
- **Cargo Cub:** sturdy ship for heavy deliveries.
- **Nova Explorer:** scanning and discovery-focused ship.

Ships should have meaningful, understandable differences rather than simple power rankings. Allow cosmetic customisation and gradual upgrades.

**Major encounters and missions:**
- A runaway mining machine.
- A magnetic asteroid field.
- A Jupiter storm-probe rescue.
- A rogue delivery drone.
- A Saturn-ring navigation challenge.
- An ancient Comet Engine mystery.

These should mix flight, navigation, repair, observation, and problem-solving. Avoid making every encounter a combat boss.

**Living solar system:** deliveries should sometimes change destinations. For example, a successful mission might help a small moon establish a greenhouse, improve a station, or reconnect a research outpost. Show these changes visually on return visits.

### 4. Turbo Town — cars, tracks, and championships

**Suggested structure:** 7 regions, around 5 tracks per region, and a championship finale.

Regions:
1. Turbo Town
2. Sunny Shores
3. Pinewood Valley
4. Frostbite Mountain
5. Neon City
6. Rustbucket Industrial
7. Grand Prix Island

Suggested vehicle roles:
- **Starter:** balanced and easy to handle.
- **Bruiser:** strong acceleration and sturdy handling.
- **Mudskipper:** suited to muddy and off-road routes.
- **Comet:** high top speed but needs careful control.
- **Crusher:** handles rough terrain and obstacles.
- **Classic:** precise cornering and a distinctive driving feel.

Give every car a distinct silhouette, personality, sound, animation, and handling identity. Do not make one car objectively best at everything.

Core driving mechanics:
- Acceleration, braking, steering, and drifting.
- Boost with clear timing and recharge rules.
- Jumps and ramps.
- Shortcuts and alternate routes.
- Different surface grip.
- Weather and environmental effects.
- Optional pit stops, repairs, and simple upgrades.
- A rewind or retry feature that makes experimentation friendly.

**Suggested championship rivals:**
- Speed specialist.
- Shortcut expert.
- Drift champion.
- Off-road specialist.
- Defensive driver.
- Playful trickster.
- Reigning champion.

Make rivals memorable through their car design, driving style, dialogue, and track behaviour. Use readable racing rules and avoid punishing collisions.

**Track Creator:** let children place road sections, ramps, bridges, tunnels, scenery, and simple obstacles. Provide snap-to-grid and free placement options, undo/redo, test drive, save, and share within the child's own profile where supported. Include guided track-building challenges.

### 5. Pebble Hollow — village and colony builder

**Suggested structure:** 6 biomes or village districts, with around 30 meaningful building or restoration projects over time.

Biomes:
1. Mushroom Meadows
2. Crystal Caves
3. Rootwood Forest
4. Lantern Lake
5. Mossy Mountains
6. Forgotten Burrows

Build and develop:
- Homes and shared buildings.
- Farms and gardens.
- Paths, bridges, and gathering places.
- Workshops, libraries, and useful community buildings.
- Festivals and seasonal decorations.
- Caves, viewpoints, and hidden areas.
- Places for visiting traders and travellers.

Each Pebbling should be an individual character with:
- Name and visual identity.
- Personality and favourite activities.
- Home.
- Job, hobby, or helpful role.
- Simple social interactions and relationships.

Use resource collection and planning as gentle learning opportunities. Show what buildings do before the child commits resources. Avoid scarcity pressure, irreversible mistakes, or character death. No conventional boss fights are needed; use restoration milestones and community celebrations instead.

The village should visibly become more lively and personalised as the child builds it.

### 6. Block Builder — creative construction sandbox

**Suggested environments:**
1. Green Valley
2. Snowy Peaks
3. Desert Kingdom
4. Crystal Caves
5. Ocean World
6. Floating Islands
7. Jungle Ruins
8. Volcanic Lands

Prioritise open-ended creation. Include:
- Free placement and grid/snap placement.
- Rotation and material choices.
- Doors, windows, roofs, furniture, plants, lights, and decorations.
- Terrain shaping where feasible.
- Water, bridges, and simple moving elements.
- Blueprints and guided building challenges.
- Save slots or named builds scoped to the child profile.
- A gallery or photo mode if supported.

Suggested optional challenges:
- Build a castle.
- Build a railway station.
- Build a dragon's home.
- Build a zoo or wildlife sanctuary.
- Build a bridge.
- Build a space station.
- Build a village.

Invite friendly characters to visit saved creations. Do not add bosses; the player's imagination is the main event. Make building feel satisfying through placement animation, sound, and clear feedback.

### 7. Dream House — home and interior design

**Suggested properties:**
1. Starter Cottage
2. Modern Family Home
3. Seaside House
4. Treehouse
5. Mountain Cabin
6. Dream Mansion

**Suggested design themes:**
- Cosy cottage
- Space explorer
- Underwater
- Jungle
- Fairy garden
- Modern
- Vintage
- Rainbow
- Woodland
- Winter
- Magical library
- Art studio

Provide a broad selection of furniture, wall and floor finishes, curtains, lights, rugs, plants, garden items, and decorative objects. Include placement, rotation, move, remove, and undo. Make snap placement and free placement both available.

Add optional design briefs, such as designing Bobbin's bedroom or Bolt's workshop. Provide a photo/gallery mode and friendly visitors. No bosses are needed. Reward creativity, colour choices, spatial planning, and personal expression rather than speed.

### 8. Dragon's Secret — dragon adventure

**Suggested structure:** 7 kingdoms, 3 levels per kingdom, and 7 guardian encounters.

Kingdoms:
1. Whispering Woods — nature pulse.
2. Sunken Kingdom — water movement and current puzzles.
3. Ember Mountains — fire burst and heat-safe routes.
4. Cloud Kingdom — glide and air currents.
5. Crystal Kingdom — light beams and reflection.
6. Frozen Kingdom — ice breath and slippery surfaces.
7. Dragon Realm — combine all learned abilities.

Suggested guardians:
- Thorn Guardian
- Ancient Turtle
- Ember Golem
- Storm Eagle
- Crystal Keeper
- Frost King
- Forgotten Dragon

Give Ember abilities that evolve over time, but introduce them gradually and teach each ability in a safe environment before testing it. Wren can provide clues, context, and character moments. Include dragon nests, optional secrets, environmental history, and multiple endings based on exploration or story choices—not on punishing difficulty. Keep this game visually and mechanically distinct from Bobbin.

### 9. Bobbin and the Moonscale Door — tactile storybook adventure

**Suggested structure:** 6 chapters, around 4 levels per chapter, with 6 major story encounters.

Chapters:
1. Whispering Woods
2. Forgotten Village
3. River of Buttons
4. Old Paper Mill
5. Moonlit Garden
6. Moonscale Door

Core mechanics:
- Scarf glide.
- Thimble helmet for specific environmental sections.
- Fabric levers and stitched ropes.
- Folded-paper platforms.
- Leaf rafts and gentle water navigation.
- Hidden rooms and optional Story Pages.
- Checkpoints and forgiving traversal.

Suggested encounters:
- Button Collector
- Paper Crow
- Millkeeper
- Lost Gardener
- Moon Moth
- Guardian of the Door

These encounters can be conversations, puzzle sequences, chases, or environmental challenges rather than combat. Present Story Pages as an illustrated, gently animated book. Make materials tactile and readable: felt, paper, cloth, stitching, wood, and soft lighting. Let the story and character relationships carry the adventure.

### 10. Clickety Junction — model railway world

**Suggested structure:** 8 regions, approximately 24 routes, and 12 major railway jobs or engineering challenges.

Regions:
1. Littleton Village
2. Greenfield Countryside
3. Harbour Bay
4. Pinewood Forest
5. Snowcap Mountain
6. Industrial Junction
7. River Valley
8. Grand Central City

Train types:
- Steam locomotive.
- Diesel engine.
- Passenger express.
- Freight train.

Core mechanics:
- Drive, accelerate, and brake.
- Stop accurately at stations.
- Collect and drop off passengers or cargo.
- Read signals.
- Change track points.
- Follow routes and timetables.
- Manage junctions and crossings.
- Explore in a scenic free-drive mode.
- Build or edit tracks where supported.

Engineering challenges:
- Repair a mountain railway.
- Reconnect the harbour.
- Clear a blocked tunnel.
- Help complete a bridge.
- Coordinate trains through a busy junction.
- Deliver supplies during a snowstorm.

Toot should be a recurring guide and character. Make signals and railway rules visually clear. Use the railway setting to introduce counting, sequencing, time, direction, and cause-and-effect. No boss fights are necessary.

## A shared progression framework

Use five complementary progression layers, tailored to each game:

1. **World progression:** unlock new regions, rooms, routes, chapters, or destinations.
2. **Character progression:** abilities, skills, relationships, or helpful characters.
3. **Customisation:** vehicles, outfits, homes, ships, decorations, charms, or tools.
4. **Discovery:** optional secrets, story pages, facts, collections, and environmental changes.
5. **Replay and mastery:** personal bests, optional challenges, creative tasks, and alternative routes.

Avoid making every game use identical unlocks or rewards. The framework is shared; the expression is game-specific.

## Individual difficulty and accessibility

Difficulty must be **independent for every child profile and independently configurable for each game**. A child's settings in Turbo Town must not silently change their settings in Bolt's Big Rescue, and one sibling's settings must never affect another sibling.

Inspect the existing profile and save architecture before implementation. Store game-specific difficulty and assistance preferences under the correct child profile. Add tests that verify:
- Two siblings have separate settings.
- Each game can have its own difficulty setting.
- Changing one game's difficulty does not alter another game's setting.
- Settings persist after reload.
- Progress and saves remain attached to the correct child.

Offer clear, child-friendly settings. Where suitable, include:
- Gentle / Standard / Challenge difficulty.
- Movement or driving assistance.
- Puzzle hints.
- Longer timing windows.
- More forgiving checkpoints.
- Optional reduced hazards.
- Untimed practice.
- Adjustable text, audio, and control support where the project allows.

Accessibility is not the same as difficulty. Provide assistance without labelling children negatively. Do not lock the main story or essential content behind the hardest setting. Make difficulty adjustable later without losing progress.

## Recommended development order

Do not attempt to build all worlds at once. First inspect and plan. Then deliver one polished representative slice for each major system before scaling.

Suggested order:
1. Pebble Hollow — establish a rich, living world and persistent changes.
2. Bolt's Big Rescue — establish platforming, mechanics, and fair boss encounters.
3. Comet Couriers — establish spaceflight, orbital navigation, and one complete planet/moon journey.
4. Turbo Town — establish car handling, a region, three varied tracks, and one rival.
5. Bobbin — establish tactile storybook presentation and environmental puzzle mechanics.
6. Clickety Junction — establish train driving, signals, stations, and a complete route.
7. Tumbledown Tower — establish floor-based progression and puzzle encounters.
8. Block Builder — establish robust creative building and saved creations.
9. Dream House — establish interior design and placement tools.
10. Dragon's Secret — establish ability-led kingdom progression and guardian encounters.

The order can change if repository dependencies or existing implementation make another sequence safer. Explain any change.

### Vertical-slice acceptance criteria

Before expanding each game to all proposed worlds, complete one representative slice:
- **Pebble Hollow:** one fully decorated district, several Pebblings, a building project, and a visible before/after change.
- **Bolt:** one complete level, one new mechanic, one fair boss encounter, and a workshop consequence.
- **Comet Couriers:** one flyable route, one suitable planetary or lunar destination, one docking/landing interaction, and one delivery that changes the destination.
- **Turbo Town:** one region, three distinct tracks, at least two car handling identities, and one rival event.
- **Bobbin:** one complete chapter section with scarf movement, a tactile puzzle, a character encounter, and a Story Page.
- **Clickety Junction:** one complete route with stations, signals, passengers or cargo, and a simple engineering job.
- **Tumbledown Tower:** one complete floor with multiple rooms, a coherent puzzle theme, and a major encounter.
- **Block Builder:** a reliable build area with placement, rotation, save/load, and a guided challenge.
- **Dream House:** one complete property with furniture placement, rotation, themes, and save/load.
- **Dragon's Secret:** one kingdom with an ability tutorial, environmental puzzle, guardian encounter, and optional secret.

## Implementation workflow for Claude Code

For each phase:

1. Read the relevant source files and documentation.
2. Summarise the current implementation and identify reusable systems.
3. Propose a small implementation plan with files likely to change.
4. Identify risks to profiles, saves, input, accessibility, and existing gameplay.
5. Implement only the agreed phase.
6. Run lint, type checks, tests, and build checks that are available and relevant.
7. Fix regressions before moving on.
8. Report:
   - What changed.
   - What is now genuinely implemented.
   - Files changed.
   - Tests and commands run, with actual outcomes.
   - Known limitations.
   - Recommended next small phase.

Do not fabricate test results or describe code inspection as visual playtesting. If a browser or device test is unavailable, say so.

## First deliverables — before major implementation

Produce these planning artifacts first:

1. **Repository reality audit:** existing games, systems, assets, profile model, save model, controls, tests, and gaps.
2. **Game design bible:** one concise design sheet per game, covering fantasy, target experience, world map, core loop, mechanics, progression, characters, encounters, art direction, accessibility, and replayability.
3. **World and encounter map:** proposed worlds, levels, bosses/major encounters, and unlock relationships.
4. **Shared systems plan:** profile-safe difficulty, saves, unlocks, customisation, accessibility, audio, and reusable UI.
5. **Art bible:** shared Brick Hub identity plus separate art direction for each game. Include a clear rule against reusing one generic art style across all worlds.
6. **Phased roadmap:** vertical slices, dependencies, acceptance criteria, tests, and a realistic order of implementation.

Do not start by generating dozens of levels or replacing all the art. Establish the design, validate one complete slice, and then scale.

## Final quality bar

A successful Brick Hub expansion should make each game feel like a complete little world that children want to revisit. The worlds should be rich without being overwhelming, challenging without being frustrating, educational where appropriate without feeling like worksheets, and creative without requiring a single correct answer.

The central principle is:

**One Brick Hub universe. Ten distinct game identities. Individual child profiles. Meaningful worlds. Fair, flexible difficulty. A polished slice before a large expansion.**
