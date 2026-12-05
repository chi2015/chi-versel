// ============================================================================
// textures-pyramid.js — procedural art for Stage 3 (inside the pyramid):
// tiles (+ "tileset-pyramid" with the same TILE ids), the back wall, torches,
// glyph panels, urns, traps (dart faces, darts, crushers, levers, gates, fake
// walls), mummies, bats, scarabs and the Mummy Pharaoh boss.
// Called from generateAllTextures().
// ============================================================================

function generatePyramidTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  const bricks = (g, base, light, dark, mortar) => {
    g.fillStyle(base, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(mortar, 0.9);
    g.fillRect(0, 15, T, 2); g.fillRect(0, 31, T, 1);
    g.fillRect(20, 0, 2, 15); g.fillRect(8, 17, 2, 15);
    g.fillStyle(light, 0.55); g.fillRect(0, 0, 20, 2); g.fillRect(22, 0, 10, 2); g.fillRect(10, 17, 22, 2); g.fillRect(0, 17, 8, 2);
    g.fillStyle(dark, 0.5); g.fillRect(0, 12, 20, 3); g.fillRect(22, 12, 10, 3); g.fillRect(0, 28, 8, 3); g.fillRect(10, 28, 22, 3);
    noiseDots(g, T, T, 10, dark, 0.45);
  };
  // TILE.DIRT -> pyramid brick
  bake(scene, 'ptile-brick', T, T, (g) => bricks(g, COLORS.pyrBrick, COLORS.pyrBrickLight, COLORS.pyrBrickDark, COLORS.pyrMortar));
  // TILE.GRASS -> brick with a lit, worn walking edge
  bake(scene, 'ptile-top', T, T, (g) => {
    bricks(g, COLORS.pyrBrick, COLORS.pyrBrickLight, COLORS.pyrBrickDark, COLORS.pyrMortar);
    g.fillStyle(COLORS.pyrBrickLight, 1); g.fillRect(0, 0, T, 5);
    g.fillStyle(COLORS.sandLight, 1); g.fillRect(0, 0, T, 2);
    g.fillStyle(COLORS.pyrBrickDark, 1); g.fillRect(0, 5, T, 1);
  });
  // TILE.CAVE -> dark carved block
  bake(scene, 'ptile-deep', T, T, (g) => {
    bricks(g, COLORS.pyrBrickDark, COLORS.pyrBrick, COLORS.pyrMortar, COLORS.pyrMortar);
  });
  // TILE.ISLAND -> stone slab ledge (one-way)
  bake(scene, 'ptile-ledge', T, T, (g) => {
    g.fillStyle(COLORS.stoneDark, 1); g.fillRect(0, 1, T, 12);
    g.fillStyle(COLORS.stone, 1); g.fillRect(0, 1, T, 9);
    g.fillStyle(COLORS.pyrBrickLight, 0.8); g.fillRect(0, 1, T, 2);
    g.fillStyle(COLORS.stoneDark, 1); g.fillRect(15, 3, 1, 7);
    g.fillStyle(COLORS.stoneDark, 0.9); g.fillRect(4, 13, 6, 4); g.fillRect(T - 10, 13, 6, 4);
  });
  // TILE.LADDER -> rope ladder (same look as the desert one)
  bake(scene, 'ptile-rope', T, T, (g) => {
    g.fillStyle(COLORS.ropeDark, 1);
    g.fillRect(5, 0, 3, T); g.fillRect(T - 8, 0, 3, T);
    g.fillStyle(COLORS.rope, 1);
    for (let y = 3; y < T; y += 8) { g.fillRect(6, y, T - 12, 3); g.fillRect(9, y + 3, T - 18, 1); }
  });
  const keys = [null, 'ptile-top', 'ptile-brick', 'ptile-deep', 'ptile-ledge', 'ptile-rope'];
  const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
  keys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
  rt.saveTexture('tileset-pyramid');
  rt.destroy();

  // fake wall: the brick look plus a faint diagonal crack — the only hint
  bake(scene, 'fake-wall', T, T, (g) => {
    bricks(g, COLORS.pyrBrick, COLORS.pyrBrickLight, COLORS.pyrBrickDark, COLORS.pyrMortar);
    g.lineStyle(1, COLORS.pyrMortar, 0.75);
    g.beginPath(); g.moveTo(24, 3); g.lineTo(19, 10); g.lineTo(22, 15); g.lineTo(14, 24); g.strokePath();
  });

  // ---------------------------------------------------------------- back wall (parallax)
  bake(scene, 'pyr-bg', 128, 128, (g) => {
    g.fillStyle(COLORS.pyrBg, 1); g.fillRect(0, 0, 128, 128);
    g.fillStyle(COLORS.pyrBgBrick, 1);
    for (let y = 0; y < 128; y += 32) {
      const off = (y / 32) % 2 ? 32 : 0;
      for (let x = -64; x < 128; x += 64) g.fillRect(x + off + 2, y + 2, 60, 28);
    }
    g.lineStyle(2, COLORS.pyrBgGlyph, 1);
    // a few generic carved glyphs: an eye, a wave, a bird, a sun disc
    g.strokeEllipse(20, 50, 18, 9); g.fillStyle(COLORS.pyrBgGlyph, 1); g.fillCircle(20, 50, 3);
    g.beginPath(); g.moveTo(70, 18); g.lineTo(76, 12); g.lineTo(82, 18); g.lineTo(88, 12); g.lineTo(94, 18); g.strokePath();
    g.beginPath(); g.moveTo(84, 82); g.lineTo(96, 76); g.lineTo(104, 80); g.lineTo(98, 90); g.lineTo(88, 92); g.closePath(); g.strokePath();
    g.strokeCircle(36, 108, 7); g.beginPath(); g.moveTo(26, 108); g.lineTo(46, 108); g.strokePath();
  });

  // ---------------------------------------------------------------- decor
  bake(scene, 'torch', 16, 26, (g) => {
    g.fillStyle(COLORS.stoneDark, 1); g.fillRect(5, 12, 6, 14); g.fillRect(2, 22, 12, 3);
    g.fillStyle(COLORS.goldDark, 1); g.fillRect(3, 10, 10, 4);
    g.fillStyle(COLORS.gold, 1); g.fillRect(4, 10, 8, 2);
  });
  bake(scene, 'torch-flame', 18, 20, (g) => {
    g.fillStyle(COLORS.flame, 0.25); g.fillCircle(9, 11, 9);
    g.fillStyle(COLORS.flame, 1); g.fillEllipse(9, 12, 10, 14); g.fillTriangle(4, 11, 14, 11, 9, 0);
    g.fillStyle(COLORS.flameCore, 1); g.fillEllipse(9, 14, 5, 8);
  });
  bake(scene, 'torch-glow', 96, 96, (g) => {
    for (let i = 6; i > 0; i--) { g.fillStyle(COLORS.flame, 0.035); g.fillCircle(48, 48, i * 8); }
  });
  bake(scene, 'glyph', 40, 44, (g) => {
    g.fillStyle(COLORS.pyrBrickDark, 0.9); g.fillRect(0, 0, 40, 44);
    g.fillStyle(COLORS.pyrBrick, 1); g.fillRect(3, 3, 34, 38);
    g.lineStyle(2, COLORS.lapis, 1);
    g.strokeEllipse(20, 13, 18, 9); g.fillStyle(COLORS.lapis, 1); g.fillCircle(20, 13, 3);
    g.beginPath(); g.moveTo(14, 18); g.lineTo(12, 24); g.strokePath();
    g.fillStyle(COLORS.goldDark, 1);
    g.fillRect(9, 28, 22, 2); g.fillRect(9, 33, 22, 2);
    g.fillStyle(COLORS.crimson, 1); g.fillCircle(20, 38, 2.5);
  });
  bake(scene, 'urn', 22, 26, (g) => {
    g.fillStyle(COLORS.pyrBrickDark, 1); g.fillEllipse(11, 16, 20, 18); g.fillRect(6, 2, 10, 6);
    g.fillStyle(COLORS.terracotta || 0xc8643c, 1); g.fillEllipse(11, 15, 17, 15); g.fillRect(7, 2, 8, 5);
    g.fillStyle(COLORS.lapis, 1); g.fillRect(3, 14, 16, 3);
    g.fillStyle(COLORS.gold, 1); g.fillRect(6, 1, 10, 2);
  });

  // ---------------------------------------------------------------- traps
  // dart trap face (sits on a wall tile, faces right; flipX for left)
  bake(scene, 'dart-trap', T, T, (g) => {
    g.fillStyle(COLORS.stoneDark, 1); g.fillRoundedRect(4, 4, 26, 24, 4);
    g.fillStyle(COLORS.stone, 1); g.fillRoundedRect(6, 6, 22, 20, 3);
    g.fillStyle(COLORS.lapis, 1); g.fillRect(9, 9, 6, 3);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(26, 18, 4);
    g.fillStyle(COLORS.stoneDark, 1); g.fillRect(28, 15, 4, 6);
  });
  bake(scene, 'dart', 20, 5, (g) => {
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(0, 2, 14, 2);
    g.fillStyle(COLORS.stone, 1); g.fillTriangle(14, 0, 14, 5, 20, 2.5);
    g.fillStyle(COLORS.crimson, 1); g.fillRect(0, 0, 4, 5);
  });
  // crusher: one 32px-wide segment (a crusher of width n is n segments); spikes on the underside
  bake(scene, 'crusher', T, T, (g) => {
    g.fillStyle(COLORS.stoneDark, 1); g.fillRect(0, 0, T, 24);
    g.fillStyle(COLORS.stone, 1); g.fillRect(2, 2, T - 4, 18);
    g.fillStyle(COLORS.stoneDark, 1); g.fillRect(14, 4, 4, 14);
    g.fillStyle(COLORS.spikeDark, 1);
    for (let x = 0; x < T; x += 8) g.fillTriangle(x, 24, x + 8, 24, x + 4, 32);
    g.fillStyle(COLORS.spike, 1);
    for (let x = 0; x < T; x += 8) g.fillTriangle(x + 1, 24, x + 7, 24, x + 4, 30);
  });
  bake(scene, 'chain', 6, 8, (g) => {
    g.fillStyle(COLORS.stoneDark, 1); g.fillRect(1, 0, 4, 8);
    g.fillStyle(COLORS.stone, 1); g.fillRect(2, 1, 2, 3);
  });
  // levers and gates come in matching colours (baked, not tinted, so they also
  // read correctly on the Canvas renderer): a = gold, b = turquoise, c = red
  const leverColors = { a: COLORS.gold, b: COLORS.turquoise, c: COLORS.crimson };
  Object.entries(leverColors).forEach(([id, color]) => {
    const lever = (g, on) => {
      g.fillStyle(COLORS.stoneDark, 1); g.fillRoundedRect(2, 18, 20, 8, 2);
      g.fillStyle(color, 1); g.fillRect(4, 20, 16, 2);
      g.lineStyle(3, COLORS.woodDark, 1);
      g.beginPath(); g.moveTo(12, 20); g.lineTo(on ? 20 : 4, 4); g.strokePath();
      g.fillStyle(color, 1); g.fillCircle(on ? 20 : 4, 4, 4);
    };
    bake(scene, `lever-off-${id}`, 24, 26, (g) => lever(g, false));
    bake(scene, `lever-on-${id}`, 24, 26, (g) => lever(g, true));
    bake(scene, `gate-${id}`, T, T, (g) => {
      g.fillStyle(COLORS.stoneDark, 1); g.fillRect(0, 0, T, T);
      g.fillStyle(color, 1);
      for (let x = 3; x < T; x += 7) g.fillRect(x, 0, 3, T);
      g.fillStyle(COLORS.stoneDark, 1); g.fillRect(0, 14, T, 4);
      g.fillStyle(color, 1); g.fillCircle(16, 16, 3);
    });
  });
  // dart-trap warning: a hot glow on the nozzle (shown blinking before each shot)
  bake(scene, 'trap-glow', 22, 22, (g) => {
    g.fillStyle(COLORS.crimson, 0.35); g.fillCircle(11, 11, 11);
    g.fillStyle(COLORS.flame, 0.9); g.fillCircle(11, 11, 6);
    g.fillStyle(COLORS.flameCore, 1); g.fillCircle(11, 11, 3);
  });

  // ---------------------------------------------------------------- mummy (28x34, faces right)
  const drawMummy = (g, frame) => {
    const s = frame ? 2 : -2;
    g.fillStyle(COLORS.mummyDark, 1);
    g.fillRect(9 + s, 26, 5, 8); g.fillRect(15 - s, 26, 5, 8);
    g.fillRoundedRect(6, 8, 16, 20, 5);
    g.fillStyle(COLORS.mummy, 1); g.fillRoundedRect(7, 9, 14, 18, 4);
    g.fillStyle(COLORS.mummyDark, 1); g.fillCircle(14, 7, 7);
    g.fillStyle(COLORS.mummy, 1); g.fillCircle(14, 7, 6);
    g.lineStyle(1, COLORS.mummyDark, 0.9);
    [4, 8, 12, 16, 20, 24].forEach((y) => { g.beginPath(); g.moveTo(7, y + 2); g.lineTo(21, y); g.strokePath(); });
    // arms reaching forward
    g.fillStyle(COLORS.mummyDark, 1); g.fillRoundedRect(17, 12, 11, 5, 2);
    g.fillStyle(COLORS.mummy, 1); g.fillRoundedRect(18, 13, 9, 3, 1);
    g.fillStyle(COLORS.mummyEye, 1); g.fillCircle(16, 6, 1.6); g.fillCircle(11, 6, 1.6);
    // trailing bandage
    g.fillStyle(COLORS.mummy, 1); g.fillTriangle(6, 20, 0, 26 + s, 7, 24);
  };
  bake(scene, 'mummy-1', 28, 34, (g) => drawMummy(g, 0));
  bake(scene, 'mummy-2', 28, 34, (g) => drawMummy(g, 1));

  // ---------------------------------------------------------------- bat (flyer re-skin, 32x22)
  const drawBat = (g, up) => {
    g.fillStyle(COLORS.batDark, 1);
    if (up) { g.fillTriangle(16, 10, 2, 0, 6, 12); g.fillTriangle(16, 10, 30, 0, 26, 12); }
    else { g.fillTriangle(16, 10, 1, 18, 7, 9); g.fillTriangle(16, 10, 31, 18, 25, 9); }
    g.fillStyle(COLORS.bat, 1); g.fillEllipse(16, 12, 12, 11);
    g.fillTriangle(11, 8, 13, 3, 15, 8); g.fillTriangle(17, 8, 19, 3, 21, 8);
    g.fillStyle(COLORS.mummyEye, 1); g.fillCircle(13, 11, 1.6); g.fillCircle(19, 11, 1.6);
    g.fillStyle(COLORS.frogEye, 1); g.fillTriangle(14, 15, 15, 15, 14.5, 17); g.fillTriangle(17, 15, 18, 15, 17.5, 17);
  };
  bake(scene, 'bat-1', 32, 22, (g) => drawBat(g, false));
  bake(scene, 'bat-2', 32, 22, (g) => drawBat(g, true));

  // ---------------------------------------------------------------- scarab (crawler re-skin, 32x26)
  const drawScarab = (g, frame) => {
    const b = frame ? 1 : 0;
    g.fillStyle(COLORS.scarabDark, 1);
    for (let i = 0; i < 3; i++) { g.fillRect(9 + i * 6 + b, 20, 2, 5); }
    g.fillEllipse(15, 15 - b, 22, 14);
    g.fillStyle(COLORS.scarab, 1); g.fillEllipse(15, 14 - b, 19, 11);
    g.fillStyle(COLORS.scarabDark, 1); g.fillRect(14, 8 - b, 2, 12);
    g.fillStyle(COLORS.gold, 0.9); g.fillEllipse(10, 11 - b, 5, 3);
    g.fillStyle(COLORS.scarabDark, 1); g.fillEllipse(26, 15 - b, 8, 8);
    g.fillStyle(COLORS.gold, 1); g.fillTriangle(28, 11 - b, 32, 9 - b, 30, 13 - b);
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(27, 14 - b, 1.5);
  };
  bake(scene, 'scarab-1', 32, 26, (g) => drawScarab(g, 0));
  bake(scene, 'scarab-2', 32, 26, (g) => drawScarab(g, 1));

  // ---------------------------------------------------------------- treasures
  // faceted gems: dark outline, mid body, light facets, white glint
  [['emerald', 0x2fbf5a, 0x187a36, 0x9af0b0], ['ruby', 0xe0284a, 0x8a1028, 0xff9aae], ['sapphire', 0x2f6ee8, 0x173a8a, 0x9ac0ff]]
    .forEach(([type, mid, dark, light]) => {
      bake(scene, `gem-${type}`, 22, 20, (g) => {
        g.fillStyle(dark, 1); g.fillPoints([{ x: 5, y: 1 }, { x: 17, y: 1 }, { x: 22, y: 7 }, { x: 11, y: 20 }, { x: 0, y: 7 }], true);
        g.fillStyle(mid, 1); g.fillPoints([{ x: 6, y: 2 }, { x: 16, y: 2 }, { x: 20, y: 7 }, { x: 11, y: 18 }, { x: 2, y: 7 }], true);
        g.fillStyle(light, 1); g.fillTriangle(6, 2, 11, 7, 2, 7); g.fillTriangle(11, 7, 16, 2, 20, 7);
        g.fillStyle(dark, 0.5); g.fillTriangle(11, 7, 20, 7, 11, 18);
        g.fillStyle(0xffffff, 1); g.fillRect(7, 3, 3, 2);
      });
    });
  bake(scene, 'crown-treasure', 28, 22, (g) => {
    g.fillStyle(COLORS.goldDark, 1);
    g.fillPoints([{ x: 1, y: 6 }, { x: 7, y: 12 }, { x: 14, y: 2 }, { x: 21, y: 12 }, { x: 27, y: 6 }, { x: 25, y: 21 }, { x: 3, y: 21 }], true);
    g.fillStyle(COLORS.gold, 1);
    g.fillPoints([{ x: 3, y: 8 }, { x: 8, y: 14 }, { x: 14, y: 5 }, { x: 20, y: 14 }, { x: 25, y: 8 }, { x: 23, y: 19 }, { x: 5, y: 19 }], true);
    g.fillStyle(COLORS.goldDark, 1); g.fillRect(4, 15, 20, 2);
    g.fillStyle(0xe0284a, 1); g.fillCircle(14, 12, 2.5);
    g.fillStyle(0x2f6ee8, 1); g.fillCircle(8, 17, 1.8); g.fillCircle(20, 17, 1.8);
    g.fillStyle(0xffffff, 1); g.fillCircle(1, 6, 1.5); g.fillCircle(14, 2, 1.5); g.fillCircle(27, 6, 1.5);
  });
  bake(scene, 'twinkle', 12, 12, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(5, 6, 7, 6, 6, 0); g.fillTriangle(5, 6, 7, 6, 6, 12);
    g.fillTriangle(6, 5, 6, 7, 0, 6); g.fillTriangle(6, 5, 6, 7, 12, 6);
  });

  // ---------------------------------------------------------------- boss: Mummy Pharaoh (56x72, faces right)
  const drawPharaoh = (g, mode, frame) => {
    const cast = mode === 'cast';
    const s = frame ? 2 : -2;
    // legs + robe
    g.fillStyle(COLORS.mummyDark, 1);
    g.fillRect(19 + s, 58, 7, 14); g.fillRect(30 - s, 58, 7, 14);
    g.fillStyle(COLORS.goldDark, 1); g.fillRoundedRect(14, 30, 28, 32, 6);
    g.fillStyle(COLORS.mummy, 1); g.fillRoundedRect(16, 31, 24, 29, 5);
    g.lineStyle(1, COLORS.mummyDark, 0.9);
    [34, 40, 46, 52, 58].forEach((y) => { g.beginPath(); g.moveTo(16, y + 2); g.lineTo(40, y); g.strokePath(); });
    // collar
    g.fillStyle(COLORS.lapis, 1); g.fillEllipse(28, 31, 28, 10);
    g.fillStyle(COLORS.gold, 1); g.fillEllipse(28, 30, 24, 6);
    g.fillStyle(COLORS.lapis, 1); g.fillEllipse(28, 30, 18, 3);
    // arms: forward when walking, raised when casting
    g.fillStyle(COLORS.mummyDark, 1);
    if (cast) { g.fillRoundedRect(8, 6, 7, 26, 3); g.fillRoundedRect(41, 6, 7, 26, 3); }
    else { g.fillRoundedRect(36, 36, 18, 7, 3); }
    g.fillStyle(COLORS.mummy, 1);
    if (cast) { g.fillRoundedRect(9, 7, 5, 24, 2); g.fillRoundedRect(42, 7, 5, 24, 2); }
    else { g.fillRoundedRect(37, 37, 16, 5, 2); }
    // head-dress (striped lapis + gold), face, false beard
    g.fillStyle(COLORS.lapisDark, 1); g.fillTriangle(14, 30, 42, 30, 28, 4);
    g.fillRoundedRect(15, 6, 26, 22, 6);
    for (let i = 0; i < 4; i++) { g.fillStyle(i % 2 ? COLORS.lapis : COLORS.gold, 1); g.fillRect(16, 9 + i * 5, 24, 3); }
    g.fillStyle(COLORS.mummy, 1); g.fillRoundedRect(21, 11, 14, 15, 4);
    g.fillStyle(COLORS.gold, 1); g.fillRect(26, 26, 4, 6);
    g.fillStyle(cast ? COLORS.curse : COLORS.mummyEye, 1); g.fillCircle(25, 17, 2); g.fillCircle(31, 17, 2);
    // cobra on the brow
    g.fillStyle(COLORS.gold, 1); g.fillRect(27, 4, 3, 7); g.fillCircle(28.5, 4, 2.5);
    if (cast) {
      g.fillStyle(COLORS.curse, 0.45); g.fillCircle(11, 6, 7); g.fillCircle(44, 6, 7);
    }
  };
  bake(scene, 'pharaoh-1', 56, 72, (g) => drawPharaoh(g, 'walk', 0));
  bake(scene, 'pharaoh-2', 56, 72, (g) => drawPharaoh(g, 'walk', 1));
  bake(scene, 'pharaoh-cast', 56, 72, (g) => drawPharaoh(g, 'cast', 0));
  bake(scene, 'curse-orb', 18, 18, (g) => {
    g.fillStyle(COLORS.curse, 0.3); g.fillCircle(9, 9, 9);
    g.fillStyle(COLORS.curseDark, 1); g.fillCircle(9, 9, 6);
    g.fillStyle(COLORS.curse, 1); g.fillCircle(9, 9, 4);
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(8, 8, 1.5);
  });
  bake(scene, 'sparkle', 44, 60, (g) => {
    g.fillStyle(COLORS.curse, 0.18); g.fillEllipse(22, 34, 40, 52);
    g.fillStyle(COLORS.curse, 0.9);
    [[22, 6], [8, 24], [36, 20], [14, 46], [32, 50], [22, 30]].forEach(([x, y]) => {
      g.fillTriangle(x - 2, y, x + 2, y, x, y - 6); g.fillTriangle(x - 2, y, x + 2, y, x, y + 6);
      g.fillTriangle(x, y - 2, x, y + 2, x - 6, y); g.fillTriangle(x, y - 2, x, y + 2, x + 6, y);
    });
  });
  bake(scene, 'dustfall', 24, 30, (g) => {
    g.fillStyle(COLORS.sandLight, 0.85);
    [[6, 4], [14, 10], [9, 17], [17, 23], [11, 28]].forEach(([x, y]) => g.fillCircle(x, y, 2.5));
    g.fillStyle(COLORS.pyrBrickLight, 0.9); g.fillRect(4, 0, 16, 3);
  });
}
