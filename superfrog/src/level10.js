// ============================================================================
// level10.js — Stage 10: out into space and down to the Moon. Level DATA only,
// same output shape as the other stages (parsePyramidMap in level3.js).
//
//   10-1 Space Walk         open space: asteroids and station modules over the
//                           void, low gravity, drifting / bobbing asteroids, a
//                           tractor beam, lasers, a turret, failing solar panels.
//                           No treasures.
//   10-2 Lunar Surface      craters, chasms, meteor showers, a moon base with
//                           lasers, a crumbling bridge and mesas; low gravity.
//                           No treasures.
//   10-3 Moon Cave          a NEW random maze every time it starts. The cave is
//                           a stack of layers (two storeys of rooms each) and is
//                           only ever crossed downwards: each layer's floor hatch
//                           opens once all of that layer's coins are collected,
//                           and you drop into the next one. Moon crystals and a
//                           star core wait in dead ends.
//   10-4 Secret Laboratory  lab decks (the Stage 9 ship builder with theme
//                           'lab'), then Professor Krank and his Doomsday Ray.
//
// Falling off the bottom in 10-1 / 10-2 costs a heart and puts the frog back on
// the last solid ground (level.voidRespawn). level.gravMul scales the frog's
// gravity (MOON in constants.js). Map characters: see parsePyramidMap.
// ============================================================================

/** Blank character map with put / fill helpers (row, col; text runs left -> right). */
function moonCanvas(rows, cols, fillCh) {
  const map = [];
  for (let r = 0; r < rows; r++) map.push(new Array(cols).fill(fillCh || '.'));
  const put = (r, c, text) => {
    for (let i = 0; i < text.length; i++) {
      if (r < 0 || r >= rows || c + i < 0 || c + i >= cols) throw new Error(`moon map: put out of range r${r} c${c + i}`);
      map[r][c + i] = text[i];
    }
  };
  const fill = (r0, r1, c0, c1, k) => { for (let r = r0; r <= r1; r++) put(r, c0, k.repeat(c1 - c0 + 1)); };
  return { map, put, fill, rows, cols };
}

/**
 * Character map -> level, plus what a map can't say: decor on solid cells, UFOs
 * with a fixed patrol (open maps have no walls to stop them), bobbing asteroids.
 */
function finishMoonLevel(cv, meta, extra) {
  const strings = cv.map.map((row) => row.join(''));
  const L = parsePyramidMap(strings, Object.assign({ metal: true }, meta));
  L.charMap = strings;   // the final character map (the reachability check reads it)
  L.gravMul = extra.gravMul || 1;
  L.hasPits = !!extra.pits;
  L.voidRespawn = !!extra.pits;
  (extra.decor || []).forEach((d) => L.entities.decor.push(d));
  (extra.flyers || []).forEach((f) => L.entities.flyers.push(Object.assign({ kind: 'ufo', amp: 0.8, speed: 70 }, f)));
  (extra.rafts || []).forEach((r) => L.entities.rafts.push(Object.assign({ width: 2, key: 'asteroid-2', amp: 2, periodMs: 3200 }, r)));
  L.entities.meteors = extra.meteors || [];
  return L;
}

/**
 * 10-1 Space Walk — left to right across the void outside a space station:
 * docking module, asteroid field, a drifting asteroid over a wide gap, the
 * station truss (lasers, coils, a turret), a tractor beam up to a high module,
 * bobbing asteroids, failing solar panels, and the airlock.
 */
function buildLevel10_1() {
  const cv = moonCanvas(22, 178);
  const { put, fill } = cv;
  const decor = [], flyers = [], rafts = [], movers = [], gravs = [];
  const deco = (type, col, row) => decor.push({ type, col, row });

  // docking module (start)
  fill(14, 17, 0, 14, 'M');
  put(13, 2, 'P'); put(13, 5, 'o'); put(13, 8, 'o'); put(13, 11, 'o'); put(13, 14, 'i');
  [3, 7, 11].forEach((c) => deco('window', c, 15));
  deco('satellite', 8, 6);

  // asteroid field
  fill(13, 15, 18, 21, '#'); put(12, 19, 'oo');
  fill(10, 11, 24, 27, '#'); put(9, 24, 'of.o');
  fill(14, 16, 31, 36, '#'); put(13, 33, '^^'); put(13, 31, 'o'); put(13, 36, 'o'); put(10, 33, 'oo');
  fill(10, 11, 40, 42, '#'); put(9, 41, 'o');
  fill(13, 14, 46, 49, '#'); put(12, 47, 'oo');
  flyers.push({ minCol: 34, maxCol: 44, row: 6 });

  // a drifting asteroid carries the frog over a wide gap
  movers.push({ minCol: 51, maxCol: 62, row: 13, speed: 55, key: 'asteroid-2', width: 2 });
  put(10, 54, 'o'); put(10, 58, 'o'); put(10, 62, 'o');
  flyers.push({ minCol: 53, maxCol: 63, row: 6 });
  fill(13, 15, 66, 71, '#'); put(12, 67, 'o.u.o');

  // the station truss: a catwalk under a roof with two lasers, coils, a turret in the far pillar
  put(14, 73, '-'.repeat(25));
  fill(9, 10, 77, 95, 'M'); put(11, 81, '|'); put(11, 89, '|'); put(13, 85, '^');
  [75, 79, 83, 87, 91, 95].forEach((c) => put(13, c, 'o'));
  put(13, 93, 'm');
  put(8, 80, 'o'); put(8, 83, 'f'); put(8, 86, 'o'); put(8, 92, 'o');
  fill(10, 16, 99, 100, 'M'); put(13, 99, '<'); put(9, 100, 'i');
  [82, 88].forEach((c) => deco('window', c, 10));

  // a tractor beam lifts the frog from a low asteroid to a high module
  fill(15, 16, 103, 113, '#'); put(14, 105, 'o'); put(14, 108, 'o'); put(12, 107, 'f');
  gravs.push({ c0: 111, c1: 112, r0: 4, r1: 14 });
  fill(5, 6, 113, 124, 'M'); put(4, 114, 'o'); put(4, 117, 'o'); put(4, 120, 'o'); put(4, 122, 'm'); put(3, 123, 'o');
  deco('antenna', 120, 4); [116, 121].forEach((c) => deco('window', c, 6));

  // bobbing asteroids step down to a resting rock
  rafts.push({ col: 127, row: 7, periodMs: 3000 }, { col: 132, row: 10, periodMs: 3400 }, { col: 137, row: 12, periodMs: 2800 });
  put(5, 128, 'o'); put(8, 133, 'o'); put(10, 138, 'o');
  fill(13, 15, 141, 146, '#'); put(12, 142, 'o.u.o');

  // solar array: failing panels between solid ones, UFOs above, then the airlock module
  put(12, 149, '----****----***');
  put(11, 150, 'o'); put(11, 158, 'oo'); put(9, 154, 'oo'); put(9, 162, 'o');
  flyers.push({ minCol: 150, maxCol: 163, row: 7, speed: 60 });
  deco('solar', 155, 14); deco('solar', 160, 16);
  fill(12, 15, 166, 177, 'M'); fill(7, 8, 168, 173, 'M');
  put(9, 170, '|'); put(6, 170, 'o'); put(11, 168, 'o'); put(11, 172, 'o'); put(11, 175, 'D'); put(11, 166, 'i');
  [168, 172, 176].forEach((c) => deco('window', c, 14));

  return finishMoonLevel(cv, { number: '10-1', title: 'Space Walk', theme: 'orbit', movers, gravs },
    { gravMul: MOON.orbitGravMul, pits: true, decor, flyers, rafts });
}

/**
 * 10-2 Lunar Surface — the lander, a crater with crystal spikes, a first chasm,
 * a meteor-shower plain, a moon base with lasers (climb onto its roof from a
 * boulder), a crumbling bridge over a wide chasm, mesas under a second meteor
 * shower, and the base's airlock past the radar dish.
 */
function buildLevel10_2() {
  const rows = 22, cols = 200;
  const cv = moonCanvas(rows, cols);
  const { put, fill } = cv;
  const decor = [], flyers = [];
  const deco = (type, col, row) => decor.push({ type, col, row });

  const surf = interpolateHeights([
    [0, 15], [20, 15], [23, 18], [28, 18], [31, 15], [44, 15], [47, 13], [56, 13],
    [70, 14], [84, 13], [87, 14], [118, 14], [131, 14], [148, 15], [150, 15],
    [176, 14], [185, 13], [199, 13],
  ], cols);
  const gap = (c0, c1) => { for (let c = c0; c <= c1; c++) surf[c] = null; };
  const set = (c0, c1, r) => { for (let c = c0; c <= c1; c++) surf[c] = r; };
  gap(39, 43); gap(120, 130); gap(151, 154); set(155, 158, 12); gap(159, 161); set(162, 165, 10); set(166, 175, 14);
  for (let c = 0; c < cols; c++) if (surf[c] !== null) fill(surf[c], rows - 1, c, c, '#');
  const coin = (c, h) => put(surf[c] - (h || 1), c, 'o');

  // landing site
  put(surf[2] - 1, 2, 'P');
  deco('lander', 8, surf[8] - 1); deco('flag', 15, surf[15] - 1);
  coin(5); coin(11, 2); coin(17, 2);

  // crater with crystal spikes at the bottom, then the first chasm
  put(17, 25, '^^'); put(17, 23, 'f'); put(13, 24, 'o'); put(13, 27, 'o');
  coin(33); coin(36, 2); put(surf[35] - 1, 35, 'k');
  put(12, 40, 'o'); put(11, 41, 'o'); put(12, 42, 'o');
  coin(45, 2); coin(49); coin(55); put(surf[52] - 1, 52, 'm');
  flyers.push({ minCol: 28, maxCol: 46, row: 9 });

  // meteor shower plain with two boulders (2 rows above the higher of their two columns)
  const boulder = (c) => {
    const top = Math.min(surf[c], surf[c + 1]) - 2;
    fill(top, surf[c] - 1, c, c, '#'); fill(top, surf[c + 1] - 1, c + 1, c + 1, '#');
    put(top - 1, c, 'oo');
  };
  boulder(63); boulder(76);
  [58, 61, 67, 70, 73, 80, 83].forEach((c) => coin(c, 2));
  put(surf[70] - 1, 70, 'u'); put(surf[66] - 1, 66, 'm');
  deco('rock', 60, surf[60] - 1); deco('rock-small', 72, surf[72] - 1); deco('rock', 82, surf[82] - 1);

  // moon base: a roof on two short posts, three lasers inside, a rover; a boulder to climb the roof from
  fill(12, 13, 85, 86, '#'); put(11, 85, 'o');
  fill(8, 9, 89, 111, 'M'); put(10, 89, 'M'); put(10, 111, 'M');
  put(10, 95, '|'); put(10, 101, '|'); put(10, 107, '|');
  put(13, 92, 'o'); put(12, 98, 'o'); put(13, 98, 'k'); put(13, 104, 'o'); put(13, 110, 'o');
  put(7, 92, 'o'); put(7, 96, 'f'); put(7, 100, 'o'); put(7, 108, 'o');
  [93, 99, 105].forEach((c) => deco('window', c, 8));
  deco('dish', 114, 13); coin(116, 2);

  // a crumbling bridge over the wide chasm
  put(14, 120, '*'.repeat(11));
  put(11, 122, 'o'); put(11, 125, 'o'); put(11, 128, 'o');
  flyers.push({ minCol: 117, maxCol: 133, row: 8 });
  coin(133, 2); coin(137); coin(141, 2); coin(145); deco('rock-small', 139, surf[139] - 1);

  // mesas under the second meteor shower
  coin(148, 2); put(10, 152, 'o'); put(9, 153, 'o');
  put(11, 156, 'oo'); put(9, 163, 'o'); put(9, 164, 'u'); put(8, 160, 'o');
  coin(167); coin(170, 2); coin(173); put(13, 171, 'm');

  // radar dish, a last rover, the base airlock
  deco('dish', 182, surf[182] - 1); deco('flag', 192, surf[192] - 1);
  coin(179, 2); coin(185); coin(189, 2); coin(194); put(surf[188] - 1, 188, 'k');
  put(surf[197] - 1, 197, 'D');
  flyers.push({ minCol: 178, maxCol: 193, row: 8 });

  return finishMoonLevel(cv, { number: '10-2', title: 'Lunar Surface', theme: 'moon' },
    {
      gravMul: MOON.moonGravMul, pits: true, decor, flyers,
      meteors: [{ c0: 57, c1: 84, periodMs: 1100 }, { c0: 146, c1: 176, periodMs: 1400 }],
    });
}

/**
 * Generate a moon cave: `bands` layers of rw x 2 rooms (10x7 tiles each). Each
 * layer is a small perfect maze (doorways between side-by-side rooms, ledge
 * stairs between its two storeys) entered from above where the previous
 * layer's hatch drops the frog. The hatch sits in the bottom-storey room
 * farthest from the entry and stays shut until that layer's coins are all
 * collected; the bottom layer holds the exit door. opts: seed, rw, bands,
 * perRoom, features (weights), fruitChance.
 */
function buildMoonCave(opts) {
  const W = 10, H = 7, rw = opts.rw, bands = opts.bands, rh = bands * 2;
  const rng = pyramidRng(opts.seed);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const cols = rw * W + 1, rows = rh * H + 1;
  const map = [];
  for (let r = 0; r < rows; r++) map.push(new Array(cols).fill('#'));
  const get = (r, c) => map[r][c];
  const set = (r, c, v) => { map[r][c] = v; };
  const id = (x, y) => y * rw + x;
  const room = (i) => ({ x: i % rw, y: Math.floor(i / rw) });
  const floorRow = (y) => (y + 1) * H;
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
    for (let r = y * H + 1; r < floorRow(y); r++) for (let c = x * W + 1; c < (x + 1) * W; c++) set(r, c, '.');
  }

  const adj = Array.from({ length: rw * rh }, () => []);
  const reserved = Array.from({ length: rw * rh }, () => new Set());   // columns hazards must keep clear of
  const doorSide = Array.from({ length: rw * rh }, () => ({ left: false, right: false }));
  const dist = new Array(rw * rh).fill(-1);
  const entries = [], exits = [];
  let door = -1;
  let entryX = Math.floor(rng() * rw);
  const clear = (rooms, list) => list.every((k) => rooms.every((i) => !reserved[i].has(k)));
  const reserve = (rooms, list) => rooms.forEach((i) => list.forEach((k) => reserved[i].add(k)));

  for (let k = 0; k < bands; k++) {
    const y0 = 2 * k, entry = id(entryX, y0);
    entries.push(entry);
    // perfect maze over this layer's rooms (recursive backtracker from the entry)
    const inBand = (x, y) => x >= 0 && x < rw && y >= y0 && y <= y0 + 1;
    const seen = new Set([entry]), stack = [entry];
    while (stack.length) {
      const cur = stack[stack.length - 1], { x, y } = room(cur);
      const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => inBand(a, b) && !seen.has(id(a, b)));
      if (!nb.length) { stack.pop(); continue; }
      const [a, b] = pick(nb), nxt = id(a, b);
      adj[cur].push(nxt); adj[nxt].push(cur);
      seen.add(nxt); stack.push(nxt);
    }
    dist[entry] = 0;
    const q = [entry];
    while (q.length) { const u = q.shift(); adj[u].forEach((v) => { if (dist[v] < 0) { dist[v] = dist[u] + 1; q.push(v); } }); }

    // carve the links: doorways, and ledge stairs between the two storeys
    seen.forEach((u) => adj[u].forEach((v) => {
      if (u > v) return;
      const A = room(u), B = room(v);
      if (A.y === B.y) {
        const left = A.x < B.x ? A : B, wallC = (left.x + 1) * W, fr = floorRow(A.y);
        for (let r = fr - 3; r < fr; r++) set(r, wallC, '.');
        doorSide[id(left.x, left.y)].right = true;
        doorSide[id(left.x + 1, left.y)].left = true;
      } else {
        // 2-wide hole in the upper floor, a ledge 2 rows under it and a side ledge 3 rows above the lower floor
        const ui = id(A.x, y0), li = id(A.x, y0 + 1), fr = floorRow(y0), x0 = A.x * W;
        const sideOf = (c) => (c + 3 <= x0 + W - 2 ? c + 2 : c - 2);
        const cands = [x0 + 2, x0 + 3, x0 + 4, x0 + 5, x0 + 6].sort(() => rng() - 0.5);
        const c = cands.find((cc) => clear([ui, li], [cc - 1, cc, cc + 1, cc + 2, sideOf(cc), sideOf(cc) + 1])) || cands[0];
        const side = sideOf(c);
        set(fr, c, '.'); set(fr, c + 1, '.');
        set(fr + 2, c, '-'); set(fr + 2, c + 1, '-');
        set(fr + 4, side, '-'); set(fr + 4, side + 1, '-');
        reserve([ui, li], [c - 1, c, c + 1, c + 2, side, side + 1]);
      }
    }));

    // the way on: the bottom-storey room farthest from the entry
    let exit = id(0, y0 + 1);
    for (let x = 1; x < rw; x++) if (dist[id(x, y0 + 1)] > dist[exit]) exit = id(x, y0 + 1);
    if (k === bands - 1) { door = exit; break; }
    exits.push(exit);
    const { x } = room(exit), fr = floorRow(y0 + 1), x0 = x * W, below = id(x, y0 + 2);
    const c = [x0 + 4, x0 + 3, x0 + 5, x0 + 2, x0 + 6, x0 + 7].find((cc) => clear([exit], [cc - 1, cc, cc + 1, cc + 2])) || x0 + 4;
    set(fr, c, 'X'); set(fr, c + 1, 'X');
    reserve([exit, below], [c - 1, c, c + 1, c + 2]);
    entryX = x;
  }

  // ---- fill the rooms
  const place = (r, c, ch) => { if (get(r, c) === '.') { set(r, c, ch); return true; } return false; };
  const floorCols = (i) => {
    const { x, y } = room(i), fr = floorRow(y), out = [];
    for (let c = x * W + 2; c <= (x + 1) * W - 2; c++) {
      if (!reserved[i].has(c) && get(fr - 1, c) === '.' && get(fr, c) === '#') out.push(c);
    }
    return out;
  };
  const features = Object.entries(opts.features);
  const totalW = features.reduce((s, [, w]) => s + w, 0);
  const roll = () => { let t = rng() * totalW; for (const [f, w] of features) { t -= w; if (t <= 0) return f; } return features[0][0]; };
  const start = entries[0];
  const counts = {};
  for (let i = 0; i < rw * rh; i++) {
    const { x, y } = room(i), fr = floorRow(y), x0 = x * W;
    if (i === start) {
      const c = floorCols(i)[0];
      set(fr - 1, c, 'P'); reserved[i].add(c); reserved[i].add(c + 1);
    }
    if (i === door) {
      const c = floorCols(i).sort((a, b) => Math.abs(a - x0 - 5) - Math.abs(b - x0 - 5))[0];
      set(fr - 1, c, 'D'); reserved[i].add(c - 1); reserved[i].add(c); reserved[i].add(c + 1);
    }
    // decor: glowing crystals on the walls, rock veins
    if (rng() < 0.7) place(fr - 4, x0 + (rng() < 0.5 ? 1 : W - 1), 'i');
    if (rng() < 0.35) place(fr - 3, x0 + 3 + Math.floor(rng() * 4), 'g');

    const n = i === start ? 0 : opts.perRoom[0] + (rng() < opts.perRoom[1] ? 1 : 0);
    for (let f = 0; f < n; f++) {
      const kind = roll();
      const free = floorCols(i), mid = free.filter((c) => c > x0 + 2 && c < x0 + W - 2);
      const spikeFree = (c) => get(fr - 1, c - 1) !== '^' && get(fr - 1, c + 1) !== '^';   // runs of at most 2
      if (kind === 'spikes' && mid.some(spikeFree)) {
        const c = pick(mid.filter(spikeFree));
        set(fr - 1, c, '^'); reserved[i].add(c);
        if (mid.includes(c + 1) && get(fr - 1, c + 2) !== '^' && rng() < 0.5) { set(fr - 1, c + 1, '^'); reserved[i].add(c + 1); }
        place(fr - 4, c, 'o');
      } else if ((kind === 'alien' || kind === 'grub') && free.length) {
        const c = pick(free); set(fr - 1, c, kind === 'alien' ? 'm' : 'k'); reserved[i].add(c);
      } else if (kind === 'ufo') {
        if (!place(fr - 4, x0 + 3 + Math.floor(rng() * 4), 'v')) continue;
      } else if (kind === 'crusher') {
        const c = mid.find((cc) => mid.includes(cc + 1) && get(y * H + 1, cc) === '.' && get(y * H + 1, cc + 1) === '.');
        if (c === undefined) continue;
        set(y * H + 1, c, 'T'); set(y * H + 1, c + 1, 'T'); reserved[i].add(c); reserved[i].add(c + 1);
      } else if (kind === 'crumble' && y % 2 === 0) {
        // only in a layer's upper floor: it drops into the room below, still inside the layer
        const c = mid.find((cc) => mid.includes(cc + 1));
        if (c === undefined) continue;
        const w = mid.includes(c + 2) ? 3 : 2;
        for (let cc = c; cc < c + w; cc++) { set(fr, cc, '*'); reserved[i].add(cc); }
        place(fr - 2, c, 'o');
      } else if (kind === 'dart') {
        const left = !doorSide[i].left && get(fr - 1, x0) === '#';
        const right = !doorSide[i].right && get(fr - 1, x0 + W) === '#';
        if (!left && !right) continue;
        const useLeft = left && (!right || rng() < 0.5);
        set(fr - 1, useLeft ? x0 : x0 + W, useLeft ? '>' : '<');
      } else continue;
      counts[kind] = (counts[kind] || 0) + 1;
    }
    // coins along the floor
    const free = floorCols(i);
    for (let n2 = 0; n2 < 3 && free.length; n2++) {
      const c = free.splice(Math.floor(rng() * free.length), 1)[0];
      place(fr - (rng() < 0.5 ? 1 : 2), c, 'o');
    }
    if (rng() < opts.fruitChance) {
      const k = rng() < 0.3 ? 'u' : 'f', c = [x0 + 5, x0 + 4, x0 + 6].find((cc) => get(fr - 1, cc) !== '^');
      if (c !== undefined) place(fr - 2, c, k);
    }
  }
  // a coin over every ledge stair
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) {
    if (get(r, c) === '-' && get(r, c - 1) !== '-' && get(r - 1, c) === '.') set(r - 1, c, 'o');
  }

  // treasures: a moon crystal in each layer's farthest dead end (or farthest spare room), the star core in the deepest one
  const special = new Set([start, door, ...entries, ...exits]);
  const deadEnds = [];
  for (let k = 0; k < bands; k++) {
    const spare = [];
    for (let i = 2 * k * rw; i < (2 * k + 2) * rw; i++) if (!special.has(i)) spare.push(i);
    spare.sort((a, b) => (adj[b].length === 1 ? 1000 : 0) + dist[b] - (adj[a].length === 1 ? 1000 : 0) - dist[a]);
    if (spare.length) deadEnds.push(spare[0]);
  }
  let deepest = -1;
  deadEnds.forEach((i) => { if (deepest < 0 || room(i).y > room(deepest).y || (room(i).y === room(deepest).y && dist[i] > dist[deepest])) deepest = i; });
  let treasures = 0;
  deadEnds.forEach((i) => {
    const { x, y } = room(i), fr = floorRow(y), x0 = x * W, ch = i === deepest ? 'Q' : '$';
    for (const c of [x0 + 5, x0 + 4, x0 + 6, x0 + 3, x0 + 7, x0 + 2, x0 + 8]) {
      if (get(fr - 1, c) === '^') continue;   // never floating just over spikes
      if (place(fr - 2, c, ch) || place(fr - 3, c, ch)) { treasures++; return; }
    }
  });

  const strings = map.map((row) => row.join(''));
  const L = parsePyramidMap(strings, { number: opts.number, title: opts.title, theme: 'mooncave' });
  L.charMap = strings;
  L.gravMul = MOON.moonGravMul;
  L.bandRows = 2 * H;   // rows per cave layer: coin.band / hatch.band = floor((row - 1) / bandRows)
  L.entities.coins.forEach((c) => { c.band = Math.min(bands - 1, Math.floor((c.row - 1) / L.bandRows)); });
  L.entities.hatches.forEach((h) => { h.band = Math.floor((h.row - 1) / L.bandRows); });
  L.caveInfo = { seed: opts.seed, bands, rooms: rw * rh, features: counts, treasures };
  return L;
}

/** 10-3 Moon Cave — a fresh random cave every time the level starts (or restarts). */
function buildLevel10_3(seed) {
  return buildMoonCave({
    number: '10-3', title: 'Moon Cave',
    seed: seed === undefined ? Math.floor(Math.random() * 2147483647) : seed,
    rw: 4, bands: 4, perRoom: [1, 0.6], fruitChance: 0.2,
    features: { spikes: 3, alien: 2, grub: 2, ufo: 2, crusher: 2, crumble: 2, dart: 2 },
  });
}

// Lab deck rooms for 10-4 (same rules as DECK_ROOMS in level9.js; '^' is drawn as an acid vat in the lab)
Object.assign(DECK_ROOMS, {
  // acid vats on both sides of a crate stack
  vats: (d) => {
    d.put(5, 3, '^^'); d.put(5, 7, '##'); d.put(5, 10, '^^');
    d.put(4, 7, 'oo'); d.put(2, 3, 'o'); d.put(2, 11, 'o'); d.put(5, 0, 'o'); d.put(5, 14, 'o');
    d.put(2, 7, 'i');
  },
  // specimen tubes along the wall, two escaped slime blobs, a shelf
  specimens: (d) => {
    d.put(5, 4, 'k'); d.put(5, 11, 'k'); d.put(3, 6, '---');
    d.put(5, 1, 'o'); d.put(5, 7, 'o'); d.put(5, 13, 'o'); d.put(2, 6, 'o.o'); d.put(4, 10, 'o');
    d.put(3, 1, 'g'); d.put(3, 13, 'g');
  },
});

/**
 * 10-4 Secret Laboratory — two lab sections, then the Doomsday Ray chamber.
 * Professor Krank flies a hover-pod: he throws acid flasks, electrifies half
 * of the floor (get onto a catwalk), drops slime blobs, and keeps landing at a
 * console to charge his Doomsday Ray. Stomp him while he works the console (6
 * times); the door opens when he is beaten and every coin is collected.
 */
function buildLevel10_4() {
  const L = buildSpaceship({
    number: '10-4', title: 'Secret Laboratory', theme: 'lab',
    sections: [
      { dir: 'up', decks: ['vats', 'lasers', 'specimens'], put: [[11, 25, 'f']] },
      { dir: 'down', decks: ['press', 'specimens', 'lasers3'], turrets: [[1, 'L']], put: [[11, 25, 'u']] },
    ],
    arena: {
      width: 36,
      lines: [
        [15, 5, '------'], [15, 25, '------'], [12, 14, '--------'],
        [14, 6, 'o..o'], [14, 26, 'o..o'], [11, 15, 'o..o..o'],
        [17, 5, 'o'], [17, 13, 'o'], [17, 22, 'o'], [17, 30, 'o'],
        [8, 18, 'Z'], [17, 35, 'D'], [11, 18, 'f'],
        [5, 9, 'i'], [5, 27, 'i'], [9, 4, 'g'], [9, 31, 'g'],
      ],
    },
    boss: {
      type: 'scientist', name: 'Professor Krank', hint: 'Stomp him while he works his Doomsday console!',
      defeatText: 'EARTH IS SAVED!',
      minCol: 2, maxCol: 33, triggerCol: 4, floorRow: 18, hoverRow: 7,
    },
  });
  // the chamber: a console at each end (where he lands), the Doomsday Ray in the middle, the Earth through the roof window
  const x0 = 2 * SPACE_W;
  [['console', 2, 17], ['console', 33, 17], ['doom', 18, 17], ['earthwin', 18, 3]]
    .forEach(([type, c, row]) => L.entities.decor.push({ type, col: x0 + c, row }));
  return L;
}
