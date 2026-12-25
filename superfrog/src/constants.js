// ============================================================================
// constants.js — shared config, tile IDs, and palette (Superfrog-ish colors)
// ============================================================================

// App version (X.Y.Z), shown on the start screen. Bump it with every change — see CLAUDE.md.
const GAME_VERSION = '1.0.0';

const TILE_SIZE = 32;

// Tile grid indices used by level.js / MainScene tilemap layers
const TILE = {
  EMPTY: 0,
  GRASS: 1,   // grass-capped dirt, fully solid
  DIRT: 2,    // plain dirt fill, fully solid
  CAVE: 3,    // dark cave rock, fully solid
  ISLAND: 4,  // thin floating grass island, one-way solid (top only)
  LADDER: 5,  // climbable, not solid
};

const WORLD_COLS = 100;
const WORLD_ROWS = 16;

const COLORS = {
  skyTop: 0x8fd3ff,
  skyBottom: 0x4f8fe8,
  sun: 0xffe066,
  sunCore: 0xfff3b0,
  mountainFar: 0x8f86c9,
  mountainNear: 0x6d63ad,
  cloud: 0xffffff,

  grassTop: 0x6fcf3f,
  grassTopDark: 0x4fae23,
  dirt: 0x9a6a3a,
  dirtDark: 0x7c5029,
  dirtShadow: 0x5f3d1e,

  cave: 0x4a3a2c,
  caveDark: 0x2e2219,
  caveShadow: 0x1c140e,

  island: 0x7fdb4f,
  islandDark: 0x5fae2f,

  spike: 0xc6ccd4,
  spikeDark: 0x8a919c,

  wood: 0x8a5a2e,
  woodDark: 0x5f3c1c,

  frogBody: 0x4fc44f,
  frogDark: 0x2f9a3a,
  frogBelly: 0xe8f7c0,
  frogEye: 0xffffff,
  frogPupil: 0x1a1a1a,

  crawlerShell: 0x9a4fc4,
  crawlerDark: 0x6a2f8a,
  crawlerBelly: 0xe0c8f0,

  flyerBody: 0xf2b23c,
  flyerDark: 0xb8791f,
  flyerWing: 0xffffff,

  coin: 0xffd23c,
  coinDark: 0xcf9a12,
  mushroomCap: 0xe5473a,
  mushroomSpots: 0xffffff,
  mushroomStem: 0xf2e3c6,

  treeTrunk: 0x6b4423,
  treeCanopy: 0x2f8f3f,
  treeCanopyDark: 0x1f6b2b,

  flagPole: 0xc6ccd4,
  flagCloth: 0xff5a3c,

  heart: 0xff5a6a,
  heartEmpty: 0x3a3a3a,

  // ---- Stage 2: desert palette (sand, ochre, terracotta, bleached white, cactus green)
  desertSkyTop: 0xfff1b8,
  desertSkyBottom: 0xf3a65a,
  desertSun: 0xffe08a,
  desertSunCore: 0xfff8dc,
  duneFar: 0xebbd7a,
  duneFarShade: 0xdca866,
  mesa: 0xc0683e,
  mesaDark: 0x8e4a2c,
  pyramid: 0xdcaa62,
  pyramidDark: 0xb07a40,
  haze: 0xfff6e0,

  sand: 0xe8c06a,
  sandLight: 0xf7dc96,
  sandDark: 0xc79a45,
  sandstone: 0xd29a5a,
  sandstoneDark: 0xa8703a,
  sandstoneShadow: 0x7e5028,
  ruin: 0x8c5a3a,
  ruinDark: 0x5e3a24,
  ruinMortar: 0xb98a5e,
  ledgeWood: 0xb07238,
  ledgeWoodDark: 0x6e4220,
  rope: 0xdcbc7c,
  ropeDark: 0x8a6a3a,

  quicksand: 0xcf9a4c,
  quicksandDark: 0xa47430,
  quicksandLight: 0xeec37a,
  crumble: 0xdcaa66,
  crumbleCrack: 0x6e4422,

  spikeSand: 0xf0dcae,
  spikeSandDark: 0xb08a50,
  cactus: 0x4f9a46,
  cactusDark: 0x2f6e2e,
  cactusLight: 0x84c870,
  bone: 0xf4ecd8,
  boneDark: 0xc4b28e,
  palmTrunk: 0x9a6a3a,
  palmTrunkDark: 0x6e4820,
  palmLeaf: 0x3f9a4a,
  palmLeafDark: 0x2a7036,

  scorpion: 0xd0602e,
  scorpionDark: 0x8a3418,
  scorpionBelly: 0xf2b070,
  vulture: 0x6a4a3a,
  vultureDark: 0x3e2a20,
  vultureHead: 0xe8a0a0,
  vultureBeak: 0xf0d060,
  worm: 0xdcae6e,
  wormDark: 0x9a6a38,
  wormMouth: 0xb0283a,

  // ---- Stage 3: inside the pyramid (torch-lit sandstone, lapis + gold, bandages)
  pyrBrick: 0xb8894e,
  pyrBrickLight: 0xdcae6c,
  pyrBrickDark: 0x8a6232,
  pyrMortar: 0x5e3e1e,
  pyrBg: 0x2a1c12,
  pyrBgBrick: 0x3b2818,
  pyrBgGlyph: 0x5a3e24,
  stone: 0x9a8a78,
  stoneDark: 0x5e5246,
  gold: 0xe8b830,
  goldDark: 0xa07818,
  lapis: 0x2a5aa8,
  lapisDark: 0x173a74,
  turquoise: 0x3ab8a8,
  crimson: 0xc0283a,
  flame: 0xffa020,
  flameCore: 0xfff0a0,
  mummy: 0xe8dcc0,
  mummyDark: 0xa8987a,
  mummyEye: 0xff5a3a,
  bat: 0x4a3a5a,
  batDark: 0x2a1e36,
  scarab: 0x2a8a76,
  scarabDark: 0x16483e,
  curse: 0x7cff8a,
  curseDark: 0x2a9a4a,

  // ---- Stage 4: the river (fresh greens, river blues, wet wood)
  riverSkyTop: 0x8fd0ff,
  riverSkyBottom: 0xdaf2ff,
  hillFar: 0x86c07a,
  hillNear: 0x5aa85a,
  treeLine: 0x2f7a3a,
  treeLineDark: 0x1f5a2a,
  water: 0x3a8ad8,
  waterDark: 0x22609e,
  waterLight: 0x8ad0ff,
  foam: 0xeaf8ff,
  riverGrass: 0x5ccf4a,
  riverGrassDark: 0x3fa63a,
  mud: 0x7a5a3a,
  mudDark: 0x5a3e24,
  rock: 0x8a8f96,
  rockDark: 0x5a5f66,
  reed: 0x6aa83a,
  reedDark: 0x3e7a2a,
  cattail: 0x7a4a28,
  logBark: 0x8a5a2e,
  logDark: 0x5a3a1c,
  logRing: 0xd8b078,
  lily: 0x4fb848,
  lilyDark: 0x2f8030,
  lilyFlower: 0xff9ad0,
  crab: 0xe0503a,
  crabDark: 0x9a2a1a,
  dragonfly: 0x2ab8c8,
  dragonflyWing: 0xd8f4ff,
  fish: 0x6a7a9a,
  fishDark: 0x3e4a66,
  fishBelly: 0xe8d0b0,
  fishFin: 0xc0404a,
  croc: 0x4f8a3a,
  crocDark: 0x2f5a22,
  crocBelly: 0xd8d098,
  crocEye: 0xffe066,

  // ---- Stage 5: pirate ships (sunset sky, deep sea, tarred wood, canvas, brass)
  shipSkyTop: 0x5a72d8,
  shipSkyMid: 0xc88ac8,
  shipSkyBottom: 0xffc890,
  sea: 0x1f6fa8,
  seaDark: 0x124a78,
  seaLight: 0x6ac0e8,
  seaFoam: 0xf0fbff,
  seaFar: 0x3a7ab8,
  deck: 0xc4904e,
  deckLight: 0xe0b276,
  deckDark: 0x8a5a2a,
  deckGap: 0x5a3a1a,
  hull: 0x7a4422,
  hullDark: 0x4e260e,
  hullLight: 0x9a5a30,
  hullTrim: 0xd8b050,
  holdBack: 0x3a2412,
  holdBackDark: 0x24160a,
  sailCloth: 0xf4ecd8,
  sailShade: 0xd4c4a4,
  iron: 0x3a3e46,
  ironLight: 0x707884,
  pirateCoat: 0xb02a2a,
  pirateCoatDark: 0x6e1414,
  pirateSkin: 0xe8b48a,
  pirateShirt: 0xf0ece0,
  beard: 0x3a2a1a,
  rat: 0x8a7a6a,
  ratDark: 0x5a4a3e,
  ratPink: 0xf0a0a8,
  parrot: 0x2ac04a,
  parrotRed: 0xe0302a,
  parrotBlue: 0x2a6ae0,
  parrotYellow: 0xffd23a,
  gull: 0xf6f6f6,
  gullGrey: 0x9aa4ae,
  shark: 0x7a8a9a,
  sharkDark: 0x4a5a6a,
  sharkBelly: 0xe8eef2,
  captainCoat: 0x2a3a8a,
  captainCoatDark: 0x18204e,
  pearl: 0xf4f0ff,
  pearlShade: 0xc0b8e0,

  // ---- Stage 6: ice cave (glacier blues, snow, glowing crystals)
  snow: 0xf8fcff,
  snowShade: 0xc8daf0,
  iceLight: 0xdff6ff,
  ice: 0x9fd8f0,
  iceMid: 0x6ab8e0,
  iceDark: 0x3a7ab0,
  iceDeep: 0x1e3f6a,
  caveBg: 0x14243c,
  caveBgLight: 0x1f3a5c,
  caveBgDark: 0x0c1628,
  crystal: 0x7af0ff,
  crystalPink: 0xd8a0ff,
  penguin: 0x1e2430,
  penguinBelly: 0xf4f8fc,
  penguinBeak: 0xff9a2a,
  golem: 0xe6f0fa,
  golemShade: 0xa8bcd4,
  golemEye: 0x2ad0ff,
  iceBat: 0x4a6a9a,
  iceBatDark: 0x2a3e64,
  yetiFur: 0xeef4fa,
  yetiFurShade: 0xb4c6dc,
  yetiFace: 0x6a8ab0,
  yetiFaceDark: 0x3e5a80,

  // Stage 7: snowy mountain
  mSkyTop: 0x5d93cf,
  mSkyBottom: 0xd8e9f7,
  peakFar: 0x93a8cf,
  peakSnow: 0xf2f6ff,
  peakShade: 0x5d6f99,
  peakNear: 0x6a83b2,
  rockLight: 0xb2b8c2,
  granite: 0x3d4350,
  graniteLight: 0x555c6b,
  pine: 0x2f6650,
  pineDark: 0x1d4336,
  warnYellow: 0xf2c230,
  cannonDark: 0x3a3f4a,
  snowCannon: 0xe8a22a,
  liftSeat: 0xd8402c,
  liftSeatDark: 0x8e2618,
  goat: 0xf1ece0,
  goatShade: 0xbfb4a0,
  goatHorn: 0x6e5d48,
  hare: 0xf8f9fb,
  hareShade: 0xc6d2e2,
  hareEar: 0xf0b0c0,
  owl: 0xf6f6f2,
  owlSpot: 0x7e8590,
  owlEye: 0xffc83a,
  owlBeak: 0x3a3a3a,
  eagle: 0x5e4432,
  eagleDark: 0x3a281b,
  eagleHead: 0xf6f2ea,
  eagleBeak: 0xf2b632,
  eagleIce: 0x9fdcff,

  // Stage 8: castle tower
  cStone: 0x6f6a78,
  cStoneLight: 0x8f8a99,
  cStoneDark: 0x48444f,
  mortar: 0x34313b,
  castleBg: 0x2a2633,
  castleBgLight: 0x353041,
  castleBgDark: 0x1d1a24,
  plank: 0x9a6a3c,
  plankDark: 0x5e3d20,
  cIron: 0x5a5f6a,
  cIronLight: 0x9aa2b0,
  cIronDark: 0x2c2f36,
  bannerRed: 0xa8243a,
  bannerDark: 0x6a1424,
  nightTop: 0x0e1430,
  nightBottom: 0x3a3a6e,
  moon: 0xfff4cc,
  ghost: 0xe8f2ff,
  ghostShade: 0xa8bcd8,
  ghostEye: 0x2a3a6a,
  armor: 0xb8c0cc,
  armorShade: 0x7a8494,
  armorDark: 0x464e5c,
  plume: 0xd23c3c,
  bossArmor: 0x4a5266,
  bossArmorLight: 0x7a86a0,
  bossArmorDark: 0x262b38,
  bossEye: 0xff4a2a,
  lance: 0xd8c8a0,

  // Stage 9: spaceship interior
  spVoid: 0x070914,
  spHull: 0x5b677f,
  spHullLight: 0x8f9db8,
  spHullDark: 0x2b3244,
  spDeck: 0x76849f,
  spDeckLight: 0xc9d6ea,
  spWall: 0x1d2434,
  spWallLight: 0x2d3750,
  spWallDark: 0x111624,
  spCyan: 0x4fe3ff,
  spRed: 0xff4848,
  spYellow: 0xf5c542,
  spOrange: 0xe88a3a,
  spOrangeDark: 0x94501c,
  spPurple: 0x9a62e0,
  spGrav: 0x62f0c0,
  sbossShell: 0xb8442a,
  sbossDark: 0x6a2012,
  sbossBelly: 0xf2c07a,
  sbossGlow: 0xffe066,
  stinger: 0x3a1a0a,
};

// Treasures: optional bonus pickups (fruit is worth 50, a coin 100).
// Gems + crowns in the pyramid; pirate ships also have pearls and chests.
const TREASURES = {
  emerald: { score: 1000, name: 'EMERALD' },
  pearl: { score: 1200, name: 'PEARL' },
  ruby: { score: 1500, name: 'RUBY' },
  sapphire: { score: 2000, name: 'SAPPHIRE' },
  goblet: { score: 2500, name: 'GOLDEN GOBLET' },
  chest: { score: 3000, name: 'TREASURE CHEST' },
  crown: { score: 5000, name: 'GOLD CROWN' },
  moonstone: { score: 2500, name: 'MOON CRYSTAL' },   // Stage 10 moon cave
  starcore: { score: 5000, name: 'STAR CORE' },
};

// Stage 5 mechanics tuning
const SHIP = {
  bounceVelocity: -780,     // sail trampolines: ~5 rows high, ~9 if jump is held
  cannonballSpeed: 230,     // px/s (darts are 320)
  cannonWarnMs: 700,        // fuse sparks before each shot
  barrelSpeed: 120,         // px/s (run speed is 165)
};

// Stage 2 mechanics tuning (player physics above stay untouched)
const DESERT = {
  quicksandSinkSpeed: 18,   // px/s — fully sunk (death) after ~1.4 s standing still
  quicksandSpeedMul: 0.4,   // run speed while wading
  quicksandJumpMul: 0.62,   // hop out: ~1.4 tiles high instead of ~3.6
  gustAccel: 380,           // sideways push while a gust blows (runAccel is 900, so you can still walk against it)
  gustDriftMax: 60,         // px/s an idle frog is drifted by a gust (run speed is 165)
  crumbleDelayMs: 500,      // shake time before a crumbling block falls
  crumbleRespawnMs: 3500,
};

// Stage 6: slippery ice floors (only while standing on one; player physics elsewhere unchanged)
const ICE = {
  drag: 260,         // px/s² (normal floors: 900) — you slide ~2 tiles after letting go
  accelMul: 0.4,     // run acceleration on ice (turning around takes a while)
  speedMul: 1.15,    // a little faster top speed while sliding
};

// Stage 9: spaceship mechanics
const SPACE = {
  gravLift: -190,        // px/s the frog floats up inside a gravity field
  beltPush: 380,         // px/s² a conveyor drifts an idle frog with (up to DESERT.gustDriftMax)
  beltSpeed: 60,         // px/s added to / taken off the top run speed on a belt
  laserOnMs: 1400, laserOffMs: 1700, laserWarnMs: 500,   // warning flicker = the end of the off time
};

// Stage 10: open space, the Moon, the moon cave, the secret lab
const MOON = {
  orbitGravMul: 0.55,    // gravity scale on the space walk (a held jump rises ~6.5 tiles instead of ~3.6)
  moonGravMul: 0.65,     // gravity scale on the Moon and in the moon cave (~5.5 tiles)
  meteorFallMs: 900,     // a meteor's target mark blinks this long, then it hits
  meteorRadius: 40,      // px around the impact point that hurts
};

// Physics tuning — floaty Superfrog-style arc
const PHYSICS = {
  gravityUp: 1000,     // gravity while ascending & jump held (floaty)
  gravityDown: 1900,   // gravity while falling (snappier descent)
  gravityDefault: 1600,
  runSpeed: 165,
  runAccel: 900,
  runDrag: 900,
  jumpVelocity: -480,
  coyoteMs: 100,
  jumpBufferMs: 120,
  climbSpeed: 110,
  invincibleMs: 1500,
  hurtKnockbackX: 140,
  hurtKnockbackY: -260,
};

// Best score ever, kept in localStorage. Storage can be unavailable (private
// mode, disabled, quota): then the high score just lives for this session.
const HighScore = {
  KEY: 'superfrog_highscore_v1',
  _best: null,
  get best() {
    if (this._best === null) {
      let v = 0;
      try { v = parseInt(localStorage.getItem(this.KEY), 10) || 0; } catch (e) { /* ignore */ }
      this._best = Math.max(0, v);
    }
    return this._best;
  },
  /** Record a score; returns true if it is a new high score. */
  submit(score) {
    if (!(score > this.best)) return false;
    this._best = score;
    try { localStorage.setItem(this.KEY, String(score)); } catch (e) { /* ignore */ }
    return true;
  },
};
