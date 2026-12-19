// ============================================================================
// textures-castle.js — procedural art for Stage 8 (the castle tower): stone
// brick tiles + wooden floors (+ "tileset-castle" with the same TILE ids), the
// dim inner wall, night sky + moon above the roof, windows / banners / crates /
// roof flag, castle versions of the Stage 3 traps (arrow slits, spiked iron
// weights, rotten planks, iron spikes, fake brick walls), chain lifts,
// swinging pendulum blades, armoured knights, ghosts, the golden goblet and
// the Iron Knight boss. Castle versions of shared textures are named
// "<key>-castle"; entities pick them up through themeTex().
// Called from generateAllTextures().
// ============================================================================

function generateCastleTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  const bricks = (g, base, light, dark) => {
    g.fillStyle(COLORS.mortar, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(base, 1);
    g.fillRect(1, 1, 14, 14); g.fillRect(17, 1, 14, 14);
    g.fillRect(0, 17, 7, 14); g.fillRect(9, 17, 14, 14); g.fillRect(25, 17, 7, 14);
    g.fillStyle(light, 0.7); g.fillRect(2, 2, 8, 2); g.fillRect(18, 2, 6, 2); g.fillRect(10, 18, 7, 2);
    g.fillStyle(dark, 0.8); g.fillRect(1, 13, 14, 2); g.fillRect(17, 13, 14, 2); g.fillRect(9, 29, 14, 2);
    noiseDots(g, T, T, 8, dark, 0.5);
  };
  // TILE.GRASS -> brick with a pale capstone (any wall with air above)
  bake(scene, 'ctile-top', T, T, (g) => {
    bricks(g, COLORS.cStone, COLORS.cStoneLight, COLORS.cStoneDark);
    g.fillStyle(COLORS.cStoneDark, 1); g.fillRect(0, 0, T, 7);
    g.fillStyle(COLORS.cStoneLight, 1); g.fillRect(0, 0, T, 5);
    g.fillStyle(0xc8c2d0, 1); g.fillRect(0, 0, T, 2);
    g.fillStyle(COLORS.mortar, 1); g.fillRect(15, 0, 2, 7);
  });
  bake(scene, 'ctile-brick', T, T, (g) => bricks(g, COLORS.cStone, COLORS.cStoneLight, COLORS.cStoneDark));
  bake(scene, 'ctile-dark', T, T, (g) => bricks(g, COLORS.cStoneDark, COLORS.cStone, COLORS.mortar));
  // TILE.ISLAND -> wooden floor plank on iron brackets (one-way)
  bake(scene, 'ctile-ledge', T, T, (g) => {
    g.fillStyle(COLORS.plankDark, 1); g.fillRect(0, 0, T, 11);
    g.fillStyle(COLORS.plank, 1); g.fillRect(0, 1, T, 7);
    g.fillStyle(0xc89058, 1); g.fillRect(0, 1, T, 2);
    g.fillStyle(COLORS.plankDark, 1); g.fillRect(10, 1, 1, 7); g.fillRect(26, 1, 1, 7);
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(4, 4, 2, 2); g.fillRect(20, 4, 2, 2);
    g.fillStyle(COLORS.cIron, 1); g.fillTriangle(14, 11, 18, 11, 16, 18);
  });
  bake(scene, 'ctile-ladder', T, T, (g) => {
    g.fillStyle(COLORS.plankDark, 1); g.fillRect(5, 0, 4, T); g.fillRect(23, 0, 4, T);
    g.fillStyle(COLORS.plank, 1); g.fillRect(6, 0, 2, T); g.fillRect(24, 0, 2, T);
    for (let y = 3; y < T; y += 8) { g.fillStyle(COLORS.plankDark, 1); g.fillRect(5, y + 1, 22, 3); g.fillStyle(COLORS.plank, 1); g.fillRect(5, y, 22, 2); }
  });
  {
    const keys = [null, 'ctile-top', 'ctile-brick', 'ctile-dark', 'ctile-ledge', 'ctile-ladder'];
    const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
    keys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
    rt.saveTexture('tileset-castle');
    rt.destroy();
  }

  // ---------------------------------------------------------------- inner wall, night sky, moon
  bake(scene, 'castle-bg', 128, 128, (g) => {
    g.fillStyle(COLORS.castleBgDark, 1); g.fillRect(0, 0, 128, 128);
    g.fillStyle(COLORS.castleBg, 1);
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 16 : 0;
      for (let x = -32; x < 128; x += 32) g.fillRect(x + off + 1, row * 16 + 1, 30, 14);
    }
    g.fillStyle(COLORS.castleBgLight, 1);
    [[1, 1], [65, 17], [33, 49], [97, 65], [17, 97], [81, 113]].forEach(([x, y]) => g.fillRect(x, y, 30, 3));
    noiseDots(g, 128, 128, 40, COLORS.castleBgDark, 0.6);
  });
  bake(scene, 'castle-sky', 256, 256, (g) => {
    const steps = 16;
    const top = Phaser.Display.Color.ValueToColor(COLORS.nightTop);
    const bottom = Phaser.Display.Color.ValueToColor(COLORS.nightBottom);
    for (let i = 0; i < steps; i++) {
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, steps, i);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      g.fillRect(0, i * 16, 256, 16);
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + (i % 3) * 31) % 256, y = (i * 53 + (i % 5) * 17) % 200;
      g.fillStyle(0xffffff, i % 4 === 0 ? 1 : 0.55); g.fillRect(x, y, i % 6 === 0 ? 2 : 1, i % 6 === 0 ? 2 : 1);
    }
  });
  bake(scene, 'castle-moon', 120, 120, (g) => {
    g.fillStyle(COLORS.moon, 0.08); g.fillCircle(60, 60, 58);
    g.fillStyle(COLORS.moon, 0.14); g.fillCircle(60, 60, 44);
    g.fillStyle(COLORS.moon, 1); g.fillCircle(60, 60, 26);
    g.fillStyle(0xe6d8a8, 1); g.fillCircle(52, 54, 5); g.fillCircle(68, 66, 4); g.fillCircle(62, 50, 2.5);
  });
  // distant hills + far towers seen over the battlements
  bake(scene, 'castle-hills', 480, 140, (g) => {
    g.fillStyle(0x1c2244, 1);
    g.beginPath(); g.moveTo(0, 140);
    [[0, 90], [60, 70], [130, 95], [210, 60], [290, 88], [360, 66], [430, 92], [480, 90]].forEach(([x, y]) => g.lineTo(x, y));
    g.lineTo(480, 140); g.closePath(); g.fillPath();
    g.fillStyle(0x141a36, 1);
    [[90, 40, 18], [330, 30, 22]].forEach(([x, y, w]) => {
      g.fillRect(x, y, w, 140 - y);
      g.fillTriangle(x - 4, y, x + w + 4, y, x + w / 2, y - 26);
      g.fillStyle(0xffd070, 0.8); g.fillRect(x + w / 2 - 2, y + 14, 4, 6); g.fillStyle(0x141a36, 1);
    });
  });

  // ---------------------------------------------------------------- decor
  bake(scene, 'castle-window', 32, 48, (g) => {
    g.fillStyle(COLORS.cStoneDark, 1); g.fillRoundedRect(0, 0, 32, 48, { tl: 16, tr: 16, bl: 0, br: 0 });
    g.fillStyle(COLORS.nightTop, 1); g.fillRoundedRect(4, 4, 24, 42, { tl: 12, tr: 12, bl: 0, br: 0 });
    g.fillStyle(COLORS.nightBottom, 1); g.fillRect(4, 30, 24, 16);
    g.fillStyle(0xffffff, 0.8); g.fillRect(9, 12, 1, 1); g.fillRect(20, 20, 1, 1); g.fillRect(14, 34, 1, 1);
    g.fillStyle(COLORS.moon, 0.9); g.fillCircle(20, 13, 3);
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(15, 4, 2, 42); g.fillRect(4, 24, 24, 2);
    g.fillStyle(COLORS.cStoneLight, 1); g.fillRect(0, 44, 32, 4);
  });
  bake(scene, 'banner', 26, 52, (g) => {
    g.fillStyle(COLORS.goldDark, 1); g.fillRect(0, 0, 26, 4);
    g.fillStyle(COLORS.bannerDark, 1); g.fillPoints([{ x: 2, y: 4 }, { x: 24, y: 4 }, { x: 24, y: 50 }, { x: 13, y: 42 }, { x: 2, y: 50 }], true);
    g.fillStyle(COLORS.bannerRed, 1); g.fillPoints([{ x: 4, y: 4 }, { x: 22, y: 4 }, { x: 22, y: 46 }, { x: 13, y: 39 }, { x: 4, y: 46 }], true);
    // gold frog crest
    g.fillStyle(COLORS.gold, 1); g.fillCircle(13, 20, 6); g.fillCircle(9, 14, 2.5); g.fillCircle(17, 14, 2.5);
    g.fillStyle(COLORS.bannerDark, 1); g.fillCircle(9, 14, 1); g.fillCircle(17, 14, 1); g.fillRect(10, 22, 6, 1);
    g.fillStyle(COLORS.gold, 1); g.fillRect(6, 30, 14, 2);
  });
  bake(scene, 'crates', 34, 30, (g) => {
    g.fillStyle(COLORS.plankDark, 1); g.fillRect(0, 8, 20, 22);
    g.fillStyle(COLORS.plank, 1); g.fillRect(2, 10, 16, 18);
    g.lineStyle(2, COLORS.plankDark, 1); g.beginPath(); g.moveTo(2, 10); g.lineTo(18, 28); g.moveTo(18, 10); g.lineTo(2, 28); g.strokePath();
    g.fillStyle(COLORS.plankDark, 1); g.fillEllipse(27, 19, 14, 22);
    g.fillStyle(COLORS.plank, 1); g.fillEllipse(27, 19, 11, 19);
    g.fillStyle(COLORS.cIron, 1); g.fillRect(20, 12, 14, 2); g.fillRect(20, 25, 14, 2);
  });
  bake(scene, 'castle-flag', 40, 70, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(2, 0, 4, 70);
    g.fillStyle(COLORS.gold, 1); g.fillCircle(4, 2, 3);
    g.fillStyle(COLORS.bannerRed, 1); g.fillPoints([{ x: 6, y: 6 }, { x: 40, y: 14 }, { x: 6, y: 26 }], true);
    g.fillStyle(COLORS.gold, 1); g.fillCircle(16, 15, 3);
  });
  // ---------------------------------------------------------------- castle versions of shared trap textures
  bake(scene, 'spike-castle', T, 16, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(0, 12, T, 4);
    for (let i = 0; i < 4; i++) {
      g.fillStyle(COLORS.cIron, 1); g.fillTriangle(i * 8 + 1, 13, i * 8 + 7, 13, i * 8 + 4, 0);
      g.fillStyle(COLORS.cIronLight, 1); g.fillTriangle(i * 8 + 3, 12, i * 8 + 4, 12, i * 8 + 4, 2);
    }
  });
  bake(scene, 'fake-wall-castle', T, T, (g) => bricks(g, COLORS.cStone, COLORS.cStoneLight, COLORS.cStoneDark));
  // arrow slit in a brick wall: shoots arrows
  bake(scene, 'dart-trap-castle', T, T, (g) => {
    bricks(g, COLORS.cStone, COLORS.cStoneLight, COLORS.cStoneDark);
    g.fillStyle(COLORS.cStoneDark, 1); g.fillRect(12, 3, 8, 26);
    g.fillStyle(0x0a0810, 1); g.fillRect(14, 5, 4, 22); g.fillRect(10, 14, 12, 4);
    g.fillStyle(COLORS.lance, 1); g.fillRect(17, 15, 6, 2);
  });
  bake(scene, 'dart-castle', 22, 6, (g) => {
    g.fillStyle(COLORS.plank, 1); g.fillRect(4, 2, 14, 2);
    g.fillStyle(COLORS.cIronLight, 1); g.fillTriangle(16, 0, 22, 3, 16, 6);
    g.fillStyle(0xe8e0d0, 1); g.fillTriangle(0, 0, 6, 2, 0, 3); g.fillTriangle(0, 6, 6, 4, 0, 3);
  });
  // spiked iron weight on a chain (crusher)
  bake(scene, 'crusher-castle', T, T, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(0, 0, T, 22);
    g.fillStyle(COLORS.cIron, 1); g.fillRect(2, 2, T - 4, 17);
    g.fillStyle(COLORS.cIronLight, 1); g.fillRect(4, 3, 12, 2);
    g.fillStyle(COLORS.cIronDark, 1); g.fillCircle(8, 11, 2); g.fillCircle(24, 11, 2);
    g.fillStyle(COLORS.cIronLight, 1);
    for (let x = 0; x < T; x += 8) g.fillTriangle(x + 1, 22, x + 7, 22, x + 4, 32);
  });
  bake(scene, 'chain-castle', 6, 8, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(1, 0, 4, 5);
    g.fillStyle(COLORS.cIronLight, 1); g.fillRect(2, 1, 2, 3); g.fillRect(2, 5, 2, 3);
  });
  // rotten wooden planks (crumbling one-way block)
  const drawRotten = (g, cracked) => {
    g.fillStyle(COLORS.plankDark, 1); g.fillRect(0, 0, T, 12);
    g.fillStyle(0x7e5632, 1); g.fillRect(1, 1, 14, 8); g.fillRect(17, 1, 14, 8);
    g.fillStyle(0x4a6a3a, 0.7); g.fillRect(4, 6, 4, 3); g.fillRect(22, 2, 3, 2);   // moss
    if (cracked) {
      g.lineStyle(2, 0x2a1a0c, 1);
      g.beginPath(); g.moveTo(6, 0); g.lineTo(10, 6); g.lineTo(8, 12); g.moveTo(22, 0); g.lineTo(19, 5); g.lineTo(24, 12); g.strokePath();
    }
  };
  bake(scene, 'crumble-castle', T, T, (g) => drawRotten(g, false));
  bake(scene, 'crumble-crack-castle', T, T, (g) => drawRotten(g, true));

  // ---------------------------------------------------------------- chain lift (2 tiles), chain, pulley
  bake(scene, 'castle-lift-2', 2 * T, 18, (g) => {
    g.fillStyle(COLORS.plankDark, 1); g.fillRect(0, 1, 2 * T, 14);
    g.fillStyle(COLORS.plank, 1); g.fillRect(1, 2, 2 * T - 2, 9);
    g.fillStyle(0xc89058, 1); g.fillRect(1, 2, 2 * T - 2, 2);
    g.fillStyle(COLORS.cIron, 1); g.fillRect(0, 11, 2 * T, 4); g.fillRect(2, 1, 4, 14); g.fillRect(2 * T - 6, 1, 4, 14);
    g.fillStyle(COLORS.cIronLight, 1); g.fillCircle(4, 4, 1.5); g.fillCircle(2 * T - 4, 4, 1.5);
  });
  bake(scene, 'castle-chain', 6, 16, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillRoundedRect(0, 0, 6, 9, 2);
    g.fillStyle(COLORS.castleBgDark, 1); g.fillRect(2, 2, 2, 5);
    g.fillStyle(COLORS.cIronLight, 1); g.fillRect(2, 8, 2, 8);
  });
  bake(scene, 'pulley', 26, 26, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillCircle(13, 13, 12);
    g.fillStyle(COLORS.cIron, 1); g.fillCircle(13, 13, 9);
    g.fillStyle(COLORS.cIronDark, 1); g.fillCircle(13, 13, 3);
    g.lineStyle(2, COLORS.cIronDark, 1); g.beginPath(); g.moveTo(13, 4); g.lineTo(13, 22); g.moveTo(4, 13); g.lineTo(22, 13); g.strokePath();
  });

  // ---------------------------------------------------------------- swinging pendulum blade
  bake(scene, 'pendulum-mount', 20, 12, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(0, 0, 20, 6); g.fillCircle(10, 6, 6);
    g.fillStyle(COLORS.cIronLight, 1); g.fillCircle(10, 6, 2);
  });
  bake(scene, 'pendulum-rod', 6, 16, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillRect(0, 0, 6, 16);
    g.fillStyle(COLORS.cIron, 1); g.fillRect(2, 0, 2, 16);
  });
  // crescent axe blade, hub at (24, 6), edge pointing down
  bake(scene, 'pendulum-blade', 48, 30, (g) => {
    g.fillStyle(COLORS.cIronDark, 1); g.fillCircle(24, 6, 6);
    g.fillStyle(COLORS.cIron, 1);
    g.beginPath(); g.moveTo(24, 4); g.lineTo(2, 16); g.lineTo(6, 26); g.lineTo(24, 30); g.lineTo(42, 26); g.lineTo(46, 16); g.closePath(); g.fillPath();
    g.fillStyle(COLORS.cIronLight, 1);
    g.beginPath(); g.moveTo(4, 22); g.lineTo(7, 26); g.lineTo(24, 30); g.lineTo(41, 26); g.lineTo(44, 22); g.lineTo(24, 27); g.closePath(); g.fillPath();
    g.fillStyle(COLORS.cIronDark, 1); g.fillCircle(24, 6, 2);
  });

  // ---------------------------------------------------------------- armoured knight (mummy-style walker, 28x34, faces right)
  const drawKnight = (g, f) => {
    const b = f ? 1 : 0;
    g.fillStyle(COLORS.armorDark, 1); g.fillRect(8 - b, 28, 5, 6); g.fillRect(15 + b, 28, 5, 6);
    g.fillStyle(COLORS.armorShade, 1); g.fillRoundedRect(7, 14, 15, 15, 3);
    g.fillStyle(COLORS.armor, 1); g.fillRoundedRect(8, 15, 12, 10, 3);
    g.fillStyle(COLORS.bannerRed, 1); g.fillRect(8, 24, 13, 3);
    // helmet + visor slit + plume
    g.fillStyle(COLORS.armorShade, 1); g.fillRoundedRect(8, 3, 14, 13, 5);
    g.fillStyle(COLORS.armor, 1); g.fillRoundedRect(9, 4, 11, 10, 4);
    g.fillStyle(COLORS.armorDark, 1); g.fillRect(13, 8, 9, 2);
    g.fillStyle(COLORS.bossEye, 1); g.fillRect(18, 8, 2, 2);
    g.fillStyle(COLORS.plume, 1); g.fillEllipse(10, 3, 9, 5); g.fillTriangle(6, 3, 10, 1, 4, 8);
    // shield (back) + sword (front)
    g.fillStyle(COLORS.bannerDark, 1); g.fillRoundedRect(2, 15, 7, 11, 2);
    g.fillStyle(COLORS.gold, 1); g.fillRect(4, 19, 3, 3);
    g.fillStyle(COLORS.cIronLight, 1); g.fillRect(21, 8 + b * 2, 3, 15);
    g.fillStyle(COLORS.goldDark, 1); g.fillRect(19, 21 + b * 2, 7, 2);
  };
  bake(scene, 'knight-1', 28, 34, (g) => drawKnight(g, 0));
  bake(scene, 'knight-2', 28, 34, (g) => drawKnight(g, 1));

  // ---------------------------------------------------------------- ghost (flyer re-skin, 32x24)
  const drawGhost = (g, f) => {
    g.fillStyle(COLORS.ghostShade, 0.85); g.fillEllipse(16, 11, 24, 20);
    g.fillStyle(COLORS.ghost, 0.9); g.fillEllipse(15, 10, 21, 17);
    // wavy tail
    const w = f ? 2 : 0;
    g.fillStyle(COLORS.ghost, 0.9);
    g.fillTriangle(5, 14, 11, 14, 6 - w, 23); g.fillTriangle(11, 14, 18, 14, 14 + w, 23); g.fillTriangle(18, 14, 26, 14, 22 - w, 22);
    g.fillStyle(COLORS.ghostEye, 1); g.fillEllipse(18, 8, 4, 6); g.fillEllipse(24, 8, 4, 6); g.fillEllipse(21, 14, 5, 3);
    g.fillStyle(COLORS.ghost, 0.9); g.fillTriangle(2, 9 - w, 7, 8, 6, 13); g.fillTriangle(30, 6 + w, 26, 8, 26, 12);
  };
  bake(scene, 'ghost-1', 32, 24, (g) => drawGhost(g, 0));
  bake(scene, 'ghost-2', 32, 24, (g) => drawGhost(g, 1));

  // ---------------------------------------------------------------- treasure: golden goblet
  bake(scene, 'goblet-treasure', 22, 24, (g) => {
    g.fillStyle(COLORS.goldDark, 1);
    g.fillPoints([{ x: 2, y: 1 }, { x: 20, y: 1 }, { x: 17, y: 11 }, { x: 13, y: 14 }, { x: 13, y: 19 }, { x: 18, y: 23 }, { x: 4, y: 23 }, { x: 9, y: 19 }, { x: 9, y: 14 }, { x: 5, y: 11 }], true);
    g.fillStyle(COLORS.gold, 1);
    g.fillPoints([{ x: 4, y: 2 }, { x: 18, y: 2 }, { x: 15, y: 10 }, { x: 11, y: 13 }, { x: 7, y: 10 }], true);
    g.fillRect(10, 14, 2, 6); g.fillRect(6, 20, 10, 2);
    g.fillStyle(0xe0284a, 1); g.fillCircle(11, 6, 2);
    g.fillStyle(0x2fd06e, 1); g.fillCircle(6, 5, 1.2); g.fillCircle(16, 5, 1.2);
    g.fillStyle(0xffffff, 1); g.fillRect(5, 3, 3, 1);
  });

  // ---------------------------------------------------------------- boss: Iron Knight (80x84, faces right)
  // mode: 'walk' | 'wind' (lance lowered, about to charge) | 'charge' | 'throw' | 'air' | 'dazed' (helmet knocked askew)
  const drawBossKnight = (g, mode, f) => {
    const b = f ? 2 : 0;
    const lean = mode === 'charge' ? 4 : mode === 'wind' ? 2 : 0;
    // legs
    g.fillStyle(COLORS.bossArmorDark, 1);
    if (mode === 'air') { g.fillRoundedRect(26, 60, 12, 16, 4); g.fillRoundedRect(44, 58, 12, 16, 4); }
    else { g.fillRoundedRect(26 - b, 60, 12, 22, 4); g.fillRoundedRect(44 + b, 60, 12, 22, 4); }
    g.fillStyle(COLORS.bossArmorLight, 1);
    if (mode !== 'air') { g.fillRect(24 - b, 78, 16, 6); g.fillRect(42 + b, 78, 16, 6); }
    // body + tabard
    g.fillStyle(COLORS.bossArmorDark, 1); g.fillRoundedRect(20 + lean, 28, 42, 36, 8);
    g.fillStyle(COLORS.bossArmor, 1); g.fillRoundedRect(23 + lean, 30, 36, 30, 7);
    g.fillStyle(COLORS.bannerDark, 1); g.fillRect(30 + lean, 42, 22, 22);
    g.fillStyle(COLORS.bannerRed, 1); g.fillRect(32 + lean, 42, 18, 20);
    g.fillStyle(COLORS.gold, 1); g.fillCircle(41 + lean, 51, 4);
    g.fillStyle(COLORS.bossArmorLight, 1); g.fillRect(26 + lean, 31, 14, 3);
    // helmet
    const hx = 30 + lean * 2, hy = mode === 'dazed' ? 10 : 6;
    g.fillStyle(COLORS.bossArmorDark, 1); g.fillRoundedRect(hx - 2, hy, 30, 26, 8);
    g.fillStyle(COLORS.bossArmor, 1); g.fillRoundedRect(hx, hy + 2, 26, 21, 7);
    g.fillStyle(COLORS.bossArmorLight, 1); g.fillRect(hx + 3, hy + 4, 8, 3);
    if (mode === 'dazed') {
      // visor knocked open: dizzy eyes, no spike
      g.fillStyle(0x10121a, 1); g.fillRect(hx + 8, hy + 9, 18, 9);
      g.lineStyle(2, 0xffffff, 1);
      g.beginPath(); g.moveTo(hx + 11, hy + 11); g.lineTo(hx + 15, hy + 16); g.moveTo(hx + 15, hy + 11); g.lineTo(hx + 11, hy + 16);
      g.moveTo(hx + 19, hy + 11); g.lineTo(hx + 23, hy + 16); g.moveTo(hx + 23, hy + 11); g.lineTo(hx + 19, hy + 16); g.strokePath();
      g.fillStyle(COLORS.bossArmorDark, 1); g.fillRect(hx + 4, hy - 4, 22, 5);   // visor flipped up
    } else {
      g.fillStyle(0x10121a, 1); g.fillRect(hx + 10, hy + 11, 16, 4);
      g.fillStyle(COLORS.bossEye, 1); g.fillRect(hx + 16, hy + 11, 4, 4); g.fillRect(hx + 22, hy + 11, 3, 4);
      // spike + plume on top: stomping now hurts
      g.fillStyle(COLORS.cIronLight, 1); g.fillTriangle(hx + 9, hy + 2, hx + 17, hy + 2, hx + 13, hy - 6);
      g.fillStyle(COLORS.plume, 1); g.fillEllipse(hx - 2, hy + 4, 14, 8); g.fillTriangle(hx - 10, hy + 2, hx - 2, hy, hx - 12, hy + 14);
    }
    // shield arm (back) and weapon arm (front)
    g.fillStyle(COLORS.bannerDark, 1); g.fillRoundedRect(10 + lean, 32, 16, 28, { tl: 3, tr: 3, bl: 8, br: 8 });
    g.fillStyle(COLORS.bannerRed, 1); g.fillRoundedRect(12 + lean, 34, 12, 23, { tl: 2, tr: 2, bl: 6, br: 6 });
    g.fillStyle(COLORS.gold, 1); g.fillRect(17 + lean, 36, 2, 18); g.fillRect(13 + lean, 42, 10, 2);
    if (mode === 'wind' || mode === 'charge') {
      // lance levelled forward
      g.fillStyle(COLORS.lance, 1); g.fillTriangle(44, 40, 44, 48, 80, 44);
      g.fillStyle(COLORS.bossArmorLight, 1); g.fillRect(40, 38, 8, 12);
    } else if (mode === 'throw') {
      g.fillStyle(COLORS.bossArmorDark, 1); g.fillRoundedRect(50, 10, 10, 26, 4);
      g.fillStyle(COLORS.cIronLight, 1); g.fillCircle(56, 8, 7);
    } else if (mode === 'air') {
      g.fillStyle(COLORS.bossArmorDark, 1); g.fillRoundedRect(54, 18, 10, 24, 4);
      g.fillStyle(COLORS.lance, 1); g.fillRect(58, 2, 4, 30);
    } else {
      g.fillStyle(COLORS.bossArmorDark, 1); g.fillRoundedRect(56, 34, 10, 22, 4);
      g.fillStyle(COLORS.lance, 1); g.fillRect(60, 6 + b, 4, 60);
      g.fillStyle(COLORS.cIronLight, 1); g.fillTriangle(58, 8 + b, 66, 8 + b, 62, -2 + b);
    }
  };
  bake(scene, 'iknight-1', 80, 84, (g) => drawBossKnight(g, 'walk', 0));
  bake(scene, 'iknight-2', 80, 84, (g) => drawBossKnight(g, 'walk', 1));
  bake(scene, 'iknight-wind', 80, 84, (g) => drawBossKnight(g, 'wind', 0));
  bake(scene, 'iknight-charge', 80, 84, (g) => drawBossKnight(g, 'charge', 1));
  bake(scene, 'iknight-throw', 80, 84, (g) => drawBossKnight(g, 'throw', 0));
  bake(scene, 'iknight-air', 80, 84, (g) => drawBossKnight(g, 'air', 0));
  bake(scene, 'iknight-dazed', 80, 84, (g) => drawBossKnight(g, 'dazed', 0));
  bake(scene, 'dizzy-stars', 40, 14, (g) => {
    g.fillStyle(0xffe066, 1);
    [[5, 7], [20, 4], [35, 8]].forEach(([x, y]) => { g.fillTriangle(x - 4, y, x + 4, y, x, y - 5); g.fillTriangle(x - 4, y, x + 4, y, x, y + 5); });
  });
  // thrown axe (spun by the boss each frame)
  bake(scene, 'thrown-axe', 24, 24, (g) => {
    g.fillStyle(COLORS.plankDark, 1); g.fillRect(11, 2, 3, 20);
    g.fillStyle(COLORS.cIron, 1); g.fillPoints([{ x: 13, y: 3 }, { x: 23, y: 1 }, { x: 22, y: 12 }, { x: 13, y: 10 }], true);
    g.fillStyle(COLORS.cIronLight, 1); g.fillRect(20, 2, 2, 9);
  });
  // ground shockwave from the leap slam
  bake(scene, 'shockwave', 36, 22, (g) => {
    g.fillStyle(COLORS.cStoneLight, 0.5); g.fillEllipse(18, 16, 36, 12);
    g.fillStyle(0xe8e0f0, 0.9);
    [[6, 14, 5], [14, 8, 7], [24, 10, 6], [31, 15, 4]].forEach(([x, y, r]) => g.fillTriangle(x - r, 22, x + r, 22, x, y - r));
  });
  bake(scene, 'stone-dust', 40, 20, (g) => {
    g.fillStyle(COLORS.cStoneLight, 0.8);
    [[6, 12, 5], [16, 8, 6], [27, 11, 5], [35, 14, 4]].forEach(([x, y, r]) => g.fillCircle(x, y, r));
  });
}
