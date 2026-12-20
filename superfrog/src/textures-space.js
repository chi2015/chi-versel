// ============================================================================
// textures-space.js — procedural art for Stage 9 (inside the spaceship): hull
// panel tiles + catwalks (+ "tileset-space" with the same TILE ids), the inner
// wall with see-through windows and the starfield behind it, wall screens,
// lamps, fuel cells, the parked shuttle and the reactor core, space versions of
// the Stage 3 traps (plasma turrets, hydraulic presses, failing floor panels,
// electric coils, terminals + force fields) and of the exit door, conveyor
// belts, laser barriers, gravity fields, hover platforms, the patrol robot,
// cleaner bot and drone, and the Core Sentinel boss. Space versions of shared
// textures are named "<key>-space"; entities pick them up through themeTex().
// Called from generateAllTextures().
// ============================================================================

function generateSpaceTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  const panel = (g, base, light, dark) => {
    g.fillStyle(dark, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(base, 1); g.fillRect(1, 1, 30, 30);
    g.fillStyle(light, 0.8); g.fillRect(1, 1, 30, 2); g.fillRect(1, 1, 2, 30);
    g.fillStyle(dark, 0.7); g.fillRect(1, 29, 30, 2); g.fillRect(29, 1, 2, 30);
    g.fillStyle(dark, 1); g.fillCircle(6, 6, 1.5); g.fillCircle(26, 6, 1.5); g.fillCircle(6, 26, 1.5); g.fillCircle(26, 26, 1.5);
  };
  // TILE.GRASS -> deck plate with a bright tread edge (any panel with air above)
  bake(scene, 'stile-top', T, T, (g) => {
    panel(g, COLORS.spHull, COLORS.spHullLight, COLORS.spHullDark);
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 0, T, 9);
    g.fillStyle(COLORS.spDeck, 1); g.fillRect(0, 0, T, 6);
    g.fillStyle(COLORS.spDeckLight, 1); g.fillRect(0, 0, T, 2);
    g.fillStyle(COLORS.spCyan, 0.9); g.fillRect(4, 7, 8, 1); g.fillRect(20, 7, 8, 1);
  });
  bake(scene, 'stile-hull', T, T, (g) => {
    panel(g, COLORS.spHull, COLORS.spHullLight, COLORS.spHullDark);
    g.fillStyle(COLORS.spHullDark, 0.6); g.fillRect(10, 13, 12, 2); g.fillRect(10, 17, 12, 2);
  });
  bake(scene, 'stile-dark', T, T, (g) => panel(g, COLORS.spHullDark, COLORS.spHull, COLORS.spVoid));
  // TILE.ISLAND -> thin grated catwalk (one-way)
  bake(scene, 'stile-walk', T, T, (g) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 0, T, 10);
    g.fillStyle(COLORS.spDeck, 1); g.fillRect(0, 0, T, 4);
    g.fillStyle(COLORS.spDeckLight, 1); g.fillRect(0, 0, T, 1);
    g.fillStyle(COLORS.spHullLight, 1); for (let x = 2; x < T; x += 6) g.fillRect(x, 5, 3, 3);
    g.fillStyle(COLORS.spCyan, 0.6); g.fillRect(0, 10, T, 1);
  });
  bake(scene, 'stile-ladder', T, T, (g) => {
    g.fillStyle(COLORS.spHullLight, 1); g.fillRect(6, 0, 3, T); g.fillRect(23, 0, 3, T);
    for (let y = 3; y < T; y += 8) g.fillRect(6, y, 20, 2);
  });
  {
    const keys = [null, 'stile-top', 'stile-hull', 'stile-dark', 'stile-walk', 'stile-ladder'];
    const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
    keys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
    rt.saveTexture('tileset-space');
    rt.destroy();
  }

  // ---------------------------------------------------------------- stars, inner wall with open windows
  bake(scene, 'space-stars', 256, 256, (g) => {
    g.fillStyle(COLORS.spVoid, 1); g.fillRect(0, 0, 256, 256);
    g.fillStyle(0x2a1f5a, 0.35); g.fillEllipse(80, 90, 150, 70);
    g.fillStyle(0x14506a, 0.3); g.fillEllipse(180, 180, 130, 60);
    for (let i = 0; i < 90; i++) {
      const x = (i * 97 + (i % 3) * 31) % 256, y = (i * 53 + (i % 7) * 37) % 256, big = i % 9 === 0;
      g.fillStyle(i % 5 === 0 ? 0xffe8b0 : i % 4 === 0 ? 0xa8d8ff : 0xffffff, big ? 1 : 0.65);
      g.fillRect(x, y, big ? 2 : 1, big ? 2 : 1);
    }
  });
  // 320x256: everything but the two windows is painted, so the starfield shows through them
  bake(scene, 'space-bg', 320, 256, (g) => {
    const W = 320, H = 256, wx = 40, ww = 112, wy = 60, wh = 64;
    g.fillStyle(COLORS.spWall, 1);
    g.fillRect(0, 0, W, wy); g.fillRect(0, wy + wh, W, H - wy - wh);
    g.fillRect(0, wy, wx, wh); g.fillRect(wx + ww, wy, W - wx - ww, wh);
    // seams, ribs
    g.fillStyle(COLORS.spWallDark, 1);
    g.fillRect(0, 30, W, 2); g.fillRect(0, 150, W, 2); g.fillRect(0, 212, W, 2);
    [20, 172, 236, 300].forEach((x) => g.fillRect(x, 0, 2, H));
    g.fillRect(wx - 6, wy - 6, ww + 12, 6); g.fillRect(wx - 6, wy + wh, ww + 12, 6);
    g.fillRect(wx - 6, wy, 6, wh); g.fillRect(wx + ww, wy, 6, wh); g.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    g.fillStyle(COLORS.spWallLight, 1);
    g.fillRect(0, 32, W, 1); g.fillRect(0, 152, W, 1); g.fillRect(0, 214, W, 1);
    g.fillRect(wx - 6, wy - 7, ww + 12, 1); g.fillRect(wx - 6, wy + wh + 6, ww + 12, 1);
    // pipes and a vent
    g.fillStyle(COLORS.spWallLight, 0.7); g.fillRect(0, 226, W, 7); g.fillStyle(COLORS.spWallDark, 1); g.fillRect(0, 231, W, 2);
    g.fillRect(188, 70, 36, 44);
    g.fillStyle(COLORS.spWallLight, 1); for (let y = 75; y < 112; y += 7) g.fillRect(191, y, 30, 2);
    g.fillStyle(COLORS.spWallDark, 1); g.fillRect(250, 168, 36, 24);
    g.fillStyle(COLORS.spCyan, 0.35); g.fillRect(254, 172, 12, 3); g.fillRect(254, 178, 20, 3); g.fillStyle(COLORS.spRed, 0.4); g.fillCircle(280, 186, 2);
  });

  // ---------------------------------------------------------------- decor
  bake(scene, 'space-lamp', 34, 20, (g) => {
    g.fillStyle(0xbfeaff, 0.12); g.fillEllipse(17, 10, 34, 20);
    g.fillStyle(COLORS.spHullDark, 1); g.fillRoundedRect(6, 5, 22, 10, 4);
    g.fillStyle(0xdff6ff, 1); g.fillRoundedRect(8, 7, 18, 6, 3);
  });
  bake(scene, 'space-screen', 44, 32, (g) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRoundedRect(0, 0, 44, 32, 4);
    g.fillStyle(0x06202a, 1); g.fillRect(3, 3, 38, 26);
    g.lineStyle(1, COLORS.spCyan, 0.35); g.strokeCircle(14, 16, 9); g.strokeCircle(14, 16, 5);
    g.fillStyle(COLORS.spCyan, 1); g.fillCircle(17, 12, 1.5);
    g.fillStyle(COLORS.spCyan, 0.8); [[28, 20], [32, 14], [36, 9]].forEach(([x, y]) => g.fillRect(x, y, 3, 27 - y));
  });
  bake(scene, 'space-cells', 30, 28, (g) => {
    [[1, 0], [15, 0]].forEach(([x]) => {
      g.fillStyle(COLORS.spHullDark, 1); g.fillRoundedRect(x, 2, 14, 26, 4);
      g.fillStyle(COLORS.spYellow, 1); g.fillRect(x + 2, 8, 10, 14);
      g.fillStyle(COLORS.spHullDark, 1); g.fillTriangle(x + 8, 9, x + 4, 16, x + 8, 15); g.fillTriangle(x + 6, 21, x + 10, 14, x + 6, 15);
    });
  });
  // parked shuttle behind the hangar catwalks (dim, background)
  bake(scene, 'space-shuttle', 300, 120, (g) => {
    g.fillStyle(COLORS.spWallDark, 1); g.fillRect(70, 100, 8, 20); g.fillRect(210, 100, 8, 20);
    g.fillStyle(0x56627c, 1);
    g.fillPoints([{ x: 6, y: 78 }, { x: 60, y: 44 }, { x: 150, y: 34 }, { x: 262, y: 40 }, { x: 292, y: 60 }, { x: 292, y: 96 }, { x: 40, y: 102 }], true);
    g.fillStyle(0x6f7d9a, 1); g.fillPoints([{ x: 22, y: 72 }, { x: 64, y: 48 }, { x: 150, y: 38 }, { x: 258, y: 44 }, { x: 258, y: 58 }, { x: 60, y: 72 }], true);
    g.fillStyle(0x1c5a74, 1); g.fillPoints([{ x: 36, y: 66 }, { x: 66, y: 50 }, { x: 98, y: 46 }, { x: 98, y: 62 }], true);
    g.fillStyle(0x444f68, 1); g.fillPoints([{ x: 190, y: 42 }, { x: 240, y: 4 }, { x: 276, y: 4 }, { x: 262, y: 44 }], true);
    g.fillStyle(0x7a3030, 1); g.fillRect(110, 74, 130, 5);
    g.fillStyle(0x2c3346, 1); g.fillRect(288, 62, 12, 30);
  });
  // the reactor core: drawn over a 5x9-tile hull block
  bake(scene, 'space-reactor', 5 * T, 9 * T, (g) => {
    const W = 5 * T, H = 9 * T;
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 0, W, H);
    g.fillStyle(COLORS.spHull, 1); g.fillRect(4, 4, W - 8, H - 8);
    g.fillStyle(0x04161e, 1); g.fillRoundedRect(38, 30, W - 76, H - 60, 24);
    g.fillStyle(COLORS.spCyan, 0.25); g.fillRoundedRect(44, 38, W - 88, H - 76, 20);
    g.fillStyle(COLORS.spCyan, 0.55); g.fillRoundedRect(58, 48, W - 116, H - 96, 14);
    g.fillStyle(0xeaffff, 0.9); g.fillRoundedRect(71, 60, W - 142, H - 120, 8);
    g.fillStyle(COLORS.spHullLight, 1); for (let y = 52; y < H - 40; y += 44) { g.fillRect(20, y, W - 40, 8); g.fillStyle(COLORS.spHullDark, 1); g.fillRect(20, y + 8, W - 40, 3); g.fillStyle(COLORS.spHullLight, 1); }
    g.fillStyle(COLORS.spDeckLight, 1); g.fillRect(0, 0, W, 3);
    g.fillStyle(COLORS.spYellow, 1); for (let x = 4; x < W - 10; x += 24) g.fillPoints([{ x, y: 14 }, { x: x + 10, y: 14 }, { x: x + 16, y: 6 }, { x: x + 6, y: 6 }], true);
  });

  // ---------------------------------------------------------------- exit door: an airlock
  const airlock = (g, open) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRoundedRect(0, 0, 40, 64, { tl: 10, tr: 10, bl: 0, br: 0 });
    g.fillStyle(COLORS.spHullLight, 1); g.fillRoundedRect(2, 2, 36, 62, { tl: 9, tr: 9, bl: 0, br: 0 });
    g.fillStyle(open ? 0x0a3040 : COLORS.spHullDark, 1); g.fillRoundedRect(6, 12, 28, 52, { tl: 6, tr: 6, bl: 0, br: 0 });
    if (open) {
      g.fillStyle(COLORS.spCyan, 0.3); g.fillRect(10, 16, 20, 48); g.fillStyle(0xeaffff, 0.5); g.fillRect(15, 20, 10, 44);
    } else {
      g.fillStyle(COLORS.spDeck, 1); g.fillRect(8, 15, 11, 49); g.fillRect(21, 15, 11, 49);
      g.fillStyle(COLORS.spYellow, 1); g.fillRect(8, 38, 24, 5);
      g.fillStyle(COLORS.spHullDark, 1); for (let x = 9; x < 32; x += 8) g.fillRect(x, 38, 4, 5);
    }
    g.fillStyle(open ? 0x40ff80 : COLORS.spRed, 1); g.fillCircle(20, 7, 3);
  };
  bake(scene, 'door-locked-space', 40, 64, (g) => airlock(g, false));
  bake(scene, 'door-open-space', 40, 64, (g) => airlock(g, true));

  // ---------------------------------------------------------------- space versions of shared trap textures
  // electric coils
  bake(scene, 'spike-space', T, 16, (g) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 11, T, 5);
    g.fillStyle(COLORS.spYellow, 1); for (let x = 1; x < T; x += 8) g.fillRect(x, 13, 4, 2);
    for (let i = 0; i < 3; i++) {
      const x = 5 + i * 11;
      g.fillStyle(COLORS.spHullLight, 1); g.fillRect(x - 2, 5, 4, 7); g.fillStyle(0xdffcff, 1); g.fillCircle(x, 4, 2.5);
    }
    g.lineStyle(2, COLORS.spCyan, 1);
    g.beginPath(); g.moveTo(5, 3); g.lineTo(9, 7); g.lineTo(11, 2); g.lineTo(16, 4); g.lineTo(20, 8); g.lineTo(22, 2); g.lineTo(27, 4); g.strokePath();
  });
  bake(scene, 'dart-trap-space', T, T, (g) => {
    panel(g, COLORS.spHull, COLORS.spHullLight, COLORS.spHullDark);
    g.fillStyle(COLORS.spHullDark, 1); g.fillCircle(14, 17, 11);
    g.fillStyle(COLORS.spDeck, 1); g.fillCircle(14, 17, 8);
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(14, 13, 18, 8);
    g.fillStyle(COLORS.spRed, 1); g.fillRect(16, 16, 14, 2); g.fillCircle(12, 15, 2);
  });
  bake(scene, 'dart-space', 22, 6, (g) => {
    g.fillStyle(COLORS.spRed, 0.6); g.fillRoundedRect(0, 0, 22, 6, 3);
    g.fillStyle(0xffd8d0, 1); g.fillRoundedRect(6, 2, 14, 2, 1);
  });
  // hydraulic press (crusher) + its piston rod
  bake(scene, 'crusher-space', T, T, (g) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.spDeck, 1); g.fillRect(1, 1, 30, 20);
    g.fillStyle(COLORS.spDeckLight, 1); g.fillRect(1, 1, 30, 2);
    g.fillStyle(COLORS.spYellow, 1); g.fillRect(0, 21, T, 8);
    g.fillStyle(COLORS.spHullDark, 1); for (let x = 0; x < T; x += 16) g.fillPoints([{ x, y: 29 }, { x: x + 8, y: 29 }, { x: x + 14, y: 21 }, { x: x + 6, y: 21 }], true);
    g.fillStyle(COLORS.spHullLight, 1); g.fillRect(0, 29, T, 3);
  });
  bake(scene, 'chain-space', 6, 8, (g) => {
    g.fillStyle(COLORS.spHullLight, 1); g.fillRect(0, 0, 6, 8); g.fillStyle(0xffffff, 0.6); g.fillRect(1, 0, 2, 8);
  });
  // failing floor panel (crumbling one-way block)
  const failing = (g, hot) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 0, T, 12);
    g.fillStyle(hot ? 0x8a3a30 : 0x6a6250, 1); g.fillRect(1, 1, 30, 8);
    g.fillStyle(COLORS.spYellow, 1); for (let x = 2; x < T - 4; x += 10) g.fillPoints([{ x, y: 8 }, { x: x + 4, y: 8 }, { x: x + 8, y: 2 }, { x: x + 4, y: 2 }], true);
    g.fillStyle(hot ? COLORS.spRed : COLORS.spCyan, 1); g.fillRect(3, 10, 5, 2); g.fillRect(24, 10, 5, 2);
    if (hot) { g.lineStyle(2, COLORS.spVoid, 1); g.beginPath(); g.moveTo(9, 0); g.lineTo(13, 6); g.lineTo(10, 12); g.moveTo(23, 0); g.lineTo(19, 6); g.lineTo(22, 12); g.strokePath(); }
  };
  bake(scene, 'crumble-space', T, T, (g) => failing(g, false));
  bake(scene, 'crumble-crack-space', T, T, (g) => failing(g, true));
  // terminals (levers) and force fields (gates), one colour per letter
  [['a', COLORS.spYellow], ['b', COLORS.spCyan], ['c', COLORS.spRed]].forEach(([id, color]) => {
    const terminal = (g, on) => {
      g.fillStyle(COLORS.spHullDark, 1); g.fillRect(8, 14, 8, 12); g.fillRect(4, 23, 16, 3);
      g.fillStyle(COLORS.spDeck, 1); g.fillRoundedRect(1, 0, 22, 16, 3);
      g.fillStyle(on ? 0x0c5a2c : 0x10141f, 1); g.fillRect(3, 2, 18, 12);
      g.fillStyle(on ? 0x60ff90 : color, 1);
      if (on) { g.fillRect(6, 7, 4, 4); g.fillRect(9, 4, 8, 3); } else { g.fillRect(6, 4, 12, 3); g.fillRect(6, 9, 5, 3); g.fillRect(13, 9, 5, 3); }
    };
    bake(scene, `lever-off-${id}-space`, 24, 26, (g) => terminal(g, false));
    bake(scene, `lever-on-${id}-space`, 24, 26, (g) => terminal(g, true));
    bake(scene, `gate-${id}-space`, T, T, (g) => {
      g.fillStyle(color, 0.28); g.fillRect(4, 0, 24, T);
      g.fillStyle(color, 0.85); g.fillRect(4, 0, 2, T); g.fillRect(26, 0, 2, T);
      g.fillStyle(0xffffff, 0.45); for (let y = 2; y < T; y += 8) g.fillRect(8, y, 16, 1);
      g.lineStyle(1, color, 0.8); g.beginPath(); g.moveTo(16, 0); g.lineTo(10, 8); g.lineTo(22, 16); g.lineTo(10, 24); g.lineTo(16, 32); g.strokePath();
    });
  });

  // ---------------------------------------------------------------- new mechanics
  // conveyor surface (scrolled; chevrons point right, flipped for belts moving left)
  bake(scene, 'space-belt', T, 12, (g) => {
    g.fillStyle(0x1b1f2a, 1); g.fillRect(0, 0, T, 12);
    g.fillStyle(0x3a4152, 1); g.fillRect(0, 0, T, 2); g.fillRect(0, 10, T, 2);
    g.fillStyle(COLORS.spYellow, 1);
    [2, 18].forEach((x) => { g.fillPoints([{ x, y: 3 }, { x: x + 4, y: 3 }, { x: x + 9, y: 6 }, { x: x + 4, y: 9 }, { x, y: 9 }, { x: x + 5, y: 6 }], true); });
  });
  bake(scene, 'laser-emitter', 24, 12, (g) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 0, 24, 7);
    g.fillStyle(COLORS.spDeck, 1); g.fillRect(2, 1, 20, 4);
    g.fillStyle(COLORS.spRed, 1); g.fillRect(8, 6, 8, 5);
  });
  bake(scene, 'laser-beam', 12, 16, (g) => {
    g.fillStyle(COLORS.spRed, 0.3); g.fillRect(0, 0, 12, 16);
    g.fillStyle(COLORS.spRed, 0.9); g.fillRect(3, 0, 6, 16);
    g.fillStyle(0xfff0ec, 1); g.fillRect(5, 0, 2, 16);
  });
  // gravity field: faint glow with arrows drifting up (scrolled)
  bake(scene, 'grav-field', T, 64, (g) => {
    g.fillStyle(COLORS.spGrav, 0.14); g.fillRect(0, 0, T, 64);
    g.fillStyle(COLORS.spGrav, 0.55); g.fillPoints([{ x: 16, y: 8 }, { x: 25, y: 18 }, { x: 25, y: 22 }, { x: 16, y: 13 }, { x: 7, y: 22 }, { x: 7, y: 18 }], true);
    g.fillStyle(0xffffff, 0.5); g.fillRect(5, 40, 2, 6); g.fillRect(24, 50, 2, 6); g.fillRect(15, 34, 1, 5);
  });
  bake(scene, 'grav-pad', T, 6, (g) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(0, 1, T, 5);
    g.fillStyle(COLORS.spGrav, 1); g.fillRect(2, 1, T - 4, 3);
    g.fillStyle(0xffffff, 0.8); g.fillRect(6, 1, T - 12, 1);
  });
  bake(scene, 'hover-2', 2 * T, 18, (g) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRoundedRect(0, 1, 2 * T, 11, 4);
    g.fillStyle(COLORS.spDeck, 1); g.fillRoundedRect(1, 1, 2 * T - 2, 7, 3);
    g.fillStyle(COLORS.spDeckLight, 1); g.fillRect(4, 1, 2 * T - 8, 2);
    g.fillStyle(COLORS.spCyan, 0.9); g.fillEllipse(14, 14, 16, 5); g.fillEllipse(50, 14, 16, 5);
    g.fillStyle(0xffffff, 0.8); g.fillEllipse(14, 13, 8, 2); g.fillEllipse(50, 13, 8, 2);
  });

  // ---------------------------------------------------------------- patrol robot (mummy-style walker, 28x34, faces right)
  const drawRobot = (g, f) => {
    const b = f ? 2 : 0;
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(8 - b / 2, 27, 5, 7); g.fillRect(15 + b / 2, 27, 5, 7);
    g.fillStyle(COLORS.spOrangeDark, 1); g.fillRoundedRect(5, 13, 18, 15, 4);
    g.fillStyle(COLORS.spOrange, 1); g.fillRoundedRect(6, 14, 15, 11, 3);
    g.fillStyle(COLORS.spYellow, 1); g.fillRect(9, 20, 9, 2);
    g.fillStyle(COLORS.spHullLight, 1); g.fillRoundedRect(7, 3, 15, 10, 4);
    g.fillStyle(0x10141f, 1); g.fillRect(12, 6, 10, 4);
    g.fillStyle(COLORS.spRed, 1); g.fillRect(16 + b / 2, 6, 4, 4);
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(12, 0, 2, 4); g.fillStyle(COLORS.spRed, 1); g.fillCircle(13, 1, 1.5);
    g.fillStyle(COLORS.spHullLight, 1); g.fillRect(20, 16 + b, 7, 3); g.fillRect(25, 14 + b, 3, 2); g.fillRect(25, 19 + b, 3, 2);
  };
  bake(scene, 'robot-1', 28, 34, (g) => drawRobot(g, 0));
  bake(scene, 'robot-2', 28, 34, (g) => drawRobot(g, 1));
  // ---------------------------------------------------------------- cleaner bot (crawler, 32x24)
  const drawVac = (g, f) => {
    g.fillStyle(COLORS.spHullDark, 1); g.fillRoundedRect(3, 12, 26, 9, 4);
    g.fillStyle(0xe6ecf4, 1); g.fillRoundedRect(4, 9, 24, 9, 5);
    g.fillStyle(COLORS.spCyan, 1); g.fillRect(4, 16, 24, 2);
    g.fillStyle(0x10141f, 1); g.fillRoundedRect(18, 11, 8, 4, 2); g.fillStyle(COLORS.spRed, 1); g.fillRect(f ? 22 : 20, 12, 2, 2);
    g.fillStyle(COLORS.spHullDark, 1); g.fillCircle(9, 21, 3); g.fillCircle(23, 21, 3);
    g.fillStyle(COLORS.spYellow, 1); g.fillRect(f ? 28 : 27, 19, 4, 4);
  };
  bake(scene, 'vacbot-1', 32, 24, (g) => drawVac(g, 0));
  bake(scene, 'vacbot-2', 32, 24, (g) => drawVac(g, 1));
  // ---------------------------------------------------------------- drone (flyer, 32x24)
  const drawDrone = (g, f) => {
    g.fillStyle(COLORS.spHullLight, 0.8); g.fillEllipse(6, 4, f ? 12 : 6, 3); g.fillEllipse(26, 4, f ? 6 : 12, 3);
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(5, 4, 2, 6); g.fillRect(25, 4, 2, 6); g.fillRect(5, 8, 22, 3);
    g.fillStyle(COLORS.spPurple, 1); g.fillEllipse(16, 13, 18, 13);
    g.fillStyle(0xc8a8f0, 0.8); g.fillEllipse(14, 9, 8, 3);
    g.fillStyle(0x10141f, 1); g.fillCircle(20, 14, 4); g.fillStyle(COLORS.spRed, 1); g.fillCircle(21, 14, 2);
    g.fillStyle(COLORS.spCyan, f ? 0.9 : 0.5); g.fillTriangle(12, 19, 18, 19, 15, f ? 24 : 22);
  };
  bake(scene, 'drone-1', 32, 24, (g) => drawDrone(g, 0));
  bake(scene, 'drone-2', 32, 24, (g) => drawDrone(g, 1));

  // ---------------------------------------------------------------- boss: Core Sentinel (88x76, faces right)
  // mode: 'idle' | 'aim' (eye glowing) | 'fire' (barrel out) | 'hot' (overheated: hatch open, eye dim)
  const drawSentinel = (g, mode) => {
    const hot = mode === 'hot';
    // side pods
    g.fillStyle(COLORS.spHullDark, 1); g.fillRoundedRect(2, 26, 18, 30, 6); g.fillRoundedRect(68, 26, 18, 30, 6);
    g.fillStyle(COLORS.spDeck, 1); g.fillRoundedRect(4, 28, 13, 24, 5); g.fillRoundedRect(70, 28, 13, 24, 5);
    g.fillStyle(hot ? 0x3a4152 : COLORS.spCyan, 1); g.fillRect(6, 54, 10, 5); g.fillRect(72, 54, 10, 5);
    // body
    g.fillStyle(COLORS.spHullDark, 1); g.fillCircle(44, 42, 31);
    g.fillStyle(hot ? 0x7a4a48 : COLORS.spHullLight, 1); g.fillCircle(44, 41, 28);
    g.fillStyle(hot ? 0xa06058 : 0xc4d0e4, 1); g.fillEllipse(36, 26, 26, 12);
    g.fillStyle(COLORS.spHullDark, 1); g.fillRect(16, 56, 56, 3);
    g.fillStyle(COLORS.spYellow, 1); for (let x = 24; x < 62; x += 10) g.fillRect(x, 61, 5, 3);
    // eye
    g.fillStyle(0x10141f, 1); g.fillCircle(54, 41, 15);
    const eye = hot ? 0x5a2a2a : mode === 'idle' ? COLORS.spRed : 0xffd040;
    g.fillStyle(eye, 0.45); g.fillCircle(55, 41, 12);
    g.fillStyle(eye, 1); g.fillCircle(56, 41, mode === 'idle' ? 6 : hot ? 5 : 9);
    if (!hot) { g.fillStyle(0xffffff, 0.9); g.fillCircle(58, 38, 2); }
    if (mode === 'fire') { g.fillStyle(COLORS.spHullDark, 1); g.fillRect(64, 34, 22, 14); g.fillStyle(COLORS.spRed, 1); g.fillRect(80, 37, 8, 8); }
    if (hot) {
      // cooling hatch open on top: stomp here
      g.fillStyle(0xff9030, 1); g.fillRect(32, 10, 24, 5);
      g.fillStyle(COLORS.spHullDark, 1); g.fillPoints([{ x: 28, y: 13 }, { x: 32, y: 13 }, { x: 24, y: 1 }, { x: 20, y: 3 }], true); g.fillPoints([{ x: 60, y: 13 }, { x: 56, y: 13 }, { x: 64, y: 1 }, { x: 68, y: 3 }], true);
    } else { g.fillStyle(COLORS.spHullDark, 1); g.fillRect(34, 10, 20, 4); g.fillRect(43, 2, 2, 9); g.fillStyle(COLORS.spRed, 1); g.fillCircle(44, 3, 3); }
  };
  ['idle', 'aim', 'fire', 'hot'].forEach((mode) => bake(scene, `sentinel-${mode}`, 88, 76, (g) => drawSentinel(g, mode)));
  bake(scene, 'sentinel-shield', 108, 96, (g) => {
    g.fillStyle(COLORS.spCyan, 0.13); g.fillEllipse(54, 48, 106, 94);
    g.lineStyle(2, COLORS.spCyan, 0.75); g.strokeEllipse(54, 48, 104, 92);
    g.lineStyle(1, 0xffffff, 0.5); g.strokeEllipse(54, 48, 98, 86);
  });
  bake(scene, 'plasma-orb', 20, 20, (g) => {
    g.fillStyle(COLORS.spPurple, 0.35); g.fillCircle(10, 10, 10);
    g.fillStyle(COLORS.spPurple, 1); g.fillCircle(10, 10, 6); g.fillStyle(0xffffff, 0.95); g.fillCircle(9, 9, 3);
  });
  // floor laser (tiled sideways)
  bake(scene, 'floor-laser', 16, 36, (g) => {
    g.fillStyle(COLORS.spRed, 0.3); g.fillRect(0, 0, 16, 36);
    g.fillStyle(COLORS.spRed, 0.85); g.fillRect(0, 7, 16, 22); g.fillStyle(0xfff0ec, 1); g.fillRect(0, 14, 16, 8);
  });
}
