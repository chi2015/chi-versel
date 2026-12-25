# Superfrog-style Demo Level (Phaser 3)

A single self-contained side-scrolling platformer level in the visual/gameplay
style of Team17's *Superfrog*, built with **Phaser 3.70 (CDN)** and no
external art or audio assets — every sprite, tile, and sound effect is
generated procedurally at boot time.

## Run it

No build step required.

```bash
# from the project root
python3 -m http.server 8080
# then open http://localhost:8080 in a browser
```

Or just double-click `index.html` — it works directly via `file://` too,
since Phaser is loaded from a CDN `<script>` tag and the game code is plain
(non-module) scripts, which sidesteps the CORS restrictions ES modules hit
under `file://`.

**Why CDN instead of npm/vite:** the brief called for whichever gets a
working demo running fastest with no external image/audio downloads needed
at runtime beyond the Phaser library itself. A single `index.html` +
`<script>` tags needs no `npm install` / build step and still keeps the code
split into clear files.

## Controls

- **Move:** Arrow keys or `A` / `D`
- **Jump:** `Space`, `Up`, or `W` (tap for a short hop, hold for a higher,
  floatier arc — includes ~100ms coyote time and input buffering)
- **Climb ladders:** `Up` / `Down` while overlapping a ladder tile
- **Pause:** `P` or `Esc` (a ⏸ button on touch screens). The pause menu offers
  RESUME / QUIT TO MENU; `P` / `Esc` resumes
- **Game Over / Level Complete screen:** `Space` / tap to retry or continue,
  `Esc` (or tap the "Main Menu" line) to go back to the start screen
- **Touch devices:** an on-screen d-pad (◀ ▶ ▲ ▼, ▲/▼ climb ladders) and a ⤒
  jump button appear automatically (detected via `game.device.input.touch`).
  Multi-touch: hold a direction and tap jump at the same time. The whole
  lower-left part of the screen steers by the finger's direction from the
  d-pad centre (diagonals work on ladders), and the whole lower-right part
  jumps, so small screens don't need exact taps.

3 hits of health (top-left hearts), score/coins top-left. Falling in the pit
at world's bottom or 3 hits ends the run; reaching the exit door (unlocked once every coin is collected) completes it.
Space / tap restarts from the Game Over / Level Complete screen.

## Project structure

```
index.html            Page shell, loads Phaser from CDN, then src/ in order
src/
  constants.js         Tile IDs, palette, physics tuning — single source of truth
  audio.js              SFX — tiny Web Audio oscillator synth (jump/coin/hit/stomp/etc.)
  textures.js           Procedural art: Graphics -> generateTexture() for every
                         tile/sprite, plus a packed "tileset" spritesheet baked
                         from the individual tile textures via RenderTexture
  textures-desert.js    Stage 2 art: desert tiles (+ "tileset-desert" with the
                         same TILE ids), sky/dunes/mesas, decor, quicksand,
                         crumbling blocks, scorpion/vulture/worm, Sandstinger
  level2.js             Stage 2 level DATA (2-1 … 2-4); loaded before level.js
  textures-pyramid.js   Stage 3 art: pyramid tiles (+ "tileset-pyramid"), back
                         wall, torches, glyphs, traps, mummy/bat/scarab, Pharaoh
  level3.js             Stage 3 level DATA: character-map parser, seeded maze
                         generator (3-1 … 3-3) and the hand-built 3-4
  textures-river.js     Stage 4 art: river tiles (+ "tileset-river"), water,
                         hills/tree line, logs, rafts, lily pads, crab,
                         dragonfly, fish, Croc King
  level4.js             Stage 4 level DATA (4-1 … 4-4)
  textures-ship.js      Stage 5 art: ship tiles (+ "tileset-ship"), sea, sunset
                         sky/horizon/far ships, masts/sails/flags, ship props,
                         cannon, barrels, sail trampoline, rowboat, cargo lift,
                         rat/pirate/parrot/gull/shark, chest + pearl, Captain Barnacle
  level5.js             Stage 5 level DATA (5-1 … 5-4)
  textures-ice.js       Stage 6 art: ice tiles (+ "tileset-ice"), cave wall,
                         crystals, ice floor glaze, sliding platform, ice traps,
                         penguin/snow golem/ice bat, Frost Yeti + snowball/icicle
  level6.js             Stage 6 level DATA (6-1 … 6-3 via the Stage 3 maze
                         generator with theme 'ice', hand-built 6-4)
  textures-mountain.js  Stage 7 art: mountain tiles (+ "tileset-mountain"), sky,
                         snowy peaks, pine ridge, falling snow, snow cannon,
                         avalanche snowballs, cornices, chairlift, goat/hare/owl,
                         pines/snowman/signs, Storm Eagle + ice feathers
  level7.js             Stage 7 level DATA (7-1 … 7-4), built on Stage 2's
                         height-map builder with theme 'mountain'
  textures-castle.js    Stage 8 art: castle tiles (+ "tileset-castle"), inner
                         wall, night sky/moon, windows/banners/crates/flag,
                         arrow slits, spiked weights, rotten planks, chain lift,
                         pendulum blade, knight/ghost, goblet, Iron Knight
  level8.js             Stage 8 level DATA (8-1 … 8-4): towers stacked from
                         6-row room templates, parsed by the Stage 3 map parser
                         with theme 'castle'
  textures-space.js     Stage 9 art: hull tiles (+ "tileset-space"), ship wall
                         with open windows + starfield, shuttle, reactor, airlock
                         door, space versions of the traps, belts, lasers,
                         gravity fields, robots/drone, Core Sentinel
  level9.js             Stage 9 level DATA (9-1 … 9-4): ships built from
                         three-deck sections, parsed by the Stage 3 map parser
                         with theme 'space'
  textures-moon.js      Stage 10 art (10-1 … 10-3): orbit/moon/moon-cave tiles,
                         Earth, Moon, asteroid belt, lunar hills, aliens, UFOs,
                         rover, grub, meteors, hatch, moon crystals
  textures-lab.js       Stage 10 art (10-4): lab tiles and wall, specimen
                         tubes, consoles, doom cannon, acid vats, blobs,
                         Professor Krank + flasks, acid and zap effects
  level10.js            Stage 10 level DATA: 10-1 and 10-2 hand-built,
                         10-3 a random maze generator (new cave every start),
                         10-4 lab sections + boss arena (reuses Stage 9 rooms)
  level.js              Level DATA ONLY (no Phaser calls): builds a smooth
                         walkable height-map, carves the cave shafts/tunnel,
                         and returns a tile grid + entity spawn list — the
                         same shape a real Tiled JSON export would give you,
                         so swapping in an actual Tiled level later is a
                         drop-in replacement for this one function
  entities.js            Player, Crawler, Flyer, Boss (King Beetle), Coin, Fruit,
                         Mushroom + tree helper; Stage 2: Scorpion, SandWorm,
                         CrumbleBlock, GustZone, Sandstinger + desert decor helper;
                         Stage 3: Mummy, DartTrap, Crusher, Pharaoh + pyramid decor;
                         Stage 4: MovingPlatform, LilyPad, Fish, CrocKing + river decor;
                         Stage 5: Pirate, Cannon, Barrel, BarrelChute, Bouncer,
                         CaptainBarnacle + ship decor;
                         Stage 6: FrostYeti + ice decor (traps/Mummy re-skinned);
                         Stage 7: StormEagle + mountain decor (Cannon/Barrel/
                         GustZone re-skinned, Pirate charge reused for the goat);
                         Stage 8: Pendulum, IronKnight + castle decor (traps,
                         Mummy/Crawler/Flyer re-skinned, MovingPlatform 'lift' mode);
                         Stage 9: LaserBarrier, CoreSentinel + spaceship decor;
                         Stage 10: MeteorShower, MadScientist + space/moon/lab decor
  HUD.js                 Top-left hearts + score display
  TouchControls.js       On-screen mobile buttons
  BootScene.js            Generates all textures, then starts MainScene
  MainScene.js            Builds tilemap layers from level.js data, spawns
                          entities, wires colliders/overlaps, camera, input loop
  PauseScene.js           Pause overlay (resume / quit to menu)
  GameOverScene.js        Death / level-complete screen with restart / Esc to menu
  main.js                 Phaser.Game config + scene list
```

## Stage 1 — Level 1-1 layout (≈100×16 tiles)

1. **Rolling hills** — smooth walkable height-map (max 1-tile step per
   column, so no impossible cliffs), scattered coins, one patrolling crawler.
2. **Floating islands** — 4 grass-capped one-way platforms with coins, a
   mushroom, and a sine-path flyer weaving between them.
3. **Cave detour** — a ladder shaft down from the surface into a horizontal
   tunnel (dark cave tiles), coins + a bonus mushroom along the floor, then a
   second ladder shaft back up to daylight.
4. **Steep hill climb** — rising terrain with a row of spike hazards to jump
   over/around, risk-reward coins near the top.
5. **Forest cluster** — 4 procedurally-drawn trees (lumpy rounded canopy,
   idle sway tween), a patrolling crawler, a mushroom.
6. **Final stretch** — open run with coins and a flyer, ending at the exit door.

## Stage 2 — Desert (levels 2-1 … 2-4)

Stage 2 picks up where 1-3 left off and keeps getting longer and denser, but
most of the extra difficulty comes from new kinds of challenge, because 1-3
already needs the player's full jump (about 3.5 tiles up, 4.3 across with a run-up).
Levels set `theme: 'desert'`, which swaps the tileset (sand-topped sandstone,
ruin brick, wooden ledges, rope ladders), the background (hot sky, big sun,
far dunes, near mesas and a pyramid, heat haze) and the spike art. Stage 1
keeps the forest look.

| Level | Cols | Enemies / 100 cols | Hazards / 100 cols* | New in this level |
|---|---|---|---|---|
| 1-1 Forest | 100 | 5.0 | 3.0 | |
| 1-2 Cloud Caverns | 150 | 6.0 | 4.7 | |
| 1-3 Highlands | 190 | 7.4 | 6.3 | |
| 1-4 King Beetle | 80 | 3.8 | 5.0 | boss (3 stomps) |
| 2-1 Dune Sea | 200 | 8.0 | 10.0 | quicksand, bottomless 2-wide pits, scorpions, vultures |
| 2-2 Sunken Oasis | 230 | 9.1 | 11.7 | crumbling sandstone, sand worms, 3-wide pits |
| 2-3 Sandstone Ruins | 260 | 10.0 | 12.3 | sandstorm gusts, ruin tower climb, everything combined |
| 2-4 Sandstinger | 100 | 3.0 | 6.0 | boss (5 stomps, 3 attacks, enrage) |

\* spikes + quicksand pools + gust zones + bottomless pits.

**2-1 Dune Sea:** dunes with cactus spikes, a small quicksand pool to jump
and a wide one to wade through, a dune climb, three 2-wide pits, wooden ledges
over a long quicksand pool, a ruin tunnel, and an oasis finale.

**2-2 Sunken Oasis:** first sand worms, then a crumbling bridge over a wide pit
(with one solid pillar to rest on), oasis quicksand, a ruin tunnel, crumbling
stepping stones over a spike floor, 3-wide pits with a low vulture, and another
oasis.

**2-3 Sandstone Ruins:** a head-wind sandstorm over 2-wide pits, a ruin tower
climb (brick blocks, crumbling ledges, wooden ledges), a long tunnel with three
shafts, a 22-wide crumbling bridge in a tail-wind, a quicksand field, and
3-wide pits in a head-wind.

**2-4 Sandstinger:** a short run-up (quicksand, a crumbling bridge, gusts),
then a walled arena with three low ledges and two high perches.

### Mechanics (tuning in `DESERT` in `constants.js`)
- **Quicksand:** you wade at 40% speed and sink slowly. Standing still drowns
  you in about 1.4 s, so keep hopping (a hop out is about 1.1–1.4 tiles high).
- **Crumbling sandstone:** a one-way block that shakes and cracks for 0.5 s
  when stood on, then falls. It comes back after 3.5 s, so you can always retry.
- **Gusts:** a zone that cycles calm, then warning (faint drifting sand for
  0.8 s), then blowing (streaks and haze). It pushes the frog sideways. If you
  stand still it only drifts you slowly (about 3 tiles per gust), and you can
  always walk against it.
- **Bottomless pits:** levels with pits set `hasPits`, which removes the world's
  floor so falling in is fatal.

### Enemies
- **Scorpion:** a crawler that stops and raises its tail (0.45 s warning) when
  you're close and level with it, then lunges a few tiles. It can be stomped
  as usual.
- **Vulture:** a desert re-skin of the flyer.
- **Sand worm:** hides under a small sand mound. When you get within about 3.5
  tiles the mound shakes for 0.65 s, then the worm bursts up for about 1.3 s.
  Stomp its head; touching its side hurts.

### Boss: Sandstinger (2-4)
A giant crowned scorpion that takes **5 stomps**. Its patrol speed goes
120 → 210 as it gets hurt (King Beetle: 75 → 150). It rotates three attacks,
each with a warning first:
1. **Charge:** rears up and flashes, then rams across the arena until it hits
   the edge and is dazed. The ledges are safe.
2. **Sting:** the tail glows, then it fires a low stinger along the ground
   (two when enraged). Jump over it, or stand on a ledge.
3. **Burrow:** digs in (it can't be stomped while underground), and a dust
   shadow follows you. The shadow then stops and flickers before the boss
   bursts up there, so step off it.

It can only be stomped while patrolling or recovering after an attack.
Landing on it mid-attack hurts. At 2 HP it **enrages**: it flashes red, moves
faster, and its warnings and pauses get shorter. The two high perches are out
of reach of all three attacks.

## Stage 3 — Inside the Pyramid (levels 3-1 … 3-4)

Stage 3 levels go **up and down as well as sideways**. Each one is a stack of
4–6 storeys of torch-lit rooms joined by doorways, rope ladders and ledge
stairs, with a back wall that scrolls in both directions. Levels 3-1 to 3-3 are
mazes built from a fixed seed in `level3.js`, so the layout is the same every
time:
- The rooms form a maze with no loops.
- You start bottom-left, and the exit door is in the room farthest from the
  start along the maze.
- Lever-and-gate pairs block the route. Each gate's lever is in the part of
  the maze you can reach before that gate, preferring a dead end, so you have
  to explore.

Every level's coins, levers (in gate order) and exit are checked to be
reachable with the real jump limits. Levels are written as character maps;
the legend is at the top of `level3.js`.

| Level | Size (tiles) | Rooms / storeys | New in this level |
|---|---|---|---|
| 3-1 Pyramid Gate | 61×32 | 24 / 4 | mazes, ladders and ledge stairs, mummies, bats, dart traps, a gold lever and gate |
| 3-2 Hall of Traps | 71×32 | 28 / 4 | spiked crushers, fake walls, crumbling floors, scarabs |
| 3-3 The Labyrinth | 71×39 | 35 / 5 | two lever and gate pairs in sequence (gold, then turquoise), quicksand cellars, everything denser |

3-2 and 3-3 (and the ice mazes 6-2 and 6-3) also have a few loops (extra doorways between neighbouring rooms),
so a wrong turn doesn't mean walking all the way back.
| 3-4 Mummy Pharaoh | 40×30 | climb + 5-tier chamber | boss (6 stomps) |

### Tricks and traps
- **Lever + gate:** walk into a lever to pull it. The gate with the same
  colour (gold, turquoise or red) slides up somewhere else in the maze.
- **Fake wall:** a doorway that looks like solid brick. The only hint is a
  faint crack, and it turns see-through while you're inside it. In 3-2, 3-3,
  6-2 and 6-3 a fake wall only hides a dead-end room with a treasure in it, never the
  way on or any coins, so you can finish the level without finding them.
- **Dart trap:** a stone face in a wall. Its nozzle glows for 0.6 s, then it
  fires a dart along the floor every 2.6 s. Jump over it.
- **Crusher:** a spiked block on a chain. It shakes for 0.45 s, slams down,
  sits for 0.65 s, then slowly winches back up. It only hurts while slamming or
  sitting.
- **Crumbling floor:** cracked floor blocks that drop you into the storey
  below (a setback, not a death). They come back after 3.5 s.
- **Quicksand cellars:** sinking sand in the bottom storey, as in Stage 2.

### Treasures
Optional bonus pickups, worth far more than fruit (50) or coins (100):
**emerald 1,000 · ruby 1,500 · sapphire 2,000 · gold crown 5,000**. In the mazes,
crowns sit in the deepest dead ends and gems in other dead ends and in rooms
behind fake walls. 3-4 has a crown on the highest right-hand ledge and gems on
the tiers. Treasures aren't needed to open the exit door.

### Enemies
- **Mummy:** shambles slowly, but turns and lurches at double speed when you're
  on its floor within about 5 tiles.
- **Bat:** a re-skinned flyer.
- **Scarab:** a fast re-skinned crawler.

### Boss: Mummy Pharaoh (3-4)
Takes **6 stomps** (King Beetle 3, Sandstinger 5). It walks the tiers of its
chamber and turns back at ledge edges. Between walks it casts three spells in
rotation, raising its arms with its eyes glowing green:
1. **Curse orb:** a slow orb aimed at you (a fan of 3 when enraged). Orbs
   pass through ledges.
2. **Summon:** dust trickles from the ceiling above you for the whole cast,
   then two scarabs drop there (at most 4 alive).
3. **Teleport:** it vanishes, and a green sparkle marks the tier where it will
   reappear.

It can be stomped while walking or recovering after a spell. Landing on it
mid-cast hurts. At 2 HP it enrages: it flashes red, walks faster (75 → 150) and
casts quicker (0.76 s → 0.52 s).

## Stage 4 — The River (levels 4-1 … 4-4)

Islands, wooden docks and moving things over a river that runs the whole
length of each level (`level4.js`, art in `textures-river.js`). **Falling in
the water costs a heart** and puts you back on the last solid ground or dock
you stood on. With one heart left it's game over. Stage 4 has no treasures,
only coins and fruit.

| Level | Cols | Enemies / 100 cols | New in this level |
|---|---|---|---|
| 4-1 River Bend | 180 | 10.0 | water, island hopping, docks, floating logs, crabs, dragonflies, leaping fish |
| 4-2 Lily Marsh | 210 | 11.4 | sinking lily pads, bobbing rafts, faster logs, more fish |
| 4-3 Rapids | 240 | 12.1 | rapids: logs drifting downstream that reappear upstream; every stretch flows with you, is split by an island and starts/ends flush with the land; wide calm rafts, few fish |
| 4-4 Croc King | 110 | — | boss (5 stomps) |

### River mechanics
- **Floating log:** floats back and forth and carries you along.
- **Raft:** bobs up and down; you ride it.
- **Lily pad:** wobbles for 0.7 s after you land on it, then sinks. It comes
  back 2.5 s later.
- **Drifting logs (rapids):** they flow one way, fade out over the last tile and
  a half, and reappear upstream. Hop off before the end.
- **Leaping fish:** a ripple shows for 0.6 s, then the fish leaps up to 4–5
  tiles out of the water. Stomp it on the way down, or wait.
- **Crabs** walk the islands and banks. **Dragonflies** are re-skinned flyers.

### Boss: Croc King (4-4)
A crowned crocodile in a pool with a central island, two rock islets, low
docks and two high perches. It takes **5 stomps** (King Beetle 3, Sandstinger 5,
Mummy Pharaoh 6). While swimming only its eyes and crown show, and it can't
hurt you or be hurt. It rotates leap → bask → spit → bask, so every other
move gives you a chance to stomp it:
1. **Leap:** a trail of bubbles follows you along the water, stops and
   flickers, then it bursts straight up there, jaws first. It reaches the low
   docks but not the high perches.
2. **Spit:** it surfaces with its mouth glowing, then lobs water balls at you
   (2, or 3 when enraged). Sidestep them.
3. **Bask:** it swims to the central island and lies there for 3.5 s. This is
   the only time it can be stomped. Touching its side hurts.

At 2 HP it enrages: it swims faster (100 → 170), warns less (1.2 s → 0.9 s)
and basks for less time (3.5 s → 2.6 s).

## Stage 5 — Pirate Ships (levels 5-1 … 5-4)

A fleet of sailing ships on the open sea at sunset (`level5.js`, art in
`textures-ship.js`). The sea works like the river: **falling in costs a heart**
and puts you back on the last solid deck you stood on. Each level spreads
vertically as well as across: **masts** with rope rigging (climb it like a
ladder), yards and a crow's nest above the deck, and **cargo holds** reached
through hatches below it. Treasures are back: gems, crowns, **pearls** (1200)
and **treasure chests** (3000).

| Level | Cols | Enemies / 100 cols | New in this level |
|---|---|---|---|
| 5-1 Harbour | 190 | 10.0 | pier and two moored ships: masts, holds, cannons, rolling barrels, a rowboat, a sail trampoline, rats, pirates, parrots, gulls, sharks |
| 5-2 Gun Deck | 220 | 11.8 | two-level warships: cannons firing along the gun deck, a cargo well with a lift, a high stern castle with the exit on top |
| 5-3 Stormy Seas | 250 | 12.4 | open water between ships crossed by lifts and rowboats, deep holds with shelves, cannons and barrel chutes on every ship; eased: slower guns, barrels, boats and lifts, calmer sharks, fewer pirates |
| 5-4 Captain Barnacle | 100 | — | boss (6 stomps) |

### Ship mechanics (tuning in `SHIP` in `constants.js`)
- **Cannon:** its fuse sparks for 0.7 s, then it fires a cannonball level along
  the deck at knee-to-head height. Jump it. Balls burst on walls and fly about
  25 tiles at most.
- **Barrel chute:** a stack of barrels rolls one out every few seconds. Barrels
  roll along decks and gangplanks, drop off edges, splash into the sea and
  smash on walls (they also drop into open hatches). Jump them, or stomp
  them (+100).
- **Sail trampoline:** landing on it launches you about 5 rows, or about 9 if
  you hold jump. Walking into it from the side does nothing.
- **Rowboat:** floats back and forth across a gap and carries you. Ship sides
  have rope boarding nets to climb up from it.
- **Cargo lift:** a pallet on ropes that rides up and down (4–5 rows).
- **Leaping shark:** like the river fish (ripple first), but jumps higher.
- **Rats** scurry fast along decks and holds. **Pirates** patrol with a
  cutlass and lunge at you when you're on their deck within ~5 tiles.
  **Parrots** and **gulls** are re-skinned flyers.

### Boss: Captain Barnacle (5-4)
A barnacle-crusted pirate captain on his own deck, walled in by the
forecastle on the left and the stern cabin (with the exit door on top) on the
right. It takes **6 stomps**, and stomps only land while he is **dazed**.
He only gets dazed by charging into a wall. He rotates:
1. **Charge:** raises his cutlass (flashing red), then charges at you along the
   deck. Jump over him or stand on a beam (one near each wall) so he hits
   the wall behind you. Then drop onto his head while the stars spin.
2. **Shoot:** aims his blunderbuss, then lobs 3 cannonballs at you (5 when
   enraged). Keep moving.
3. **Barrels:** whistles, and barrels roll out at you along the deck (2, or 3
   when enraged).

At 2 HP he enrages: faster charge (340 → 420), shorter warnings
(0.7 s → 0.48 s) and a shorter daze (2.3 s → 1.7 s).

## Stage 6 — Ice Cave (levels 6-1 … 6-4)

Frozen caves built as room mazes, exactly like the pyramid in Stage 3
(`level6.js` calls `buildPyramidMaze` from `level3.js` with `theme: 'ice'`; art in
`textures-ice.js`). Ladders, ledge shafts, levers + gates, fake walls and
treasures in dead ends all work the same way. The traps are re-skinned: icicle
darts, ice-block crushers, cracking ice blocks, ice spikes.

| Level | Rooms | New in this level |
|---|---|---|
| 6-1 Frozen Grotto | 6×4 | slippery ice floors, sliding ice platforms, penguins, ice bats |
| 6-2 Glacier Halls | 7×4 | snow golems, ice crushers, icicle darts, cracking ice, fake walls |
| 6-3 Crystal Labyrinth | 7×5 | two lever gates, everything denser |
| 6-4 Frost Yeti | 40×30 tiles | icy climb, then the boss (7 stomps) |

### Ice mechanics (tuning in `ICE` in `constants.js`)
- **Ice floor** (blue glossy glaze, `=` in the maze maps): while you stand on
  it you speed up slowly, turn slowly, and keep sliding about 2 tiles after you
  let go (a bit more at top speed). Normal snow-capped floors behave as before.
- **Sliding ice platform:** a 2-tile slab gliding back and forth across a room
  3 rows above the floor, with coins above its path. It carries you.
- **Penguins** waddle fast along floors. **Snow golems** are slow, sturdy
  walkers (the Mummy with a new skin). **Ice bats** are re-skinned flyers.

### Boss: Frost Yeti (6-4)
A tall chamber with a partly iced floor and three tiers of ledges. It takes
**7 stomps**, and stomps only land while its **feet are frozen**. It cycles
snowballs → ground pound → frost breath → ground pound:
1. **Snowballs:** winds up (flashing red) and lobs 3 snowballs at you (5 when
   enraged).
2. **Ground pound:** winds up, then leaps at you. When it lands, its feet freeze
   for 4 s and icicles shake loose from the ceiling (one above you). They
   wobble before they fall. Dodge them, then stomp.
3. **Frost breath:** flashes blue, then breathes a freezing cone along the floor.
   Get up onto a low ledge.

At 2 HP it enrages: shorter warnings (0.7 s → 0.45 s), more icicles that fall
sooner, and a shorter freeze (4 s → 3 s).

## Stage 7 — Snowy Mountain (levels 7-1 … 7-4)

Outdoor levels again, climbing a snowy mountain under falling snow (`level7.js`,
art in `textures-mountain.js`). Crevasses are bottomless. **No treasures on
this stage:** coins, fruit and mushrooms only.

| Level | Cols | New in this level |
|---|---|---|
| 7-1 Snowy Foothills | 200 | icy patches, snow hares, snowy owls, a cornice bridge, crevasses under a snow cannon, the first chairlift, a mountain goat |
| 7-2 Glacier Pass | 230 | 3-wide crevasses, a long crumbling cornice bridge, blizzards over crevasses, a granite tunnel under a snow cannon's line of fire, more goats |
| 7-3 Avalanche Ridge | 250 | a long climb: avalanche heaps roll snowballs down the ramps, crossfire from two snow cannons, everything combined |
| 7-4 Storm Eagle | 100 | short run-up, then the boss (6 stomps) |

### Mountain mechanics
- **Icy patch** (blue glaze): slippery, the same as the Stage 6 ice floors
  (`ICE` in `constants.js`).
- **Snow cornice:** a packed-snow block over a crevasse that cracks and falls
  shortly after you step on it (Stage 2 crumbling blocks).
- **Blizzard:** a gust zone that whitens the air and pushes you back
  (Stage 2 gusts).
- **Snow cannon:** its light blinks, then it fires a packed snowball level
  along the ground. Jump it (Stage 5 cannons).
- **Avalanche heap:** at the top of a ramp, it rolls a snowball down at you
  every few seconds. Jump it or stomp it (+100). Snowballs fall into
  crevasses (Stage 5 barrel chutes).
- **Chairlift:** a seat hanging from a cable glides back and forth across a
  wide crevasse and carries you. Coins hang above its path.
- **Mountain goats** charge when you're close on their level. **Snow hares**
  dash about fast. **Snowy owls** are re-skinned flyers.

### Boss: Storm Eagle (7-4)
It sleeps on a crag at the far end of the summit and wakes when you enter. It
takes **6 stomps**, and stomps only land while its **beak is stuck in the
snow**. It hovers above the summit and cycles feathers → dive → storm → dive:
1. **Feathers:** spreads its wings (flashing red), then fires a fan of 3 ice
   feathers at you (5 when enraged). Keep moving.
2. **Dive:** flies over you with its shadow on the snow (flashing red), locks
   on and plunges straight down. Step out from under the shadow; its beak sticks
   in the snow for 2.3 s. Stomp it.
3. **Storm:** climbs and beats its wings (flashing blue), and snowballs rain
   down over the summit (one right above you).

At 2 HP it enrages: faster flight, shorter warnings, more feathers and
snowballs, and a shorter stuck time (2.3 s → 1.6 s).

## Stage 8 — Castle Tower (levels 8-1 … 8-4)

Each level is one tower, exactly one screen wide (30 columns), climbed from
the bottom to the roof: the camera only scrolls up and down, and the route
only ever goes **up** (`level8.js`, art in `textures-castle.js`). Treasures
are back: gems, gold crowns and the new **golden goblet** (2500).

A tower is a stack of 6-row storeys, each drawn from a library of room
templates (`TOWER_ROOMS`). Every template has its way up on one side and is
entered from the other; every second storey is mirrored, so the climb
zigzags and each storey has to be crossed. In 8-1 … 8-3 the exit door is in
a closed top storey, because the tower goes on in the next level. Only in 8-4
do you climb out onto the open roof, under a night sky.

| Level | Storeys | Rooms |
|---|---|---|
| 8-1 Castle Tower | 10 | ladder halls, ledge stairs, wooden beams, a chain lift, spiked weights, a secret closet, pendulum blades |
| 8-2 Hall of Arrows | 14 | adds arrow slits, crossfire, rotten planks over spikes, a knight's gallery, wooden stepping ledges |
| 8-3 King's Spire | 18 | everything, closer together; a gold crown in the secret closet |
| 8-4 Iron Knight | 5 | a short climb, then the boss on the roof (6 stomps) |

### Castle mechanics
- **Wooden floors and beams** are one-way: jump up through them from below.
  Stone floors have a ladder hatch or a hole.
- **Chain lift:** a platform on two chains waits at the bottom, rises one
  storey through a hole in the floor, waits at the top and goes down again.
- **Pendulum blade:** swings across the floor from a pivot under the ceiling.
  Run under it when it swings away.
- **Arrow slits** (Stage 3 dart traps): one sweeps the floor, a second one in
  some rooms fires at head height over the ledges.
- **Spiked iron weights** (Stage 3 crushers) drop from the ceiling.
- **Rotten planks** (crumbling blocks) over spike floors: keep moving.
- **Secret closet:** one wall is fake brick (it fades when you are close);
  a goblet and a gem wait inside.
- **Knights** chase you when you're close on their level; **rats** scurry;
  **ghosts** drift across the room.

### Boss: Iron Knight (8-4)
It stands guard on the roof and wakes when you climb out of the hatch. It
takes **6 stomps**, but its **spiked helmet hurts** while it is on guard:
stomps only land while it is **dazed** (visor up, stars). It walks at you,
then cycles charge → axes → charge → slam:
1. **Charge:** lowers its lance (flashing red), then charges straight across
   the roof. Jump onto a ledge; it crashes into the parapet and is dazed for
   2.4 s. Stomp it.
2. **Axes:** throws 2 spinning axes in arcs at you (3 when enraged).
3. **Slam:** leaps at you and slams the roof: a shockwave runs along the roof
   each way (jump it), and it is dazed for a moment.

At 2 HP it enrages: faster walk and charge, shorter warnings, a third axe and
shorter dazes (2.4 s → 1.7 s).

## Stage 9 — Spaceship (levels 9-1 … 9-4)

Inside a spaceship, three decks high, with stars drifting past the windows
(`level9.js`, art in `textures-space.js`). No treasures on this stage: coins,
fruit and mushrooms only.

A ship is a row of 28-column sections with bulkheads between them. Most are
crossed in an S: along one deck, up or down to the next, back the other way,
and once more. The deck rooms come from a small library (`DECK_ROOMS`); the
hangar and the reactor hall (`SPACE_HALLS`) are single rooms three decks high.

| Level | Sections | Adds |
|---|---|---|
| 9-1 Docking Bay | 4 | crates, laser barriers, gravity tubes, the hangar, conveyor, hydraulic presses, zero-G |
| 9-2 Engine Deck | 5 | plasma turrets, belts running against you, the reactor, a force field |
| 9-3 Zero-G Core | 7 | everything, two force fields, lasers inside zero-G |
| 9-4 Core Sentinel | 2 + boss | a short run, then the AI chamber (6 stomps) |

### Spaceship mechanics
- **Gravity tubes** lift you to the deck above; steer left or right to get out.
  Beside each one is an open hatch to drop back down. The stage has **no
  ladders**, so it can be played with left / right / jump only.
- **Zero-G stretches** float you across a live floor: steer, you can't jump.
- **Laser barriers** switch on and off; a thin flicker warns 0.5 s before.
- **Conveyor belts** drift you along, and make you faster or slower on foot.
- **Force fields** are switched off at the terminal of the same colour, which
  is always somewhere before the field.
- **Failing floor panels** drop you to the deck below, **electric coils** hurt,
  **hydraulic presses** slam down, **plasma turrets** fire along the deck.
- **Patrol robots** chase you when you're close, **cleaner bots** scurry,
  **drones** fly.

### Boss: Core Sentinel (9-4)
It hovers behind an electric shield that hurts to touch. It takes **6 stomps**,
and only while it is **overheated**. It cycles plasma → laser → drones → laser:
1. **Plasma:** a fan of 3 orbs aimed at you (5 when enraged).
2. **Laser:** it lands at the far end and a thin line marks the floor; then a
   laser sweeps the whole floor. Stand on a catwalk. Firing overheats it for
   2.8 s: shield down, hatch open. Stomp it.
3. **Drones:** launches 2 drones (never more than 3 at once).

At 2 HP it enrages: faster, shorter warnings, more orbs, shorter overheating
(2 s).

## Stage 10 — Space, the Moon and the Secret Lab (levels 10-1 … 10-4)

Level data is in `level10.js`; the art is in `textures-moon.js` and
`textures-lab.js`. Only the Moon cave (10-3) has treasures.

| Level | Style | Adds |
|---|---|---|
| 10-1 Space Walk | open space, low gravity (×0.55) | floating asteroids (drifting and bobbing), a truss catwalk with lasers, a tractor beam, solar panels that crumble; falling off = lost in space (−1 heart, respawn) |
| 10-2 Lunar Surface | Moon, low gravity (×0.65) | craters and chasms (−1 heart, respawn), boulders, a moon base, a crumbling bridge, meteor showers, rovers |
| 10-3 Moon Cave | random maze, down only | a **new maze every time** you start or restart; Moon Crystal treasures + a Star Core at the bottom |
| 10-4 Secret Laboratory | lab + boss | acid vats, specimen tubes, then Professor Krank |

### Space and Moon mechanics
- **Low gravity:** jumps are higher and floatier. Player controls are unchanged.
- **Meteor showers (10-2):** a red mark shows where a meteor will land, 0.9 s
  before it hits. Keep moving, or shelter under the moon-base roof.
- **Tractor beam (10-1):** lifts you like a Stage 9 gravity tube.

### Moon cave (10-3)
The cave is several layers stacked on top of each other. Each layer is a
random perfect maze, two storeys high, with ledges for climbing between the
storeys. Each layer has a locked **hatch** in the floor. It opens once every
coin on that layer is collected ("HATCH OPEN!"); then you drop down to the next
layer. You can't go back up, which is why the level only moves down. Every
layer has a Moon Crystal (2500), usually in a dead end. The deepest one is a
Star Core (5000). The exit door is on the bottom layer.

### Boss: Professor Krank (10-4)
A crazy scientist who wants to destroy the Earth with his doom cannon. It
takes **6 stomps**, and only while he is **working his Doomsday console** on
the floor. If you touch him while he hovers, you get hurt. He cycles through
three attacks, and after each one he flies down to the console:
1. **Flasks:** lobs acid flasks that leave burning puddles.
2. **Zap:** electrifies the whole floor. Stand on a catwalk or on the centre
   platform.
3. **Blobs:** releases acid blobs (at most 2 at once).

At 2 HP he gets angry: faster, with shorter warnings. The "Earth destruction"
percentage is just for show. 10-4 is the last level ("EARTH IS SAVED!"):
after it, the button on the completion screen goes back to the main menu.

### Cheat codes
| Level | Code |
|---|---|
| 1-2 | 7314 |
| 1-3 | 5926 |
| 1-4 | 8642 |
| 2-1 | 3170 |
| 2-2 | 4826 |
| 2-3 | 6053 |
| 2-4 | 9381 |
| 3-1 | 2758 |
| 3-2 | 6419 |
| 3-3 | 1384 |
| 3-4 | 5072 |
| 4-1 | 8203 |
| 4-2 | 3946 |
| 4-3 | 7615 |
| 4-4 | 2489 |
| 5-1 | 6157 |
| 5-2 | 4392 |
| 5-3 | 8730 |
| 5-4 | 1965 |
| 6-1 | 3581 |
| 6-2 | 7024 |
| 6-3 | 4669 |
| 6-4 | 9137 |
| 7-1 | 2604 |
| 7-2 | 8851 |
| 7-3 | 5317 |
| 7-4 | 7492 |
| 8-1 | 6830 |
| 8-2 | 1257 |
| 8-3 | 9046 |
| 8-4 | 3718 |
| 9-1 | 5493 |
| 9-2 | 7068 |
| 9-3 | 2941 |
| 9-4 | 8176 |
| 10-1 | 6284 |
| 10-2 | 3907 |
| 10-3 | 7531 |
| 10-4 | 1846 |

## Technical notes

- **Physics:** Arcade Physics, per-body gravity (not global) so the player
  can get Superfrog's floaty jump (lower gravity while ascending + holding
  jump, snappier gravity while falling) independent of enemies/props.
- **Tilemap:** built the "Tiled way" — `level.js` returns a plain 2D index
  array, `MainScene` turns it into real `Phaser.Tilemap` layers via
  `scene.make.tilemap({ data, ... })` against a packed tileset spritesheet,
  with separate layers for solid ground, one-way floating islands, and
  (non-solid) ladders.
- **One-way platforms:** the island layer uses a `processCallback` on its
  collider that only allows a collision when the player's *previous* frame
  bottom was above the tile top and they're moving downward — stand-on-top
  works, jumping up through them works.
- **Parallax:** mountain + cloud layers are `TileSprite`s pinned to the
  camera (`scrollFactor(0)`) with `tilePositionX` driven by
  `camera.scrollX * factor` each frame — two independent speeds.
- **No asset downloads:** every texture is drawn with `Phaser.GameObjects.Graphics`
  and baked via `generateTexture()`/`RenderTexture`; every sound is a
  Web Audio oscillator envelope (see `audio.js`) — nothing fetched over the
  network except the Phaser library itself.

## Known simplifications (demo scope)

- Mushroom power-up grants a temporary speed boost + green tint (no separate
  invincibility state beyond the standard post-hit i-frames).
- Enemy patrol bounds are authored per-spawn in `level.js` rather than
  derived from real-time ledge raycasts, which keeps behavior deterministic
  and matches the intended layout.
