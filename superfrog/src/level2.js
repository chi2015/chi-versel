// ============================================================================
// level2.js — Stage 2 (desert) level DATA, same shape as level.js (grid +
// surfaceRow + entities, no Phaser calls). Loaded before level.js, whose
// LEVEL_BUILDERS list references these builders; they only run later, after
// every script (incl. interpolateHeights in level.js) has loaded.
//
// New entity lists used by Stage 2 (all optional for Stage 1):
//   quicksand: [{ c0, c1, row, depth }]   sinking sand filling those cells
//   crumbles:  [{ col, row }]             one-way blocks that fall when stood on
//   gusts:     [{ c0, c1, r0, r1, dir, onMs, offMs, phaseMs }]
//   worms:     [{ col, row }]             sand worm hiding at that column
//   decor:     [{ type, col, row, scale }] cactus / skull / bones / pillar / palm
//   crawlers[].kind = 'scorpion', flyers[].kind = 'vulture', spikes[].kind = 'cactus'
// Levels with bottomless pits set hasPits so MainScene drops the world floor.
// ============================================================================

/** Shared builder for desert levels: smooth height-map + helpers. */
function makeDesertLevel(cols, rows, keyframes) {
  const surfaceRow = interpolateHeights(keyframes, cols);
  const grid = [];
  for (let r = 0; r < rows; r++) grid.push(new Array(cols).fill(TILE.EMPTY));
  for (let c = 0; c < cols; c++) {
    for (let r = surfaceRow[c]; r < rows; r++) grid[r][c] = r === surfaceRow[c] ? TILE.GRASS : TILE.DIRT;
  }
  const entities = {
    coins: [], mushrooms: [], fruits: [], spikes: [], trees: [], crawlers: [], flyers: [],
    door: null, playerStart: null, decorSuns: [], boss: null,
    worms: [], quicksand: [], crumbles: [], gusts: [], decor: [],
  };
  const holes = new Set(); // columns with no walkable ground at the surface (pits / quicksand)
  const L = { cols, rows, grid, surfaceRow, entities };

  L.set = (r, c, v) => { if (r >= 0 && r < rows && c >= 0 && c < cols) grid[r][c] = v; };
  /** Bottomless pit: clears whole columns. */
  L.pit = (c0, c1) => {
    for (let c = c0; c <= c1; c++) { for (let r = 0; r < rows; r++) grid[r][c] = TILE.EMPTY; holes.add(c); }
    L.hasPits = true;
  };
  /** Solid sandstone column rising from the bottom to `top` (e.g. a pillar inside a pit). */
  L.column = (c, top, tile) => { for (let r = top; r < rows; r++) grid[r][c] = r === top ? (tile || TILE.GRASS) : TILE.DIRT; holes.delete(c); };
  /** Quicksand pool sunk into flat ground. */
  L.quicksand = (c0, c1, depth) => {
    const row = surfaceRow[c0], d = depth || 3;
    for (let c = c0; c <= c1; c++) { for (let r = row; r < row + d; r++) grid[r][c] = TILE.EMPTY; holes.add(c); }
    entities.quicksand.push({ c0, c1, row, depth: d });
  };
  L.coin = (col, row) => entities.coins.push({ col, row });
  /** Coins `dy` rows above the ground, skipping pits/quicksand. */
  L.coins = (c0, c1, step, dy) => {
    for (let c = c0; c <= c1; c += step || 2) if (!holes.has(c)) entities.coins.push({ col: c, row: surfaceRow[c] - (dy || 2) });
  };
  /** One-way wooden ledge, with a coin on its first tile. */
  L.ledge = (c0, c1, row, withCoin) => {
    for (let c = c0; c <= c1; c++) grid[row][c] = TILE.ISLAND;
    if (withCoin !== false) entities.coins.push({ col: c0, row: row - 1 });
  };
  L.crumbleRun = (c0, c1, row, withCoins) => {
    for (let c = c0; c <= c1; c++) {
      entities.crumbles.push({ col: c, row });
      if (withCoins && (c - c0) % 2 === 1) entities.coins.push({ col: c, row: row - 2 });
    }
  };
  L.scorpion = (c0, c1) => entities.crawlers.push({ kind: 'scorpion', minCol: c0, maxCol: c1, row: surfaceRow[c0] - 1 });
  L.vulture = (c0, c1, row, amp, speed) => entities.flyers.push({ kind: 'vulture', minCol: c0, maxCol: c1, row, amp, speed });
  L.worm = (col, groundRow) => entities.worms.push({ col, row: (groundRow === undefined ? surfaceRow[col] : groundRow) - 1 });
  L.spike = (col, kind, groundRow) => entities.spikes.push({ col, row: (groundRow === undefined ? surfaceRow[col] : groundRow) - 1, kind });
  L.gust = (c0, c1, r0, r1, dir, onMs, offMs, phaseMs) => entities.gusts.push({ c0, c1, r0, r1, dir, onMs, offMs, phaseMs });
  L.decor = (type, col, scale) => entities.decor.push({ type, col, row: surfaceRow[col] - 1, scale });
  L.mushroom = (col, row) => entities.mushrooms.push({ col, row: row === undefined ? surfaceRow[col] - 1 : row });
  L.fruit = (col, type, row) => entities.fruits.push({ col, row: row === undefined ? surfaceRow[col] - 2 : row, type });
  /**
   * Ruin tunnel under the surface between wall columns c0..c1: ceiling of ruin
   * brick, `air` rows of headroom, ruin floor, ladder shafts down/up.
   */
  L.tunnel = (c0, c1, ceilRow, air, shafts) => {
    const floor = ceilRow + air + 1;
    for (let c = c0; c <= c1; c++) {
      grid[ceilRow][c] = TILE.CAVE;
      for (let r = ceilRow + 1; r < floor; r++) grid[r][c] = TILE.EMPTY;
      grid[floor][c] = TILE.CAVE;
    }
    for (let r = ceilRow; r <= floor; r++) { grid[r][c0] = TILE.CAVE; grid[r][c1] = TILE.CAVE; }
    shafts.forEach((col) => {
      for (let r = surfaceRow[col]; r < floor; r++) { grid[r][col] = TILE.LADDER; grid[r][col + 1] = TILE.EMPTY; }
    });
    return floor;
  };
  L.finish = (number, title, doorCol) => {
    entities.door = { col: doorCol, row: surfaceRow[doorCol] - 1 };
    entities.playerStart = { col: 1, row: surfaceRow[1] - 1 };
    return {
      cols, rows, tileSize: TILE_SIZE, grid, surfaceRow, entities, number, title,
      theme: 'desert', hasPits: !!L.hasPits,
    };
  };
  return L;
}

/**
 * 2-1 Dune Sea — a bit harder than 1-3. Introduces quicksand, bottomless
 * 2-wide pits, lunging scorpions and vultures; ends at an oasis.
 */
function buildLevel2_1() {
  const L = makeDesertLevel(200, 18, [
    [0, 13], [4, 12], [8, 13], [13, 11], [18, 13], [24, 13], [46, 13],
    [51, 11], [56, 9], [61, 9], [66, 12], [70, 12], [96, 12],
    [97, 13], [126, 13], [127, 12], [150, 12],
    [151, 12], [158, 11], [165, 12], [199, 12],
  ]);

  // Zone 0: rolling dunes (0-23)
  L.coins(1, 23, 2);
  L.scorpion(9, 16);
  L.spike(6, 'cactus'); L.spike(20, 'cactus');
  L.vulture(2, 22, 8, 1.4, 70);
  L.fruit(14, 'apple', L.surfaceRow[14] - 3);
  L.decor('cactus', 3); L.decor('skull', 11); L.decor('cactus-small', 22);

  // Zone 1: first quicksand (24-46) — a small pool to jump, a wide one to wade
  L.quicksand(29, 31);
  L.coin(30, 9);
  L.quicksand(37, 41);
  L.coins(24, 28, 2); L.coins(32, 36, 2); L.coins(42, 46, 2);
  L.coin(38, 11); L.coin(40, 11);
  L.scorpion(32, 36);
  L.vulture(25, 45, 8, 1.5, 70);
  L.decor('bones', 34); L.decor('cactus', 44);

  // Zone 2: dune climb with cactus spikes (47-70)
  L.coins(47, 69, 3);
  L.spike(52, 'cactus'); L.spike(54, 'cactus'); L.spike(63); L.spike(65);
  L.mushroom(58);
  L.scorpion(47, 50); L.scorpion(57, 61);
  L.decor('cactus-small', 49); L.decor('pillar-broken', 68);

  // Zone 3: first bottomless pits, 2 wide (71-96)
  L.coins(71, 96, 3);
  [[75, 76], [82, 83], [89, 90]].forEach(([a, b]) => { L.pit(a, b); L.coin(a, 9); L.coin(b, 9); });
  L.spike(79);
  L.scorpion(84, 87);
  L.mushroom(93);
  L.vulture(72, 95, 8, 1.3, 72);

  // Zone 4: wooden ledges over a long quicksand pool (97-126)
  L.quicksand(100, 120);
  [[101, 102], [105, 106], [109, 110], [113, 114], [117, 118]].forEach(([a, b]) => L.ledge(a, b, 10));
  L.fruit(110, 'banana', 9);
  L.vulture(99, 124, 6, 1.2, 74);
  L.scorpion(121, 125);
  L.decor('skull', 98);

  // Zone 5: sandstone-ruin tunnel under the surface (127-150)
  const floor = L.tunnel(128, 149, 13, 2, [130, 146]);
  for (let c = 132; c <= 144; c += 2) L.coin(c, floor - 1);
  L.scorpion(133, 143); L.entities.crawlers[L.entities.crawlers.length - 1].row = floor - 1;
  L.fruit(139, 'cherry', floor - 1);
  L.coins(133, 144, 3);
  L.spike(136); L.spike(141);

  // Zone 6: dune hills with two more pits (151-175)
  L.pit(167, 168); L.pit(171, 172);
  L.coins(151, 175, 2);
  L.coin(167, 9); L.coin(171, 9);
  L.scorpion(152, 157);
  L.spike(155, 'cactus'); L.spike(162);
  L.vulture(151, 175, 8, 1.4, 76);
  L.decor('cactus', 160);

  // Zone 7: oasis finale (176-199)
  L.coins(176, 194, 2);
  L.scorpion(177, 183); L.scorpion(186, 192);
  L.vulture(178, 195, 8, 1.4, 76);
  L.spike(184, 'cactus');
  L.mushroom(188); L.fruit(195, 'cherry');
  L.decor('palm', 180); L.decor('palm', 191); L.decor('skull', 177); L.decor('cactus-small', 198);

  return L.finish('2-1', 'Dune Sea', 196);
}

/**
 * 2-2 Sunken Oasis — longer and denser. Introduces crumbling sandstone and
 * sand worms; pits widen to 3 tiles.
 */
function buildLevel2_2() {
  const L = makeDesertLevel(230, 20, [
    [0, 14], [4, 13], [9, 14], [14, 12], [20, 14], [27, 14], [90, 14],
    [91, 13], [120, 13], [121, 14], [229, 14],
  ]);

  // Zone 0: hills, first sand worms (0-27)
  L.coins(1, 26, 2);
  L.scorpion(6, 11);
  L.worm(18); L.worm(24);
  L.spike(14, 'cactus');
  L.vulture(3, 26, 9, 1.4, 74);
  L.decor('cactus', 2); L.decor('bones', 10); L.decor('cactus-small', 21);

  // Zone 1: crumbling bridge over a wide pit, with one solid pillar to rest on (28-58)
  L.pit(33, 43);
  L.column(38, 14);
  L.crumbleRun(33, 37, 14, true);
  L.crumbleRun(39, 43, 14, true);
  L.coins(28, 32, 2); L.coins(45, 58, 2);
  L.worm(50);
  L.scorpion(52, 57);
  L.spike(47);
  L.decor('pillar-broken', 30); L.decor('skull', 56);

  // Zone 2: oasis quicksand + worms + a 3-wide pit (59-90)
  L.quicksand(62, 65);
  L.quicksand(73, 78);
  L.ledge(75, 76, 11);
  L.pit(86, 88);
  L.coins(59, 90, 3);
  L.coin(63, 11); L.coin(87, 11);
  L.worm(69); L.worm(82);
  L.vulture(60, 90, 9, 1.5, 78);
  L.fruit(70, 'apple');
  L.decor('palm', 67); L.decor('palm', 80);

  // Zone 3: ruin tunnel with a worm and scorpions (91-120)
  const floor = L.tunnel(92, 119, 14, 3, [94, 116]);
  for (let c = 98; c <= 114; c += 2) L.coin(c, floor - 1);
  L.scorpion(97, 104); L.entities.crawlers[L.entities.crawlers.length - 1].row = floor - 1;
  L.worm(109, floor);
  L.mushroom(106, floor - 1);
  L.coins(97, 115, 3);
  L.spike(100); L.spike(106); L.spike(112);
  L.vulture(92, 119, 9, 1.4, 80);

  // Zone 4: crumbling stepping stones over a spike floor (121-150)
  for (let c = 124; c <= 146; c += 2) L.spike(c);
  [[123, 11], [126, 10], [129, 9], [132, 9], [135, 10], [138, 11], [141, 10], [144, 11], [147, 12]]
    .forEach(([c, r]) => { L.crumbleRun(c, c, r); L.coin(c, r - 1); });
  L.vulture(121, 150, 7, 1.3, 80);

  // Zone 5: 3-wide pits with a low-swooping vulture (151-180)
  [[155, 157], [163, 165], [171, 173]].forEach(([a, b]) => { L.pit(a, b); L.coin(a + 1, 11); });
  L.coins(151, 180, 2);
  L.scorpion(158, 161);
  L.worm(168);
  L.vulture(151, 180, 10, 1.5, 82);

  // Zone 6: oasis with quicksand, a worm and a small crumbling bridge (181-210)
  L.quicksand(186, 189);
  L.pit(205, 207);
  L.crumbleRun(205, 207, 14, false);
  L.coins(181, 210, 2);
  L.coin(206, 12);
  L.worm(193);
  L.scorpion(196, 203);
  L.vulture(182, 209, 9, 1.4, 80);
  L.decor('palm', 183); L.decor('palm', 199); L.decor('cactus-small', 202);

  // Zone 7: finale (211-229)
  L.coins(211, 224, 2);
  L.scorpion(212, 220);
  L.vulture(211, 228, 9, 1.3, 82);
  L.mushroom(215); L.fruit(221, 'banana');
  L.decor('pillar', 213); L.decor('pillar-broken', 223); L.decor('skull', 228);

  return L.finish('2-2', 'Sunken Oasis', 226);
}

/**
 * 2-3 Sandstone Ruins — longest and densest. Introduces sandstorm gusts and
 * mixes everything: gusts over pits, a ruin tower climb, a long crumbling
 * bridge, a quicksand field and 3-wide pits.
 */
function buildLevel2_3() {
  const L = makeDesertLevel(260, 22, [
    [0, 15], [4, 14], [9, 15], [15, 13], [21, 15], [27, 15], [259, 15],
  ]);

  // Zone 0: hills (0-27)
  L.coins(1, 26, 2);
  L.scorpion(5, 11); L.scorpion(22, 26);
  L.worm(18);
  L.spike(13, 'cactus');
  L.vulture(2, 26, 10, 1.4, 80);
  L.decor('cactus', 3); L.decor('skull', 9);

  // Zone 1: sandstorm plains — head-wind gusts over 2-wide pits (28-62)
  [[34, 35], [42, 43], [50, 51], [57, 58]].forEach(([a, b]) => { L.pit(a, b); L.coin(a, 12); L.coin(b, 12); });
  L.gust(28, 62, 8, 14, -1, 1800, 2600, 0);
  L.coins(28, 62, 3);
  L.scorpion(37, 40); L.scorpion(45, 48);
  L.spike(32, 'cactus'); L.spike(40, 'cactus'); L.spike(48, 'cactus'); L.spike(55, 'cactus');
  L.vulture(30, 60, 9, 1.4, 84);

  // Zone 2: ruin tower climb — brick blocks, a crumbling ledge, wooden ledges (63-100)
  for (let r = 12; r <= 14; r++) { L.set(r, 66, TILE.CAVE); L.set(r, 67, TILE.CAVE); }
  L.coin(66, 10);
  L.crumbleRun(70, 72, 10); L.coin(71, 8);
  L.ledge(75, 76, 8);
  for (let r = 9; r <= 14; r++) { L.set(r, 79, TILE.CAVE); L.set(r, 80, TILE.CAVE); }
  L.coin(79, 7);
  L.crumbleRun(83, 85, 7); L.coin(84, 5);
  L.ledge(87, 88, 9);
  L.coins(68, 78, 3); L.coins(90, 100, 2);
  L.spike(68); L.spike(74); L.spike(77);
  L.worm(92);
  L.scorpion(94, 99);
  L.vulture(63, 100, 6, 1.2, 84);
  L.fruit(76, 'cherry', 7);
  L.decor('pillar', 64); L.decor('pillar-broken', 96);

  // Zone 3: long ruin tunnel with three shafts, step blocks, worms (101-140)
  const floor = L.tunnel(102, 139, 16, 3, [104, 120, 136]);
  [110, 114, 126, 130].forEach((c) => L.set(floor - 1, c, TILE.CAVE));
  for (let c = 106; c <= 134; c += 2) L.coin(c, [110, 114, 126, 130].includes(c) ? floor - 2 : floor - 1);
  L.scorpion(106, 109); L.entities.crawlers[L.entities.crawlers.length - 1].row = floor - 1;
  L.scorpion(131, 134); L.entities.crawlers[L.entities.crawlers.length - 1].row = floor - 1;
  L.worm(117, floor); L.worm(124, floor);
  L.mushroom(122, floor - 1);
  L.coins(106, 134, 3);
  L.spike(108); L.spike(116); L.spike(128);
  L.vulture(101, 140, 10, 1.4, 86);

  // Zone 4: long crumbling bridge in a tail-wind (141-172)
  L.pit(145, 166);
  L.column(151, 15); L.column(158, 15);
  L.crumbleRun(145, 150, 15, true); L.crumbleRun(152, 157, 15, true); L.crumbleRun(159, 166, 15, true);
  L.gust(141, 172, 9, 14, 1, 1600, 2400, 900);
  L.coins(141, 144, 2); L.coins(167, 172, 2);
  L.vulture(141, 172, 10, 1.3, 88);

  // Zone 5: quicksand field with ledges (173-205)
  L.quicksand(176, 182); L.ledge(178, 179, 12);
  L.quicksand(188, 194); L.ledge(190, 191, 12);
  L.coins(173, 205, 2);
  L.worm(184);
  L.spike(186); L.spike(200); L.spike(203);
  L.scorpion(196, 204);
  L.vulture(173, 205, 9, 1.4, 86);
  L.fruit(198, 'apple');

  // Zone 6: 3-wide pits in a head-wind (206-236)
  [[209, 211], [216, 218], [223, 225], [230, 232]].forEach(([a, b]) => { L.pit(a, b); L.coin(a + 1, 12); });
  L.gust(206, 236, 8, 14, -1, 1500, 2500, 1700);
  L.coins(206, 236, 2);
  L.scorpion(212, 215); L.scorpion(226, 229);
  L.worm(220);
  L.vulture(206, 236, 10, 1.4, 86);

  // Zone 7: finale among the ruins (237-259)
  L.coins(237, 253, 2);
  L.scorpion(238, 246); L.scorpion(247, 253);
  L.vulture(237, 255, 10, 1.4, 88);
  L.spike(242, 'cactus'); L.spike(250, 'cactus');
  L.mushroom(245); L.fruit(252, 'banana');
  L.decor('pillar', 240); L.decor('palm', 248); L.decor('pillar-broken', 258);

  return L.finish('2-3', 'Sandstone Ruins', 256);
}

/**
 * 2-4 Sandstinger — short run-up (quicksand, crumbling bridge, gust) to a
 * walled arena with the Sandstinger boss. The door unlocks once the boss is
 * stomped 5 times AND every coin is collected.
 */
function buildLevel2_4() {
  const L = makeDesertLevel(100, 16, [
    [0, 11], [4, 10], [8, 11], [12, 10], [18, 11], [99, 11],
  ]);

  // Zone 0: hills (0-18)
  L.coins(1, 18, 2);
  L.scorpion(8, 14);
  L.worm(16);
  L.spike(6, 'cactus');
  L.decor('cactus', 2); L.decor('skull', 11);

  // Zone 1: quicksand with a ledge, then a crumbling bridge over a pit (19-30)
  L.quicksand(21, 24); L.ledge(22, 23, 8);
  L.pit(27, 29); L.crumbleRun(27, 29, 11, false);
  L.coin(28, 9);
  L.coins(19, 20, 1); L.coins(25, 26, 1);
  L.mushroom(30);

  // Zone 2: gusty approach (31-44)
  L.gust(31, 44, 4, 10, -1, 1600, 2400, 0);
  L.coins(31, 44, 2);
  L.spike(36); L.spike(40);
  L.vulture(31, 44, 7, 1.3, 80);
  L.decor('pillar', 45);

  // Zone 3: boss arena (46-97) with a wall at the far end
  for (let c = 98; c <= 99; c++) for (let r = 0; r < 11; r++) L.set(r, c, TILE.CAVE);
  L.ledge(53, 55, 8); L.ledge(66, 68, 8); L.ledge(80, 82, 8);
  L.ledge(59, 60, 5); L.ledge(71, 72, 5); // high perches (safe from the burst), reached from the low ledges
  L.fruit(60, 'cherry', 4); L.fruit(72, 'apple', 4);
  [58, 63, 71, 77, 86, 90].forEach((c) => L.coin(c, 9));
  L.entities.boss = {
    type: 'sandstinger', name: 'Sandstinger', hint: 'Stomp it 5 times while it rests!',
    col: 80, row: 8, minCol: 48, maxCol: 96, triggerCol: 50,
  };
  L.decor('pillar-broken', 47); L.decor('bones', 62);

  return L.finish('2-4', 'Sandstinger', 96);
}
