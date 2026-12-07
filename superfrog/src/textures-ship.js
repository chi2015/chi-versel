// ============================================================================
// textures-ship.js — procedural art for Stage 5 (pirate ships): tiles (+
// "tileset-ship" with the same TILE ids), sea, sunset sky, far ships, masts,
// sails, rigging, ship props, cannons, barrels, sail trampolines, rowboats,
// cargo lifts, rats, pirates, parrots, gulls, sharks, chest + pearl treasures
// and the Captain Barnacle boss. Called from generateAllTextures().
// ============================================================================

function generateShipTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  // TILE.GRASS -> deck planks (the walkable top of a ship or pier)
  bake(scene, 'stile-deck', T, T, (g) => {
    g.fillStyle(COLORS.hull, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.deck, 1); g.fillRect(0, 0, T, 10);
    g.fillStyle(COLORS.deckLight, 1); g.fillRect(0, 0, T, 2);
    g.fillStyle(COLORS.deckGap, 1); g.fillRect(0, 10, T, 2); g.fillRect(15, 2, 1, 8);
    g.fillStyle(COLORS.hullTrim, 1); g.fillRect(0, 12, T, 3);
    g.fillStyle(COLORS.hullDark, 1); g.fillRect(0, 15, T, 1); g.fillRect(0, 23, T, 1);
    g.fillStyle(COLORS.hullLight, 0.5); g.fillRect(0, 16, T, 2);
  });
  // TILE.DIRT -> hull planks with nails
  bake(scene, 'stile-hull', T, T, (g) => {
    g.fillStyle(COLORS.hull, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.hullLight, 0.45); g.fillRect(0, 1, T, 2); g.fillRect(0, 17, T, 2);
    g.fillStyle(COLORS.hullDark, 1); g.fillRect(0, 15, T, 1); g.fillRect(0, 31, T, 1);
    g.fillRect(9, 0, 1, 15); g.fillRect(25, 16, 1, 15);
    g.fillStyle(COLORS.iron, 1); g.fillRect(4, 6, 2, 2); g.fillRect(20, 22, 2, 2);
  });
  // TILE.CAVE -> dark inner timbers (hold floors and bulkheads)
  bake(scene, 'stile-timber', T, T, (g) => {
    g.fillStyle(COLORS.hullDark, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.hull, 1); g.fillRect(0, 0, T, 4);
    g.fillStyle(COLORS.holdBackDark, 1); g.fillRect(0, 15, T, 2); g.fillRect(15, 0, 2, T);
    g.fillStyle(COLORS.iron, 1); g.fillRect(5, 6, 3, 3); g.fillRect(24, 22, 3, 3);
  });
  // TILE.ISLAND -> yardarm / gangplank beam with rope lashings (one-way)
  bake(scene, 'stile-beam', T, T, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(0, 1, T, 11);
    g.fillStyle(COLORS.deck, 1); g.fillRect(0, 1, T, 8);
    g.fillStyle(COLORS.deckLight, 1); g.fillRect(0, 1, T, 2);
    g.fillStyle(COLORS.rope, 1); g.fillRect(6, 1, 3, 11); g.fillRect(23, 1, 3, 11);
    g.fillStyle(COLORS.ropeDark, 1); g.fillRect(6, 5, 3, 1); g.fillRect(23, 5, 3, 1); g.fillRect(6, 9, 3, 1); g.fillRect(23, 9, 3, 1);
  });
  // TILE.LADDER -> rope rigging net
  bake(scene, 'stile-rigging', T, T, (g) => {
    g.lineStyle(2, COLORS.ropeDark, 1);
    g.beginPath(); g.moveTo(6, 0); g.lineTo(6, T); g.moveTo(26, 0); g.lineTo(26, T); g.strokePath();
    g.lineStyle(2, COLORS.rope, 1);
    for (let y = 4; y < T; y += 10) { g.beginPath(); g.moveTo(4, y); g.lineTo(28, y); g.strokePath(); }
    g.lineStyle(1, COLORS.rope, 0.8);
    g.beginPath(); g.moveTo(16, 0); g.lineTo(16, T); g.strokePath();
  });
  const keys = [null, 'stile-deck', 'stile-hull', 'stile-timber', 'stile-beam', 'stile-rigging'];
  const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
  keys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
  rt.saveTexture('tileset-ship');
  rt.destroy();

  // dim plank wall seen behind an open hold
  bake(scene, 'hold-back', T, T, (g) => {
    g.fillStyle(COLORS.holdBack, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.holdBackDark, 1); g.fillRect(0, 15, T, 2); g.fillRect(0, 31, T, 1); g.fillRect(12, 0, 1, 15); g.fillRect(27, 16, 1, 15);
    g.fillStyle(COLORS.hullDark, 0.6); g.fillRect(0, 0, T, 1);
  });

  // ---------------------------------------------------------------- sea
  bake(scene, 'sea', T, T, (g) => {
    g.fillStyle(COLORS.sea, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.seaDark, 0.7); g.fillRect(0, 18, T, 14);
    g.lineStyle(2, COLORS.seaLight, 0.55);
    g.beginPath(); g.moveTo(1, 8); g.lineTo(7, 5); g.lineTo(13, 8); g.strokePath();
    g.beginPath(); g.moveTo(17, 22); g.lineTo(23, 19); g.lineTo(29, 22); g.strokePath();
  });
  bake(scene, 'sea-top', T, 10, (g) => {
    g.fillStyle(COLORS.seaLight, 1); g.fillRect(0, 4, T, 6);
    g.fillStyle(COLORS.seaFoam, 1);
    g.fillTriangle(0, 6, 10, 6, 6, 0); g.fillTriangle(16, 6, 26, 6, 22, 1);
  });

  // ---------------------------------------------------------------- background
  bake(scene, 'sky-sea', 960, 540, (g) => {
    const steps = 48;
    const a = Phaser.Display.Color.ValueToColor(COLORS.shipSkyTop);
    const b = Phaser.Display.Color.ValueToColor(COLORS.shipSkyMid);
    const c = Phaser.Display.Color.ValueToColor(COLORS.shipSkyBottom);
    for (let i = 0; i < steps; i++) {
      const half = steps / 2;
      const col = i < half
        ? Phaser.Display.Color.Interpolate.ColorWithColor(a, b, half, i)
        : Phaser.Display.Color.Interpolate.ColorWithColor(b, c, half, i - half);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      g.fillRect(0, Math.floor((540 / steps) * i), 960, Math.ceil(540 / steps) + 1);
    }
  });
  bake(scene, 'sun-sea', 150, 150, (g) => {
    g.fillStyle(0xffe6a0, 0.25); g.fillCircle(75, 75, 74);
    g.fillStyle(0xffd27a, 0.5); g.fillCircle(75, 75, 56);
    g.fillStyle(0xfff0c0, 1); g.fillCircle(75, 75, 42);
  });
  // far ocean band: horizon line, sun glitter, long swells
  bake(scene, 'sea-far-tile', 400, 240, (g) => {
    g.fillStyle(COLORS.seaFar, 1); g.fillRect(0, 20, 400, 220);
    g.fillStyle(COLORS.sea, 1); g.fillRect(0, 70, 400, 170);
    g.fillStyle(COLORS.seaLight, 0.8); g.fillRect(0, 20, 400, 2);
    g.fillStyle(0xfff0c0, 0.7);
    for (let i = 0; i < 26; i++) g.fillRect((i * 97) % 400, 26 + ((i * 41) % 40), 10 + (i % 3) * 6, 2);
    g.fillStyle(COLORS.seaLight, 0.35);
    for (let i = 0; i < 18; i++) g.fillRect((i * 131) % 400, 78 + ((i * 29) % 56), 24, 2);
  });
  // distant ship silhouettes sitting on the horizon (the strip's bottom = horizon)
  bake(scene, 'far-ships-tile', 640, 110, (g) => {
    const ship = (x, s) => {
      g.fillStyle(0x6a5a8a, 0.75);
      g.fillPoints([{ x: x - 40 * s, y: 96 }, { x: x + 40 * s, y: 96 }, { x: x + 30 * s, y: 110 }, { x: x - 32 * s, y: 110 }], true);
      g.fillRect(x - 2 * s, 20 * s + (1 - s) * 90, 3 * s, 80 * s);
      g.fillRect(x - 22 * s, 30 * s + (1 - s) * 90, 3 * s, 66 * s);
      g.fillStyle(0x8a7aa8, 0.6);
      g.fillRect(x - 16 * s, 26 * s + (1 - s) * 90, 30 * s, 30 * s);
      g.fillRect(x - 34 * s, 40 * s + (1 - s) * 90, 24 * s, 26 * s);
    };
    ship(130, 0.9); ship(420, 0.6); ship(560, 0.45);
  });

  // ---------------------------------------------------------------- masts, sails, flags
  bake(scene, 'mast-pole', 14, T, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(0, 0, 14, T);
    g.fillStyle(COLORS.deck, 1); g.fillRect(2, 0, 7, T);
    g.fillStyle(COLORS.deckLight, 0.7); g.fillRect(3, 0, 2, T);
    g.fillStyle(COLORS.iron, 1); g.fillRect(0, 28, 14, 3);
  });
  // sail, billowing to the right; scaled to fit between two yards
  bake(scene, 'sail', 96, 80, (g) => {
    g.fillStyle(COLORS.sailShade, 1);
    g.fillPoints([{ x: 4, y: 2 }, { x: 92, y: 2 }, { x: 96, y: 40 }, { x: 90, y: 78 }, { x: 6, y: 78 }, { x: 0, y: 40 }], true);
    g.fillStyle(COLORS.sailCloth, 1);
    g.fillPoints([{ x: 6, y: 3 }, { x: 88, y: 3 }, { x: 91, y: 40 }, { x: 86, y: 76 }, { x: 8, y: 76 }, { x: 4, y: 40 }], true);
    g.fillStyle(COLORS.sailShade, 0.7); g.fillRect(30, 3, 2, 73); g.fillRect(62, 3, 2, 73);
    g.fillStyle(COLORS.ropeDark, 1); g.fillRect(4, 0, 88, 3);
  });
  bake(scene, 'jolly-flag', 44, 30, (g) => {
    g.fillStyle(0x1a1a1a, 1); g.fillPoints([{ x: 0, y: 0 }, { x: 44, y: 3 }, { x: 40, y: 14 }, { x: 44, y: 27 }, { x: 0, y: 30 }], true);
    g.fillStyle(0xf4f4f4, 1); g.fillCircle(18, 12, 7); g.fillRect(14, 16, 8, 5);
    g.fillStyle(0x1a1a1a, 1); g.fillCircle(15, 11, 2); g.fillCircle(21, 11, 2); g.fillRect(16, 18, 1, 3); g.fillRect(19, 18, 1, 3);
    g.lineStyle(3, 0xf4f4f4, 1);
    g.beginPath(); g.moveTo(8, 21); g.lineTo(28, 27); g.moveTo(28, 21); g.lineTo(8, 27); g.strokePath();
  });
  bake(scene, 'crows-nest', 72, 30, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(4, 0, 64, 26);
    g.fillStyle(COLORS.deck, 1); g.fillRect(6, 2, 60, 22);
    g.fillStyle(COLORS.deckGap, 1); for (let x = 14; x < 66; x += 10) g.fillRect(x, 2, 2, 22);
    g.fillStyle(COLORS.hullTrim, 1); g.fillRect(4, 0, 64, 3); g.fillRect(4, 23, 64, 3);
  });

  // ---------------------------------------------------------------- props (decor)
  bake(scene, 'prop-barrel', 26, 32, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRoundedRect(0, 0, 26, 32, 7);
    g.fillStyle(COLORS.deck, 1); g.fillRoundedRect(2, 1, 22, 30, 6);
    g.fillStyle(COLORS.deckLight, 0.6); g.fillRect(6, 2, 3, 28);
    g.fillStyle(COLORS.iron, 1); g.fillRect(0, 6, 26, 3); g.fillRect(0, 23, 26, 3);
  });
  bake(scene, 'prop-crate', 32, 30, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(0, 0, 32, 30);
    g.fillStyle(COLORS.deck, 1); g.fillRect(3, 3, 26, 24);
    g.lineStyle(4, COLORS.deckDark, 1); g.beginPath(); g.moveTo(3, 3); g.lineTo(29, 27); g.strokePath();
    g.fillStyle(COLORS.deckLight, 0.7); g.fillRect(3, 3, 26, 2);
  });
  bake(scene, 'prop-rope', 30, 14, (g) => {
    g.fillStyle(COLORS.ropeDark, 1); g.fillEllipse(15, 9, 30, 10);
    g.fillStyle(COLORS.rope, 1); g.fillEllipse(15, 8, 26, 8);
    g.lineStyle(1, COLORS.ropeDark, 1); g.strokeEllipse(15, 8, 16, 4);
  });
  bake(scene, 'prop-anchor', 34, 38, (g) => {
    g.fillStyle(COLORS.iron, 1);
    g.lineStyle(4, COLORS.iron, 1); g.strokeCircle(17, 5, 4);
    g.fillRect(15, 8, 4, 26); g.fillRect(8, 12, 18, 3);
    g.lineStyle(4, COLORS.iron, 1); g.beginPath(); g.arc(17, 22, 13, 0.2, Math.PI - 0.2); g.strokePath();
    g.fillTriangle(0, 26, 6, 22, 7, 30); g.fillTriangle(34, 26, 28, 22, 27, 30);
    g.fillStyle(COLORS.ironLight, 0.6); g.fillRect(16, 10, 1, 22);
  });
  bake(scene, 'prop-lantern', 16, 24, (g) => {
    g.fillStyle(COLORS.iron, 1); g.fillRect(4, 0, 8, 3); g.fillRect(2, 3, 12, 3); g.fillRect(2, 20, 12, 4);
    g.fillStyle(0xffd27a, 1); g.fillRect(4, 6, 8, 14);
    g.fillStyle(0xfff4c0, 1); g.fillRect(6, 9, 4, 8);
    g.fillStyle(COLORS.iron, 1); g.fillRect(2, 6, 2, 14); g.fillRect(12, 6, 2, 14);
  });
  bake(scene, 'prop-wheel', 40, 46, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(17, 22, 6, 24);
    g.lineStyle(3, COLORS.deckDark, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath(); g.moveTo(20, 20); g.lineTo(20 + Math.cos(a) * 19, 20 + Math.sin(a) * 19); g.strokePath();
    }
    g.lineStyle(4, COLORS.deck, 1); g.strokeCircle(20, 20, 13);
    g.fillStyle(COLORS.hullTrim, 1); g.fillCircle(20, 20, 4);
  });
  bake(scene, 'prop-glow', 64, 64, (g) => {
    for (let r = 32; r > 0; r -= 4) { g.fillStyle(0xffc860, 0.05); g.fillCircle(32, 32, r); }
  });

  // ---------------------------------------------------------------- cannon + shots
  // faces right; the barrel's mouth is at the right edge
  bake(scene, 'cannon', 44, 30, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(2, 18, 30, 8);
    g.fillStyle(COLORS.deckDark, 1); g.fillCircle(9, 25, 5); g.fillCircle(26, 25, 5);
    g.fillStyle(COLORS.deck, 1); g.fillCircle(9, 25, 3); g.fillCircle(26, 25, 3);
    g.fillStyle(COLORS.iron, 1); g.fillRoundedRect(4, 6, 38, 14, 6); g.fillRect(38, 4, 6, 18);
    g.fillStyle(COLORS.ironLight, 0.7); g.fillRect(8, 8, 28, 2);
    g.fillStyle(0x111111, 1); g.fillCircle(42, 13, 4);
    g.fillStyle(COLORS.ironLight, 1); g.fillRect(16, 6, 2, 14); g.fillRect(28, 6, 2, 14);
  });
  bake(scene, 'cannonball', 16, 16, (g) => {
    g.fillStyle(0x111111, 1); g.fillCircle(8, 8, 7);
    g.fillStyle(COLORS.iron, 1); g.fillCircle(7, 7, 5);
    g.fillStyle(COLORS.ironLight, 1); g.fillCircle(5, 5, 2);
  });
  bake(scene, 'fuse-spark', 14, 14, (g) => {
    g.fillStyle(0xffe066, 1); g.fillTriangle(6, 7, 8, 7, 7, 0); g.fillTriangle(6, 7, 8, 7, 7, 14);
    g.fillTriangle(7, 6, 7, 8, 0, 7); g.fillTriangle(7, 6, 7, 8, 14, 7);
    g.fillStyle(0xff7a20, 1); g.fillCircle(7, 7, 3);
  });
  bake(scene, 'smoke', 32, 26, (g) => {
    g.fillStyle(0xe8e4dc, 0.9); g.fillCircle(10, 15, 9); g.fillCircle(20, 11, 10); g.fillCircle(24, 18, 7);
    g.fillStyle(0xb8b2a8, 0.8); g.fillCircle(14, 19, 6);
  });

  // ---------------------------------------------------------------- rolling barrel + spawner stack
  bake(scene, 'barrel-roll', 26, 26, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillCircle(13, 13, 13);
    g.fillStyle(COLORS.deck, 1); g.fillCircle(13, 13, 11);
    g.lineStyle(2, COLORS.iron, 1); g.strokeCircle(13, 13, 11); g.strokeCircle(13, 13, 6);
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(12, 2, 2, 22); g.fillRect(2, 12, 22, 2);
    g.fillStyle(COLORS.hullTrim, 1); g.fillCircle(13, 13, 2);
  });
  bake(scene, 'barrel-chute', 40, 48, (g) => {
    // a stack of barrels on its side behind a wooden chute
    g.fillStyle(COLORS.deckDark, 1); g.fillCircle(11, 13, 10); g.fillCircle(29, 13, 10); g.fillCircle(20, 30, 10);
    g.fillStyle(COLORS.deck, 1); g.fillCircle(11, 13, 8); g.fillCircle(29, 13, 8); g.fillCircle(20, 30, 8);
    g.lineStyle(2, COLORS.iron, 1); g.strokeCircle(11, 13, 5); g.strokeCircle(29, 13, 5); g.strokeCircle(20, 30, 5);
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(0, 40, 40, 8);
    g.fillStyle(COLORS.deck, 1); g.fillRect(0, 40, 40, 4);
  });
  bake(scene, 'splinters', 36, 20, (g) => {
    g.fillStyle(COLORS.deck, 1);
    [[4, 10, 8, 3], [14, 3, 6, 3], [22, 12, 9, 3], [10, 15, 7, 2], [27, 4, 6, 2]].forEach(([x, y, w, h]) => g.fillRect(x, y, w, h));
    g.fillStyle(COLORS.iron, 1); g.fillRect(16, 9, 10, 2);
  });

  // ---------------------------------------------------------------- sail trampoline (bounce pad, 2 tiles)
  const drawBouncer = (g, squash) => {
    const sy = squash ? 6 : 0;
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(0, 6, 8, 18); g.fillRect(56, 6, 8, 18);
    g.fillStyle(COLORS.deck, 1); g.fillRect(1, 7, 6, 16); g.fillRect(57, 7, 6, 16);
    g.fillStyle(COLORS.iron, 1); g.fillRect(0, 10, 8, 2); g.fillRect(56, 10, 8, 2);
    g.fillStyle(COLORS.sailShade, 1); g.fillPoints([{ x: 6, y: 5 }, { x: 58, y: 5 }, { x: 58, y: 10 + sy }, { x: 32, y: 13 + sy * 1.6 }, { x: 6, y: 10 + sy }], true);
    g.fillStyle(COLORS.sailCloth, 1); g.fillPoints([{ x: 6, y: 4 }, { x: 58, y: 4 }, { x: 58, y: 8 + sy }, { x: 32, y: 10 + sy * 1.6 }, { x: 6, y: 8 + sy }], true);
    g.fillStyle(COLORS.parrotRed, 1); g.fillRect(20, 4 + sy * 0.7, 4, 4); g.fillRect(40, 4 + sy * 0.7, 4, 4);
    g.fillStyle(COLORS.rope, 1); g.fillRect(4, 3, 4, 4); g.fillRect(56, 3, 4, 4);
  };
  bake(scene, 'bouncer', 64, 24, (g) => drawBouncer(g, false));
  bake(scene, 'bouncer-squash', 64, 24, (g) => drawBouncer(g, true));

  // ---------------------------------------------------------------- moving platforms
  bake(scene, 'boat-3', 96, 22, (g) => {
    g.fillStyle(COLORS.hullDark, 1); g.fillPoints([{ x: 0, y: 2 }, { x: 96, y: 2 }, { x: 86, y: 22 }, { x: 10, y: 22 }], true);
    g.fillStyle(COLORS.hull, 1); g.fillPoints([{ x: 3, y: 4 }, { x: 93, y: 4 }, { x: 85, y: 19 }, { x: 11, y: 19 }], true);
    g.fillStyle(COLORS.deck, 1); g.fillRect(0, 1, 96, 5);
    g.fillStyle(COLORS.deckLight, 1); g.fillRect(0, 1, 96, 1);
    g.fillStyle(COLORS.hullTrim, 1); g.fillRect(8, 11, 80, 2);
    g.fillStyle(COLORS.parrotRed, 1); g.fillRect(14, 14, 68, 2);
  });
  [2, 3].forEach((w) => {
    const W = w * T;
    bake(scene, `pallet-${w}`, W, 16, (g) => {
      g.fillStyle(COLORS.deckDark, 1); g.fillRect(0, 0, W, 14);
      for (let x = 1; x < W; x += 12) { g.fillStyle(COLORS.deck, 1); g.fillRect(x, 1, 10, 9); }
      g.fillStyle(COLORS.iron, 1); g.fillRect(0, 10, W, 4);
      g.fillStyle(COLORS.rope, 1); g.fillRect(2, 0, 3, 14); g.fillRect(W - 5, 0, 3, 14);
    });
  });
  // rope a cargo lift hangs from (stretched to the lift's travel, behind it)
  bake(scene, 'lift-rope', 4, T, (g) => {
    g.fillStyle(COLORS.ropeDark, 1); g.fillRect(0, 0, 4, T);
    g.fillStyle(COLORS.rope, 1); g.fillRect(1, 0, 2, T);
    g.fillStyle(COLORS.ropeDark, 1); g.fillRect(1, 6, 2, 2); g.fillRect(1, 22, 2, 2);
  });

  // ---------------------------------------------------------------- rat (crawler re-skin, 32x24)
  const drawRat = (g, f) => {
    const b = f ? 1 : 0;
    g.lineStyle(2, COLORS.ratPink, 1); g.beginPath(); g.moveTo(4, 16); g.lineTo(0, 10 + b * 3); g.strokePath();
    g.fillStyle(COLORS.ratDark, 1); g.fillEllipse(15, 15, 22, 13);
    g.fillStyle(COLORS.rat, 1); g.fillEllipse(15, 14, 19, 10);
    g.fillStyle(COLORS.ratDark, 1); g.fillTriangle(22, 9, 32, 15, 22, 18);
    g.fillStyle(COLORS.ratPink, 1); g.fillCircle(31, 15, 1.6); g.fillCircle(21, 7, 3.5);
    g.fillStyle(COLORS.rat, 1); g.fillCircle(21, 7, 2);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(25, 12, 1.4);
    g.fillStyle(COLORS.ratDark, 1); g.fillRect(9 - b, 19, 3, 4); g.fillRect(19 + b, 19, 3, 4);
    g.fillStyle(COLORS.frogEye, 1); g.fillRect(28, 17, 1, 2);
  };
  bake(scene, 'rat-1', 32, 24, (g) => drawRat(g, 0));
  bake(scene, 'rat-2', 32, 24, (g) => drawRat(g, 1));

  // ---------------------------------------------------------------- deckhand pirate (32x40, faces right)
  const drawPirate = (g, f, lunge) => {
    const b = f ? 2 : 0;
    // legs
    g.fillStyle(COLORS.beard, 1); g.fillRect(10, 30, 5, 10 - b); g.fillRect(18, 30, 5, 8 + b);
    // body: striped shirt + red sash
    g.fillStyle(COLORS.pirateShirt, 1); g.fillRoundedRect(8, 16, 17, 16, 4);
    g.fillStyle(COLORS.parrotBlue, 1); g.fillRect(8, 19, 17, 2); g.fillRect(8, 24, 17, 2);
    g.fillStyle(COLORS.pirateCoat, 1); g.fillRect(8, 27, 17, 4);
    // head + bandana + eyepatch
    g.fillStyle(COLORS.pirateSkin, 1); g.fillCircle(17, 10, 7);
    g.fillStyle(COLORS.pirateCoat, 1); g.fillRect(9, 2, 16, 5); g.fillTriangle(9, 4, 4, 2, 6, 9);
    g.fillStyle(0xffffff, 1); g.fillCircle(14, 4, 1); g.fillCircle(20, 4, 1);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(20, 10, 1.6); g.fillRect(9, 8, 10, 1); g.fillCircle(14, 10, 2.2);
    g.fillStyle(COLORS.beard, 1); g.fillRect(14, 15, 9, 3);
    // arm + cutlass
    const ax = lunge ? 27 : 24;
    g.fillStyle(COLORS.pirateSkin, 1); g.fillCircle(ax, 22 - (lunge ? 4 : 0), 3);
    g.fillStyle(COLORS.hullTrim, 1); g.fillRect(ax - 1, 18 - (lunge ? 4 : 0), 4, 3);
    g.fillStyle(0xdde4ec, 1);
    if (lunge) g.fillTriangle(ax + 1, 14, ax + 5, 16, 32, 4);
    else g.fillTriangle(ax, 18, ax + 4, 18, ax + 3, 2);
  };
  bake(scene, 'pirate-1', 32, 40, (g) => drawPirate(g, 0, false));
  bake(scene, 'pirate-2', 32, 40, (g) => drawPirate(g, 1, false));
  bake(scene, 'pirate-lunge', 32, 40, (g) => drawPirate(g, 1, true));

  // ---------------------------------------------------------------- parrot + gull (flyer re-skins, face right)
  const drawParrot = (g, up) => {
    g.fillStyle(COLORS.parrotBlue, 1); g.fillTriangle(2, 14, 10, 12, 4, 22);
    g.fillStyle(COLORS.parrotRed, 1); g.fillEllipse(16, 13, 18, 12);
    g.fillStyle(COLORS.parrotRed, 1); g.fillCircle(24, 9, 6);
    g.fillStyle(COLORS.parrotYellow, 1); g.fillTriangle(28, 7, 33, 10, 28, 13);
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(25, 7, 2.2);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(25.5, 7, 1);
    g.fillStyle(COLORS.parrot, 1);
    if (up) g.fillTriangle(10, 11, 22, 11, 14, 0);
    else g.fillTriangle(10, 13, 22, 13, 13, 24);
    g.fillStyle(COLORS.parrotBlue, 1);
    if (up) g.fillTriangle(12, 9, 18, 9, 14, 3); else g.fillTriangle(12, 15, 18, 15, 14, 21);
  };
  bake(scene, 'parrot-1', 34, 26, (g) => drawParrot(g, false));
  bake(scene, 'parrot-2', 34, 26, (g) => drawParrot(g, true));
  const drawGull = (g, up) => {
    g.fillStyle(COLORS.gullGrey, 1);
    if (up) { g.fillTriangle(4, 4, 16, 12, 14, 9); g.fillTriangle(30, 4, 18, 12, 20, 9); }
    else { g.fillTriangle(0, 14, 16, 10, 14, 14); g.fillTriangle(34, 14, 18, 10, 20, 14); }
    g.fillStyle(COLORS.gull, 1); g.fillEllipse(17, 12, 16, 8);
    g.fillCircle(25, 9, 4);
    g.fillStyle(COLORS.parrotYellow, 1); g.fillTriangle(28, 9, 34, 10, 28, 11);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(26, 8, 1);
    g.fillStyle(COLORS.gullGrey, 1); g.fillTriangle(6, 12, 10, 10, 9, 15);
  };
  bake(scene, 'gull-1', 34, 20, (g) => drawGull(g, false));
  bake(scene, 'gull-2', 34, 20, (g) => drawGull(g, true));

  // ---------------------------------------------------------------- leaping shark (28x34, points up)
  const drawShark = (g, f) => {
    const s = f ? 2 : -2;
    g.fillStyle(COLORS.sharkDark, 1); g.fillTriangle(14, 24, 4 + s, 34, 24 + s, 34);
    g.fillEllipse(14, 15, 18, 28);
    g.fillStyle(COLORS.shark, 1); g.fillEllipse(13, 14, 15, 25);
    g.fillStyle(COLORS.sharkBelly, 1); g.fillEllipse(17, 15, 6, 20);
    g.fillStyle(COLORS.sharkDark, 1); g.fillTriangle(5, 14, 0, 22, 7, 20); g.fillTriangle(23, 14, 28, 22, 21, 20);
    g.fillTriangle(6, 18, 4, 12, 9, 14);
    // jaws + teeth
    g.fillStyle(COLORS.crimson, 1); g.fillTriangle(9, 3, 19, 3, 14, 10);
    g.fillStyle(COLORS.frogEye, 1); g.fillTriangle(10, 3, 12, 3, 11, 6); g.fillTriangle(16, 3, 18, 3, 17, 6); g.fillTriangle(13, 3, 15, 3, 14, 6);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(9, 11, 1.6); g.fillCircle(19, 11, 1.6);
  };
  bake(scene, 'shark-1', 28, 34, (g) => drawShark(g, 0));
  bake(scene, 'shark-2', 28, 34, (g) => drawShark(g, 1));

  // ---------------------------------------------------------------- treasures
  bake(scene, 'chest-treasure', 28, 24, (g) => {
    g.fillStyle(COLORS.deckDark, 1); g.fillRect(1, 9, 26, 15); g.fillRoundedRect(1, 1, 26, 10, 5);
    g.fillStyle(COLORS.pirateCoat, 1); g.fillRect(3, 11, 22, 11); g.fillRoundedRect(3, 3, 22, 7, 4);
    g.fillStyle(COLORS.gold, 1); g.fillRect(1, 9, 26, 3); g.fillRect(6, 1, 3, 23); g.fillRect(19, 1, 3, 23);
    g.fillStyle(COLORS.goldDark, 1); g.fillRect(12, 12, 4, 5);
    g.fillStyle(0xffe066, 1); g.fillCircle(8, 9, 2); g.fillCircle(14, 8, 2.5); g.fillCircle(20, 9, 2);
    g.fillStyle(0xffffff, 1); g.fillRect(13, 7, 1, 1);
  });
  bake(scene, 'pearl-treasure', 20, 20, (g) => {
    g.fillStyle(COLORS.pearlShade, 1); g.fillCircle(10, 10, 9);
    g.fillStyle(COLORS.pearl, 1); g.fillCircle(9, 9, 7);
    g.fillStyle(0xffffff, 1); g.fillCircle(7, 6, 2.5);
    g.fillStyle(0xffb8e8, 0.5); g.fillCircle(12, 13, 3);
  });

  // ---------------------------------------------------------------- boss: Captain Barnacle (76x80, faces right)
  // mode: 'walk' | 'wind' (cutlass raised, about to charge) | 'aim' (blunderbuss) | 'stun' (dizzy)
  const drawCaptain = (g, mode, f) => {
    const b = f ? 2 : 0;
    // boots + peg leg
    g.fillStyle(COLORS.beard, 1); g.fillRoundedRect(20, 66 - b, 14, 14 + b, 3);
    g.fillStyle(COLORS.deck, 1); g.fillRect(42, 64 + b, 6, 16 - b);
    // coat (wide, navy with gold buttons and trim)
    g.fillStyle(COLORS.captainCoatDark, 1); g.fillRoundedRect(10, 30, 50, 40, 10);
    g.fillStyle(COLORS.captainCoat, 1); g.fillRoundedRect(13, 32, 44, 35, 9);
    g.fillStyle(COLORS.pirateShirt, 1); g.fillTriangle(28, 32, 44, 32, 36, 50);
    g.fillStyle(COLORS.gold, 1); g.fillRect(13, 60, 44, 4);
    [40, 48, 56].forEach((y) => { g.fillCircle(30, y, 2); g.fillCircle(42, y, 2); });
    g.fillStyle(COLORS.pirateCoat, 1); g.fillRect(13, 54, 44, 5);
    // barnacles on the coat
    g.fillStyle(COLORS.sailShade, 1); g.fillCircle(16, 44, 3); g.fillCircle(19, 50, 2); g.fillCircle(54, 38, 2.5);
    g.fillStyle(COLORS.ironLight, 1); g.fillCircle(16, 44, 1); g.fillCircle(54, 38, 1);
    // head + huge beard
    g.fillStyle(COLORS.pirateSkin, 1); g.fillCircle(38, 22, 13);
    g.fillStyle(COLORS.beard, 1); g.fillPoints([{ x: 24, y: 22 }, { x: 54, y: 22 }, { x: 50, y: 40 }, { x: 39, y: 46 }, { x: 28, y: 40 }], true);
    g.fillStyle(COLORS.pirateSkin, 1); g.fillRect(34, 26, 12, 4);
    g.fillStyle(COLORS.crimson, 1); g.fillRect(36, 30, 8, 3);
    // eyes (stunned: spiral X eyes)
    if (mode === 'stun') {
      g.lineStyle(2, COLORS.frogPupil, 1);
      g.beginPath(); g.moveTo(32, 15); g.lineTo(37, 20); g.moveTo(37, 15); g.lineTo(32, 20);
      g.moveTo(42, 15); g.lineTo(47, 20); g.moveTo(47, 15); g.lineTo(42, 20); g.strokePath();
    } else {
      g.fillStyle(COLORS.frogEye, 1); g.fillCircle(44, 18, 3.5);
      g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(45, 18, 1.8);
      g.fillRect(29, 15, 10, 6); g.fillRect(26, 14, 22, 1);
      g.fillStyle(COLORS.frogPupil, 1); g.fillRect(40, 12, 8, 2);
    }
    // tricorn hat with skull badge
    g.fillStyle(0x1a1a1a, 1); g.fillPoints([{ x: 16, y: 12 }, { x: 60, y: 12 }, { x: 52, y: 3 }, { x: 38, y: 0 }, { x: 24, y: 3 }], true);
    g.fillStyle(COLORS.gold, 1); g.fillRect(18, 11, 40, 2);
    g.fillStyle(0xf4f4f4, 1); g.fillCircle(38, 6, 3); g.fillRect(36, 8, 4, 2);
    g.fillStyle(COLORS.parrotRed, 1); g.fillTriangle(16, 12, 6, 2, 12, 14);
    // arms: cutlass / blunderbuss
    g.fillStyle(COLORS.captainCoatDark, 1);
    if (mode === 'wind') {
      g.fillRoundedRect(52, 18, 10, 20, 4);
      g.fillStyle(COLORS.pirateSkin, 1); g.fillCircle(57, 16, 5);
      g.fillStyle(COLORS.gold, 1); g.fillRect(52, 12, 12, 3);
      g.fillStyle(0xdde4ec, 1); g.fillTriangle(55, 12, 61, 12, 74, 2);
    } else if (mode === 'aim') {
      g.fillRoundedRect(46, 38, 18, 10, 4);
      g.fillStyle(COLORS.deckDark, 1); g.fillRect(52, 36, 14, 8);
      g.fillStyle(COLORS.iron, 1); g.fillRect(60, 34, 16, 6); g.fillRect(72, 31, 4, 12);
      g.fillStyle(COLORS.pirateSkin, 1); g.fillCircle(56, 44, 4);
    } else {
      g.fillRoundedRect(52, 36, 10, 20, 4);
      g.fillStyle(COLORS.pirateSkin, 1); g.fillCircle(57, 57, 4.5);
      g.fillStyle(COLORS.gold, 1); g.fillRect(52, 54, 12, 3);
      g.fillStyle(0xdde4ec, 1); g.fillTriangle(59, 58, 63, 58, 72, mode === 'stun' ? 78 : 30);
    }
  };
  bake(scene, 'captain-1', 76, 80, (g) => drawCaptain(g, 'walk', 0));
  bake(scene, 'captain-2', 76, 80, (g) => drawCaptain(g, 'walk', 1));
  bake(scene, 'captain-wind', 76, 80, (g) => drawCaptain(g, 'wind', 0));
  bake(scene, 'captain-aim', 76, 80, (g) => drawCaptain(g, 'aim', 0));
  bake(scene, 'captain-stun', 76, 80, (g) => drawCaptain(g, 'stun', 0));
  bake(scene, 'dizzy', 44, 16, (g) => {
    g.fillStyle(0xffe066, 1);
    [[6, 8], [22, 4], [38, 8]].forEach(([x, y]) => {
      g.fillTriangle(x - 1, y, x + 1, y, x, y - 6); g.fillTriangle(x - 1, y, x + 1, y, x, y + 6);
      g.fillTriangle(x, y - 1, x, y + 1, x - 6, y); g.fillTriangle(x, y - 1, x, y + 1, x + 6, y);
    });
  });
  bake(scene, 'boss-shot', 18, 18, (g) => {
    g.fillStyle(0xff7a20, 0.6); g.fillCircle(9, 9, 9);
    g.fillStyle(0x111111, 1); g.fillCircle(9, 9, 6);
    g.fillStyle(COLORS.ironLight, 1); g.fillCircle(7, 7, 2);
  });
}
