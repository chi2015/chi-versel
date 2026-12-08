// ============================================================================
// textures-ice.js — procedural art for Stage 6 (the ice cave): tiles (+
// "tileset-ice" with the same TILE ids), the cave back wall, slippery ice
// sheets, sliding ice platforms, crystals and snow decor, ice versions of the
// Stage 3 traps (frost vents, falling ice blocks, thin ice, fake ice walls),
// penguins, snow golems, ice bats and the Frost Yeti boss.
// Ice versions of shared trap textures are named "<key>-ice"; entities pick
// them up through themeTex(). Called from generateAllTextures().
// ============================================================================

function generateIceTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  const iceBlock = (g, light) => {
    g.fillStyle(COLORS.iceMid, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.ice, 1); g.fillRect(1, 1, 14, 14); g.fillRect(17, 1, 14, 14); g.fillRect(1, 17, 6, 14); g.fillRect(9, 17, 14, 14); g.fillRect(25, 17, 6, 14);
    g.fillStyle(COLORS.iceLight, light ? 0.8 : 0.5); g.fillRect(2, 2, 6, 2); g.fillRect(18, 2, 5, 2); g.fillRect(10, 18, 6, 2);
    g.fillStyle(COLORS.iceDark, 0.5); g.fillRect(0, 15, T, 2); g.fillRect(15, 0, 2, 15); g.fillRect(7, 17, 2, 15); g.fillRect(23, 17, 2, 15);
    g.lineStyle(1, COLORS.iceLight, 0.5); g.beginPath(); g.moveTo(20, 6); g.lineTo(26, 12); g.moveTo(12, 22); g.lineTo(16, 28); g.strokePath();
  };
  // TILE.GRASS -> ice block with a snow cap (any brick with air above)
  bake(scene, 'itile-top', T, T, (g) => {
    iceBlock(g, true);
    g.fillStyle(COLORS.snowShade, 1); g.fillRect(0, 0, T, 8);
    g.fillStyle(COLORS.snow, 1); g.fillRect(0, 0, T, 6);
    g.fillEllipse(6, 7, 10, 5); g.fillEllipse(20, 8, 12, 5);
    g.fillStyle(COLORS.iceLight, 1); g.fillTriangle(26, 8, 30, 8, 28, 13);
  });
  // TILE.DIRT -> packed ice blocks
  bake(scene, 'itile-ice', T, T, (g) => iceBlock(g, false));
  // TILE.CAVE -> dark frozen rock
  bake(scene, 'itile-rock', T, T, (g) => {
    g.fillStyle(COLORS.iceDeep, 1); g.fillRect(0, 0, T, T);
    noiseDots(g, T, T, 12, COLORS.caveBgDark, 0.7);
    g.fillStyle(COLORS.iceDark, 0.6); g.fillRect(4, 6, 8, 3); g.fillRect(18, 20, 9, 3);
  });
  // TILE.ISLAND -> icy ledge with icicles underneath (one-way)
  bake(scene, 'itile-ledge', T, T, (g) => {
    g.fillStyle(COLORS.iceDark, 1); g.fillRect(0, 1, T, 10);
    g.fillStyle(COLORS.ice, 1); g.fillRect(0, 1, T, 7);
    g.fillStyle(COLORS.snow, 1); g.fillRect(0, 0, T, 3);
    g.fillStyle(COLORS.iceLight, 0.9);
    [[3, 6], [10, 9], [17, 5], [24, 8], [29, 4]].forEach(([x, h]) => g.fillTriangle(x - 2, 11, x + 2, 11, x, 11 + h));
  });
  // TILE.LADDER -> frozen rope ladder
  bake(scene, 'itile-ladder', T, T, (g) => {
    g.fillStyle(COLORS.ropeDark, 1); g.fillRect(6, 0, 3, T); g.fillRect(23, 0, 3, T);
    g.fillStyle(COLORS.rope, 1); for (let y = 4; y < T; y += 10) g.fillRect(6, y, 20, 3);
    g.fillStyle(COLORS.iceLight, 0.85); for (let y = 4; y < T; y += 10) { g.fillRect(8, y + 3, 3, 3); g.fillRect(19, y + 3, 2, 4); }
  });
  const keys = [null, 'itile-top', 'itile-ice', 'itile-rock', 'itile-ledge', 'itile-ladder'];
  const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
  keys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
  rt.saveTexture('tileset-ice');
  rt.destroy();

  // ---------------------------------------------------------------- slippery ice floor sheet (drawn over floor tops)
  bake(scene, 'ice-sheet', T, 10, (g) => {
    // glossy blue glaze (no snow) so slippery floors read clearly against the snow-capped tiles
    g.fillStyle(COLORS.iceDark, 1); g.fillRect(0, 7, T, 3);
    g.fillStyle(COLORS.iceMid, 1); g.fillRect(0, 1, T, 7);
    g.fillStyle(COLORS.iceLight, 1); g.fillRect(0, 0, T, 2);
    g.fillStyle(0xffffff, 0.9);
    g.fillTriangle(4, 7, 8, 7, 11, 2); g.fillTriangle(20, 7, 22, 7, 25, 2); // diagonal glints
    g.fillRect(12, 3, 5, 1);
  });
  // sliding ice platform (2 tiles)
  bake(scene, 'ice-slider-2', 2 * T, 18, (g) => {
    g.fillStyle(COLORS.iceDark, 1); g.fillRoundedRect(0, 1, 2 * T, 16, 4);
    g.fillStyle(COLORS.ice, 1); g.fillRoundedRect(2, 1, 2 * T - 4, 11, 3);
    g.fillStyle(COLORS.iceLight, 1); g.fillRect(4, 2, 2 * T - 8, 2);
    g.fillStyle(0xffffff, 1); g.fillRect(8, 4, 10, 1); g.fillRect(40, 6, 8, 1);
    g.fillStyle(COLORS.crystal, 0.8); g.fillTriangle(10, 17, 16, 17, 13, 22); g.fillTriangle(44, 17, 50, 17, 47, 21);
  });

  // ---------------------------------------------------------------- cave back wall + decor
  bake(scene, 'ice-bg', 128, 128, (g) => {
    g.fillStyle(COLORS.caveBg, 1); g.fillRect(0, 0, 128, 128);
    g.fillStyle(COLORS.caveBgLight, 1);
    [[10, 14, 30, 18], [60, 8, 40, 22], [24, 60, 34, 20], [84, 70, 36, 24], [6, 100, 26, 16], [56, 104, 30, 14]].forEach(([x, y, w, h]) => g.fillEllipse(x + w / 2, y + h / 2, w, h));
    g.fillStyle(COLORS.caveBgDark, 1);
    [[48, 40, 18, 10], [104, 30, 16, 12], [36, 88, 14, 8], [100, 112, 20, 10]].forEach(([x, y, w, h]) => g.fillEllipse(x + w / 2, y + h / 2, w, h));
    g.fillStyle(COLORS.iceDark, 0.6);
    [[20, 46], [76, 50], [110, 92], [44, 120]].forEach(([x, y]) => { g.fillTriangle(x, y, x + 4, y - 10, x + 8, y); });
  });
  bake(scene, 'crystal-glow', 96, 96, (g) => {
    for (let r = 48; r > 0; r -= 6) { g.fillStyle(COLORS.crystal, 0.04); g.fillCircle(48, 48, r); }
  });
  bake(scene, 'crystal', 26, 30, (g) => {
    g.fillStyle(COLORS.iceDark, 1); g.fillRect(2, 26, 22, 4);
    g.fillStyle(COLORS.crystal, 1);
    g.fillPoints([{ x: 13, y: 0 }, { x: 18, y: 8 }, { x: 16, y: 27 }, { x: 10, y: 27 }, { x: 8, y: 8 }], true);
    g.fillStyle(COLORS.crystalPink, 1);
    g.fillPoints([{ x: 4, y: 10 }, { x: 8, y: 15 }, { x: 8, y: 27 }, { x: 3, y: 27 }, { x: 1, y: 15 }], true);
    g.fillStyle(COLORS.crystal, 0.8);
    g.fillPoints([{ x: 22, y: 12 }, { x: 25, y: 17 }, { x: 24, y: 27 }, { x: 19, y: 27 }, { x: 19, y: 17 }], true);
    g.fillStyle(0xffffff, 0.9); g.fillRect(12, 4, 2, 14); g.fillRect(4, 14, 1, 8);
  });
  bake(scene, 'frost', 40, 40, (g) => {
    g.lineStyle(2, COLORS.iceLight, 0.55);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, x = 20 + Math.cos(a) * 16, y = 20 + Math.sin(a) * 16;
      g.beginPath(); g.moveTo(20, 20); g.lineTo(x, y); g.strokePath();
      const bx = 20 + Math.cos(a) * 10, by = 20 + Math.sin(a) * 10;
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + 0.8) * 5, by + Math.sin(a + 0.8) * 5);
      g.moveTo(bx, by); g.lineTo(bx + Math.cos(a - 0.8) * 5, by + Math.sin(a - 0.8) * 5); g.strokePath();
    }
  });
  bake(scene, 'snowpile', 30, 16, (g) => {
    g.fillStyle(COLORS.snowShade, 1); g.fillEllipse(15, 11, 30, 12);
    g.fillStyle(COLORS.snow, 1); g.fillEllipse(13, 9, 24, 10); g.fillEllipse(21, 7, 12, 8);
  });
  bake(scene, 'hanging-icicles', 32, 22, (g) => {
    g.fillStyle(COLORS.iceLight, 0.9);
    [[4, 14], [11, 20], [18, 10], [25, 17], [30, 8]].forEach(([x, h]) => g.fillTriangle(x - 3, 0, x + 3, 0, x, h));
  });

  // ---------------------------------------------------------------- ice versions of shared trap textures
  bake(scene, 'spike-ice', T, 16, (g) => {
    g.fillStyle(COLORS.iceDark, 1); g.fillRect(0, 13, T, 3);
    for (let i = 0; i < 4; i++) {
      g.fillStyle(COLORS.ice, 1); g.fillTriangle(i * 8, 14, i * 8 + 8, 14, i * 8 + 4, 0);
      g.fillStyle(COLORS.iceLight, 1); g.fillTriangle(i * 8 + 2, 13, i * 8 + 4, 13, i * 8 + 4, 3);
    }
  });
  bake(scene, 'fake-wall-ice', T, T, (g) => iceBlock(g, false));
  // frost vent carved into an ice wall: blows ice shards
  bake(scene, 'dart-trap-ice', T, T, (g) => {
    iceBlock(g, false);
    g.fillStyle(COLORS.iceDeep, 1); g.fillCircle(16, 16, 9);
    g.fillStyle(COLORS.caveBgDark, 1); g.fillCircle(19, 16, 6);
    g.fillStyle(COLORS.crystal, 0.8); g.fillCircle(22, 16, 2);
    g.fillStyle(COLORS.snow, 1); g.fillTriangle(8, 6, 14, 6, 11, 11); g.fillTriangle(8, 26, 14, 26, 11, 21);
  });
  bake(scene, 'dart-ice', 20, 6, (g) => {
    g.fillStyle(COLORS.iceDark, 1); g.fillTriangle(0, 0, 0, 6, 20, 3);
    g.fillStyle(COLORS.iceLight, 1); g.fillTriangle(1, 1, 1, 4, 16, 3);
  });
  // falling ice block with icicle teeth (crusher)
  bake(scene, 'crusher-ice', T, T, (g) => {
    g.fillStyle(COLORS.iceDark, 1); g.fillRect(0, 0, T, 22);
    g.fillStyle(COLORS.ice, 1); g.fillRect(2, 2, T - 4, 17);
    g.fillStyle(COLORS.iceLight, 1); g.fillRect(4, 3, 10, 2);
    g.fillStyle(COLORS.iceLight, 1);
    for (let x = 0; x < T; x += 8) g.fillTriangle(x, 22, x + 8, 22, x + 4, 32);
  });
  bake(scene, 'chain-ice', 6, 8, (g) => {
    g.fillStyle(COLORS.iceMid, 1); g.fillRect(2, 0, 2, 8);
    g.fillStyle(COLORS.iceLight, 1); g.fillRect(1, 2, 4, 3);
  });
  // thin ice (crumbling one-way block)
  const drawThin = (g, cracked) => {
    g.fillStyle(COLORS.iceMid, 0.9); g.fillRect(0, 0, T, 14);
    g.fillStyle(COLORS.iceLight, 0.95); g.fillRect(0, 0, T, 5);
    g.fillStyle(0xffffff, 1); g.fillRect(4, 2, 8, 1);
    if (cracked) {
      g.lineStyle(2, COLORS.iceDeep, 1);
      g.beginPath(); g.moveTo(4, 0); g.lineTo(10, 7); g.lineTo(7, 14); g.moveTo(10, 7); g.lineTo(20, 5); g.lineTo(26, 14); g.moveTo(20, 5); g.lineTo(24, 0); g.strokePath();
    }
  };
  bake(scene, 'crumble-ice', T, T, (g) => drawThin(g, false));
  bake(scene, 'crumble-crack-ice', T, T, (g) => drawThin(g, true));

  // ---------------------------------------------------------------- penguin (crawler re-skin, 32x26, faces right)
  const drawPenguin = (g, f) => {
    const b = f ? 1 : 0;
    g.fillStyle(COLORS.penguinBeak, 1); g.fillRect(9 - b, 23, 6, 3); g.fillRect(17 + b, 23, 6, 3);
    g.fillStyle(COLORS.penguin, 1); g.fillEllipse(16, 15, 20, 20);
    g.fillStyle(COLORS.penguinBelly, 1); g.fillEllipse(18, 17, 12, 15);
    g.fillStyle(COLORS.penguin, 1); g.fillCircle(17, 6, 7);
    g.fillTriangle(6, 12 - b, 10, 20, 2, 20 - b);
    g.fillStyle(COLORS.penguinBelly, 1); g.fillCircle(20, 6, 3);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(21, 5, 1.4);
    g.fillStyle(COLORS.penguinBeak, 1); g.fillTriangle(23, 6, 30, 8, 23, 9);
  };
  bake(scene, 'penguin-1', 32, 26, (g) => drawPenguin(g, 0));
  bake(scene, 'penguin-2', 32, 26, (g) => drawPenguin(g, 1));

  // ---------------------------------------------------------------- snow golem (mummy-style walker, 28x34, faces right)
  const drawGolem = (g, f) => {
    const b = f ? 1 : 0;
    g.fillStyle(COLORS.golemShade, 1); g.fillCircle(14, 25, 9);
    g.fillStyle(COLORS.golem, 1); g.fillCircle(13, 24, 8);
    g.fillStyle(COLORS.golemShade, 1); g.fillCircle(14, 11, 7);
    g.fillStyle(COLORS.golem, 1); g.fillCircle(13, 10, 6);
    g.fillStyle(COLORS.golemEye, 1); g.fillRect(14, 8, 3, 2); g.fillRect(9, 8, 2, 2);
    g.fillStyle(COLORS.penguinBeak, 1); g.fillTriangle(16, 11, 22, 12, 16, 13);
    // stick arms + ice shards on the head
    g.lineStyle(2, COLORS.cattail, 1);
    g.beginPath(); g.moveTo(20, 20); g.lineTo(27, 15 - b * 2); g.moveTo(6, 20); g.lineTo(1, 16 + b * 2); g.strokePath();
    g.fillStyle(COLORS.iceMid, 1); g.fillTriangle(8, 5, 11, 5, 9, 0); g.fillTriangle(13, 4, 16, 4, 15, -1);
    g.fillStyle(COLORS.golemShade, 1); g.fillRect(8 - b, 31, 5, 3); g.fillRect(15 + b, 31, 5, 3);
  };
  bake(scene, 'golem-1', 28, 34, (g) => drawGolem(g, 0));
  bake(scene, 'golem-2', 28, 34, (g) => drawGolem(g, 1));

  // ---------------------------------------------------------------- ice bat (flyer re-skin, 32x22)
  const drawIceBat = (g, up) => {
    g.fillStyle(COLORS.iceBatDark, 1);
    if (up) { g.fillTriangle(16, 11, 0, 0, 6, 12); g.fillTriangle(16, 11, 32, 0, 26, 12); }
    else { g.fillTriangle(16, 10, 0, 18, 8, 8); g.fillTriangle(16, 10, 32, 18, 24, 8); }
    g.fillStyle(COLORS.iceBat, 1); g.fillEllipse(16, 12, 12, 12);
    g.fillTriangle(11, 8, 13, 2, 15, 8); g.fillTriangle(17, 8, 19, 2, 21, 8);
    g.fillStyle(COLORS.crystal, 1); g.fillCircle(13, 11, 1.8); g.fillCircle(19, 11, 1.8);
    g.fillStyle(COLORS.iceLight, 1); g.fillTriangle(14, 16, 15, 16, 14.5, 19); g.fillTriangle(17, 16, 18, 16, 17.5, 19);
  };
  bake(scene, 'icebat-1', 32, 22, (g) => drawIceBat(g, false));
  bake(scene, 'icebat-2', 32, 22, (g) => drawIceBat(g, true));

  // ---------------------------------------------------------------- boss: Frost Yeti (84x88, faces right)
  // mode: 'walk' | 'wind' (inhaling / winding up) | 'air' (leaping) | 'stuck' (feet frozen in, dazed) | 'throw'
  const drawYeti = (g, mode, f) => {
    const b = f ? 2 : 0;
    // legs + feet (stuck: ice around the feet)
    g.fillStyle(COLORS.yetiFurShade, 1); g.fillRoundedRect(22, 66 - b, 16, 20 + b, 6); g.fillRoundedRect(46, 66 + b, 16, 20 - b, 6);
    g.fillStyle(COLORS.yetiFace, 1); g.fillRoundedRect(20, 82, 20, 6, 3); g.fillRoundedRect(44, 82, 20, 6, 3);
    if (mode === 'stuck') {
      g.fillStyle(COLORS.ice, 0.9); g.fillRoundedRect(14, 72, 56, 16, 5);
      g.fillStyle(COLORS.iceLight, 1); g.fillRect(18, 74, 20, 2); g.fillRect(48, 76, 12, 2);
    }
    // body (shaggy)
    g.fillStyle(COLORS.yetiFurShade, 1); g.fillEllipse(42, 48, 58, 50);
    g.fillStyle(COLORS.yetiFur, 1); g.fillEllipse(41, 46, 52, 44);
    g.fillStyle(COLORS.yetiFurShade, 1);
    for (let x = 18; x < 66; x += 8) g.fillTriangle(x, 66, x + 8, 66, x + 4, 72);
    // head + face
    g.fillStyle(COLORS.yetiFurShade, 1); g.fillCircle(48, 22, 17);
    g.fillStyle(COLORS.yetiFur, 1); g.fillCircle(47, 20, 15);
    g.fillStyle(COLORS.yetiFace, 1); g.fillRoundedRect(44, 16, 20, 18, 7);
    g.fillStyle(COLORS.iceLight, 1); g.fillTriangle(34, 8, 40, 8, 30, -0); g.fillTriangle(56, 6, 62, 8, 66, 0); // icy horns
    if (mode === 'stuck') {
      g.lineStyle(2, COLORS.yetiFaceDark, 1);
      g.beginPath(); g.moveTo(49, 19); g.lineTo(54, 24); g.moveTo(54, 19); g.lineTo(49, 24); g.moveTo(57, 19); g.lineTo(62, 24); g.moveTo(62, 19); g.lineTo(57, 24); g.strokePath();
    } else {
      g.fillStyle(COLORS.frogEye, 1); g.fillCircle(52, 21, 3); g.fillCircle(60, 21, 3);
      g.fillStyle(COLORS.crystal, 1); g.fillCircle(53, 21, 1.6); g.fillCircle(61, 21, 1.6);
      g.fillStyle(COLORS.yetiFaceDark, 1); g.fillRect(48, 16, 8, 2); g.fillRect(57, 16, 7, 2);
    }
    // mouth
    g.fillStyle(COLORS.yetiFaceDark, 1);
    if (mode === 'wind') { g.fillEllipse(57, 29, 10, 8); g.fillStyle(COLORS.crystal, 0.9); g.fillCircle(58, 29, 3); }
    else { g.fillRect(50, 28, 12, 3); g.fillStyle(COLORS.frogEye, 1); g.fillTriangle(51, 28, 54, 28, 52.5, 31); g.fillTriangle(58, 28, 61, 28, 59.5, 31); }
    // arms
    g.fillStyle(COLORS.yetiFurShade, 1);
    if (mode === 'air' || mode === 'throw') {
      g.fillRoundedRect(14, 8, 14, 32, 7); g.fillRoundedRect(58, 30, 14, 26, 7);
      if (mode === 'throw') { g.fillStyle(COLORS.snow, 1); g.fillCircle(20, 8, 8); }
    } else {
      g.fillRoundedRect(10, 34, 14, 34, 7); g.fillRoundedRect(60, 34, 14, 34, 7);
      g.fillStyle(COLORS.yetiFace, 1); g.fillCircle(17, 68, 6); g.fillCircle(67, 68, 6);
    }
  };
  bake(scene, 'yeti-1', 84, 88, (g) => drawYeti(g, 'walk', 0));
  bake(scene, 'yeti-2', 84, 88, (g) => drawYeti(g, 'walk', 1));
  bake(scene, 'yeti-wind', 84, 88, (g) => drawYeti(g, 'wind', 0));
  bake(scene, 'yeti-air', 84, 88, (g) => drawYeti(g, 'air', 0));
  bake(scene, 'yeti-throw', 84, 88, (g) => drawYeti(g, 'throw', 0));
  bake(scene, 'yeti-stuck', 84, 88, (g) => drawYeti(g, 'stuck', 0));
  bake(scene, 'snowball', 18, 18, (g) => {
    g.fillStyle(COLORS.snowShade, 1); g.fillCircle(9, 9, 8);
    g.fillStyle(COLORS.snow, 1); g.fillCircle(8, 8, 6.5);
    g.fillStyle(0xffffff, 1); g.fillCircle(6, 6, 2);
  });
  bake(scene, 'icicle', 16, 36, (g) => {
    g.fillStyle(COLORS.iceDark, 1); g.fillTriangle(0, 0, 16, 0, 8, 36);
    g.fillStyle(COLORS.ice, 1); g.fillTriangle(2, 0, 13, 0, 8, 30);
    g.fillStyle(COLORS.iceLight, 1); g.fillTriangle(4, 0, 7, 0, 7, 20);
  });
  // frost breath: a cone of freezing mist, mouth at the left (scaled out to the right)
  bake(scene, 'frost-breath', 200, 48, (g) => {
    g.fillStyle(COLORS.iceLight, 0.35); g.fillTriangle(0, 18, 200, 0, 200, 48); g.fillTriangle(0, 30, 200, 0, 200, 48);
    g.fillStyle(0xffffff, 0.45);
    [[30, 24, 8], [70, 20, 11], [110, 28, 13], [150, 18, 14], [180, 32, 12]].forEach(([x, y, r]) => g.fillCircle(x, y, r));
    g.fillStyle(COLORS.crystal, 0.8); [[50, 22], [95, 30], [140, 14], [170, 36]].forEach(([x, y]) => g.fillRect(x, y, 3, 3));
  });
  bake(scene, 'ice-shatter', 40, 20, (g) => {
    g.fillStyle(COLORS.iceLight, 1);
    [[4, 12, 6, 4], [14, 4, 5, 5], [24, 10, 7, 4], [32, 3, 4, 4], [10, 16, 5, 3]].forEach(([x, y, w, h]) => g.fillTriangle(x, y + h, x + w, y + h, x + w / 2, y));
  });
}
