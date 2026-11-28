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
- **Touch devices:** on-screen ◀ ▶ ⤒ buttons appear automatically (detected
  via `game.device.input.touch`)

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
  level.js              Level DATA ONLY (no Phaser calls): builds a smooth
                         walkable height-map, carves the cave shafts/tunnel,
                         and returns a tile grid + entity spawn list — the
                         same shape a real Tiled JSON export would give you,
                         so swapping in an actual Tiled level later is a
                         drop-in replacement for this one function
  entities.js            Player, Crawler, Flyer, Boss (King Beetle), Coin, Fruit,
                         Mushroom + tree helper; Stage 2: Scorpion, SandWorm,
                         CrumbleBlock, GustZone, Sandstinger + desert decor helper
  HUD.js                 Top-left hearts + score display
  TouchControls.js       On-screen mobile buttons
  BootScene.js            Generates all textures, then starts MainScene
  MainScene.js            Builds tilemap layers from level.js data, spawns
                          entities, wires colliders/overlaps, camera, input loop
  GameOverScene.js        Death / level-complete screen with restart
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
