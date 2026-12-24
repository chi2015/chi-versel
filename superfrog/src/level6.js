// ============================================================================
// level6.js — Stage 6: the Ice Cave. Same room-maze generator as Stage 3
// (buildPyramidMaze / parsePyramidMap in level3.js) with theme 'ice':
//   - '=' floors are slippery ice: the frog keeps sliding (ICE in constants.js)
//   - 'slide' rooms have a whole ice floor, 'mover' rooms a sliding ice
//     platform crossing the room with coins above its path
//   - snow golems (m), penguins (k), ice bats (v), icicle darts, ice crushers,
//     cracking ice blocks; levers/gates and fake walls work as in Stage 3
// 6-4 is a hand-built climb into the Frost Yeti's chamber.
// ============================================================================

/** 6-1 Frozen Grotto — 6x4 rooms. Ice floors, a few sliders, penguins. */
function buildLevel6_1() {
  return buildPyramidMaze({
    number: '6-1', title: 'Frozen Grotto', theme: 'ice', seed: 6107, rw: 6, rh: 4,
    gates: 1, fakes: 0, ledgeShafts: 0.3, perRoom: [1, 0.2], fruitChance: 0.2,
    crowns: 1, gems: 3,
    atLeast: { slide: 4, mover: 2, scarab: 2 },
    features: { slide: 3, mover: 2, spikes: 1, scarab: 2, bat: 1, dart: 1 },
  });
}

/** 6-2 Glacier Halls — 7x4 rooms with a few loops. More sliders, snow golems,
 *  icicle crushers, cracking ice; fake walls hide side rooms only. */
function buildLevel6_2() {
  const level = buildPyramidMaze({
    number: '6-2', title: 'Glacier Halls', theme: 'ice', seed: 6215, rw: 7, rh: 4,
    gates: 1, fakes: 2, fakesOffRoute: true, loops: 3, ledgeShafts: 0.4, perRoom: [1, 0.7], fruitChance: 0.15,
    crowns: 1, gems: 4,
    atLeast: { slide: 6, mover: 4, crusher: 3, mummy: 2 },
    features: { slide: 3, mover: 2, spikes: 2, mummy: 2, scarab: 2, bat: 1, dart: 2, crusher: 2, crumble: 2 },
  });
  // no snow golem waiting by the gold lever two storeys above the start (too
  // early in the level for one): the other three stay
  level.entities.crawlers = level.entities.crawlers.filter((k) => !(k.kind === 'golem' && k.row === 13 && k.minCol <= 3 && k.maxCol >= 3));
  return level;
}

/** 6-3 Crystal Labyrinth — 7x5 rooms with loops. Two gates, lots of ice,
 *  everything denser; fake walls hide side rooms only. */
function buildLevel6_3() {
  return buildPyramidMaze({
    number: '6-3', title: 'Crystal Labyrinth', theme: 'ice', seed: 6333, rw: 7, rh: 5,
    gates: 2, fakes: 2, fakesOffRoute: true, loops: 4, ledgeShafts: 0.45, perRoom: [1, 0.8], fruitChance: 0.15,
    crowns: 2, gems: 5,
    atLeast: { slide: 8, mover: 5, crusher: 3, dart: 3, crumble: 2 },
    features: { slide: 3, mover: 2, spikes: 2, mummy: 1, scarab: 2, bat: 2, dart: 3, crusher: 2, crumble: 2 },
  });
}

/**
 * 6-4 Frost Yeti — a three-room icy climb (spikes on an ice floor, a sliding
 * platform up to the ceiling hole, a penguin and an ice bat) into a tall chamber. The Yeti
 * throws snowballs, breathes frost along the floor (stand on a low ledge!) and
 * leaps; when it lands its feet freeze for a moment and icicles drop from the
 * ceiling. Stomp it 7 times while it is stuck; then collect every coin.
 */
function buildLevel6_4() {
  const rows = 30, cols = 40;
  const m = [];
  for (let r = 0; r < rows; r++) m.push(new Array(cols).fill('#'));
  const fill = (r0, r1, c0, c1, k) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) m[r][c] = k; };
  const put = (r, c, k) => { m[r][c] = k; };

  // climb: bottom room (start), middle room, top room
  fill(22, 27, 1, 12, '.'); fill(14, 20, 1, 12, '.'); fill(9, 12, 1, 12, '.');
  fill(20, 27, 10, 10, 'H');                     // ladder bottom -> middle
  put(13, 2, '.'); put(13, 3, '.');              // hole middle -> top
  put(15, 2, '-'); put(15, 3, '-');              // ledge under the hole, reached from the slider
  // bottom room (start): ice floor, spikes before the ladder
  fill(28, 28, 1, 9, '=');
  put(27, 2, 'P');
  put(27, 8, '^');
  put(25, 4, 'o'); put(25, 5, 'o'); put(25, 6, 'o'); put(27, 12, 'o'); put(24, 8, 'o');
  put(24, 3, 'i'); put(24, 11, 'g'); put(27, 11, 'r');
  // middle room: ice floor, a golem, coins above the slider's path (slider added below)
  fill(21, 21, 1, 9, '=');
  put(20, 6, 'm');
  put(16, 5, 'o'); put(16, 7, 'o'); put(16, 9, 'o'); put(14, 2, 'o'); put(20, 12, 'o');
  put(16, 11, 'i'); put(19, 1, 'r');
  // top room: ice floor, a penguin and an ice bat
  fill(13, 13, 4, 12, '=');
  put(12, 5, 'o'); put(12, 7, 'o'); put(12, 9, 'o'); put(12, 11, 'o'); put(10, 7, 'v'); put(10, 1, 'i'); put(12, 8, 'k');
  put(10, 11, '$');

  // the Yeti's chamber (floor row 28; middle of the floor is ice)
  fill(9, 27, 14, 38, '.');
  fill(10, 12, 13, 13, '.');                     // entrance from the top room onto the high ledge
  fill(28, 28, 20, 32, '=');
  const ledge = (r, c0, c1) => fill(r, r, c0, c1, '-');
  ledge(13, 14, 18);                             // entrance ledge
  ledge(25, 15, 19); ledge(25, 33, 37);          // low side ledges: above the frost breath
  ledge(22, 21, 31);                             // middle shelf
  ledge(19, 15, 19); ledge(19, 33, 37);          // high side ledges
  ledge(16, 21, 31);                             // top shelf
  put(26, 30, 'Z');
  // coins: on every ledge and along the floor
  [[12, 15], [12, 17], [24, 16], [24, 18], [24, 34], [24, 36], [21, 23], [21, 26], [21, 29],
    [18, 16], [18, 36], [15, 23], [15, 29], [27, 21], [27, 25], [27, 29], [27, 33]]
    .forEach(([r, c]) => put(r, c, 'o'));
  put(18, 37, 'f'); put(27, 16, 'u');
  put(15, 26, 'Q'); put(21, 31, '$'); put(24, 35, '$');
  put(27, 37, 'D');
  put(11, 22, 'i'); put(11, 30, 'i'); put(11, 36, 'i'); put(18, 26, 'g'); put(27, 15, 'r'); put(27, 35, 'r');

  return parsePyramidMap(m, {
    number: '6-4', title: 'Frost Yeti', theme: 'ice',
    movers: [{ minCol: 3, maxCol: 8, row: 18, speed: 55 }],
    boss: {
      type: 'yeti', name: 'Frost Yeti', hint: 'Stomp it while its feet are frozen!',
      minCol: 15, maxCol: 37, triggerCol: 15, ceilingRow: 9,
    },
  });
}
