// ============================================================================
// level5.js — Stage 5 (pirate ships) level DATA, same output shape as the
// other level files (grid + surfaceRow + entities, no Phaser calls). Loaded
// before level.js, whose LEVEL_BUILDERS list references these.
//
// Ships float on the open sea: water fills every row from waterRow down.
// Falling in works like the river (lose a heart, back to the last solid
// ground; 0 hearts = game over). Tiles: GRASS = deck planks, DIRT = hull,
// CAVE = inner timbers (hold floors), ISLAND = beams / yardarms / gangplanks
// (one-way), LADDER = rope rigging and hatch ladders.
// Levels spread vertically: masts with yards and a crow's nest above the deck,
// cargo holds below it. Extra entity lists:
//   masts:    [{ col, deck, top, sails: [[c0, c1, r0, r1]] }]  decor (pole, sails, flag, nest)
//   backs:    [{ c0, r0, c1, r1 }]                  dark plank wall behind an open hold
//   cannons:  [{ col, row, dir, periodMs, phaseMs }] fire along the deck (row = deck row)
//   chutes:   [{ col, row, dir, periodMs, phaseMs, speed }]  roll barrels out
//   bouncers: [{ col, row }]                        sail trampolines, 2 tiles wide
//   logs (key 'boat-3') = rowboats, rafts (key 'pallet-N', rope) = cargo lifts,
//   fish (skin 'shark'); crawlers kind 'rat' / 'pirate'; flyers 'parrot' / 'gull'.
// Treasures allowed: gems, crowns, pearls and chests.
// ============================================================================

function makeShipLevel(cols, rows, waterRow) {
  const grid = [];
  for (let r = 0; r < rows; r++) grid.push(new Array(cols).fill(TILE.EMPTY));
  const surfaceRow = new Array(cols).fill(waterRow);
  const entities = {
    coins: [], mushrooms: [], fruits: [], spikes: [], trees: [], crawlers: [], flyers: [],
    door: null, playerStart: null, decorSuns: [], boss: null, decor: [], treasures: [],
    logs: [], rafts: [], fish: [], water: [],
    masts: [], backs: [], cannons: [], chutes: [], bouncers: [],
  };
  const L = { cols, rows, grid, surfaceRow, entities, waterRow };
  const set = (r, c, v) => { if (r >= 0 && r < rows && c >= 0 && c < cols) grid[r][c] = v; };

  /** A ship section (or a pier): deck planks at `deck`, hull down into the sea. */
  L.hull = (c0, c1, deck) => {
    for (let c = c0; c <= c1; c++) {
      for (let r = 0; r < rows; r++) if (r >= deck) grid[r][c] = r === deck ? TILE.GRASS : TILE.DIRT; else if (grid[r][c] !== TILE.ISLAND && grid[r][c] !== TILE.LADDER) grid[r][c] = TILE.EMPTY;
      surfaceRow[c] = deck;
    }
  };
  /** Cargo hold: open rows r0..r1 inside the hull, timber floor below. */
  L.hold = (c0, c1, r0, r1) => {
    for (let c = c0; c <= c1; c++) { for (let r = r0; r <= r1; r++) set(r, c, TILE.EMPTY); set(r1 + 1, c, TILE.CAVE); }
    entities.backs.push({ c0, r0, c1, r1 });
  };
  /** Hatch: a ladder from the deck down to the floor below (rows top..bottom). */
  L.ladder = (col, top, bottom) => { for (let r = top; r <= bottom; r++) set(r, col, TILE.LADDER); };
  /** Beam / yard / gangplank (one-way). */
  L.beam = (c0, c1, row) => { for (let c = c0; c <= c1; c++) set(row, c, TILE.ISLAND); };
  /** Solid timber block (bulkhead, stack of crates). */
  L.block = (c0, c1, r0, r1) => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) set(r, c, TILE.CAVE); };
  /**
   * Mast: rope rigging up the pole (col, rows top..deck-1), yards on both sides
   * at each row in `yards` ([row, reach]), and a crow's nest at `top`.
   */
  L.mast = (col, deck, top, yards, sails) => {
    L.ladder(col, top, deck - 1);
    yards.forEach(([row, reach]) => { L.beam(col - reach, col - 1, row); L.beam(col + 1, col + reach, row); });
    L.beam(col - 1, col - 1, top); L.beam(col + 1, col + 1, top);
    entities.masts.push({ col, deck, top, sails: sails || [] });
  };
  L.coin = (col, row) => entities.coins.push({ col, row });
  /** Coins 2 rows above the deck between c0..c1 (deck columns only). */
  L.coins = (c0, c1, step) => {
    for (let c = c0; c <= c1; c += step || 2) if (surfaceRow[c] < waterRow && grid[surfaceRow[c]][c] === TILE.GRASS) entities.coins.push({ col: c, row: surfaceRow[c] - 2 });
  };
  /** A row of coins (c0..c1) at `row`. */
  L.line = (c0, c1, row, step) => { for (let c = c0; c <= c1; c += step || 1) entities.coins.push({ col: c, row }); };
  L.arc = (c0, c1, row) => { for (let c = c0; c <= c1; c++) entities.coins.push({ col: c, row: row + (c === c0 || c === c1 ? 1 : 0) }); };
  L.treasure = (col, row, type) => entities.treasures.push({ col, row, type });
  L.boat = (minCol, maxCol, speed) => entities.logs.push({ minCol, maxCol, row: waterRow - 1, width: 3, speed, key: 'boat-3', yOff: 8 });
  L.lift = (col, row, width, amp, periodMs) => entities.rafts.push({ col, row, width, amp, periodMs, key: `pallet-${width}`, rope: true });
  L.shark = (col, periodMs, phaseMs, rowsHigh) => entities.fish.push({ col, periodMs, phaseMs, rows: rowsHigh || 5, skin: 'shark' });
  L.rat = (c0, c1, row) => entities.crawlers.push({ kind: 'rat', minCol: c0, maxCol: c1, row: row === undefined ? surfaceRow[c0] - 1 : row, speed: 70 });
  L.pirate = (c0, c1, row) => entities.crawlers.push({ kind: 'pirate', minCol: c0, maxCol: c1, row: row === undefined ? surfaceRow[c0] - 1 : row });
  L.parrot = (c0, c1, row, amp, speed) => entities.flyers.push({ kind: 'parrot', minCol: c0, maxCol: c1, row, amp, speed });
  L.gull = (c0, c1, row, amp, speed) => entities.flyers.push({ kind: 'gull', minCol: c0, maxCol: c1, row, amp, speed });
  L.cannon = (col, dir, periodMs, phaseMs, row) => entities.cannons.push({ col, row: row === undefined ? surfaceRow[col] : row, dir, periodMs, phaseMs });
  L.chute = (col, dir, periodMs, phaseMs, speed) => entities.chutes.push({ col, row: surfaceRow[col], dir, periodMs, phaseMs, speed });
  L.bounce = (col, row) => entities.bouncers.push({ col, row: row === undefined ? surfaceRow[col] : row });
  L.decor = (type, col, row) => entities.decor.push({ type, col, row: row === undefined ? surfaceRow[col] - 1 : row });
  L.mushroom = (col, row) => entities.mushrooms.push({ col, row: row === undefined ? surfaceRow[col] - 1 : row });
  L.fruit = (col, type, row) => entities.fruits.push({ col, row: row === undefined ? surfaceRow[col] - 2 : row, type });

  L.finish = (number, title, doorCol, startCol) => {
    // the sea = every run of columns with nothing at the waterline
    let c0 = -1;
    for (let c = 0; c <= cols; c++) {
      const wet = c < cols && grid[waterRow][c] === TILE.EMPTY;
      if (wet && c0 < 0) c0 = c;
      if (!wet && c0 >= 0) { entities.water.push({ c0, c1: c - 1, row: waterRow, depth: rows - waterRow }); c0 = -1; }
    }
    entities.door = { col: doorCol, row: surfaceRow[doorCol] - 1 };
    const s = startCol || 1;
    entities.playerStart = { col: s, row: surfaceRow[s] - 1 };
    return { cols, rows, tileSize: TILE_SIZE, grid, surfaceRow, entities, number, title, theme: 'ship', hasPits: false, waterRow };
  };
  return L;
}

/**
 * 5-1 Harbour — from the pier onto two moored ships and back to the far
 * quay. Introduces masts and holds, cannons, rolling barrels, a rowboat,
 * a sail trampoline, rats, pirates, parrots, gulls and sharks.
 */
function buildLevel5_1() {
  const L = makeShipLevel(190, 20, 17);
  // Zone 0: the pier
  L.hull(0, 19, 12);
  L.coins(2, 18, 2); L.rat(6, 17);
  L.decor('crate', 3); L.decor('barrel', 4); L.decor('rope', 12); L.decor('anchor', 17);
  L.gull(4, 24, 8, 1.2, 70);
  // gap (3) -> Ship A, a sloop with one mast and a hold
  L.arc(20, 22, 9); L.shark(21, 2800, 600, 5);
  L.hull(23, 58, 12); L.hull(51, 58, 9);          // main deck + raised stern
  L.mast(31, 12, 3, [[9, 4], [6, 3]], [[27, 35, 6, 9], [28, 34, 3, 6]]);
  L.coin(28, 8); L.coin(34, 8); L.coin(29, 5); L.coin(33, 5); L.fruit(30, 'cherry', 2);
  L.parrot(26, 37, 7, 1.0, 64);
  L.hold(37, 49, 13, 15); L.ladder(38, 12, 15);
  L.line(40, 48, 15, 2); L.treasure(49, 14, 'pearl'); L.rat(41, 48, 15);
  L.decor('lantern', 44, 13); L.decor('crate', 48, 15);
  L.cannon(48, -1, 3400, 0);                      // fires along the main deck toward the frog
  L.coins(24, 26, 2); L.mushroom(26); L.pirate(39, 47);
  L.coins(52, 57, 2); L.decor('wheel', 56); L.decor('barrel', 52);
  // rowboat gap
  L.boat(59, 63, 50); L.arc(60, 64, 13); L.shark(61, 2600, 1800, 5);
  // Ship B, a brig: boarding net on its side, two masts, a long hold, a forecastle with a barrel chute
  L.hull(66, 124, 12); L.ladder(66, 12, 15); L.hull(113, 124, 9);
  L.mast(76, 12, 3, [[9, 4], [6, 3]], [[72, 80, 6, 9], [73, 79, 3, 6]]);
  L.mast(103, 12, 3, [[9, 4], [6, 3]], [[99, 107, 6, 9], [100, 106, 3, 6]]);
  // (80, 8) at the yard's end: up at the masthead (row 1) it looked like the pole's gold knob and sat off-screen from the deck
  L.coin(73, 8); L.coin(79, 8); L.coin(74, 5); L.coin(78, 5); L.coin(80, 8);
  L.coin(100, 8); L.coin(106, 8); L.coin(101, 5); L.coin(105, 5); L.treasure(103, 1, 'emerald');
  L.bounce(88); L.beam(87, 91, 7); L.line(88, 90, 6); L.treasure(91, 5, 'ruby');
  L.hold(80, 98, 13, 15); L.ladder(82, 12, 15); L.ladder(96, 12, 15);
  L.line(84, 94, 15, 2); L.rat(83, 95, 15); L.decor('lantern', 89, 13); L.treasure(98, 14, 'pearl');
  L.coins(68, 72, 2); L.coins(108, 111, 3);
  L.pirate(98, 111); L.decor('barrel', 70); L.decor('crate', 111);
  L.chute(123, -1, 4200, 1500); L.coins(114, 121, 3);
  L.parrot(70, 110, 8, 1.2, 70); L.gull(80, 100, 4, 1.0, 74); L.parrot(96, 110, 4, 1.0, 72);
  L.gull(116, 136, 7, 1.2, 80);
  // gangplank to the far quay
  L.beam(125, 128, 12); L.shark(127, 2400, 300, 4);
  L.hull(129, 189, 12);
  L.coins(130, 180, 2);
  L.rat(132, 142); L.pirate(150, 162); L.rat(166, 176);
  L.cannon(171, -1, 3800, 1200);
  L.gull(132, 178, 8, 1.3, 78); L.parrot(150, 175, 6, 1.0, 70);
  L.fruit(145, 'banana'); L.mushroom(160);
  L.decor('crate', 135); L.decor('barrel', 136); L.decor('rope', 156); L.decor('anchor', 186); L.decor('crate', 183);
  return L.finish('5-1', 'Harbour', 184);
}

/**
 * 5-2 Gun Deck — three warships lashed together. Longer and busier: two
 * levels of deck (gun deck below, main deck above) with rows of cannons,
 * cargo lifts, bigger holds, more pirates, sharks in every gap.
 */
function buildLevel5_2() {
  const L = makeShipLevel(220, 20, 17);
  L.hull(0, 14, 12);
  L.coins(2, 13, 2); L.rat(4, 13); L.decor('crate', 2); L.decor('barrel', 12);
  // gap -> Ship 1 (cols 18-78): main deck 9, gun deck 12..14 open at the bow
  L.arc(15, 17, 9); L.shark(16, 2400, 0, 5);
  L.hull(18, 78, 12);
  L.hull(30, 70, 8);                               // main deck above the gun deck
  L.hold(30, 70, 9, 11);                           // the gun deck itself (rows 9-11, floor 12)
  L.ladder(30, 8, 11);                             // way up at the bow end
  L.cannon(68, -1, 2600, 0, 12); L.cannon(47, -1, 2600, 1300, 12);
  L.block(50, 50, 11, 11);                         // a crate stack: cover from the far gun, hop over it
  L.line(33, 45, 11, 2); L.line(54, 66, 11, 3);         // stops short of the cannon at 47 L.treasure(69, 10, 'sapphire');
  L.rat(32, 46, 11); L.decor('lantern', 40, 9); L.decor('lantern', 60, 9);
  L.coins(19, 28, 3); L.rat(19, 28, 11); L.pirate(52, 66, 11);
  L.mast(45, 8, 1, [[5, 4]], [[41, 49, 2, 5]]); L.coin(42, 4); L.coin(48, 4); L.fruit(44, 'apple', 0);
  L.coins(32, 68, 3); L.pirate(52, 66, 7);
  L.ladder(71, 8, 11); L.coins(72, 77, 2);
  L.parrot(32, 66, 5, 1.2, 76); L.gull(20, 60, 3, 1.0, 80);
  // gap with a rowboat
  L.boat(79, 84, 60); L.arc(81, 85, 13); L.shark(82, 2200, 1100, 5); L.shark(86, 2200, 0, 5);
  // Ship 2 (cols 87-150): a cargo ship with lifts in an open well
  L.hull(87, 150, 12); L.hull(89, 104, 8);
  L.ladder(87, 12, 15); L.ladder(88, 8, 11);      // boarding net, then a ladder up to the high deck
  L.hold(89, 103, 9, 11); L.ladder(103, 8, 11);
  L.line(90, 100, 11, 2); L.rat(90, 101, 11); L.decor('lantern', 96, 9);
  // open cargo well (105-112): lift up from the deep hold to the high deck
  L.hold(105, 112, 9, 15); L.lift(108, 12, 3, 4, 4200);
  L.line(105, 107, 15); L.line(110, 112, 15); L.treasure(112, 14, 'chest');
  L.hull(113, 150, 8);
  L.hold(115, 140, 9, 11); L.ladder(115, 8, 11); L.ladder(140, 8, 11);
  L.cannon(138, -1, 3000, 400, 12); L.line(118, 136, 11, 3); L.rat(117, 137, 11);
  L.coins(88, 103, 3); L.coins(114, 149, 3);
  L.mast(126, 8, 1, [[5, 4]], [[122, 130, 2, 5]]); L.coin(123, 4); L.coin(129, 4); L.treasure(126, 0, 'emerald');
  L.bounce(144, 8); L.beam(143, 147, 3); L.line(144, 146, 2);
  L.pirate(116, 138, 7); L.chute(149, -1, 3600, 800); L.pirate(90, 102, 7);
  L.parrot(90, 140, 5, 1.3, 80); L.gull(105, 145, 2, 1.0, 82);
  // gangplank down to Ship 3
  L.beam(151, 153, 8); L.shark(152, 2000, 500, 6); L.gull(144, 162, 4, 1.2, 84);
  // Ship 3 (cols 154-219): a high stern castle with the exit on top
  L.hull(154, 219, 11);
  L.hold(160, 184, 12, 14); L.ladder(160, 11, 14); L.ladder(184, 11, 14);
  L.line(162, 182, 14, 2); L.rat(162, 172, 14); L.rat(174, 182, 14); L.decor('lantern', 172, 12);
  L.coins(155, 196, 3);
  L.cannon(195, -1, 2800, 900);
  L.mast(176, 11, 2, [[8, 4], [5, 3]], [[172, 180, 5, 8], [173, 179, 2, 5]]);
  L.coin(173, 7); L.coin(179, 7); L.coin(174, 4); L.coin(178, 4); L.treasure(176, 1, 'pearl');
  L.pirate(186, 196); L.pirate(155, 168); L.parrot(168, 184, 3, 1.0, 80);
  L.hull(200, 219, 8); L.hull(210, 219, 5);
  L.coins(201, 208, 2); L.coins(211, 218, 2); L.pirate(201, 208);
  L.bounce(203, 8); L.beam(202, 206, 3); L.line(203, 205, 2);
  L.parrot(156, 210, 6, 1.3, 84); L.gull(190, 215, 2, 1.0, 80);
  L.decor('wheel', 213); L.decor('barrel', 211);
  return L.finish('5-2', 'Gun Deck', 216, 2);
}

/**
 * 5-3 Stormy Seas — the longest and densest: a fleet strung out across open
 * water, linked by rowboats and lifts. Deeper holds, taller masts with
 * trampolines up to the yards, cannons and barrels on every ship.
 * Eased: cannons and barrel chutes fire less often (no gun behind you on the
 * last ship), slower barrels, rowboats, lifts and birds, calmer sharks, three
 * pirates fewer. Masthead coins sit at the yard ends (visible from the deck).
 */
function buildLevel5_3() {
  const L = makeShipLevel(250, 20, 17);
  L.hull(0, 10, 12);
  L.coins(2, 9, 2); L.decor('crate', 3);
  // rowboat to Ship 1
  L.boat(11, 15, 50); L.arc(12, 16, 13); L.shark(14, 2800, 400, 5);
  L.hull(18, 64, 12); L.ladder(18, 12, 15); L.hull(54, 64, 9);
  L.mast(30, 12, 2, [[9, 4], [6, 3]], [[26, 34, 6, 9], [27, 33, 3, 6]]);
  L.coin(27, 8); L.coin(33, 8); L.coin(28, 5); L.coin(32, 5); L.coin(34, 8); L.treasure(31, 1, 'crown');
  L.hold(36, 52, 13, 15); L.ladder(36, 12, 15); L.ladder(52, 12, 15);
  L.block(46, 46, 15, 15);                          // bulkhead to hop
  L.line(38, 50, 15, 3); L.treasure(46, 13, 'ruby'); L.rat(37, 45, 15); L.rat(47, 51, 15);
  L.decor('lantern', 40, 13); L.decor('lantern', 48, 13);
  L.cannon(53, -1, 3400, 0); L.chute(63, -1, 4400, 600, 110);
  L.coins(20, 51, 3); L.coins(55, 63, 2); L.pirate(38, 50); L.rat(55, 62);
  L.parrot(22, 50, 7, 1.2, 74); L.gull(20, 60, 3, 1.2, 74);
  // open water: a lift from the sea up to a lone crow's-nest platform, then a rowboat
  L.lift(67, 13, 2, 5, 4400); L.line(67, 68, 9);
  L.beam(70, 73, 9); L.treasure(72, 8, 'pearl');
  L.boat(74, 80, 52); L.arc(76, 80, 13);
  L.shark(69, 2800, 200, 5); L.shark(78, 2800, 1400, 5);
  L.gull(65, 85, 6, 1.2, 74);
  // Ship 2: a galleon with a deep two-level hold
  L.hull(83, 150, 12); L.ladder(83, 12, 15);
  L.hold(88, 130, 13, 15); L.ladder(88, 12, 15); L.ladder(130, 12, 15);
  L.beam(96, 100, 14); L.beam(116, 120, 14);       // shelves in the hold
  L.line(90, 128, 15, 3); L.line(97, 99, 13); L.line(117, 119, 13); L.treasure(108, 13, 'chest');
  L.rat(90, 106, 15); L.rat(110, 128, 15); L.decor('lantern', 104, 13); L.decor('lantern', 124, 13);
  L.mast(100, 12, 2, [[9, 4], [6, 3]], [[96, 104, 6, 9], [97, 103, 3, 6]]);
  L.mast(122, 12, 2, [[9, 4], [6, 3]], [[118, 126, 6, 9], [119, 125, 3, 6]]);
  L.coin(97, 8); L.coin(103, 8); L.coin(98, 5); L.coin(102, 5); L.coin(104, 8);
  L.coin(119, 8); L.coin(125, 8); L.coin(120, 5); L.coin(124, 5); L.coin(126, 8);
  L.bounce(110); L.beam(109, 113, 7); L.line(110, 112, 6); L.treasure(111, 3, 'sapphire');
  L.cannon(133, -1, 3400, 300); L.cannon(148, -1, 3400, 2000);
  L.hull(140, 150, 9); L.chute(149, -1, 4200, 0, 110);
  L.coins(84, 139, 3); L.coins(141, 149, 2); L.pirate(105, 118); L.pirate(134, 139); L.rat(141, 148);
  L.parrot(90, 130, 7, 1.2, 76); L.parrot(110, 140, 4, 1.2, 74);
  // gap: two lifts over shark water
  L.lift(152, 12, 2, 4, 4200); L.lift(156, 11, 2, 4, 4600);
  L.line(152, 153, 8); L.line(156, 157, 7);
  L.shark(154, 2800, 0, 5); L.shark(158, 2800, 1400, 5);
  // Ship 3: low deck, high stern, crossfire
  L.hull(159, 214, 12); L.ladder(159, 12, 15);
  L.hold(166, 186, 13, 15); L.ladder(166, 12, 15); L.ladder(186, 12, 15);
  L.line(168, 184, 15, 2); L.rat(168, 184, 15); L.treasure(176, 14, 'emerald');
  L.cannon(196, -1, 3400, 600);
  L.mast(178, 12, 2, [[9, 4], [6, 3]], [[174, 182, 6, 9], [175, 181, 3, 6]]);
  L.coin(175, 8); L.coin(181, 8); L.coin(176, 5); L.coin(180, 5); L.fruit(178, 'cherry', 1);
  L.hull(200, 214, 9); L.chute(213, -1, 4400, 900, 110);
  L.coins(160, 198, 3); L.coins(201, 212, 2); L.pirate(170, 186); L.pirate(201, 212);
  L.mushroom(190);
  L.parrot(162, 210, 7, 1.2, 76); L.gull(170, 212, 3, 1.2, 74);
  // last rowboat to the quay
  L.boat(215, 221, 52); L.arc(217, 221, 13); L.shark(219, 2800, 600, 5);
  L.hull(224, 249, 12); L.ladder(224, 12, 15);
  L.coins(225, 244, 2); L.rat(226, 236); L.pirate(238, 246);
  L.fruit(232, 'banana'); L.decor('anchor', 247); L.decor('crate', 228); L.decor('barrel', 229);
  return L.finish('5-3', 'Stormy Seas', 245);
}

/**
 * 5-4 Captain Barnacle — a short crossing to the flagship, then the captain's
 * deck: a walled arena (forecastle on the left, stern cabin on the right) with
 * beams to dodge on. He is only dazed — and stompable — after charging into a
 * wall. The door on the stern cabin unlocks once he is beaten and every coin is collected.
 */
function buildLevel5_4() {
  const L = makeShipLevel(100, 20, 17);
  L.hull(0, 10, 12);
  L.coins(2, 9, 2); L.decor('crate', 2);
  L.boat(11, 15, 58); L.arc(12, 16, 13); L.shark(14, 2200, 0, 5);
  L.hull(18, 44, 12); L.ladder(18, 12, 15);
  L.mast(30, 12, 3, [[9, 4], [6, 3]], [[26, 34, 6, 9], [27, 33, 3, 6]]);
  L.coin(27, 8); L.coin(33, 8); L.coin(28, 5); L.coin(32, 5);
  L.coins(19, 43, 3); L.cannon(42, -1, 3000, 0); L.rat(20, 28); L.mushroom(37);
  L.parrot(20, 42, 7, 1.2, 76);
  // gangplank up to the flagship's forecastle
  L.beam(45, 47, 11); L.shark(46, 2000, 900, 5);
  L.hull(48, 53, 9);                               // forecastle (left wall of the arena)
  L.hull(54, 77, 12);                              // the captain's deck
  L.hull(78, 99, 9);                               // stern cabin (right wall), door on top
  L.beam(56, 59, 9); L.beam(72, 75, 9);            // beams by the walls: bait the charge here
  L.mast(66, 12, 4, [[7, 3]], [[63, 69, 4, 7]]);
  L.coin(57, 8); L.coin(74, 8); L.coin(64, 6); L.coin(68, 6); L.coin(66, 3);
  L.coins(49, 52, 3); L.coins(80, 92, 4);          // not 96: that is the door
  L.fruit(58, 'cherry', 7); L.fruit(73, 'apple', 7);
  L.decor('wheel', 92); L.decor('barrel', 81); L.decor('lantern', 88, 6);
  L.entities.boss = {
    type: 'captain', name: 'Captain Barnacle', hint: 'Make him charge into a wall, then stomp him!',
    col: 72, row: 10, minCol: 54, maxCol: 77, triggerCol: 56,
  };
  return L.finish('5-4', 'Captain Barnacle', 96);
}
