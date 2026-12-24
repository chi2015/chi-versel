// ============================================================================
// level8.js — Stage 8: the Castle Tower. Every level is one tower, exactly one
// screen wide (30 columns), climbed from the bottom to the roof: the route only
// ever goes UP. Treasures (gems, golden goblets, crowns) are back.
//
// A tower is a stack of storeys. Each storey is a 6-row room template from
// TOWER_ROOMS below (line 0 = the floor above it, with the way up; lines 1-5 =
// the room; the floor under it is the line 0 of the room below). Templates are
// drawn with their exit on the LEFT (cols 1-6) and their entrance on the RIGHT
// (cols 22-28, always safe floor); every second storey is mirrored, so the
// climb zigzags and each storey has to be crossed to reach the next way up.
// On top: 8-1…8-3 end in a closed storey with the exit door (the tower goes on
// in the next level); only 8-4 climbs out onto the open roof (the Iron Knight's arena).
//
// Map characters are the Stage 3 ones (see parsePyramidMap in level3.js) with
// theme 'castle': m knight, k rat, v ghost, > < arrow slits, T spiked iron
// weights, * rotten planks, % fake brick wall, plus U goblet, Y pendulum blade
// (pivot), L chain lift (left cell of its bottom stop, in a 3-wide hole), w window.
// ============================================================================

const TOWER_W = 30;

/**
 * Room templates. Each gets a blank storey (line 0 brick, lines 1-5 air, brick
 * walls in cols 0 and 29) and draws into it with put(line, col, text).
 */
const TOWER_ROOMS = {
  // bottom storey: start on the right, ladder up on the left
  start: (m) => {
    m.ladder(3);
    m.put(2, 8, 'i'); m.put(2, 15, 'w'); m.put(2, 24, 'i');
    m.put(4, 9, 'o'); m.put(4, 12, 'o'); m.put(4, 15, 'o'); m.put(4, 18, 'o');
    m.put(5, 20, 'r'); m.put(5, 25, 'P');
  },
  // plain hall with a ladder hatch and a rat
  ladder: (m) => {
    m.ladder(3);
    m.put(2, 10, 'i'); m.put(2, 19, 'w'); m.put(2, 25, 'g');
    m.put(4, 8, 'o..o..o..o..o');
    m.put(5, 14, 'k'); m.put(5, 6, 'r');
  },
  // ledge stairs up to a 3-wide hole (jump up from under the hole onto the top step), spikes on the way
  steps: (m) => {
    m.put(0, 2, '...');
    m.put(2, 2, '--'); m.put(1, 2, 'o');
    m.put(4, 4, '----'); m.put(3, 6, 'oo');
    m.put(5, 12, '^^'); m.put(2, 12, 'oo');
    m.put(4, 18, 'o'); m.put(4, 22, 'o');
    m.put(2, 20, 'i'); m.put(2, 25, 'w');
  },
  // wooden beams zigzag up to a wooden floor (jump through it from below); a ghost
  beams: (m) => {
    m.put(0, 1, '-------');
    m.put(3, 7, '----'); m.put(2, 8, 'oo');
    m.put(4, 12, '----'); m.put(3, 13, 'oo');
    m.put(2, 21, 'v');
    m.put(5, 19, 'o'); m.put(5, 24, 'o');
    m.put(2, 18, 'i'); m.put(2, 24, 'g');
  },
  // chain lift up through a hole; spikes and a rat on the floor
  lift: (m) => {
    m.put(0, 2, '...'); m.put(5, 2, 'L');
    m.put(2, 3, 'o');
    m.put(5, 10, '^^'); m.put(3, 10, 'oo');
    m.put(4, 14, 'o...o...o'); m.put(5, 16, 'k');
    m.put(2, 7, 'i'); m.put(2, 20, 'w');
  },
  // arrow slit along the floor; a stone block to hide behind (a second slit fires over it)
  slits: (m) => {
    m.ladder(3);
    m.put(5, 0, '>'); m.put(3, 0, '>');
    m.put(4, 15, '##'); m.put(5, 15, '##'); m.put(3, 15, 'oo');
    m.put(5, 8, 'o..o'); m.put(5, 20, 'o...o');
    m.put(1, 6, 'w'); m.put(2, 22, 'i');
  },
  // three spiked iron weights drop from the ceiling
  crushers: (m) => {
    m.ladder(3);
    m.put(1, 8, 'TT'); m.put(1, 13, 'TT'); m.put(1, 18, 'TT');
    m.put(5, 9, 'o'); m.put(5, 14, 'o'); m.put(5, 19, 'o');
    m.put(3, 11, 'o'); m.put(3, 16, 'o'); m.put(4, 22, 'o');
    m.put(2, 6, 'i'); m.put(2, 24, 'g');
  },
  // two pendulum blades swing across the floor; ledge stairs to a hole
  pendulums: (m) => {
    m.put(0, 2, '...');
    m.put(2, 2, '--'); m.put(1, 2, 'o');
    m.put(4, 4, '---'); m.put(3, 6, 'o');
    m.put(1, 11, 'Y'); m.put(1, 18, 'Y');
    m.put(5, 9, 'o'); m.put(5, 14, 'o'); m.put(5, 21, 'o');
    m.put(2, 25, 'i');
  },
  // rotten planks over a spike floor; a gem hangs over the gap between them
  crumble: (m) => {
    m.ladder(3);
    m.put(4, 7, '*****'); m.put(4, 13, '*******');
    m.put(5, 7, '^^^^^^^^^^^^^^');
    m.put(2, 9, 'o'); m.put(2, 17, 'o'); m.put(2, 13, '$');
    m.put(5, 5, 'o'); m.put(5, 23, 'o');
    m.put(2, 24, 'i'); m.put(1, 13, 'w');
  },
  // a secret closet behind a fake brick wall (goblet + gem); a knight patrols below
  vault: (m) => {
    m.ladder(3);
    m.put(1, 10, '########');
    m.put(2, 10, '#......%'); m.put(3, 10, '#......%');
    m.put(4, 10, '########---');
    m.put(3, 12, '$o'); m.put(3, 15, 'U'); m.put(2, 14, 'o');
    m.put(5, 7, 'o'); m.put(5, 21, 'o'); m.put(3, 19, 'o');
    m.put(5, 8, 'm');
    m.put(2, 6, 'i'); m.put(2, 24, 'g');
  },
  // a wooden gallery with a knight guarding a gem; a rat underneath
  hall: (m) => {
    m.ladder(3);
    m.put(3, 8, '------------'); m.put(2, 12, 'm'); m.put(2, 18, '$');
    m.put(2, 9, 'o'); m.put(2, 15, 'o');
    m.put(5, 10, 'k'); m.put(5, 7, 'o...o...o...o');
    m.put(1, 24, 'i');
  },
  // short wooden ledges (1-tile gaps) over a long spike floor, a ghost overhead
  zigzag: (m) => {
    m.put(0, 1, '------');
    m.put(4, 17, '---'); m.put(3, 18, 'o');
    m.put(4, 13, '---'); m.put(3, 14, 'o');
    m.put(4, 9, '---'); m.put(3, 10, 'o');
    m.put(3, 5, '---'); m.put(2, 6, 'o');
    m.put(5, 6, '^^^^^^^^^^^');
    m.put(2, 20, 'v');
    m.put(5, 21, 'o'); m.put(2, 25, 'i');
  },
  // chain lift past spikes and a pendulum blade
  lift2: (m) => {
    m.put(0, 2, '...'); m.put(5, 2, 'L');
    m.put(2, 3, 'o');
    m.put(5, 9, '^^'); m.put(2, 9, 'o');
    m.put(1, 17, 'Y');
    m.put(5, 6, 'o'); m.put(5, 14, 'o'); m.put(5, 21, 'o'); m.put(3, 17, 'o');
    m.put(2, 25, 'w');
  },
  // crossfire: one slit sweeps the floor, the other fires over the ledges at head height
  crossfire: (m) => {
    m.ladder(3);
    m.put(5, 0, '>'); m.put(2, 29, '<');
    m.put(3, 9, '----'); m.put(3, 17, '----');
    m.put(2, 10, 'oo'); m.put(2, 18, 'oo');
    m.put(5, 7, 'o'); m.put(5, 14, 'o'); m.put(5, 22, 'o');
    m.put(1, 14, 'i');
  },
};

/** Blank storey: line 0 brick, lines 1-5 air, walls in cols 0 and 29. */
function blankStorey() {
  const lines = [];
  for (let l = 0; l < 6; l++) {
    const row = new Array(TOWER_W).fill(l === 0 ? '#' : '.');
    row[0] = '#'; row[TOWER_W - 1] = '#';
    lines.push(row);
  }
  const m = {
    lines,
    put(line, col, text) {
      for (let i = 0; i < text.length; i++) {
        if (col + i < 0 || col + i >= TOWER_W) throw new Error(`put out of range: line ${line} col ${col + i}`);
        lines[line][col + i] = text[i];
      }
    },
    /** ladder from the hatch in line 0 down to the floor (it also pokes 1 cell into the storey above) */
    ladder(col) { for (let l = 0; l < 6; l++) lines[l][col] = 'H'; },
  };
  return m;
}

/** Mirror a storey (or roof) left-right: arrow slits turn round, lifts keep 'L' on their left cell. */
function mirrorTowerLines(lines) {
  const out = lines.map((row) => row.slice().reverse().map((k) => (k === '>' ? '<' : k === '<' ? '>' : k)));
  out.forEach((row) => {
    for (let c = 0; c < TOWER_W; c++) {
      if (row[c] !== 'L') continue;
      row[c] = '.'; row[c - 2] = 'L';
    }
  });
  return out;
}

/** The top storey of 8-1…8-3: a closed hall (the tower continues in the next
 *  level), the exit door on the side away from the hatch. */
const TOWER_TOP = [
  '##############################',
  '#............................#',
  '#.....i.........w.........g..#',
  '#............................#',
  '#.......o..o..o..o..f........#',
  '#.......................D....#',
];

/**
 * Build a tower. spec: { number, title, rooms: [name | { name, put: [[line, col, text]...] }],
 * top: open-roof lines (exit-left orientation; default: the closed TOWER_TOP storey), boss,
 * roofDecor: [[line, col, type]] }.
 */
function buildCastleTower(spec) {
  const top = (spec.top || TOWER_TOP).map((s) => s.split(''));
  top.forEach((row, i) => { if (row.length !== TOWER_W) throw new Error(`${spec.number} roof line ${i} has ${row.length} cols`); });
  const n = spec.rooms.length;
  const rows = top.length + 6 * n + 1;
  const map = [];
  for (let r = 0; r < rows; r++) map.push(new Array(TOWER_W).fill('#'));
  const decor = [];

  // storeys, bottom (room 0) to top; odd storeys are mirrored so the exits alternate sides
  for (let i = 0; i < n; i++) {
    const entry = typeof spec.rooms[i] === 'string' ? { name: spec.rooms[i] } : spec.rooms[i];
    const draw = TOWER_ROOMS[entry.name];
    if (!draw) throw new Error(`unknown tower room ${entry.name}`);
    const m = blankStorey();
    draw(m);
    (entry.put || []).forEach(([l, c, t]) => m.put(l, c, t));
    const lines = i % 2 ? mirrorTowerLines(m.lines) : m.lines;
    const r0 = rows - 1 - 6 * (i + 1);
    for (let l = 0; l < 6; l++) map[r0 + l] = lines[l];
  }

  // the roof / arena: its hatch is on the side the top storey exits
  const topMirrored = (n - 1) % 2 === 1;
  const roofLines = topMirrored ? mirrorTowerLines(top) : top;
  for (let l = 0; l < roofLines.length; l++) map[l] = roofLines[l];
  (spec.roofDecor || []).forEach(([l, c, type]) => decor.push({ type, col: topMirrored ? TOWER_W - 1 - c : c, row: l }));

  // ladders poke one cell above their hatch so the frog can climb out onto the floor
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 0; c < TOWER_W; c++) {
      // the top cell of a ladder column is its hatch in a floor line
      if (map[r][c] !== 'H' || map[r - 1][c] === 'H' || map[r + 1][c] !== 'H') continue;
      if (map[r - 1][c] !== '.') throw new Error(`${spec.number}: ladder top at row ${r - 1} col ${c} blocked by '${map[r - 1][c]}'`);
      map[r - 1][c] = 'H';
    }
  }

  const level = parsePyramidMap(map.map((row) => row.join('')), {
    number: spec.number, title: spec.title, theme: 'castle', boss: spec.boss,
  });
  decor.forEach((d) => level.entities.decor.push(d));
  // first row of the tower body (the roof floor), with the night sky above it;
  // 0 = no open roof (a closed top storey), so no sky is drawn
  level.roofRow = spec.top ? top.length : 0;
  level.towerMap = map.map((row) => row.join(''));   // the final character map (handy when debugging a tower)
  return level;
}

/** 8-1 Castle Tower — 10 storeys: ladders, ledge stairs, beams, a chain lift, spiked weights, a secret closet. */
function buildLevel8_1() {
  return buildCastleTower({
    number: '8-1', title: 'Castle Tower',
    rooms: ['start', 'steps', 'beams', 'ladder', 'lift', 'crushers', 'beams', 'vault', 'pendulums', 'steps'],
  });
}

/** 8-2 Hall of Arrows — 14 storeys: arrow slits, crossfire, rotten planks over spikes, knights. */
function buildLevel8_2() {
  return buildCastleTower({
    number: '8-2', title: 'Hall of Arrows',
    rooms: ['start', 'slits', 'steps', 'crushers', 'lift', 'beams', 'crossfire', 'pendulums',
      'hall', 'crumble', 'ladder', 'lift2', 'zigzag', 'vault'],
  });
}

/** 8-3 King's Spire — 18 storeys, everything at once and closer together. */
function buildLevel8_3() {
  return buildCastleTower({
    number: '8-3', title: "King's Spire",
    rooms: ['start', 'crossfire', 'crushers', 'pendulums', 'crumble', 'lift2', 'zigzag', 'hall', 'slits',
      'steps', { name: 'vault', put: [[2, 12, 'Q']] }, 'lift', 'pendulums', 'crumble', 'crossfire', 'crushers', 'zigzag', 'beams'],
  });
}

/**
 * 8-4 Iron Knight — a five-storey climb onto the roof, where the Iron Knight
 * guards the battlements. It walks at you with its spiked helmet (stomping
 * it then hurts), throws axes, leaps and slams the roof (jump the shockwaves)
 * and charges with its lance: dodge onto a ledge and it crashes into the
 * parapet, dazed. Stomp it 6 times while it is dazed; then collect every coin.
 */
function buildLevel8_4() {
  return buildCastleTower({
    number: '8-4', title: 'Iron Knight',
    rooms: ['start', { name: 'slits', put: [[2, 16, '$']] }, 'pendulums', 'lift', 'ladder'],
    top: [
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '##..........................##',
      '##........o.o....oQo........##',
      '##.......---......---.......##',
      '##.......................Z..##',
      '##...o.o.o..........o.o.o...##',
      '##..-------........-------..##',
      '##......o.....o.....o.....D.##',
    ],
    roofDecor: [[6, 1, 'flag'], [6, 28, 'flag']],
    boss: {
      type: 'knight', name: 'Iron Knight', hint: 'Make it charge into the wall, then stomp it while it is dazed!',
      minCol: 2, maxCol: 27, triggerCol: 0, triggerRow: 14, floorRow: 14,
    },
  });
}
