// ============================================================================
// level4.js — Stage 4 (river) level DATA, same output shape as the other
// level files (grid + surfaceRow + entities, no Phaser calls). Loaded before
// level.js, whose LEVEL_BUILDERS list references these.
//
// A river runs the whole length of each level: water fills rows waterRow and
// waterRow+1 (riverbed below). Falling in costs a heart and puts the frog back
// on the last solid ground it stood on (0 hearts = game over). Land is banks,
// small grassy islands, wooden docks (one-way) and moving things:
//   logs:     [{ minCol, maxCol, row, width, speed }]   float back and forth
//   rafts:    [{ col, row, width, amp, periodMs }]       bob up and down
//   lilies:   [{ col }]                                  sink ~0.7 s after landing, come back
//   drifters: [{ minCol, maxCol, row, width, speed, count }]  rapids: logs that
//             drift downstream and reappear upstream
//   fish:     [{ col, periodMs, phaseMs, rows }]         leap out of the water (ripple first)
//   water:    [{ c0, c1, row, depth }]                   computed from the grid
// crawlers[].kind 'crab', flyers[].kind 'dragonfly'. No treasures in this stage.
// ============================================================================

function makeRiverLevel(cols, rows, waterRow) {
  const grid = [];
  for (let r = 0; r < rows; r++) grid.push(new Array(cols).fill(TILE.EMPTY));
  // riverbed under the water
  for (let r = waterRow + 2; r < rows; r++) for (let c = 0; c < cols; c++) grid[r][c] = r === waterRow + 2 ? TILE.GRASS : TILE.DIRT;
  const surfaceRow = new Array(cols).fill(waterRow);
  const entities = {
    coins: [], mushrooms: [], fruits: [], spikes: [], trees: [], crawlers: [], flyers: [],
    door: null, playerStart: null, decorSuns: [], boss: null, decor: [],
    logs: [], rafts: [], lilies: [], drifters: [], fish: [], water: [],
  };
  const L = { cols, rows, grid, surfaceRow, entities, waterRow };

  /** Solid land (bank or island) from `top` down to the riverbed. */
  L.land = (c0, c1, top) => {
    for (let c = c0; c <= c1; c++) {
      for (let r = top; r < rows; r++) grid[r][c] = r === top ? TILE.GRASS : TILE.DIRT;
      surfaceRow[c] = top;
    }
  };
  /** Wooden dock / jetty (one-way) above the water. */
  L.dock = (c0, c1, row, coin) => {
    for (let c = c0; c <= c1; c++) grid[row][c] = TILE.ISLAND;
    if (coin !== false) entities.coins.push({ col: c0 + Math.floor((c1 - c0) / 2), row: row - 1 });
  };
  L.coin = (col, row) => entities.coins.push({ col, row });
  /** Coins 2 rows above the land between c0..c1 (land columns only). */
  L.coins = (c0, c1, step) => {
    for (let c = c0; c <= c1; c += step || 2) if (surfaceRow[c] < waterRow) entities.coins.push({ col: c, row: surfaceRow[c] - 2 });
  };
  /** Arc of coins over a water gap. */
  L.arc = (c0, c1, row) => { for (let c = c0; c <= c1; c++) entities.coins.push({ col: c, row: row + (c === c0 || c === c1 ? 1 : 0) }); };
  L.log = (minCol, maxCol, row, width, speed) => entities.logs.push({ minCol, maxCol, row, width, speed });
  L.raft = (col, row, width, amp, periodMs) => entities.rafts.push({ col, row, width, amp, periodMs });
  L.lily = (col) => entities.lilies.push({ col });
  L.drift = (minCol, maxCol, row, width, speed, count) => entities.drifters.push({ minCol, maxCol, row, width, speed, count });
  L.fish = (col, periodMs, phaseMs, rowsHigh) => entities.fish.push({ col, periodMs, phaseMs, rows: rowsHigh || 4 });
  L.crab = (c0, c1) => entities.crawlers.push({ kind: 'crab', minCol: c0, maxCol: c1, row: surfaceRow[c0] - 1, speed: 50 });
  L.fly = (c0, c1, row, amp, speed) => entities.flyers.push({ kind: 'dragonfly', minCol: c0, maxCol: c1, row, amp, speed });
  L.spike = (col) => entities.spikes.push({ col, row: surfaceRow[col] - 1 });
  L.tree = (col, scale) => entities.trees.push({ col, row: surfaceRow[col] - 1, scale: scale || 1 });
  L.decor = (type, col) => entities.decor.push({ type, col, row: surfaceRow[col] - 1 });
  L.mushroom = (col) => entities.mushrooms.push({ col, row: surfaceRow[col] - 1 });
  L.fruit = (col, type, row) => entities.fruits.push({ col, row: row === undefined ? surfaceRow[col] - 2 : row, type });

  L.finish = (number, title, doorCol, startCol) => {
    // water = every run of columns where the surface is the river
    let c0 = -1;
    for (let c = 0; c <= cols; c++) {
      const wet = c < cols && grid[waterRow][c] === TILE.EMPTY;
      if (wet && c0 < 0) c0 = c;
      if (!wet && c0 >= 0) { entities.water.push({ c0, c1: c - 1, row: waterRow, depth: 2 }); c0 = -1; }
    }
    entities.door = { col: doorCol, row: surfaceRow[doorCol] - 1 };
    const s = startCol || 1;
    entities.playerStart = { col: s, row: surfaceRow[s] - 1 };
    entities.decorSuns.push({ col: 20, row: 1 });
    return { cols, rows, tileSize: TILE_SIZE, grid, surfaceRow, entities, number, title, theme: 'river', hasPits: false, waterRow };
  };
  return L;
}

/**
 * 4-1 River Bend — islands and docks, the first floating logs, crabs,
 * dragonflies and the first leaping fish. Water costs a heart, not a life.
 */
function buildLevel4_1() {
  const L = makeRiverLevel(180, 16, 12);
  // Zone 0: start bank
  L.land(0, 14, 11);
  L.coins(2, 13, 2); L.crab(6, 13);
  L.tree(3, 1.1); L.decor('reeds', 9); L.decor('rock', 12);
  // Zone 1: island hopping (gaps 2-3)
  [[17, 19, 11], [23, 25, 10], [29, 30, 11], [34, 37, 10]].forEach(([a, b, t]) => L.land(a, b, t));
  L.arc(15, 16, 8); L.arc(20, 22, 7); L.arc(26, 28, 7); L.arc(31, 33, 7);
  L.crab(34, 37);
  L.fly(16, 38, 7, 1.2, 74);
  L.decor('reeds', 18); L.decor('cattail', 30);
  // Zone 2: docks over open water
  [[41, 44, 10], [48, 50, 9], [54, 56, 10], [60, 62, 9], [66, 68, 10]].forEach(([a, b, r]) => L.dock(a, b, r));
  L.fish(52, 2800, 0, 4); L.fish(64, 2800, 1400, 4); L.fly(42, 66, 8, 0.8, 70);
  L.fly(41, 68, 6, 1.4, 76);
  L.land(71, 75, 11); L.crab(71, 75); L.coins(71, 75, 2);
  // Zone 3: first floating logs
  L.log(77, 87, 11, 3, 42); L.coin(80, 8); L.coin(84, 8);
  L.land(92, 94, 11); L.coin(93, 9);
  L.log(96, 106, 11, 3, 48); L.coin(99, 8); L.coin(103, 8);
  L.land(110, 118, 11); L.coins(110, 118, 2); L.crab(111, 118); L.mushroom(117);
  L.fly(78, 106, 7, 1.2, 78);
  L.decor('rock', 93); L.tree(114, 0.9);
  // Zone 4: stepping-stone islands with fish between them
  [[121, 122, 11], [125, 126, 10], [129, 130, 11], [133, 134, 10]].forEach(([a, b, t]) => L.land(a, b, t));
  L.coins(121, 134, 4);
  L.arc(119, 120, 8); L.arc(127, 128, 7); L.arc(135, 136, 7);
  L.fish(124, 2600, 300, 4); L.fish(132, 2600, 1600, 4);
  L.fly(119, 136, 6, 1.0, 80); L.fly(121, 134, 8, 0.8, 70);
  // Zone 5: a long dock to the far bank
  L.dock(137, 141, 10); L.dock(145, 148, 9);
  L.fish(143, 2400, 700, 4);
  L.land(151, 179, 11);
  L.coins(152, 173, 2);
  L.crab(152, 160); L.crab(163, 172);
  L.fly(152, 175, 7, 1.3, 80);
  L.fruit(158, 'apple'); L.fruit(170, 'cherry');
  L.tree(155, 1.1); L.tree(168, 0.9); L.decor('reeds', 152); L.decor('cattail', 178);
  return L.finish('4-1', 'River Bend', 175);
}

/**
 * 4-2 Lily Marsh — longer and busier. Adds sinking lily pads and bobbing
 * rafts; logs get faster and fish more frequent.
 */
function buildLevel4_2() {
  const L = makeRiverLevel(210, 16, 12);
  L.land(0, 12, 11);
  L.coins(2, 11, 2); L.crab(4, 11); L.tree(2, 1); L.decor('reeds', 10);
  // Zone 1: first lily pads (gaps of 2 between pads)
  [15, 18, 21, 24, 27].forEach((c) => { L.lily(c); L.coin(c, 9); });
  L.land(30, 34, 11); L.crab(30, 34); L.coins(30, 34, 2);
  L.fly(13, 30, 7, 1.2, 80); L.fish(20, 2300, 900, 4);
  // Zone 2: bobbing rafts between docks
  L.raft(37, 10, 3, 1.5, 2600); L.coin(38, 7);
  L.dock(43, 45, 9);
  L.raft(48, 10, 3, 1.5, 2200); L.coin(49, 7);
  L.dock(54, 56, 9);
  L.fish(41, 2400, 0, 4); L.fish(52, 2400, 1200, 4);
  L.fly(36, 57, 6, 1.4, 82);
  L.land(59, 64, 11); L.coins(59, 64, 2); L.crab(59, 64); L.mushroom(62);
  // Zone 3: faster logs with a lily pad rest stop
  L.log(66, 76, 11, 3, 56); L.coin(70, 8);
  L.lily(80); L.coin(80, 9);
  L.log(82, 92, 11, 3, 62); L.coin(86, 8);
  L.land(96, 99, 10); L.coins(96, 99, 3); L.crab(96, 99);
  L.fish(79, 2200, 500, 4); L.fish(94, 2200, 1500, 4);
  L.fly(66, 95, 7, 1.3, 84);
  // Zone 4: marsh — lily pads, rafts and tiny islands mixed
  L.lily(102); L.lily(105);
  L.land(108, 109, 11);
  L.raft(112, 10, 2, 1.2, 2000); L.coin(112, 7);
  L.lily(116); L.lily(119);
  L.land(122, 123, 10);
  L.raft(126, 9, 2, 1.5, 2400); L.coin(126, 6);
  L.lily(130); L.lily(133);
  [102, 105, 116, 119, 130, 133].forEach((c) => L.coin(c, 9));
  L.coins(108, 123, 15);
  L.fish(110, 2000, 0, 4); L.fish(121, 2000, 1000, 4); L.fish(131, 2000, 600, 4);
  L.fly(101, 135, 6, 1.4, 86);
  L.land(136, 142, 11); L.coins(136, 142, 2); L.crab(136, 142); L.fruit(140, 'banana');
  // Zone 5: docks + logs combo
  L.dock(145, 147, 10);
  L.log(149, 160, 10, 3, 60); L.coin(152, 7); L.coin(157, 7);
  L.dock(164, 166, 9);
  L.log(168, 178, 11, 2, 66); L.coin(172, 8);
  L.fish(162, 2100, 300, 5); L.fish(181, 2100, 1300, 4);
  L.fly(145, 182, 7, 1.3, 86); L.fly(150, 178, 5, 1.0, 80);
  L.land(183, 209, 11);
  L.coins(184, 202, 2); L.crab(184, 192); L.crab(195, 203);
  L.fly(184, 205, 7, 1.2, 84);
  L.mushroom(190); L.fruit(200, 'cherry');
  L.tree(186, 1.1); L.tree(198, 0.9); L.decor('cattail', 208);
  return L.finish('4-2', 'Lily Marsh', 205);
}

/**
 * 4-3 Rapids — longest and densest. Adds the rapids: logs that drift one way
 * and reappear upstream, so you have to ride and hop between them.
 * Eased: every rapids stretch flows WITH you, is split by a solid island
 * (at most ~12 columns of drifting logs in a row), runs slow with almost no
 * gaps between logs, and starts/ends flush with the land (walk on, walk off);
 * wide calm rafts, only two slow fish, fewer dragonflies and crabs.
 */
function buildLevel4_3() {
  const L = makeRiverLevel(240, 16, 12);
  L.land(0, 12, 11);
  L.coins(2, 11, 2); L.crab(3, 11); L.tree(2, 1); L.decor('rock', 11);
  // Zone 1: first rapids (drifting logs left -> right), an island halfway
  L.land(23, 25, 11);
  L.drift(13, 22, 11, 3, 45, 2); L.drift(26, 36, 11, 3, 45, 3);
  [17, 22, 27, 32].forEach((c) => L.coin(c, 8));
  L.land(37, 40, 11); L.crab(37, 40); L.coins(37, 40, 3);
  L.fly(14, 36, 7, 1.3, 76);
  // Zone 2: lilies and fish
  [43, 46, 49, 52].forEach((c) => { L.lily(c); L.coin(c, 9); });
  L.fish(48, 2800, 0, 4);
  L.land(55, 58, 10); L.crab(55, 58); L.coins(55, 58, 3);
  // Zone 3: wide rapids, split by an island
  L.land(73, 75, 11);
  L.drift(59, 72, 11, 3, 45, 3); L.drift(76, 90, 11, 3, 45, 4);
  [64, 70, 76, 82].forEach((c) => L.coin(c, 8));
  L.fly(60, 88, 5, 1.2, 76);
  L.land(91, 95, 11); L.coins(91, 95, 2); L.crab(91, 95); L.mushroom(94);
  // Zone 4: rafts over fish water
  L.raft(98, 10, 3, 1.2, 2600); L.raft(103, 9, 3, 1.2, 2900); L.raft(108, 10, 3, 1.2, 2500);
  [98, 103, 108].forEach((c) => L.coin(c, 6));
  L.fish(101, 2800, 0, 4);
  L.dock(112, 115, 9);
  // Zone 5: more rapids, an island halfway
  L.land(128, 130, 11);
  L.drift(116, 127, 11, 3, 45, 3); L.drift(131, 142, 11, 3, 45, 3);
  [121, 127, 133, 138].forEach((c) => L.coin(c, 8));
  L.land(143, 147, 11); L.crab(143, 147); L.coins(143, 147, 2);
  L.fly(118, 141, 5, 1.2, 78);
  // Zone 6: islands, docks and logs mixed
  [[150, 151, 10], [156, 157, 11]].forEach(([a, b, t]) => L.land(a, b, t));
  L.lily(153);
  L.log(159, 168, 10, 3, 52); L.coin(163, 7);
  L.dock(171, 173, 9);
  L.raft(176, 10, 3, 1.2, 2600);
  L.land(179, 181, 10); L.crab(179, 181);
  L.lily(184); L.land(187, 188, 11);   // solid ground to wait on before the rapids
  L.land(197, 198, 11);
  L.drift(189, 196, 11, 3, 45, 2); L.drift(199, 207, 11, 3, 45, 2);
  [150, 156, 171, 176, 184, 187, 194, 200].forEach((c) => L.coin(c, c === 176 ? 7 : 8));
  L.fly(148, 180, 6, 1.2, 80);
  // Zone 7: far bank
  L.land(208, 239, 11);
  L.coins(209, 232, 2); L.crab(209, 218); L.crab(221, 231);
  L.fly(209, 234, 7, 1.3, 80);
  L.fruit(214, 'apple'); L.mushroom(226);
  L.tree(211, 1.1); L.tree(229, 0.9); L.decor('reeds', 220); L.decor('cattail', 238);
  return L.finish('4-3', 'Rapids', 235);
}

/**
 * 4-4 Croc King — a short run-up (logs, lilies, fish) into a wide pool with a
 * central island, docks and high perches. The Croc King prowls under the
 * water; the door unlocks once it is stomped 5 times and every coin is collected.
 */
function buildLevel4_4() {
  const L = makeRiverLevel(110, 16, 12);
  L.land(0, 10, 11);
  L.coins(2, 9, 2); L.crab(4, 10); L.tree(2, 1);
  L.log(12, 20, 11, 3, 55); L.coin(15, 8);
  L.lily(24); L.lily(27); L.coin(24, 9); L.coin(27, 9);
  L.fish(26, 2200, 0, 4);
  L.land(30, 34, 11); L.coins(30, 34, 2); L.mushroom(33);
  L.raft(37, 10, 3, 1.3, 2200); L.coin(38, 7);
  L.land(42, 52, 11); L.coins(43, 51, 2); L.decor('reeds', 50);
  // arena: pool 53..92 with a central island, two rock islets, docks and high perches
  L.dock(55, 58, 9); L.dock(61, 63, 8);
  L.land(66, 67, 11);                   // islet
  L.land(70, 76, 11);                   // central island (where it basks)
  L.land(79, 80, 11);                   // islet
  L.dock(83, 85, 8); L.dock(88, 90, 9);
  L.dock(58, 60, 5); L.dock(86, 88, 5);  // high perches: above the leap, room to sidestep the spit
  L.land(93, 109, 11);
  L.coin(72, 9); L.coin(74, 9); L.coins(95, 104, 3);
  L.fruit(73, 'cherry', 8);
  L.tree(106, 1);
  L.entities.boss = {
    type: 'croc', name: 'Croc King', hint: 'Stomp it 5 times while it basks on the island!',
    col: 62, row: 12, minCol: 53, maxCol: 92, triggerCol: 54,
    islandC0: 70, islandC1: 76,  // bask spot; it leaps only from water columns
  };
  return L.finish('4-4', 'Croc King', 106);
}
