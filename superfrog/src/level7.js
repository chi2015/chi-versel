// ============================================================================
// level7.js — Stage 7: the Snowy Mountain. Outdoor side-scrolling levels built
// on Stage 2's height-map builder (makeDesertLevel in level2.js) with theme
// 'mountain'. No treasures on this stage (coins, fruit and mushrooms only).
//   - icy patches: slippery floors (Stage 6 ice physics, entities.iceFloors)
//   - bottomless crevasses, crumbling snow cornices, blizzard gusts
//   - snow cannons (Stage 5 cannons, re-skinned) and avalanche heaps that roll
//     snowballs downhill at you (Stage 5 barrel chutes, re-skinned)
//   - chairlifts: seats on a cable gliding across wide crevasses (entities.logs
//     with cable: true; MainScene draws the cable, towers and hangers)
//   - mountain goats charge when you're near (crawlers kind 'goat'), snow hares
//     dash about (kind 'hare'), snowy owls fly (flyers kind 'owl')
// 7-4 ends on the summit with the Storm Eagle boss.
// ============================================================================

/** Stage 2's builder plus mountain helpers; finish() sets theme 'mountain'. */
function makeMountainLevel(cols, rows, keyframes) {
  const L = makeDesertLevel(cols, rows, keyframes);
  const e = L.entities, sr = L.surfaceRow;
  Object.assign(e, { iceFloors: [], chutes: [], cannons: [], logs: [] });
  const ground = (c) => L.grid[sr[c]] && L.grid[sr[c]][c] !== TILE.EMPTY;

  L.hare = (c0, c1) => e.crawlers.push({ kind: 'hare', minCol: c0, maxCol: c1, row: sr[c0] - 1, speed: 95 });
  L.goat = (c0, c1) => e.crawlers.push({ kind: 'goat', minCol: c0, maxCol: c1, row: sr[c0] - 1 });
  L.owl = (c0, c1, row, amp, speed) => e.flyers.push({ kind: 'owl', minCol: c0, maxCol: c1, row, amp, speed });
  /** Slippery ice on the ground surface c0..c1 (one run per flat stretch, skipping pits). */
  L.ice = (c0, c1) => {
    let run = null;
    for (let c = c0; c <= c1 + 1; c++) {
      const ok = c <= c1 && ground(c);
      if (run && (!ok || sr[c] !== run.row)) { e.iceFloors.push(run); run = null; }
      if (ok && !run) run = { c0: c, c1: c, row: sr[c] };
      else if (ok) run.c1 = c;
    }
  };
  L.cannon = (col, dir, periodMs, phaseMs) => e.cannons.push({ col, row: sr[col], dir, periodMs, phaseMs: phaseMs || 0 });
  /** Avalanche heap: rolls a snowball out every periodMs (downhill, toward the frog). */
  L.chute = (col, dir, periodMs, phaseMs, speed) => e.chutes.push({ col, row: sr[col], dir, periodMs, phaseMs: phaseMs || 0, speed: speed || 150 });
  /** Chairlift seat crossing c0..c1+1 with its top at `row`, coins 3 rows above its path. */
  L.lift = (c0, c1, row, speed, coins) => {
    e.logs.push({ minCol: c0, maxCol: c1, row, width: 2, speed, key: 'chairlift-2', cable: true });
    if (coins !== false) for (let c = c0 + 1; c <= c1 + 1; c += 3) L.coin(c, row - 3);
  };
  const finish = L.finish;
  L.finish = (number, title, doorCol) => Object.assign(finish(number, title, doorCol), { theme: 'mountain' });
  return L;
}

/**
 * 7-1 Snowy Foothills — pine meadows, first icy patches, cornice bridges,
 * crevasses under a snow cannon, a chairlift across a wide crevasse, goats.
 */
function buildLevel7_1() {
  const L = makeMountainLevel(200, 20, [
    [0, 14], [10, 14], [14, 13], [20, 13], [24, 14], [40, 14], [44, 12], [48, 12], [52, 11], [60, 11],
    [64, 10], [70, 10], [74, 11], [100, 11], [104, 10], [134, 10], [138, 9], [146, 9], [150, 10],
    [160, 11], [166, 11], [170, 10], [199, 10],
  ]);

  // Zone 0: pine meadow (0-23)
  L.coins(1, 23, 2);
  L.hare(4, 10);
  L.owl(2, 22, 9, 1.2, 60);
  L.fruit(17, 'apple');
  L.decor('pine', 3); L.decor('pine-small', 12); L.decor('rock-snow', 16); L.decor('sign-ski', 21);

  // Zone 1: the first icy patch (24-50)
  L.ice(26, 38);
  L.coins(24, 50, 2);
  L.hare(30, 37);
  L.spike(46);
  L.owl(26, 48, 9, 1.3, 64);
  L.mushroom(42);
  L.decor('pine', 25); L.decor('snowman', 40); L.decor('pine-small', 50);

  // Zone 2: plank ledges, a cornice bridge over the first crevasse (51-75)
  L.ledge(55, 57, 8); L.ledge(59, 60, 6);
  L.coin(60, 3);
  L.pit(66, 67); L.crumbleRun(66, 67, 10, false);
  L.coin(66, 7); L.coin(67, 7);
  L.coins(52, 64, 2); L.coins(68, 75, 2);
  L.hare(75, 79);
  L.decor('pine', 53); L.decor('rock-snow', 63);

  // Zone 3: crevasses under a snow cannon (76-105)
  [[80, 81], [88, 89], [95, 96]].forEach(([a, b]) => { L.pit(a, b); L.coin(a, 7); L.coin(b, 7); });
  L.coins(76, 103, 2);
  L.cannon(101, -1, 3200);
  L.hare(83, 86);
  L.owl(77, 100, 7, 1.1, 66);
  L.decor('pine-small', 77); L.decor('sign-ski', 92);

  // Zone 4: chairlift across a wide crevasse (106-135)
  L.pit(112, 127);
  L.lift(112, 126, 10, 70);
  L.coins(106, 111, 1); L.coins(128, 135, 2);
  L.mushroom(132);
  L.decor('pine', 107); L.decor('rock-snow', 130);

  // Zone 5: icy downhill, the first goat (136-165)
  L.ice(138, 158);
  L.coins(136, 165, 2);
  L.goat(160, 166);
  L.owl(140, 164, 6, 1.2, 68);
  L.decor('pine-small', 136); L.decor('pine', 163);

  // Zone 6: ski lodge meadow (166-199)
  L.coins(167, 194, 2);
  L.hare(174, 182);
  L.fruit(180, 'cherry');
  L.decor('pine', 170); L.decor('snowman', 186); L.decor('flag-summit', 192); L.decor('pine', 198);

  return L.finish('7-1', 'Snowy Foothills', 196);
}

/**
 * 7-2 Glacier Pass — 3-wide crevasses, a long crumbling cornice bridge,
 * blizzard gusts over crevasses, a granite tunnel under a snow cannon's line
 * of fire, a chairlift, more goats.
 */
function buildLevel7_2() {
  const L = makeMountainLevel(230, 22, [
    [0, 16], [12, 16], [16, 14], [22, 14], [26, 13], [40, 13], [44, 15], [60, 15], [64, 13], [84, 13],
    [86, 12], [112, 12], [114, 14], [142, 14], [146, 12], [150, 11], [170, 11], [174, 13], [200, 13],
    [204, 12], [229, 12],
  ]);

  // Zone 0: start meadow with an icy step (0-25)
  L.coins(1, 25, 2);
  L.hare(2, 11);
  L.ice(17, 23);
  L.owl(2, 24, 10, 1.2, 62);
  L.decor('pine', 4); L.decor('rock-snow', 13); L.decor('sign-ski', 24);

  // Zone 1: 3-wide crevasses under a snow cannon (26-43)
  [[29, 31], [35, 37]].forEach(([a, b]) => { L.pit(a, b); L.coin(a, 10); L.coin(a + 1, 9); L.coin(b, 10); });
  L.coins(26, 41, 2);
  L.cannon(40, -1, 3400, 600);
  L.decor('pine-small', 27);

  // Zone 2: long cornice bridge over the glacier (44-63)
  L.pit(47, 54); L.crumbleRun(47, 54, 15, true);
  L.coins(44, 46, 1); L.coins(55, 63, 2);
  L.goat(55, 60);
  L.mushroom(45);
  L.decor('rock-snow', 59);

  // Zone 3: blizzard over two crevasses (64-85)
  L.pit(68, 70); L.pit(75, 77);
  L.gust(64, 85, 6, 12, -1, 1800, 2600, 0);
  L.coins(64, 85, 2);
  L.coin(69, 10); L.coin(76, 10);
  L.owl(64, 84, 8, 1.2, 70);
  L.decor('pine-small', 82);

  // Zone 4: granite tunnel under a snow cannon's line of fire (86-113)
  const floor = L.tunnel(88, 108, 13, 2, [90, 104]);
  // 97 is the spike: its coin goes to the safe floor at 103 instead
  for (let c = 93; c <= 103; c += 2) if (c !== 97) L.coin(c, floor - 1);
  L.hare(93, 101); L.entities.crawlers[L.entities.crawlers.length - 1].row = floor - 1;
  L.spike(97, undefined, floor);
  L.fruit(95, 'banana', floor - 2);
  L.ice(92, 101);
  L.coins(86, 111, 3);
  L.cannon(111, -1, 2600);
  L.decor('pine', 87);

  // Zone 5: chairlift across a wide crevasse (114-143)
  L.pit(118, 133);
  L.lift(118, 132, 14, 75);
  L.coins(114, 117, 1); L.coins(134, 143, 2);
  L.owl(116, 140, 9, 1.4, 70);
  L.decor('pine-small', 115); L.decor('sign-ski', 136);

  // Zone 6: icy climb with goats (144-173)
  L.coins(144, 172, 2);
  L.ice(152, 168);
  L.goat(151, 158); L.goat(162, 169);
  L.ledge(158, 160, 8);
  L.fruit(159, 'apple', 7);
  L.decor('pine', 146); L.decor('snowman', 171);

  // Zone 7: cornice bridge, blizzard, last crevasses, the pass (174-229)
  L.pit(180, 183); L.crumbleRun(180, 183, 13, true);
  L.pit(192, 194);
  L.gust(186, 200, 7, 12, -1, 1600, 2400, 900);
  L.coins(174, 179, 2); L.coins(184, 200, 2); L.coin(193, 10);
  L.coins(204, 222, 2);
  L.hare(206, 215);
  L.cannon(222, -1, 3000, 300);
  L.mushroom(219);
  L.owl(204, 225, 8, 1.2, 70);
  L.decor('pine', 203); L.decor('rock-snow', 212); L.decor('flag-summit', 228);

  return L.finish('7-2', 'Glacier Pass', 226);
}

/**
 * 7-3 Avalanche Ridge — a long climb up the ridge: avalanche heaps roll
 * snowballs down every ramp, blizzards over crevasses, chairlifts, cornice
 * bridges and crossfire from snow cannons near the top.
 */
function buildLevel7_3() {
  const L = makeMountainLevel(250, 24, [
    [0, 20], [14, 20], [24, 17], [34, 17], [44, 14], [56, 14], [60, 15], [84, 15], [96, 12], [110, 12],
    [114, 13], [140, 13], [150, 10], [164, 10], [168, 11], [190, 11], [200, 9], [214, 9], [218, 10], [249, 10],
  ]);

  // Zone 0: foot of the ridge (0-23)
  L.coins(1, 23, 2);
  L.hare(2, 12);
  L.owl(2, 22, 15, 1.2, 62);
  L.decor('pine', 3); L.decor('sign-ski', 10); L.decor('pine-small', 18);

  // Zone 1: first ramp under an avalanche heap (24-43)
  L.chute(33, -1, 3600, 0, 150);
  L.coins(24, 32, 2);
  L.ledge(36, 38, 13);
  L.coin(40, 12); L.coin(42, 11);
  L.mushroom(30);

  // Zone 2: plateau crevasse + snow cannon (44-59)
  L.pit(48, 50); L.crumbleRun(48, 50, 14, false);
  L.coin(49, 11);
  L.coins(44, 47, 1); L.coins(51, 55, 2);
  L.cannon(55, -1, 3000, 400);
  L.goat(51, 54);

  // Zone 3: icy valley, blizzard over crevasses, avalanche ramp (60-110)
  L.ice(61, 67);
  L.pit(71, 73); L.pit(78, 80);
  L.gust(68, 84, 9, 14, -1, 1800, 2600, 0);
  L.coins(60, 84, 2); L.coin(72, 12); L.coin(79, 12);
  L.owl(62, 84, 11, 1.2, 70);
  L.chute(106, -1, 3200, 800, 160);
  L.coins(86, 104, 3);
  L.fruit(100, 'banana', 9);
  L.decor('pine-small', 61); L.decor('rock-snow', 108);

  // Zone 4: chairlift across the great crevasse (111-143)
  L.pit(118, 133);
  L.lift(118, 132, 13, 80);
  L.coins(111, 117, 2); L.coins(134, 140, 2);
  L.goat(134, 140);
  L.owl(118, 140, 8, 1.4, 72);
  L.decor('pine', 112);

  // Zone 5: ramp + cornice bridge on the high plateau under a heap (141-167)
  L.coins(142, 149, 2);
  L.pit(153, 156); L.crumbleRun(153, 156, 10, true);
  L.chute(163, -1, 3400, 1200, 150);
  L.coins(157, 162, 2);
  L.mushroom(151);

  // Zone 6: crossfire valley (168-199)
  L.cannon(169, 1, 3600, 0); L.cannon(189, -1, 3600, 1800);
  L.ledge(175, 177, 8); L.ledge(182, 184, 8);
  L.coins(171, 187, 2);
  L.hare(172, 186);
  L.owl(170, 196, 6, 1.1, 72);
  L.fruit(183, 'cherry', 7);
  L.chute(209, -1, 3000, 0, 165);
  L.coins(191, 199, 2);

  // Zone 7: the summit ridge (200-249)
  L.coins(200, 207, 2);
  L.ice(211, 217);
  L.pit(222, 224); L.pit(230, 232);
  L.gust(219, 236, 4, 9, -1, 1600, 2400, 600);
  L.coin(223, 6); L.coin(231, 6);
  L.coins(219, 244, 2);
  L.goat(234, 242);
  L.decor('pine-small', 201); L.decor('snowman', 238); L.decor('flag-summit', 248);

  return L.finish('7-3', 'Avalanche Ridge', 246);
}

/**
 * 7-4 Storm Eagle — a short run-up (ice, an avalanche heap, a cornice bridge)
 * to the summit, where the Storm Eagle sleeps on a crag. The door unlocks once
 * it is stomped 6 times and every coin is collected.
 */
function buildLevel7_4() {
  const L = makeMountainLevel(100, 20, [
    [0, 15], [10, 15], [14, 14], [30, 14], [34, 15], [99, 15],
  ]);

  // Zone 0: start (0-20)
  L.coins(1, 20, 2);
  L.hare(3, 9);
  L.ice(15, 24);
  L.owl(2, 20, 10, 1.2, 64);
  L.decor('pine', 2); L.decor('sign-ski', 12);

  // Zone 1: avalanche heap + cornice bridge (21-45)
  L.chute(29, -1, 3800, 500, 150);
  L.coins(21, 28, 2);
  L.pit(37, 39); L.crumbleRun(37, 39, 15, false);
  L.coin(38, 12);
  L.coins(40, 45, 2);
  L.mushroom(43);
  L.decor('pine-small', 33);

  // Zone 2: summit arena (46-97) with a rock wall at the far end and the eagle's crag
  for (let c = 98; c <= 99; c++) for (let r = 0; r < 15; r++) L.set(r, c, TILE.CAVE);
  L.ledge(55, 58, 12); L.ledge(80, 83, 12);
  L.column(91, 12); L.column(92, 12);
  L.fruit(57, 'apple', 11);
  [52, 61, 66, 71, 76, 87, 95].forEach((c) => L.coin(c, 13));
  L.coin(68, 10); L.coin(73, 10);
  L.entities.boss = {
    type: 'eagle', name: 'Storm Eagle', hint: 'Stomp it when its beak is stuck in the snow!',
    col: 91, row: 11, minCol: 48, maxCol: 94, triggerCol: 52, floorRow: 15, hoverRow: 9,
  };
  L.decor('flag-summit', 47); L.decor('rock-snow', 64);

  return L.finish('7-4', 'Storm Eagle', 96);
}
