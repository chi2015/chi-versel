// ============================================================================
// level9.js — Stage 9: inside a spaceship. No treasures on this stage (coins,
// fruit and mushrooms only).
//
// A ship is a row of SECTIONS, each 28 columns wide and three decks high, with
// bulkheads between them. A 'deck' section is crossed in an S: along one deck,
// up (or down) to the next, back the other way, and once more; the next section
// then starts on the deck this one ended on, so sections alternate up / down.
// A 'hall' section (hangar, reactor) is one open room three decks high.
//
// There are no ladders here: gravity tubes lift the frog to the deck above and
// an open hatch beside each tube drops back down, so every place can be reached
// again and the stage needs only left / right / jump (touch screens included).
//
// Map characters are the Stage 3 ones (see parsePyramidMap in level3.js) with
// theme 'space': m patrol robot, k cleaner bot, v drone, > < plasma turrets,
// T hydraulic press, ^ electric coils, * failing floor panels, a-c terminals
// and A-C force fields, plus:
//   |      laser barrier: emitter cell under a ceiling, beam down to the floor
//   { }    conveyor belt floor moving left / right (solid)
// Gravity fields come as rectangles (entities.gravs), hover platforms as
// entities.logs with key 'hover-2'.
// ============================================================================

const SPACE_W = 28;                 // columns per section (col 0 = its left bulkhead)
const SPACE_ROWS = 20;              // hull + 3 decks of 6 rows (5 air + floor) + hull
const DECK_COL = 7, DECK_LEN = 15;  // a deck room fills cols 7-21; the ends hold tubes, hatches and doorways

/**
 * Deck rooms, 15 columns wide: put(line, x, text) with line 1-5 = air (5 = where
 * the frog stands), line 6 = the floor. Drawn for travel left -> right; mirrored
 * on decks crossed the other way.
 */
const DECK_ROOMS = {
  // cargo crates to climb over, a cleaner bot between them
  cargo: (d) => {
    d.put(5, 3, '##'); d.put(4, 9, '##'); d.put(5, 9, '##');
    d.put(4, 3, 'oo'); d.put(3, 9, 'oo'); d.put(5, 0, 'o'); d.put(5, 13, 'o');
    d.put(5, 7, 'k'); d.put(2, 6, 'g'); d.put(2, 1, 'i');
  },
  // two laser barriers that switch on and off
  lasers: (d) => {
    d.put(1, 3, '|'); d.put(1, 10, '|');
    d.put(5, 1, 'o'); d.put(5, 5, 'o'); d.put(4, 7, 'o'); d.put(5, 9, 'o'); d.put(5, 12, 'o');
    d.put(2, 6, 'g');
  },
  // three barriers, with a robot walking through them
  lasers3: (d) => {
    d.put(1, 2, '|'); d.put(1, 7, '|'); d.put(1, 12, '|');
    d.put(5, 0, 'o'); d.put(5, 4, 'o..o.o..o'); d.put(5, 5, 'm');
    d.put(2, 4, 'g'); d.put(2, 10, 'i');
  },
  // a patrol robot below a catwalk, a drone above
  patrol: (d) => {
    d.put(3, 4, '-------'); d.put(2, 5, 'o..o.');
    d.put(5, 1, 'o'); d.put(5, 7, 'm'); d.put(5, 13, 'o'); d.put(2, 12, 'v');
    d.put(2, 1, 'i');
  },
  // hydraulic presses slam down from the ceiling
  press: (d) => {
    d.put(1, 1, 'TT'); d.put(1, 6, 'TT'); d.put(1, 11, 'TT');
    d.put(5, 2, 'o'); d.put(5, 7, 'o'); d.put(5, 12, 'o'); d.put(3, 4, 'o'); d.put(3, 9, 'o');
  },
  // conveyor running with you, over electric coils
  belt: (d) => {
    d.put(6, 0, '}}}}}}}}}}}}}}}');
    d.put(5, 5, '^'); d.put(5, 11, '^'); d.put(3, 5, 'o'); d.put(3, 11, 'o');
    d.put(5, 2, 'o'); d.put(4, 8, 'o'); d.put(2, 8, 'i');
  },
  // conveyor running against you
  beltback: (d) => {
    d.put(6, 0, '{{{{{{{{{{{{{{{');
    d.put(5, 4, '^'); d.put(5, 10, '^'); d.put(3, 4, 'o'); d.put(3, 10, 'o');
    d.put(5, 1, 'o'); d.put(5, 7, 'o'); d.put(5, 13, 'o'); d.put(2, 7, 'g');
  },
  // failing floor panels: keep moving or drop to the deck below (never on the bottom deck)
  panels: (d) => {
    d.put(6, 2, '*****'); d.put(6, 9, '****');
    d.put(4, 2, 'o.o.o'); d.put(4, 10, 'o.o'); d.put(2, 7, 'i');
  },
  // short catwalks over a long run of electric coils
  coils: (d) => {
    d.put(5, 2, '^^^^^^^^^^^');
    d.put(4, 2, '---'); d.put(4, 6, '---'); d.put(4, 10, '---');
    d.put(3, 3, 'o'); d.put(3, 7, 'o'); d.put(3, 11, 'o'); d.put(5, 0, 'o'); d.put(5, 14, 'o');
    d.put(1, 5, 'i');
  },
  // the floor is live, but the gravity is off: float across
  zerog: (d) => {
    d.grav(2, 12, 3, 5);
    d.put(5, 4, '^^^^^^^');
    d.put(2, 3, 'o.o...o.o'); d.put(5, 0, 'o');
  },
  // the same with a laser barrier half-way
  zerolaser: (d) => {
    d.grav(2, 12, 3, 5);
    d.put(5, 4, '^^^^^^^'); d.put(1, 7, '|');
    d.put(2, 3, 'o.o...o.o'); d.put(5, 14, 'o');
  },
  // a force field blocks the deck: its terminal is somewhere before it
  field: (d, id) => {
    for (let l = 1; l <= 5; l++) d.put(l, 8, id.toUpperCase());
    d.put(5, 3, 'k'); d.put(5, 1, 'o'); d.put(5, 5, 'o'); d.put(5, 10, 'o'); d.put(5, 13, 'o');
    d.put(2, 4, 'g'); d.put(2, 12, 'i');
  },
};

/** Halls: put(row, col, text) on the whole section (rows 1-17 air, row 18 floor). Drawn bottom-left -> top-right. */
const SPACE_HALLS = {
  // hover platforms over live coils, a tube up to the crane catwalk, another one to the top
  hangar: (h) => {
    h.put(17, 7, '^^^^^^^^^^^^'); h.mover(5, 19, 16, 62);
    h.put(13, 8, 'o'); h.put(13, 12, 'o'); h.put(13, 16, 'o');
    h.put(17, 3, 'o'); h.put(17, 23, 'o'); h.put(15, 24, 'o');
    h.put(12, 4, '-------------------'); h.grav(24, 25, 11, 17);
    h.put(11, 14, 'm'); h.put(11, 10, 'o..o..o..o');
    h.put(6, 7, '---------------------'); h.grav(4, 5, 5, 11);
    h.put(5, 10, 'o..o..o..o..o'); h.put(3, 16, 'v');
    h.put(9, 4, 'o'); h.put(9, 22, 'i'); h.put(15, 22, 'i');
    h.decor('shuttle', 13, 11);
  },
  // around the reactor core: catwalks up the left side, a long tube up the right side
  reactor: (h) => {
    for (let r = 5; r <= 13; r++) h.put(r, 12, '#####');
    h.put(15, 2, '----'); h.put(12, 7, '----'); h.put(9, 2, '----'); h.put(6, 7, '----');
    h.put(14, 3, 'o'); h.put(11, 8, 'o'); h.put(8, 3, 'o'); h.put(5, 8, 'o');
    h.put(4, 13, 'o.o');
    h.put(14, 14, '|'); h.put(17, 9, 'k'); h.put(17, 11, 'o'); h.put(17, 18, 'o');
    h.grav(24, 25, 5, 17);
    h.put(14, 19, '----'); h.put(10, 18, '----'); h.put(13, 20, 'o'); h.put(9, 19, 'o');
    h.put(12, 25, 'o'); h.put(8, 25, 'o');
    h.put(6, 18, '------'); h.put(6, 26, '--'); h.put(5, 19, 'o..o');
    h.put(8, 21, 'v'); h.put(2, 6, 'i'); h.put(2, 21, 'i');
    h.decor('reactor', 14, 13);
  },
};

const mirrorSpaceChar = (k) => ({ '>': '<', '<': '>', '{': '}', '}': '{' }[k] || k);

/**
 * Build a ship. spec: { number, title, sections, arena, boss, theme } (theme: 'space', or 'lab' for 10-4).
 *   section: { dir: 'up' | 'down', decks: [room x3 in travel order], ... } or { dir, hall: name }
 *     deck room: 'name' or 'field:a'
 *     turrets: [[deck (travel order 0-2), 'L' | 'R']] — in a bulkhead, firing along that deck's floor
 *     put: [[row, col, text]] — extra cells, section coordinates
 *   arena: { width, lines: [[row, col, text]] } — boss chamber after the last section
 */
function buildSpaceship(spec) {
  const n = spec.sections.length;
  const arenaW = spec.arena ? spec.arena.width : 0;
  const cols = n * SPACE_W + arenaW + 1;
  const map = [];
  for (let r = 0; r < SPACE_ROWS; r++) map.push(new Array(cols).fill('#'));
  const gravs = [], movers = [], decor = [], turrets = [];
  const put = (r, c, text) => {
    for (let i = 0; i < text.length; i++) {
      if (r < 0 || r >= SPACE_ROWS || c + i < 0 || c + i >= cols) throw new Error(`${spec.number}: put out of range r${r} c${c + i}`);
      map[r][c + i] = text[i];
    }
  };
  const fill = (r0, r1, c0, c1, k) => { for (let r = r0; r <= r1; r++) put(r, c0, k.repeat(c1 - c0 + 1)); };
  const addIfFree = (r, c, k) => { if (map[r][c] === '.') map[r][c] = k; };
  const doorway = (deck, c) => fill(deck * 6 + 3, deck * 6 + 5, c, c, '.');

  let deckNow = 2;   // the frog starts on the bottom deck
  spec.sections.forEach((s, si) => {
    const x0 = si * SPACE_W, up = s.dir === 'up';
    if ((up ? 2 : 0) !== deckNow) throw new Error(`${spec.number} section ${si}: starts on the wrong deck`);

    if (s.hall) {
      fill(1, 17, x0 + 1, x0 + SPACE_W - 1, '.');
      // a 'down' hall is the mirror image, crossed from its top-left to its bottom-right
      const cx = (c, w) => x0 + (up ? c : SPACE_W - c - (w - 1));
      SPACE_HALLS[s.hall]({
        put: (r, c, t) => put(r, cx(c, t.length), up ? t : [...t].reverse().map(mirrorSpaceChar).join('')),
        grav: (c0, c1, r0, r1) => gravs.push({ c0: cx(c0, c1 - c0 + 1), c1: cx(c0, c1 - c0 + 1) + c1 - c0, r0, r1 }),
        mover: (c0, c1, row, speed) => movers.push({ minCol: up ? x0 + c0 : cx(c1, 2), maxCol: up ? x0 + c1 : cx(c0, 2), row, speed, width: 2, key: 'hover-2' }),
        decor: (type, c, row) => decor.push({ type, col: cx(c, 1), row }),
      });
    } else {
      for (let d = 0; d < 3; d++) fill(d * 6 + 1, d * 6 + 5, x0 + 1, x0 + SPACE_W - 1, '.');
      s.decks.forEach((entry, i) => {
        const [name, arg] = entry.split(':');
        const top = (up ? 2 - i : i) * 6, back = i === 1;
        const cx = (x, w) => x0 + DECK_COL + (back ? DECK_LEN - x - w : x);
        if (!DECK_ROOMS[name]) throw new Error(`unknown deck room ${name}`);
        DECK_ROOMS[name]({
          put: (l, x, t) => put(top + l, cx(x, t.length), back ? [...t].reverse().map(mirrorSpaceChar).join('') : t),
          grav: (xa, xb, la, lb) => gravs.push({ c0: cx(xa, xb - xa + 1), c1: cx(xa, xb - xa + 1) + xb - xa, r0: top + la, r1: top + lb }),
        }, arg);
      });
      // links: deck 0 -> 1 at the right end, 1 -> 2 at the left end. Going up the tube is the nearer
      // one of the pair, going down the hatch is.
      [0, 1].forEach((i) => {
        const upper = up ? 1 - i : i, F = (upper + 1) * 6;
        const c2 = (c) => x0 + (i === 0 ? c : SPACE_W - c - 1);   // left cell of a 2-wide opening
        const tube = c2(up ? 22 : 25), hatch = c2(up ? 25 : 22);
        put(F, tube, '..'); put(F, hatch, '..');
        gravs.push({ c0: tube, c1: tube + 1, r0: F - 1, r1: F + 5 });
        addIfFree(F + 2, tube, 'o');
        addIfFree(F - 3, x0 + (i === 0 ? 24 : 4), 'i');
      });
      // doorway ends: a wall light, a coin
      const inRow = (up ? 2 : 0) * 6 + 5, outRow = (up ? 0 : 2) * 6 + 5;
      addIfFree(inRow, x0 + 5, 'o'); addIfFree(outRow, x0 + 23, 'o'); addIfFree(outRow - 3, x0 + 25, 'g');
    }
    if (si > 0) doorway(deckNow, x0);
    (s.put || []).forEach(([r, c, t]) => put(r, x0 + c, t));
    (s.turrets || []).forEach(([i, side]) => turrets.push({ r: (up ? 2 - i : i) * 6 + 5, c: side === 'L' ? x0 : x0 + SPACE_W, k: side === 'L' ? '>' : '<' }));
    deckNow = up ? 0 : 2;
  });

  put(17, 2, 'P');
  if (spec.arena) {
    const x0 = n * SPACE_W;
    fill(1, 17, x0 + 1, x0 + arenaW - 1, '.');
    doorway(deckNow, x0);
    spec.arena.lines.forEach(([r, c, t]) => put(r, x0 + c, t));
  } else put(deckNow * 6 + 5, n * SPACE_W - 2, 'D');
  turrets.forEach((t) => {
    if (map[t.r][t.c] !== '#') throw new Error(`${spec.number}: turret at r${t.r} c${t.c} is not in a wall`);
    map[t.r][t.c] = t.k;
  });

  const x0 = n * SPACE_W;
  const boss = spec.boss && Object.assign({}, spec.boss, { minCol: x0 + spec.boss.minCol, maxCol: x0 + spec.boss.maxCol, triggerCol: x0 + spec.boss.triggerCol });
  const level = parsePyramidMap(map.map((row) => row.join('')), { number: spec.number, title: spec.title, theme: spec.theme || 'space', movers, gravs, boss });
  decor.forEach((d) => level.entities.decor.push(d));
  level.shipMap = map.map((row) => row.join(''));   // the final character map (handy when debugging)
  return level;
}

/** 9-1 Docking Bay — 4 sections: crates, first lasers, gravity tubes, a hangar, conveyor, presses, zero-G. */
function buildLevel9_1() {
  return buildSpaceship({
    number: '9-1', title: 'Docking Bay',
    sections: [
      { dir: 'up', decks: ['cargo', 'lasers', 'patrol'], put: [[11, 25, 'f']] },
      { dir: 'down', hall: 'hangar' },
      { dir: 'up', decks: ['belt', 'press', 'coils'], put: [[5, 2, 'u']] },
      { dir: 'down', decks: ['panels', 'zerog', 'cargo'], put: [[17, 2, 'f']] },
    ],
  });
}

/** 9-2 Engine Deck — 5 sections: plasma turrets, belts against you, the reactor, a first force field. */
function buildLevel9_2() {
  return buildSpaceship({
    number: '9-2', title: 'Engine Deck',
    sections: [
      { dir: 'up', decks: ['lasers', 'patrol', 'press'], turrets: [[1, 'L']] },
      { dir: 'down', hall: 'reactor', put: [[4, 14, 'a'], [3, 8, 'f']] },
      { dir: 'up', decks: ['zerog', 'beltback', 'panels'], put: [[11, 2, 'u']] },
      { dir: 'down', decks: ['cargo', 'coils', 'field:a'], turrets: [[1, 'L']] },
      { dir: 'up', decks: ['lasers3', 'press', 'belt'], put: [[11, 25, 'f']] },
    ],
  });
}

/** 9-3 Zero-G Core — 7 sections, two force fields, everything at once. */
function buildLevel9_3() {
  return buildSpaceship({
    number: '9-3', title: 'Zero-G Core',
    sections: [
      { dir: 'up', decks: ['beltback', 'zerolaser', 'lasers3'], turrets: [[1, 'L']] },
      { dir: 'down', decks: ['panels', 'press', 'coils'], put: [[11, 25, 'u']] },
      { dir: 'up', hall: 'reactor', put: [[4, 14, 'a']] },
      { dir: 'down', decks: ['patrol', 'beltback', 'field:a'], turrets: [[1, 'R']] },
      { dir: 'up', hall: 'hangar', put: [[11, 8, 'b'], [5, 26, 'f']] },
      { dir: 'down', decks: ['zerolaser', 'panels', 'lasers3'], put: [[11, 25, 'u']] },
      { dir: 'up', decks: ['coils', 'field:b', 'press'], turrets: [[0, 'R']] },
    ],
  });
}

/**
 * 9-4 Core Sentinel — two sections, then the AI chamber. The Core Sentinel hovers
 * behind an electric shield. When it lands at one end and fires its floor laser,
 * get onto a catwalk; afterwards it overheats and can be stomped (6 times).
 */
function buildLevel9_4() {
  return buildSpaceship({
    number: '9-4', title: 'Core Sentinel',
    sections: [
      { dir: 'up', decks: ['lasers', 'press', 'zerolaser'], put: [[11, 25, 'f']] },
      { dir: 'down', decks: ['beltback', 'lasers3', 'cargo'], turrets: [[1, 'L']], put: [[11, 25, 'u']] },
    ],
    arena: {
      width: 34,
      lines: [
        [15, 6, '------'], [15, 23, '------'], [12, 13, '---------'],
        [14, 7, 'o..o'], [14, 24, 'o..o'], [11, 14, 'o..o..o'],
        [17, 5, 'o'], [17, 13, 'o'], [17, 21, 'o'], [17, 29, 'o'],
        [8, 17, 'Z'], [17, 32, 'D'], [11, 18, 'f'],
        [8, 5, 'g'], [8, 29, 'g'], [5, 10, 'i'], [5, 24, 'i'],
      ],
    },
    boss: {
      type: 'sentinel', name: 'Core Sentinel', hint: 'Dodge its floor laser, then stomp it while it overheats!',
      minCol: 2, maxCol: 32, triggerCol: 4, floorRow: 18, hoverRow: 9,
    },
  });
}
