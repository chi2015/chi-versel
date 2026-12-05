// ============================================================================
// textures-river.js — procedural art for Stage 4 (the river): tiles (+
// "tileset-river" with the same TILE ids), water, sky/hills/tree line, reeds,
// rocks, logs, rafts, lily pads, crabs, dragonflies, leaping fish and the
// Croc King boss. Called from generateAllTextures().
// ============================================================================

function generateRiverTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  // TILE.GRASS -> grassy bank over mud
  bake(scene, 'rtile-grass', T, T, (g) => {
    g.fillStyle(COLORS.mud, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.mudDark, 1); g.fillRect(0, T - 6, T, 6);
    noiseDots(g, T, T, 10, COLORS.mudDark, 0.5);
    g.fillStyle(COLORS.riverGrass, 1); g.fillRect(0, 0, T, 9);
    g.fillStyle(COLORS.riverGrassDark, 1); g.fillRect(0, 7, T, 3);
    for (let x = 1; x < T; x += 5) g.fillTriangle(x, 1, x + 3, 1, x + 1.5, -5);
    g.fillStyle(COLORS.riverGrass, 1); g.fillRect(0, 0, T, 3);
  });
  // TILE.DIRT -> wet mud with pebbles
  bake(scene, 'rtile-mud', T, T, (g) => {
    g.fillStyle(COLORS.mud, 1); g.fillRect(0, 0, T, T);
    noiseDots(g, T, T, 14, COLORS.mudDark, 0.45);
    g.fillStyle(COLORS.rock, 0.8); g.fillEllipse(8, 22, 6, 4); g.fillEllipse(24, 9, 5, 3);
    g.lineStyle(1, COLORS.mudDark, 0.6); g.strokeRect(0.5, 0.5, T - 1, T - 1);
  });
  // TILE.CAVE -> river stone
  bake(scene, 'rtile-stone', T, T, (g) => {
    g.fillStyle(COLORS.rock, 1); g.fillRect(0, 0, T, T);
    noiseDots(g, T, T, 14, COLORS.rockDark, 0.6);
    g.lineStyle(1, COLORS.rockDark, 0.9); g.strokeRect(0.5, 0.5, T - 1, T - 1);
  });
  // TILE.ISLAND -> wooden dock planks on posts (one-way)
  bake(scene, 'rtile-dock', T, T, (g) => {
    g.fillStyle(COLORS.logDark, 1); g.fillRect(4, 10, 5, 22); g.fillRect(T - 9, 10, 5, 22);
    g.fillStyle(COLORS.logDark, 1); g.fillRect(0, 1, T, 11);
    g.fillStyle(COLORS.logBark, 1); g.fillRect(0, 1, T, 8);
    g.fillStyle(COLORS.logRing, 0.6); g.fillRect(0, 1, T, 2);
    g.fillStyle(COLORS.logDark, 1); g.fillRect(10, 2, 1, 7); g.fillRect(21, 2, 1, 7);
  });
  // TILE.LADDER -> vine
  bake(scene, 'rtile-vine', T, T, (g) => {
    g.fillStyle(COLORS.reedDark, 1); g.fillRect(14, 0, 4, T);
    g.fillStyle(COLORS.reed, 1);
    for (let y = 2; y < T; y += 8) { g.fillEllipse(10, y + 2, 9, 5); g.fillEllipse(22, y + 6, 9, 5); }
  });
  const keys = [null, 'rtile-grass', 'rtile-mud', 'rtile-stone', 'rtile-dock', 'rtile-vine'];
  const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
  keys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
  rt.saveTexture('tileset-river');
  rt.destroy();

  // ---------------------------------------------------------------- water
  bake(scene, 'water', T, T, (g) => {
    g.fillStyle(COLORS.water, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.waterDark, 0.6); g.fillRect(0, 20, T, 12);
    g.lineStyle(2, COLORS.waterLight, 0.6);
    g.beginPath(); g.moveTo(2, 9); g.lineTo(8, 7); g.lineTo(14, 9); g.strokePath();
    g.beginPath(); g.moveTo(18, 17); g.lineTo(24, 15); g.lineTo(30, 17); g.strokePath();
  });
  bake(scene, 'water-top', T, 10, (g) => {
    g.fillStyle(COLORS.waterLight, 1); g.fillRect(0, 3, T, 7);
    g.fillStyle(COLORS.foam, 1);
    for (let x = 0; x < T; x += 8) g.fillEllipse(x + 4, 4, 9, 5);
  });
  bake(scene, 'splash', 48, 28, (g) => {
    g.fillStyle(COLORS.foam, 0.9);
    [[8, 20, 4], [16, 10, 5], [24, 4, 6], [32, 10, 5], [40, 20, 4], [24, 18, 7]].forEach(([x, y, r]) => g.fillCircle(x, y, r));
    g.fillStyle(COLORS.waterLight, 0.8); g.fillEllipse(24, 25, 46, 6);
  });
  bake(scene, 'ripple', 40, 12, (g) => {
    g.lineStyle(2, COLORS.foam, 1); g.strokeEllipse(20, 6, 36, 8);
    g.lineStyle(1, COLORS.foam, 0.7); g.strokeEllipse(20, 6, 22, 4);
  });
  bake(scene, 'bubbles', 34, 18, (g) => {
    g.lineStyle(2, COLORS.foam, 1);
    [[6, 12, 4], [15, 8, 5], [25, 12, 4], [20, 3, 2.5], [9, 4, 2]].forEach(([x, y, r]) => g.strokeCircle(x, y, r));
  });

  // ---------------------------------------------------------------- background
  bake(scene, 'sky-river', 960, 540, (g) => {
    const steps = 40;
    const top = Phaser.Display.Color.ValueToColor(COLORS.riverSkyTop);
    const bottom = Phaser.Display.Color.ValueToColor(COLORS.riverSkyBottom);
    for (let i = 0; i < steps; i++) {
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, steps, i);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      g.fillRect(0, Math.floor((540 / steps) * i), 960, Math.ceil(540 / steps) + 1);
    }
  });
  bake(scene, 'hills-tile', 400, 220, (g) => {
    const band = (base, a1, a2, color) => {
      g.fillStyle(color, 1);
      g.beginPath(); g.moveTo(0, 220);
      for (let x = 0; x <= 400; x += 8) g.lineTo(x, base + Math.sin((x / 400) * Math.PI * 2) * a1 + Math.sin((x / 400) * Math.PI * 4 + 1) * a2);
      g.lineTo(400, 220); g.closePath(); g.fillPath();
    };
    band(110, 26, 12, COLORS.hillFar);
    band(150, 18, 10, COLORS.hillNear);
  });
  bake(scene, 'treeline-tile', 400, 160, (g) => {
    for (let x = -10; x < 410; x += 26) {
      const h = 40 + ((x * 37) % 30);
      g.fillStyle(COLORS.treeLineDark, 1); g.fillCircle(x, 160 - h, 22);
      g.fillStyle(COLORS.treeLine, 1); g.fillCircle(x + 3, 156 - h, 18);
    }
    g.fillStyle(COLORS.treeLineDark, 1); g.fillRect(0, 120, 400, 40);
  });

  // ---------------------------------------------------------------- decor
  bake(scene, 'reeds', 26, 36, (g) => {
    g.lineStyle(3, COLORS.reedDark, 1);
    [[5, 36, 2, 6], [11, 36, 12, 0], [18, 36, 22, 8], [14, 36, 8, 10]].forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokePath(); });
    g.lineStyle(2, COLORS.reed, 1);
    [[6, 36, 3, 8], [12, 36, 13, 2], [19, 36, 23, 10]].forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokePath(); });
  });
  bake(scene, 'cattail', 22, 42, (g) => {
    g.lineStyle(2, COLORS.reedDark, 1);
    [[6, 42, 5, 6], [15, 42, 16, 10]].forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokePath(); });
    g.fillStyle(COLORS.cattail, 1); g.fillRoundedRect(3, 6, 5, 12, 2); g.fillRoundedRect(14, 10, 5, 12, 2);
    g.fillStyle(COLORS.reed, 1); g.fillTriangle(10, 42, 12, 42, 20, 20);
  });
  bake(scene, 'rock', 32, 18, (g) => {
    g.fillStyle(COLORS.rockDark, 1); g.fillEllipse(16, 11, 32, 15);
    g.fillStyle(COLORS.rock, 1); g.fillEllipse(15, 9, 26, 11);
    g.fillStyle(0xffffff, 0.3); g.fillEllipse(11, 6, 8, 3);
  });

  // ---------------------------------------------------------------- moving platforms
  [2, 3].forEach((w) => {
    const W = w * T;
    bake(scene, `log-${w}`, W, 18, (g) => {
      g.fillStyle(COLORS.logDark, 1); g.fillRoundedRect(0, 1, W, 16, 8);
      g.fillStyle(COLORS.logBark, 1); g.fillRoundedRect(2, 2, W - 4, 11, 6);
      g.fillStyle(COLORS.logDark, 0.7);
      for (let x = 10; x < W - 8; x += 14) g.fillRect(x, 4, 6, 2);
      g.fillStyle(COLORS.logRing, 1); g.fillEllipse(W - 6, 9, 9, 14);
      g.fillStyle(COLORS.logBark, 1); g.fillEllipse(W - 6, 9, 4, 7);
      g.fillStyle(COLORS.reed, 1); g.fillEllipse(W * 0.4, 2, 8, 3);
    });
    bake(scene, `raft-${w}`, W, 16, (g) => {
      g.fillStyle(COLORS.logDark, 1); g.fillRect(0, 0, W, 16);
      for (let x = 1; x < W; x += 11) { g.fillStyle(COLORS.logBark, 1); g.fillRoundedRect(x, 1, 9, 13, 3); }
      g.fillStyle(COLORS.rope, 1); g.fillRect(0, 4, W, 2); g.fillRect(0, 10, W, 2);
    });
  });
  bake(scene, 'lily', 36, 12, (g) => {
    g.fillStyle(COLORS.lilyDark, 1); g.fillEllipse(18, 7, 36, 10);
    g.fillStyle(COLORS.lily, 1); g.fillEllipse(18, 5, 32, 8);
    g.fillStyle(COLORS.lilyDark, 1); g.fillTriangle(18, 5, 30, 1, 32, 6);
    g.fillStyle(COLORS.lilyFlower, 1); g.fillCircle(9, 4, 3); g.fillStyle(0xffffff, 1); g.fillCircle(9, 4, 1.2);
  });

  // ---------------------------------------------------------------- crab (crawler re-skin, 32x26)
  const drawCrab = (g, f) => {
    const b = f ? 1 : 0;
    g.fillStyle(COLORS.crabDark, 1);
    for (let i = 0; i < 3; i++) { g.fillRect(5 + i * 3 - b, 18 + i, 3, 6); g.fillRect(24 - i * 3 + b, 18 + i, 3, 6); }
    g.fillEllipse(16, 16, 22, 13);
    g.fillStyle(COLORS.crab, 1); g.fillEllipse(16, 15, 19, 10);
    // claws up
    g.fillStyle(COLORS.crabDark, 1); g.fillCircle(3, 9 - b, 5); g.fillCircle(29, 9 + b, 5);
    g.fillStyle(COLORS.crab, 1); g.fillCircle(3, 9 - b, 3.5); g.fillCircle(29, 9 + b, 3.5);
    g.fillStyle(COLORS.crabDark, 1); g.fillTriangle(1, 5 - b, 5, 5 - b, 3, 9 - b); g.fillTriangle(27, 5 + b, 31, 5 + b, 29, 9 + b);
    // eye stalks
    g.fillStyle(COLORS.crabDark, 1); g.fillRect(12, 6, 2, 5); g.fillRect(18, 6, 2, 5);
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(13, 5, 2.5); g.fillCircle(19, 5, 2.5);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(13.5, 5, 1.1); g.fillCircle(19.5, 5, 1.1);
  };
  bake(scene, 'crab-1', 32, 26, (g) => drawCrab(g, 0));
  bake(scene, 'crab-2', 32, 26, (g) => drawCrab(g, 1));

  // ---------------------------------------------------------------- dragonfly (flyer re-skin, 32x22, faces right)
  const drawDragonfly = (g, up) => {
    g.fillStyle(COLORS.dragonflyWing, 0.85);
    if (up) { g.fillEllipse(12, 5, 14, 5); g.fillEllipse(20, 5, 14, 5); }
    else { g.fillEllipse(10, 12, 16, 5); g.fillEllipse(20, 12, 16, 5); }
    g.fillStyle(COLORS.dragonfly, 1); g.fillRect(2, 10, 20, 3);
    g.fillEllipse(23, 11, 8, 6);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(26, 10, 2);
    g.fillStyle(COLORS.dragonfly, 1); g.fillCircle(27, 11, 3);
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(28, 10, 1.2);
  };
  bake(scene, 'dragonfly-1', 32, 22, (g) => drawDragonfly(g, false));
  bake(scene, 'dragonfly-2', 32, 22, (g) => drawDragonfly(g, true));

  // ---------------------------------------------------------------- leaping fish (28x30, points up)
  const drawFish = (g, f) => {
    const s = f ? 2 : -2;
    g.fillStyle(COLORS.fishFin, 1); g.fillTriangle(14, 22, 6 + s, 30, 22 + s, 30);
    g.fillStyle(COLORS.fishDark, 1); g.fillEllipse(14, 13, 18, 24);
    g.fillStyle(COLORS.fish, 1); g.fillEllipse(14, 12, 15, 21);
    g.fillStyle(COLORS.fishBelly, 1); g.fillEllipse(17, 13, 6, 16);
    g.fillStyle(COLORS.fishFin, 1); g.fillTriangle(5, 12, 0, 18, 6, 18); g.fillTriangle(23, 12, 28, 18, 22, 18);
    // jaws + teeth
    g.fillStyle(COLORS.fishDark, 1); g.fillTriangle(8, 3, 20, 3, 14, 9);
    g.fillStyle(COLORS.frogEye, 1); g.fillTriangle(10, 4, 12, 4, 11, 7); g.fillTriangle(16, 4, 18, 4, 17, 7);
    g.fillStyle(COLORS.crocEye, 1); g.fillCircle(10, 9, 2.2); g.fillCircle(18, 9, 2.2);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(10, 9, 1); g.fillCircle(18, 9, 1);
  };
  bake(scene, 'fish-1', 28, 30, (g) => drawFish(g, 0));
  bake(scene, 'fish-2', 28, 30, (g) => drawFish(g, 1));

  // ---------------------------------------------------------------- boss: Croc King
  // swimming: just the snout, eyes and crown above the surface (64x22)
  bake(scene, 'croc-eyes', 64, 22, (g) => {
    g.fillStyle(COLORS.crocDark, 1); g.fillEllipse(30, 16, 60, 12);
    g.fillStyle(COLORS.croc, 1); g.fillEllipse(30, 15, 54, 8);
    g.fillStyle(COLORS.crocDark, 1); g.fillCircle(46, 11, 6); g.fillCircle(34, 11, 6);
    g.fillStyle(COLORS.crocEye, 1); g.fillCircle(46, 10, 4); g.fillCircle(34, 10, 4);
    g.fillStyle(COLORS.frogPupil, 1); g.fillRect(45, 7, 2, 6); g.fillRect(33, 7, 2, 6);
    g.fillStyle(COLORS.gold, 1); g.fillTriangle(36, 5, 40, 0, 44, 5);
    g.fillStyle(COLORS.crocDark, 1); g.fillCircle(6, 14, 2); g.fillCircle(11, 13, 2);
  });
  // leaping straight up out of the water, jaws open at the top (60x100)
  bake(scene, 'croc-leap', 60, 100, (g) => {
    g.fillStyle(COLORS.crocDark, 1); g.fillTriangle(22, 70, 38, 70, 30, 100);
    g.fillRoundedRect(14, 26, 32, 52, 12);
    g.fillStyle(COLORS.croc, 1); g.fillRoundedRect(16, 28, 28, 48, 10);
    g.fillStyle(COLORS.crocBelly, 1); g.fillRoundedRect(23, 30, 14, 44, 6);
    g.fillStyle(COLORS.crocDark, 1); g.fillRect(4, 52, 12, 6); g.fillRect(44, 52, 12, 6);
    // open jaws
    g.fillStyle(COLORS.crocDark, 1); g.fillTriangle(10, 28, 22, 28, 6, 0); g.fillTriangle(38, 28, 50, 28, 54, 0);
    g.fillStyle(COLORS.croc, 1); g.fillTriangle(12, 26, 20, 26, 9, 4); g.fillTriangle(40, 26, 48, 26, 51, 4);
    g.fillStyle(COLORS.crimson, 1); g.fillTriangle(20, 28, 40, 28, 30, 8);
    g.fillStyle(COLORS.frogEye, 1);
    for (let y = 6; y < 26; y += 5) { g.fillTriangle(19 - y * 0.35, y, 23 - y * 0.35, y + 2, 18 - y * 0.35, y + 4); g.fillTriangle(41 + y * 0.35, y, 37 + y * 0.35, y + 2, 42 + y * 0.35, y + 4); }
    g.fillStyle(COLORS.crocEye, 1); g.fillCircle(19, 32, 4); g.fillCircle(41, 32, 4);
    g.fillStyle(COLORS.gold, 1); g.fillTriangle(24, 30, 30, 20, 36, 30);
  });
  // surfaced, head out of the water, mouth open (spitting) (100x44, faces right)
  bake(scene, 'croc-surface', 100, 44, (g) => {
    g.fillStyle(COLORS.crocDark, 1); g.fillEllipse(40, 30, 80, 22);
    g.fillStyle(COLORS.croc, 1); g.fillEllipse(40, 28, 74, 16);
    g.fillStyle(COLORS.crocDark, 1); g.fillTriangle(56, 26, 100, 14, 96, 26); g.fillTriangle(56, 30, 100, 40, 94, 30);
    g.fillStyle(COLORS.crimson, 1); g.fillTriangle(60, 28, 96, 22, 96, 34);
    g.fillStyle(COLORS.frogEye, 1); for (let x = 66; x < 96; x += 7) { g.fillTriangle(x, 24, x + 3, 24, x + 1.5, 28); g.fillTriangle(x, 33, x + 3, 33, x + 1.5, 29); }
    g.fillStyle(COLORS.crocDark, 1); g.fillCircle(50, 16, 7);
    g.fillStyle(COLORS.crocEye, 1); g.fillCircle(50, 15, 5);
    g.fillStyle(COLORS.frogPupil, 1); g.fillRect(49, 11, 2, 8);
    g.fillStyle(COLORS.gold, 1); g.fillTriangle(40, 10, 46, 1, 52, 10);
    g.fillStyle(COLORS.waterLight, 0.9); g.fillRect(0, 36, 100, 8);
  });
  // basking on the island, lying down (128x40, faces right), breathing frames
  const drawBask = (g, f) => {
    const b = f ? 1 : 0;
    g.fillStyle(COLORS.crocDark, 1); g.fillTriangle(0, 30, 30, 22, 30, 36);
    g.fillEllipse(58, 28 - b, 72, 20 + b * 2);
    g.fillStyle(COLORS.croc, 1); g.fillEllipse(58, 26 - b, 66, 15 + b * 2);
    g.fillStyle(COLORS.crocDark, 1);
    for (let x = 30; x < 90; x += 9) g.fillTriangle(x, 18 - b, x + 6, 18 - b, x + 3, 13 - b);
    g.fillStyle(COLORS.crocBelly, 1); g.fillEllipse(60, 34, 56, 5);
    // legs
    g.fillStyle(COLORS.crocDark, 1); g.fillRect(34, 32, 8, 8); g.fillRect(74, 32, 8, 8);
    // snout + closed teeth
    g.fillStyle(COLORS.crocDark, 1); g.fillRoundedRect(88, 22, 40, 14, 6);
    g.fillStyle(COLORS.croc, 1); g.fillRoundedRect(90, 23, 36, 10, 5);
    g.fillStyle(COLORS.frogEye, 1); for (let x = 96; x < 124; x += 6) g.fillTriangle(x, 33, x + 3, 33, x + 1.5, 36);
    g.fillStyle(COLORS.crocDark, 1); g.fillCircle(92, 19, 6);
    g.fillStyle(COLORS.crocEye, 1); g.fillCircle(92, 18, 4.5);
    g.fillStyle(COLORS.frogPupil, 1); g.fillRect(91, 14, 2, 8);
    g.fillStyle(COLORS.gold, 1); g.fillTriangle(82, 16, 87, 6, 92, 14);
  };
  bake(scene, 'croc-bask-1', 128, 40, (g) => drawBask(g, 0));
  bake(scene, 'croc-bask-2', 128, 40, (g) => drawBask(g, 1));
  bake(scene, 'water-ball', 16, 16, (g) => {
    g.fillStyle(COLORS.waterDark, 1); g.fillCircle(8, 8, 7);
    g.fillStyle(COLORS.waterLight, 1); g.fillCircle(8, 8, 5);
    g.fillStyle(COLORS.foam, 1); g.fillCircle(6, 6, 2);
  });
}
