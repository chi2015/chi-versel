// ============================================================================
// level3.js — Stage 3 (inside the pyramid) level DATA, same output shape as
// level.js / level2.js (grid + surfaceRow + entities, no Phaser calls).
// Loaded before level.js, whose LEVEL_BUILDERS list references these.
//
// Stage 3 levels are tall: rooms are stacked several storeys high and joined
// by doorways, ladder shafts and ledge stairs, so the route winds up and down
// as well as sideways. 3-1…3-3 are mazes generated from a fixed seed (the same
// maze every time); 3-4 is a hand-built climb into the boss chamber.
//
// Levels are authored as character maps and converted by parsePyramidMap():
//   #  brick (solid)         -  stone ledge (one-way)   H  ladder    .  air
//   >  <  dart trap in a wall (solid; fires right / left)
//   T  spiked crusher hanging from the ceiling (a run of T = one crusher)
//   ^  floor spikes          ~  quicksand              *  crumbling floor block
//   %  fake wall: looks like brick, but you can walk through it
//   a b c  lever        A B C  gate cells opened by the lever with that letter
//   o coin   f fruit   u mushroom   m mummy   k scarab   v bat
//   $ gem (emerald / ruby / sapphire by position)   Q gold crown   (treasures)
//   P start   D exit door   Z boss   1-7 boss teleport spots
//   i torch   g wall glyphs   r urn   (decor, air cells)
// Stage 8 (castle tower, level8.js) adds, with meta.theme = 'castle':
//   U golden goblet   Y swinging pendulum blade (pivot cell)   w window (decor)
//   L chain lift: left cell of its bottom stop -> entities.rafts with lift: true
//     (row = its bottom floor; rides up meta.liftTravel rows through a 3-wide
//     hole, pausing at both stops); m/k/v = knight / rat / ghost
// Stage 9 (spaceship, level9.js) adds, with meta.theme = 'space':
//   |  laser barrier (emitter cell, beam down to the floor)   { }  conveyor belt
//     floor (solid, moves left / right); m/k/v = robot / cleaner bot / drone;
//     meta.gravs = gravity fields [{ c0, c1, r0, r1 }]
// Stage 10 (level10.js) adds themes 'orbit' (open space), 'moon', 'mooncave' and
//   'lab' (m/k/v = alien / moon rover, moon grub or slime blob / UFO or drone), plus:
//   M  metal station block (solid, TILE.CAVE) when meta.metal is set
//   X  floor hatch: solid until every coin of its cave layer is collected -> entities.hatches
//   $ Q in the moon cave are a moon crystal / the star core
// New entity lists: darts, crushers, levers, gates, fakeWalls (+ Stage 2's
// quicksand / crumbles); crawlers[].kind 'mummy' | 'scarab', flyers[].kind 'bat'.
//
// Stage 6 (ice cave, level6.js) reuses the same parser and maze generator with
// meta/opts.theme = 'ice': m/k/v become snow golem / penguin / ice bat, the
// traps get ice textures, and two extra map/maze features exist:
//   =  slippery ice floor (solid)  -> entities.iceFloors [{ c0, c1, row }]
//   sliding ice platforms           -> entities.logs (key 'ice-slider-2')
// ============================================================================

/** Small deterministic RNG (mulberry32) so a seed always builds the same maze. */
function pyramidRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Character map (array of strings or char arrays) -> level object. */
function parsePyramidMap(map, meta) {
  const rows = map.length, cols = map[0].length;
  const theme = meta.theme || 'pyramid';
  // what the enemy letters m / k / v stand for in each theme
  const KIND = {
    pyramid: { m: 'mummy', k: 'scarab', v: 'bat' },
    ice: { m: 'golem', k: 'penguin', v: 'icebat' },
    castle: { m: 'knight', k: 'rat', v: 'ghost' },
    space: { m: 'robot', k: 'vacbot', v: 'drone' },
    orbit: { m: 'alien', k: 'rover', v: 'ufo' },
    moon: { m: 'alien', k: 'rover', v: 'ufo' },
    mooncave: { m: 'alien', k: 'grub', v: 'ufo' },
    lab: { m: 'robot', k: 'blob', v: 'drone' },
  }[theme];
  const ch = (r, c) => (r < 0 || r >= rows || c < 0 || c >= cols ? '#' : map[r][c]);
  const SOLID = meta.metal ? '#><={}M' : '#><={}';
  const isSolid = (r, c) => SOLID.includes(ch(r, c));
  const grid = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const k = ch(r, c);
      if (k === 'M' && meta.metal) row.push(TILE.CAVE);
      else if (isSolid(r, c)) row.push(isSolid(r - 1, c) ? TILE.DIRT : TILE.GRASS); // GRASS = brick with a lit top edge
      else if (k === '-') row.push(TILE.ISLAND);
      else if (k === 'H') row.push(TILE.LADDER);
      else row.push(TILE.EMPTY);
    }
    grid.push(row);
  }
  const entities = {
    coins: [], mushrooms: [], fruits: [], spikes: [], trees: [], crawlers: [], flyers: [],
    door: null, playerStart: null, decorSuns: [], boss: null,
    worms: [], quicksand: [], crumbles: [], gusts: [], decor: [],
    darts: [], crushers: [], levers: [], gates: [], fakeWalls: [], treasures: [],
    iceFloors: [], logs: (meta.movers || []).map((m) => Object.assign({ key: 'ice-slider-2', width: 2 }, m)),
    rafts: [], pendulums: [], lasers: [], belts: [], gravs: meta.gravs || [],
  };
  if (theme === 'mooncave') entities.hatches = [];
  const standable = (r, c) => !isSolid(r, c) && !'ABC*~X'.includes(ch(r, c))
    && (isSolid(r + 1, c) || ch(r + 1, c) === '-' || 'ABCX'.includes(ch(r + 1, c)));
  // walkers patrol along their floor until a wall, gate, drop or hazard pit
  const walkBounds = (r, c) => {
    let a = c, b = c;
    while (standable(r, a - 1) && !'ABC'.includes(ch(r, a - 1))) a--;
    while (standable(r, b + 1) && !'ABC'.includes(ch(r, b + 1))) b++;
    return [a, b];
  };
  const flyBounds = (r, c) => {
    let a = c, b = c;
    while (!isSolid(r, a - 1) && !'ABC%'.includes(ch(r, a - 1))) a--;
    while (!isSolid(r, b + 1) && !'ABC%'.includes(ch(r, b + 1))) b++;
    return [a, b];
  };
  const spots = {};
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = ch(r, c);
      if (k === 'o') entities.coins.push({ col: c, row: r });
      else if (k === 'f') entities.fruits.push({ col: c, row: r, type: ['apple', 'banana', 'cherry'][(r + c) % 3] });
      else if (k === 'u') entities.mushrooms.push({ col: c, row: r });
      else if (k === '$') entities.treasures.push({ col: c, row: r, type: theme === 'mooncave' ? 'moonstone' : ['emerald', 'ruby', 'sapphire'][(r * 7 + c) % 3] });
      else if (k === 'Q') entities.treasures.push({ col: c, row: r, type: theme === 'mooncave' ? 'starcore' : 'crown' });
      else if (k === 'X' && entities.hatches) entities.hatches.push({ col: c, row: r });
      else if (k === 'U') entities.treasures.push({ col: c, row: r, type: 'goblet' });
      else if (k === 'Y') entities.pendulums.push({ col: c, row: r });
      else if (k === 'L') {
        // chain lift: 'L' = left cell of its bottom stop, riding up liftTravel rows (through a 3-wide hole)
        let floor = r + 1; while (!isSolid(floor, c) && floor < rows) floor++;
        const travel = meta.liftTravel || 6;
        entities.rafts.push({
          lift: true, col: c, xOff: TILE_SIZE / 2, row: floor, travel, width: 2, key: 'castle-lift-2',
          periodMs: 6400, dwellMs: 1100, phaseMs: entities.rafts.length * 1700, chain: true, pulleyRow: floor - travel - 5,
        });
      }
      else if (k === '|') {
        // laser barrier: from this emitter down to the first floor or catwalk
        let floor = r + 1; while (!isSolid(floor, c) && ch(floor, c) !== '-' && floor < rows) floor++;
        entities.lasers.push({ col: c, row: r, floorRow: floor });
      }
      else if (k === '^') entities.spikes.push({ col: c, row: r });
      else if (k === '>' || k === '<') entities.darts.push({ col: c, row: r, dir: k === '>' ? 1 : -1 });
      else if (k === 'T' && ch(r, c - 1) !== 'T') {
        let w = 1; while (ch(r, c + w) === 'T') w++;
        let floor = r + 1; while (!isSolid(floor, c) && floor < rows) floor++;
        entities.crushers.push({ col: c, row: r, width: w, floorRow: floor });
      } else if (k === 'm' || k === 'k') {
        const [a, b] = walkBounds(r, c);
        entities.crawlers.push(k === 'm'
          ? { kind: KIND.m, minCol: a, maxCol: b, row: r }
          : { kind: KIND.k, minCol: a, maxCol: b, row: r, speed: theme === 'pyramid' ? 75 : 85 });
      } else if (k === 'v') {
        const [a, b] = flyBounds(r, c);
        entities.flyers.push({ kind: KIND.v, minCol: a, maxCol: b, row: r, amp: 0.6, speed: theme === 'castle' ? 60 : 72 });
      } else if ('abc'.includes(k)) entities.levers.push({ col: c, row: r, id: k });
      else if ('ABC'.includes(k)) entities.gates.push({ col: c, row: r, id: k.toLowerCase() });
      else if (k === '%') entities.fakeWalls.push({ col: c, row: r });
      else if (k === '*') entities.crumbles.push({ col: c, row: r });
      else if (k === 'P') entities.playerStart = { col: c, row: r };
      else if (k === 'D') entities.door = { col: c, row: r };
      else if (k === 'Z') entities.boss = { col: c, row: r };
      else if ('1234567'.includes(k)) spots[k] = { col: c, row: r };
      else if (k === 'i') entities.decor.push({ type: 'torch', col: c, row: r });
      else if (k === 'g') entities.decor.push({ type: 'glyph', col: c, row: r });
      else if (k === 'r') entities.decor.push({ type: 'urn', col: c, row: r });
      else if (k === 'w') entities.decor.push({ type: 'window', col: c, row: r });
    }
  }
  // ice floors: runs of '='
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (ch(r, c) !== '=' || ch(r, c - 1) === '=') continue;
      let c1 = c; while (ch(r, c1 + 1) === '=') c1++;
      entities.iceFloors.push({ c0: c, c1, row: r });
    }
  }
  // conveyor belts: runs of '{' or '}'
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = ch(r, c);
      if ((k !== '{' && k !== '}') || ch(r, c - 1) === k) continue;
      let c1 = c; while (ch(r, c1 + 1) === k) c1++;
      entities.belts.push({ c0: c, c1, row: r, dir: k === '}' ? 1 : -1 });
    }
  }
  // quicksand: rectangles of '~' (top row run + depth)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (ch(r, c) !== '~' || ch(r - 1, c) === '~' || ch(r, c - 1) === '~') continue;
      let c1 = c; while (ch(r, c1 + 1) === '~') c1++;
      let depth = 1; while (ch(r + depth, c) === '~') depth++;
      entities.quicksand.push({ c0: c, c1, row: r, depth });
    }
  }
  if (entities.boss) {
    entities.boss = Object.assign(entities.boss, meta.boss || {}, {
      spots: Object.keys(spots).sort().map((k) => spots[k]),
    });
  }
  const surfaceRow = new Array(cols).fill(rows - 1);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (grid[r][c] !== TILE.EMPTY) { surfaceRow[c] = r; break; }
  return {
    cols, rows, tileSize: TILE_SIZE, grid, surfaceRow, entities,
    number: meta.number, title: meta.title, theme, hasPits: false,
  };
}

/**
 * Rough "how long is this maze" figure for mazeInfo: room-to-room moves a
 * player makes visiting every room (coins are everywhere) by always heading
 * for the nearest unvisited room, then walking to the exit.
 */
function mazeTour(adj, start, exit) {
  const n = adj.length, seen = new Array(n).fill(false);
  let at = start, moves = 0, left = n - 1; seen[start] = true;
  const bfs = (from) => {
    const d = new Array(n).fill(-1); d[from] = 0; const q = [from];
    while (q.length) { const u = q.shift(); adj[u].forEach((v) => { if (d[v] < 0) { d[v] = d[u] + 1; q.push(v); } }); }
    return d;
  };
  while (left > 0) {
    const d = bfs(at); let best = -1;
    for (let i = 0; i < n; i++) if (!seen[i] && d[i] >= 0 && (best < 0 || d[i] < d[best])) best = i;
    if (best < 0) break;
    moves += d[best]; at = best; seen[best] = true; left--;
    // rooms passed on the way count as visited too: mark the BFS path
    for (let u = best, guard = 0; u !== -1 && guard < n; guard++) { seen[u] = true; const nx = adj[u].find((v) => d[v] === d[u] - 1); if (d[u] === 0) break; u = nx; }
    left = seen.filter((s) => !s).length;
  }
  return moves + bfs(at)[exit];
}

/**
 * Generate a pyramid maze level.
 *   rw x rh rooms of 10x7 tiles (9 wide, 6 high inside), start bottom-left,
 *   exit door in the room farthest from the start (by maze distance).
 *   opts: seed, gates (0-2 lever/gate pairs on the route), fakes (fake-wall
 *   doorways), ledgeShafts (share of vertical links that are ledge stairs
 *   instead of ladders), features (weights of room hazards/enemies), perRoom.
 */
function buildPyramidMaze(opts) {
  const W = 10, H = 7, PAD = 3;
  const { rw, rh } = opts;
  const rng = pyramidRng(opts.seed);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const cols = rw * W + 1, rows = rh * H + 1 + PAD;
  const map = [];
  for (let r = 0; r < rows; r++) map.push(new Array(cols).fill('#'));
  const get = (r, c) => map[r][c];
  const set = (r, c, v) => { map[r][c] = v; };
  const id = (x, y) => y * rw + x;
  const room = (i) => ({ x: i % rw, y: Math.floor(i / rw) });
  const floorRow = (y) => (y + 1) * H;

  // rooms
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
    for (let r = y * H + 1; r < floorRow(y); r++) for (let c = x * W + 1; c < (x + 1) * W; c++) set(r, c, '.');
  }

  // perfect maze (recursive backtracker) from the bottom-left room
  const start = id(0, rh - 1);
  const adj = Array.from({ length: rw * rh }, () => []);
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const { x, y } = room(cur);
    const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]
      .filter(([a, b]) => a >= 0 && b >= 0 && a < rw && b < rh && !seen.has(id(a, b)));
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = pick(nb);
    const nxt = id(a, b);
    adj[cur].push(nxt); adj[nxt].push(cur);
    seen.add(nxt); stack.push(nxt);
  }

  // distances + parents from the start; exit = farthest room
  const dist = new Array(rw * rh).fill(-1), parent = new Array(rw * rh).fill(-1);
  dist[start] = 0;
  const q = [start];
  while (q.length) { const u = q.shift(); adj[u].forEach((v) => { if (dist[v] < 0) { dist[v] = dist[u] + 1; parent[v] = u; q.push(v); } }); }
  let exit = start;
  dist.forEach((d, i) => { if (d > dist[exit]) exit = i; });
  const path = [];
  for (let u = exit; u >= 0; u = parent[u]) path.unshift(u);

  // gates on horizontal links along the route, levers in the part reachable before each gate
  const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const gateEdges = [];
  const horizOnPath = [];
  for (let i = 0; i + 1 < path.length; i++) if (room(path[i]).y === room(path[i + 1]).y) horizOnPath.push(i);
  for (let g = 0; g < (opts.gates || 0); g++) {
    const want = Math.floor(((g + 1) / ((opts.gates || 0) + 1)) * (path.length - 1));
    let best = null;
    horizOnPath.forEach((i) => { if (!gateEdges.some((e) => e.i === i) && (best === null || Math.abs(i - want) < Math.abs(best - want))) best = i; });
    if (best !== null) gateEdges.push({ i: best, a: path[best], b: path[best + 1], id: 'abc'[g] });
  }
  gateEdges.sort((e1, e2) => e1.i - e2.i);
  gateEdges.forEach((e, g) => { e.id = 'abc'[g]; });
  const blocked = new Set(gateEdges.map((e) => edgeKey(e.a, e.b)));
  const component = (from) => {
    const out = new Set([from]); const st = [from];
    while (st.length) { const u = st.pop(); adj[u].forEach((v) => { if (!out.has(v) && !blocked.has(edgeKey(u, v))) { out.add(v); st.push(v); } }); }
    return out;
  };
  const leverRooms = new Map();
  let entry = start;
  gateEdges.forEach((e) => {
    const comp = component(entry);
    let best = null, bestD = -1;
    comp.forEach((u) => {
      if (u === entry || u === exit) return;
      const d = Math.abs(dist[u] - dist[entry]) + (adj[u].length === 1 ? 3 : 0) + (path.includes(u) ? 0 : 2);
      if (d > bestD) { bestD = d; best = u; }
    });
    leverRooms.set(best === null ? entry : best, e.id);
    entry = e.b;
  });

  // optional loops (opts.loops): extra doorways between rooms side by side on
  // the same storey, so a wrong turn doesn't mean walking all the way back.
  // Greedy: each one joins the pair that is farthest apart by maze distance.
  // Only rooms on the same side of every gate are joined, so no loop can skip
  // a lever. No RNG used: the rest of the maze is unchanged by it.
  const loopEdges = new Set();
  if (opts.loops) {
    const compOf = new Array(rw * rh).fill(-1);
    let nc = 0;
    for (let i = 0; i < rw * rh; i++) if (compOf[i] < 0) { component(i).forEach((u) => { compOf[u] = nc; }); nc++; }
    const bfs = (from) => {
      const d = new Array(rw * rh).fill(-1); d[from] = 0; const qq = [from];
      while (qq.length) { const u = qq.shift(); adj[u].forEach((v) => { if (d[v] < 0) { d[v] = d[u] + 1; qq.push(v); } }); }
      return d;
    };
    for (let n = 0; n < opts.loops; n++) {
      let best = null, bestD = 2; // only worth it if the rooms are 3+ moves apart
      for (let y = 0; y < rh; y++) for (let x = 0; x + 1 < rw; x++) {
        const u = id(x, y), v = id(x + 1, y);
        if (adj[u].includes(v) || compOf[u] !== compOf[v] || u === exit || v === exit) continue;
        const d = bfs(u)[v];
        if (d > bestD) { bestD = d; best = [u, v]; }
      }
      if (!best) break;
      adj[best[0]].push(best[1]); adj[best[1]].push(best[0]);
      loopEdges.add(edgeKey(best[0], best[1]));
    }
  }

  // fake-wall doorways (a "dead end" you can walk through). With
  // opts.fakesOffRoute they only ever close off a dead-end side room, which
  // then holds a treasure and no coins: a bonus secret, never needed to
  // finish the level (the door wants every coin).
  const fakeEdges = new Set();
  const horizEdges = [];
  const secretRoom = (u, v) => (adj[v].length === 1 && v !== exit && v !== start && !leverRooms.has(v) && !path.includes(v) ? v : -1);
  adj.forEach((ns, u) => ns.forEach((v) => {
    if (!(u < v && room(u).y === room(v).y && !blocked.has(edgeKey(u, v)))) return;
    if (opts.fakesOffRoute && secretRoom(u, v) < 0 && secretRoom(v, u) < 0) return;
    horizEdges.push([u, v]);
  }));
  for (let n = 0; n < (opts.fakes || 0) && horizEdges.length; n++) {
    const [u, v] = horizEdges.splice(Math.floor(rng() * horizEdges.length), 1)[0];
    fakeEdges.add(edgeKey(u, v));
  }

  // carve links; remember reserved columns per room so hazards stay clear of them
  const reserved = Array.from({ length: rw * rh }, () => new Set());
  const doorwaySide = Array.from({ length: rw * rh }, () => ({ left: false, right: false }));
  adj.forEach((ns, u) => ns.forEach((v) => {
    if (u > v) return;
    const A = room(u), B = room(v);
    if (A.y === B.y) {
      const left = A.x < B.x ? A : B;
      const wallC = (left.x + 1) * W, fr = floorRow(A.y);
      const gate = gateEdges.find((e) => edgeKey(e.a, e.b) === edgeKey(u, v));
      const fill = gate ? gate.id.toUpperCase() : fakeEdges.has(edgeKey(u, v)) ? '%' : '.';
      for (let r = fr - 3; r < fr; r++) set(r, wallC, fill);
      doorwaySide[id(left.x, left.y)].right = true;
      doorwaySide[id(left.x + 1, left.y)].left = true;
    } else {
      const upper = A.y < B.y ? A : B;
      const ui = id(upper.x, upper.y), li = id(upper.x, upper.y + 1);
      const fr = floorRow(upper.y);
      const x0 = upper.x * W;
      const taken = (c) => reserved[ui].has(c) || reserved[li].has(c);
      let c = pick([x0 + 2, x0 + W - 3, x0 + 4]);
      if (taken(c) || taken(c + 1)) c = [x0 + 2, x0 + 4, x0 + W - 3, x0 + 6].find((k) => !taken(k) && !taken(k + 1)) || c;
      if (rng() < (opts.ledgeShafts || 0)) {
        // ledge stairs: 2-wide hole in the floor; a ledge 2 rows under it (jump
        // straight up through the hole), and a side ledge 3 rows above the floor below
        set(fr, c, '.'); set(fr, c + 1, '.');
        set(fr + 2, c, '-'); set(fr + 2, c + 1, '-');
        const side = c + 3 <= x0 + W - 2 ? c + 2 : c - 2;
        set(fr + 4, side, '-'); set(fr + 4, side + 1, '-');
        [c - 1, c, c + 1, c + 2, side, side + 1].forEach((k) => { reserved[ui].add(k); reserved[li].add(k); });
      } else {
        for (let r = fr - 1; r < floorRow(upper.y + 1); r++) set(r, c, 'H');
        [c - 1, c, c + 1].forEach((k) => { reserved[ui].add(k); reserved[li].add(k); });
      }
    }
  }));

  // fill rooms: start, door, levers, features, coins, decor
  const counts = {};
  const place = (r, c, k) => { if (get(r, c) === '.') { set(r, c, k); return true; } return false; };
  const roomFloorCols = (i) => {
    const { x, y } = room(i), fr = floorRow(y), out = [];
    for (let c = x * W + 2; c <= (x + 1) * W - 2; c++) {
      if (reserved[i].has(c) || get(fr - 1, c) !== '.' || !'#='.includes(get(fr, c))) continue;
      out.push(c);
    }
    return out;
  };
  const movers = [];
  const features = Object.entries(opts.features);
  const totalW = features.reduce((s, [, w]) => s + w, 0);
  const rollFeature = () => { let t = rng() * totalW; for (const [k, w] of features) { t -= w; if (t <= 0) return k; } return features[0][0]; };

  // each level guarantees a minimum number of its signature features; they are
  // handed out to rooms in a shuffled order before the random rolls
  const forced = [];
  Object.entries(opts.atLeast || {}).forEach(([k, n]) => { for (let j = 0; j < n; j++) forced.push(k); });
  const order = [...Array(rw * rh).keys()].filter((i) => i !== start && i !== exit).sort(() => rng() - 0.5);
  const eligible = (k, i) => (k === 'quicksand' ? room(i).y === rh - 1 : k === 'crumble' ? room(i).y < rh - 1 : true);
  const forcedFor = new Map();
  forced.forEach((k) => {
    // least-loaded eligible room first, so guaranteed features spread out
    const i = order.filter((r) => eligible(k, r))
      .sort((p1, p2) => (forcedFor.get(p1) || []).length - (forcedFor.get(p2) || []).length)[0];
    if (i !== undefined) forcedFor.set(i, (forcedFor.get(i) || []).concat(k));
  });

  for (let i = 0; i < rw * rh; i++) {
    const { x, y } = room(i), fr = floorRow(y), x0 = x * W;
    if (i === start) { set(fr - 1, x0 + 2, 'P'); reserved[i].add(x0 + 2); reserved[i].add(x0 + 3); }
    if (i === exit) { set(fr - 1, x0 + 5, 'D'); reserved[i].add(x0 + 4); reserved[i].add(x0 + 5); reserved[i].add(x0 + 6); }
    if (leverRooms.has(i)) {
      const c = roomFloorCols(i).sort((a, b) => Math.abs(a - x0 - 5) - Math.abs(b - x0 - 5))[0] || x0 + 5;
      set(fr - 1, c, leverRooms.get(i)); reserved[i].add(c);
    }
    // decor first (air cells, never blocks anything)
    if (rng() < 0.7) place(fr - 4, x0 + (rng() < 0.5 ? 1 : W - 1), 'i');
    if (rng() < 0.35) place(fr - 3, x0 + 3 + Math.floor(rng() * 4), 'g');

    const mustHave = forcedFor.get(i) || [];
    const n = i === start ? 0 : Math.max(mustHave.length, opts.perRoom[0] + (rng() < opts.perRoom[1] ? 1 : 0));
    for (let f = 0; f < n; f++) {
      const kind = f < mustHave.length ? mustHave[f] : rollFeature();
      const free = roomFloorCols(i);
      const mid = free.filter((c) => c > x0 + 2 && c < x0 + W - 2);
      if (kind === 'spikes' && mid.length) {
        const c = pick(mid);
        const two = mid.includes(c + 1) && rng() < 0.6;
        set(fr - 1, c, '^'); reserved[i].add(c);
        if (two) { set(fr - 1, c + 1, '^'); reserved[i].add(c + 1); }
        place(fr - 4, c, 'o');
      } else if ((kind === 'mummy' || kind === 'scarab') && free.length) {
        const c = pick(free); set(fr - 1, c, kind === 'mummy' ? 'm' : 'k'); reserved[i].add(c);
      } else if (kind === 'bat') {
        place(fr - 4, x0 + 3 + Math.floor(rng() * 4), 'v');
      } else if (kind === 'dart') {
        const left = !doorwaySide[i].left && get(fr - 1, x0) === '#';
        const right = !doorwaySide[i].right && get(fr - 1, x0 + W) === '#';
        if (!left && !right) continue;
        const useLeft = left && (!right || rng() < 0.5);
        set(fr - 1, useLeft ? x0 : x0 + W, useLeft ? '>' : '<');
      } else if (kind === 'crusher') {
        const c = mid.find((k) => mid.includes(k + 1) && !reserved[i].has(k) && get(y * H + 1, k) === '.' && get(y * H + 1, k + 1) === '.');
        if (c === undefined) continue;
        set(y * H + 1, c, 'T'); set(y * H + 1, c + 1, 'T'); reserved[i].add(c); reserved[i].add(c + 1);
      } else if (kind === 'crumble' && y < rh - 1) {
        const c = mid.find((k) => mid.includes(k + 1));
        if (c === undefined) continue;
        const w = mid.includes(c + 2) ? 3 : 2;
        for (let k = c; k < c + w; k++) { set(fr, k, '*'); reserved[i].add(k); }
        place(fr - 2, c, 'o');
      } else if (kind === 'slide') {
        // Stage 6: the whole floor is slippery ice
        let n2 = 0;
        for (let c = x0 + 1; c <= x0 + W - 1; c++) if (get(fr, c) === '#') { set(fr, c, '='); n2++; }
        if (!n2) continue;
        place(fr - 2, x0 + 3, 'o'); place(fr - 2, x0 + 7, 'o');
      } else if (kind === 'mover') {
        // Stage 6: a sliding ice platform crossing the room 3 rows up, coins above its path
        if (movers.some((m) => m.room === i)) continue;
        let clear = true;
        for (let r = fr - 5; r <= fr - 3 && clear; r++) for (let c = x0 + 1; c <= x0 + W - 1; c++) if (!'.ig'.includes(get(r, c))) { clear = false; break; }
        if (!clear) continue;
        movers.push({ room: i, minCol: x0 + 1, maxCol: x0 + W - 3, row: fr - 3, speed: 50 + Math.floor(rng() * 20) });
        place(fr - 5, x0 + 3, 'o'); place(fr - 5, x0 + 6, 'o');
      } else if (kind === 'quicksand' && y === rh - 1) {
        const c = mid.find((k) => mid.includes(k + 1));
        if (c === undefined) continue;
        const w = mid.includes(c + 2) ? 3 : 2;
        for (let k = c; k < c + w; k++) { set(fr, k, '~'); set(fr + 1, k, '~'); reserved[i].add(k); }
        place(fr - 3, c, 'o');
      } else continue;
      counts[kind] = (counts[kind] || 0) + 1;
    }
    // coins along the floor
    const free = roomFloorCols(i);
    for (let k = 0; k < 3 && free.length; k++) {
      const c = free.splice(Math.floor(rng() * free.length), 1)[0];
      place(fr - (rng() < 0.5 ? 1 : 2), c, 'o');
    }
    if (rng() < opts.fruitChance) place(fr - 2, x0 + 5, rng() < 0.3 ? 'u' : 'f');
  }
  // a coin on every ledge stair, so the vertical routes get used
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) {
    if (get(r, c) === '-' && get(r, c - 1) !== '-' && get(r - 1, c) === '.') set(r - 1, c, 'o');
  }
  // secret rooms behind fake walls hold no coins (see fakesOffRoute above)
  if (opts.fakesOffRoute) fakeEdges.forEach((key) => {
    const [u, v] = key.split('-').map(Number);
    const s = secretRoom(u, v) >= 0 ? v : u, { x, y } = room(s);
    for (let r = y * H + 1; r < floorRow(y); r++) for (let c = x * W + 1; c < (x + 1) * W; c++) if (get(r, c) === 'o') set(r, c, '.');
  });

  // treasures (no RNG, so the maze itself stays the same): crowns in the deepest
  // dead ends, gems in the other dead ends and in rooms behind fake walls
  const treasureRooms = [];
  // dead ends first (deepest first), then other rooms off the route, then the rest
  const spare = [...Array(rw * rh).keys()].filter((i) => i !== start && i !== exit && !leverRooms.has(i));
  const rank = (i) => (adj[i].length === 1 ? 2000 : path.includes(i) ? 0 : 1000) + dist[i];
  const deadEnds = spare.sort((a, b) => rank(b) - rank(a));
  deadEnds.slice(0, opts.crowns || 0).forEach((i) => treasureRooms.push([i, 'Q']));
  deadEnds.slice(opts.crowns || 0, (opts.crowns || 0) + (opts.gems || 0)).forEach((i) => treasureRooms.push([i, '$']));
  fakeEdges.forEach((key) => {
    const [u, v] = key.split('-').map(Number);
    const behind = dist[u] > dist[v] ? u : v;
    if (!treasureRooms.some(([i]) => i === behind) && behind !== exit) treasureRooms.push([behind, '$']);
  });
  let treasuresPlaced = 0;
  treasureRooms.forEach(([i, k]) => {
    const { x, y } = room(i), fr = floorRow(y), x0 = x * W;
    for (const c of [x0 + 5, x0 + 4, x0 + 6, x0 + 3, x0 + 7, x0 + 2, x0 + 8]) {
      if (place(fr - 2, c, k)) { treasuresPlaced++; return; }
      if (place(fr - 3, c, k)) { treasuresPlaced++; return; }
    }
  });

  const level = parsePyramidMap(map, { number: opts.number, title: opts.title, theme: opts.theme, movers: movers.map(({ room: _r, ...m }) => m) });
  level.mazeInfo = { rooms: rw * rh, routeRooms: path.length, storeys: rh, features: counts, gates: gateEdges.length, fakes: fakeEdges.size, treasures: treasuresPlaced,
    loops: loopEdges.size, deadEnds: adj.filter((ns, i) => ns.length === 1 && i !== start && i !== exit).length,
    tour: mazeTour(adj, start, exit) };
  return level;
}

/** 3-1 Pyramid Gate — 6x4 rooms. Mummies, bats, darts, a first lever + gate. */
function buildLevel3_1() {
  return buildPyramidMaze({
    number: '3-1', title: 'Pyramid Gate', seed: 3101, rw: 6, rh: 4,
    gates: 1, fakes: 0, ledgeShafts: 0.3, perRoom: [1, 0.1], fruitChance: 0.2,
    crowns: 1, gems: 3,
    atLeast: { dart: 3, mummy: 2 },
    features: { spikes: 2, mummy: 1, bat: 1, dart: 2 },
  });
}

/** 3-2 Hall of Traps — 7x4 rooms with a few loops. Adds crushers, fake walls
 *  (hiding side rooms only), scarabs, crumbling floors. */
function buildLevel3_2() {
  return buildPyramidMaze({
    number: '3-2', title: 'Hall of Traps', seed: 3207, rw: 7, rh: 4,
    gates: 1, fakes: 2, fakesOffRoute: true, loops: 3, ledgeShafts: 0.4, perRoom: [1, 0.7], fruitChance: 0.15,
    crowns: 1, gems: 4,
    atLeast: { crusher: 4, crumble: 3, scarab: 2 },
    features: { spikes: 2, mummy: 2, scarab: 2, bat: 1, dart: 3, crusher: 3, crumble: 2 },
  });
}

/** 3-3 The Labyrinth — 7x5 rooms with loops. Two levers/gates in sequence,
 *  quicksand cellars, everything denser. */
function buildLevel3_3() {
  return buildPyramidMaze({
    number: '3-3', title: 'The Labyrinth', seed: 3313, rw: 7, rh: 5,
    gates: 2, fakes: 2, fakesOffRoute: true, loops: 4, ledgeShafts: 0.45, perRoom: [1, 0.8], fruitChance: 0.15,
    crowns: 2, gems: 5,
    atLeast: { quicksand: 3, crusher: 4, dart: 4 },
    features: { spikes: 2, mummy: 1, scarab: 2, bat: 1, dart: 3, crusher: 3, crumble: 2, quicksand: 2 },
  });
}

/**
 * 3-4 Mummy Pharaoh — a three-storey trap climb (darts, crusher, ledge stair)
 * into a tall burial chamber with five tiers of ledges. The Pharaoh walks the
 * tiers and teleports between them; the door unlocks once it is stomped 6
 * times and every coin is collected.
 */
function buildLevel3_4() {
  const rows = 30, cols = 40;
  const m = [];
  for (let r = 0; r < rows; r++) m.push(new Array(cols).fill('#'));
  const fill = (r0, r1, c0, c1, k) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) m[r][c] = k; };
  const put = (r, c, k) => { m[r][c] = k; };

  // climb: bottom room (start), middle room, top room
  fill(22, 27, 1, 12, '.'); fill(14, 20, 1, 12, '.'); fill(9, 12, 1, 12, '.');
  fill(20, 27, 10, 10, 'H');                     // ladder bottom -> middle
  put(13, 2, '.'); put(13, 3, '.');              // hole middle -> top
  put(15, 2, '-'); put(15, 3, '-'); put(18, 4, '-'); put(18, 5, '-'); // ledge stair
  // bottom room
  put(27, 2, 'P'); put(27, 13, '<');            // dart fires along the floor from the chamber wall
  put(27, 6, '^'); put(27, 7, '^'); put(24, 6, 'o'); put(24, 7, 'o');
  put(27, 4, 'o'); put(27, 9, 'o'); put(26, 11, 'o'); put(24, 3, 'i'); put(24, 11, 'g');
  // middle room
  put(20, 7, 'm'); put(14, 7, 'T'); put(14, 8, 'T');
  put(20, 2, 'o'); put(17, 4, 'o'); put(14, 2, 'o'); put(20, 9, 'o'); put(19, 12, 'o'); put(16, 11, 'i');
  // top room
  put(12, 5, 'o'); put(12, 7, 'o'); put(12, 9, 'o'); put(12, 11, 'o'); put(10, 7, 'v'); put(10, 1, 'i');

  // burial chamber
  fill(9, 27, 14, 38, '.');
  fill(10, 12, 13, 13, '.');                     // entrance from the top room onto tier E
  const ledge = (r, c0, c1) => fill(r, r, c0, c1, '-');
  ledge(25, 15, 19); ledge(25, 33, 37);          // A
  ledge(22, 22, 30);                             // B
  ledge(19, 15, 19); ledge(19, 33, 37);          // C
  ledge(16, 22, 30);                             // D
  ledge(13, 14, 19); ledge(13, 33, 37);          // E
  // boss + teleport spots (cells where it stands)
  put(26, 30, 'Z');
  put(27, 26, '1'); put(24, 17, '2'); put(24, 35, '3'); put(21, 26, '4'); put(18, 17, '5'); put(18, 35, '6'); put(15, 26, '7');
  // coins: one or two per tier + floor
  [[24, 16], [24, 36], [21, 23], [21, 29], [18, 16], [18, 36], [15, 23], [15, 29], [12, 15], [12, 34], [27, 20], [27, 33]]
    .forEach(([r, c]) => put(r, c, 'o'));
  put(12, 36, 'f'); put(27, 16, 'u');
  // treasures: a crown on the highest right perch, gems on the tiers, one in the climb
  put(12, 37, 'Q'); put(24, 18, '$'); put(18, 34, '$'); put(15, 27, '$'); put(10, 11, '$');
  put(27, 37, 'D');
  put(11, 22, 'i'); put(11, 30, 'i'); put(20, 26, 'g'); put(10, 26, 'g'); put(27, 23, 'r'); put(27, 35, 'r');

  return parsePyramidMap(m, {
    number: '3-4', title: 'Mummy Pharaoh',
    boss: {
      type: 'pharaoh', name: 'Mummy Pharaoh', hint: 'Stomp it 6 times when it is not casting!',
      minCol: 15, maxCol: 37, triggerCol: 15, topRow: 9,
    },
  });
}
