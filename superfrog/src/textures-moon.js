// ============================================================================
// textures-moon.js — procedural art for Stage 10 outside and under the Moon:
//   orbit     asteroid + station-module tiles ("tileset-orbit"), drifting
//             asteroid platforms, the Earth, the far Moon, an asteroid belt,
//             portholes, beacons, a satellite, an antenna, solar arrays,
//             alien walkers and UFOs
//   moon      regolith tiles ("tileset-moon"), grey hills, the lander, a flag,
//             a radar dish, rocks, crystal spikes, cracking regolith slabs,
//             meteors (rock, target mark, impact), moon rovers
//   mooncave  cave rock tiles ("tileset-mooncave"), the crystal-veined wall,
//             glowing crystals, rock crushers, crystal shooters, the layer
//             hatch, the exit portal, moon grubs, moon crystal + star core
// Themed versions of shared textures are named "<key>-<theme>"; themeTex()
// falls back mooncave -> moon -> space, orbit -> space (entities.js).
// Called from generateAllTextures().
// ============================================================================

function generateMoonTextures(scene) {
  const T = TILE_SIZE;
  const ROCK = 0x6e6a78, ROCK_LIGHT = 0x9a96a6, ROCK_DARK = 0x3e3b48;
  const REG = 0xa8a8b0, REG_LIGHT = 0xd6d6dc, REG_DARK = 0x6a6a74, REG_SHADE = 0x4a4a54;
  const CAVE = 0x2c3346, CAVE_LIGHT = 0x46506c, CAVE_DARK = 0x161b28;
  const CRYSTAL = 0x7fe8ff, CRYSTAL_PINK = 0xd890ff;
  const HULL = 0xd8dde6, HULL_DARK = 0x7a8496, HULL_SHADE = 0x4a5264;
  const tileset = (key, keys) => {
    const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
    keys.forEach((k, i) => { if (k) rt.draw(k, i * T, 0); });
    rt.saveTexture(key);
    rt.destroy();
  };
  const pits = (g, color, list) => { g.fillStyle(color, 1); list.forEach(([x, y, r]) => g.fillCircle(x, y, r)); };

  // ================================================================ orbit
  bake(scene, 'otile-top', T, T, (g) => {
    g.fillStyle(ROCK, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(ROCK_DARK, 0.6); g.fillRect(0, 24, T, 8);
    pits(g, ROCK_DARK, [[8, 16, 3], [22, 22, 2.5], [27, 12, 1.5]]);
    g.fillStyle(ROCK_LIGHT, 1); g.fillRect(0, 0, T, 4);
    g.fillStyle(0xc8c4d4, 1); g.fillRect(2, 0, 9, 2); g.fillRect(17, 0, 11, 2);
  });
  bake(scene, 'otile-rock', T, T, (g) => {
    g.fillStyle(ROCK, 1); g.fillRect(0, 0, T, T);
    pits(g, ROCK_DARK, [[9, 9, 3], [23, 20, 4], [6, 25, 2], [26, 6, 1.5]]);
    g.fillStyle(ROCK_LIGHT, 0.5); g.fillCircle(8, 8, 1.5); g.fillCircle(22, 19, 2);
  });
  // station module plate (TILE.CAVE): white panels, dark seams, an orange stripe
  bake(scene, 'otile-metal', T, T, (g) => {
    g.fillStyle(HULL_SHADE, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(HULL, 1); g.fillRect(1, 1, 30, 30);
    g.fillStyle(0xffffff, 0.7); g.fillRect(1, 1, 30, 2);
    g.fillStyle(HULL_DARK, 1); g.fillRect(1, 28, 30, 3); g.fillRect(15, 3, 2, 25);
    g.fillStyle(0xe88a3a, 1); g.fillRect(1, 12, 30, 3);
    g.fillStyle(HULL_DARK, 1); [[5, 6], [26, 6], [5, 22], [26, 22]].forEach(([x, y]) => g.fillCircle(x, y, 1.3));
  });
  // truss catwalk (one-way)
  bake(scene, 'otile-walk', T, T, (g) => {
    g.fillStyle(HULL_DARK, 1); g.fillRect(0, 0, T, 3); g.fillRect(0, 10, T, 2);
    g.fillStyle(HULL, 1); g.fillRect(0, 0, T, 2);
    g.lineStyle(2, HULL_DARK, 1); g.beginPath(); g.moveTo(0, 3); g.lineTo(16, 10); g.lineTo(32, 3); g.strokePath();
  });
  tileset('tileset-orbit', [null, 'otile-top', 'otile-rock', 'otile-metal', 'otile-walk', 'stile-ladder']);

  // drifting / bobbing asteroid platform (MovingPlatform: flat top at y = 1)
  bake(scene, 'asteroid-2', 2 * T, 24, (g) => {
    g.fillStyle(ROCK_DARK, 1); g.fillPoints([{ x: 0, y: 2 }, { x: 64, y: 2 }, { x: 58, y: 16 }, { x: 40, y: 23 }, { x: 20, y: 22 }, { x: 5, y: 14 }], true);
    g.fillStyle(ROCK, 1); g.fillPoints([{ x: 1, y: 1 }, { x: 63, y: 1 }, { x: 56, y: 13 }, { x: 38, y: 19 }, { x: 20, y: 18 }, { x: 6, y: 11 }], true);
    pits(g, ROCK_DARK, [[16, 9, 2.5], [40, 12, 3], [52, 6, 1.5]]);
    g.fillStyle(ROCK_LIGHT, 1); g.fillRect(1, 1, 62, 3);
  });

  // the Earth (big, in the sky), the far Moon, the asteroid belt
  bake(scene, 'earth-big', 200, 200, (g) => {
    g.fillStyle(0x6ab8ff, 0.12); g.fillCircle(100, 100, 99);
    g.fillStyle(0x6ab8ff, 0.2); g.fillCircle(100, 100, 92);
    g.fillStyle(0x1f5fb8, 1); g.fillCircle(100, 100, 86);
    g.fillStyle(0x2f86d8, 1); g.fillCircle(92, 92, 76);
    g.fillStyle(0x3fa64a, 1);
    g.fillPoints([{ x: 50, y: 60 }, { x: 78, y: 44 }, { x: 102, y: 52 }, { x: 96, y: 78 }, { x: 108, y: 100 }, { x: 88, y: 128 }, { x: 76, y: 110 }, { x: 58, y: 96 }], true);
    g.fillPoints([{ x: 124, y: 70 }, { x: 156, y: 76 }, { x: 166, y: 104 }, { x: 146, y: 130 }, { x: 130, y: 112 }], true);
    g.fillStyle(0xc8b06a, 1); g.fillEllipse(86, 64, 18, 10); g.fillEllipse(146, 96, 14, 9);
    g.fillStyle(0xffffff, 0.85); g.fillEllipse(70, 140, 60, 10); g.fillEllipse(130, 54, 50, 9); g.fillEllipse(110, 90, 34, 7); g.fillEllipse(150, 150, 30, 7);
    g.fillStyle(0xffffff, 0.9); g.fillEllipse(100, 20, 46, 10);
    g.fillStyle(0x020714, 0.35); g.fillCircle(124, 112, 72);   // night side
  });
  bake(scene, 'moon-far', 64, 64, (g) => {
    g.fillStyle(0xd8d8e0, 0.15); g.fillCircle(32, 32, 31);
    g.fillStyle(0xbcbcc6, 1); g.fillCircle(32, 32, 27);
    pits(g, 0x8e8e9a, [[22, 24, 6], [40, 38, 8], [38, 18, 3], [20, 42, 4]]);
    g.fillStyle(0x020714, 0.3); g.fillCircle(40, 38, 24);
  });
  bake(scene, 'asteroid-belt', 512, 150, (g) => {
    for (let i = 0; i < 46; i++) {
      const x = (i * 113 + (i % 5) * 29) % 512, y = 20 + ((i * 47) % 110), r = 2 + (i % 6) * 1.6;
      g.fillStyle(i % 3 ? 0x3a3646 : 0x4c4858, 0.9); g.fillEllipse(x, y, r * 2.4, r * 1.8);
      g.fillStyle(0x6e6a7e, 0.7); g.fillEllipse(x - r * 0.3, y - r * 0.3, r, r * 0.7);
    }
  });

  // decor
  bake(scene, 'porthole', 22, 22, (g) => {
    g.fillStyle(HULL_SHADE, 1); g.fillCircle(11, 11, 10);
    g.fillStyle(HULL_DARK, 1); g.fillCircle(11, 11, 8);
    g.fillStyle(0x10304a, 1); g.fillCircle(11, 11, 6);
    g.fillStyle(0x9fe4ff, 0.8); g.fillCircle(9, 9, 2);
  });
  bake(scene, 'beacon', 12, 30, (g) => {
    g.fillStyle(HULL_DARK, 1); g.fillRect(5, 6, 2, 24); g.fillRect(2, 26, 8, 4);
    g.fillStyle(0x5a1010, 1); g.fillCircle(6, 4, 4);
  });
  bake(scene, 'beacon-light', 18, 18, (g) => {
    g.fillStyle(0xff4040, 0.3); g.fillCircle(9, 9, 9); g.fillStyle(0xff7060, 1); g.fillCircle(9, 9, 4);
  });
  bake(scene, 'satellite', 170, 70, (g) => {
    [[2, 18], [110, 18]].forEach(([x]) => {
      g.fillStyle(0x1c2c5a, 1); g.fillRect(x, 18, 58, 34);
      g.fillStyle(0x3a5aa8, 1); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(x + 2 + i * 14, 20 + j * 16, 12, 14);
    });
    g.fillStyle(HULL_DARK, 1); g.fillRect(58, 33, 54, 4);
    g.fillStyle(0xd8b040, 1); g.fillRoundedRect(68, 20, 34, 30, 4);
    g.fillStyle(0xf0d070, 1); g.fillRect(70, 22, 30, 4);
    g.fillStyle(HULL, 1); g.fillCircle(85, 14, 7); g.fillStyle(HULL_DARK, 1); g.fillRect(84, 0, 2, 10);
  });
  bake(scene, 'antenna', 30, 48, (g) => {
    g.fillStyle(HULL_DARK, 1); g.fillRect(14, 10, 3, 38); g.fillRect(6, 44, 18, 4);
    g.lineStyle(2, HULL, 1); g.beginPath(); g.moveTo(15, 30); g.lineTo(4, 18); g.moveTo(15, 30); g.lineTo(26, 18); g.strokePath();
    g.fillStyle(HULL, 1); g.fillEllipse(15, 8, 22, 10); g.fillStyle(HULL_DARK, 1); g.fillCircle(15, 8, 2);
  });
  bake(scene, 'solar-array', 200, 64, (g) => {
    g.fillStyle(HULL_DARK, 1); g.fillRect(0, 30, 200, 4);
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 40;
      g.fillStyle(0x1c2c5a, 1); g.fillRect(x, 4, 34, 56);
      g.fillStyle(0x3456a0, 1); for (let j = 0; j < 4; j++) g.fillRect(x + 2, 6 + j * 13, 30, 11);
    }
  });

  // alien walker (mummy-style, 28x34, faces right): green, big eye, antennae
  const drawAlien = (g, f) => {
    const b = f ? 2 : 0;
    g.fillStyle(0x2f6a26, 1); g.fillRect(8 - b / 2, 26, 5, 8); g.fillRect(15 + b / 2, 26, 5, 8);
    g.fillStyle(0x5ad04a, 1); g.fillRoundedRect(6, 14, 16, 14, 5);
    g.fillStyle(0x8af07a, 1); g.fillEllipse(13, 18, 8, 4);
    g.fillStyle(0x5ad04a, 1); g.fillCircle(14, 9, 8);
    g.fillStyle(0xffffff, 1); g.fillCircle(17, 8, 4.5); g.fillStyle(0x10141f, 1); g.fillCircle(18 + b / 2, 8, 2.2);
    g.fillStyle(0x2f6a26, 1); g.fillRect(9, 0, 2, 4); g.fillRect(17, 0, 2, 3);
    g.fillStyle(0xff60c0, 1); g.fillCircle(10, 1, 1.6); g.fillCircle(18, 1, 1.6);
    g.fillStyle(0x5ad04a, 1); g.fillRect(20, 17 + b, 6, 3);
    g.fillStyle(0x10141f, 1); g.fillRect(14, 13, 6, 1);
  };
  bake(scene, 'alien-1', 28, 34, (g) => drawAlien(g, 0));
  bake(scene, 'alien-2', 28, 34, (g) => drawAlien(g, 1));
  // UFO (flyer, 32x24)
  const drawUfo = (g, f) => {
    g.fillStyle(0x9fe4ff, 0.65); g.fillEllipse(16, 8, 14, 12);
    g.fillStyle(0x5ad04a, 1); g.fillCircle(16, 9, 3);
    g.fillStyle(HULL_DARK, 1); g.fillEllipse(16, 14, 30, 9);
    g.fillStyle(HULL, 1); g.fillEllipse(16, 12, 28, 6);
    [6, 12, 20, 26].forEach((x, i) => { g.fillStyle((i + f) % 2 ? 0xffe066 : 0xff6060, 1); g.fillCircle(x, 15, 1.6); });
    g.fillStyle(0x9fffb0, f ? 0.45 : 0.25); g.fillTriangle(11, 18, 21, 18, 16 + (f ? 3 : -3), 24);
  };
  bake(scene, 'ufo-1', 32, 24, (g) => drawUfo(g, 0));
  bake(scene, 'ufo-2', 32, 24, (g) => drawUfo(g, 1));

  // ================================================================ moon
  bake(scene, 'mtile-top', T, T, (g) => {
    g.fillStyle(REG, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(REG_DARK, 0.5); g.fillRect(0, 20, T, 12);
    pits(g, REG_DARK, [[9, 15, 3], [24, 24, 2.5], [18, 9, 1.5]]);
    g.fillStyle(REG_LIGHT, 1); g.fillRect(0, 0, T, 5);
    g.fillStyle(0xf0f0f4, 1); g.fillRect(3, 0, 8, 2); g.fillRect(19, 0, 9, 2);
    g.fillStyle(REG_DARK, 0.6); g.fillRect(12, 4, 4, 1);
  });
  bake(scene, 'mtile-rock', T, T, (g) => {
    g.fillStyle(REG_DARK, 1); g.fillRect(0, 0, T, T);
    pits(g, REG_SHADE, [[8, 10, 3.5], [23, 20, 4], [6, 26, 2], [26, 5, 1.5]]);
    g.fillStyle(REG, 0.35); g.fillCircle(7, 9, 1.5); g.fillCircle(22, 19, 2);
  });
  bake(scene, 'mtile-walk', T, T, (g) => {
    g.fillStyle(REG_DARK, 1); g.fillRect(0, 0, T, 9);
    g.fillStyle(REG_LIGHT, 1); g.fillRect(0, 0, T, 3);
  });
  tileset('tileset-moon', [null, 'mtile-top', 'mtile-rock', 'otile-metal', 'mtile-walk', 'stile-ladder']);

  // grey hills on the horizon
  const hills = (key, h, base, light, peaks) => bake(scene, key, 512, h, (g) => {
    g.fillStyle(base, 1);
    const pts = [{ x: 0, y: h }];
    for (let x = 0; x <= 512; x += 16) pts.push({ x, y: h * 0.45 + Math.sin(x / 512 * Math.PI * peaks) * h * 0.18 + Math.sin(x / 512 * Math.PI * peaks * 3.1) * h * 0.06 });
    pts.push({ x: 512, y: h });
    g.fillPoints(pts, true);
    g.fillStyle(light, 0.5);
    for (let i = 0; i < 9; i++) g.fillEllipse((i * 61) % 512, h * 0.75 + (i % 3) * 10, 40 + (i % 4) * 10, 8);
  });
  hills('moon-hills-far', 180, 0x34343e, 0x44444e, 4);
  hills('moon-hills-near', 170, 0x50505a, 0x62626c, 6);

  bake(scene, 'moon-lander', 96, 84, (g) => {
    g.lineStyle(3, 0xb0b0b8, 1);
    g.beginPath(); g.moveTo(26, 50); g.lineTo(8, 82); g.moveTo(70, 50); g.lineTo(88, 82); g.moveTo(40, 54); g.lineTo(32, 82); g.moveTo(56, 54); g.lineTo(64, 82); g.strokePath();
    g.fillStyle(0x909098, 1); g.fillRect(2, 80, 14, 4); g.fillRect(80, 80, 14, 4);
    g.fillStyle(0xd8a840, 1); g.fillRect(20, 36, 56, 22);
    g.fillStyle(0xf0c860, 1); g.fillRect(20, 36, 56, 5);
    g.fillStyle(0xc8ccd4, 1); g.fillPoints([{ x: 28, y: 36 }, { x: 32, y: 10 }, { x: 64, y: 10 }, { x: 70, y: 36 }], true);
    g.fillStyle(0x203040, 1); g.fillRect(38, 16, 20, 10);
    g.fillStyle(0x9fe4ff, 0.6); g.fillRect(40, 17, 6, 4);
    g.fillStyle(0x808890, 1); g.fillRect(46, 2, 3, 9);
  });
  bake(scene, 'moon-flag', 40, 56, (g) => {
    g.fillStyle(0xd0d0d8, 1); g.fillRect(4, 2, 3, 54); g.fillRect(4, 2, 30, 2);
    g.fillStyle(0x2a8a3a, 1); g.fillRect(7, 4, 27, 18);
    g.fillStyle(0xffe066, 1); g.fillCircle(17, 13, 4);
    g.fillStyle(0xffffff, 1); g.fillTriangle(24, 8, 30, 13, 24, 18);
  });
  bake(scene, 'moon-dish', 64, 70, (g) => {
    g.fillStyle(0x808890, 1); g.fillRect(29, 34, 6, 36); g.fillRect(18, 64, 28, 6);
    g.fillStyle(0xc8ccd4, 1); g.fillEllipse(32, 22, 56, 30);
    g.fillStyle(0x9aa0aa, 1); g.fillEllipse(32, 20, 46, 20);
    g.lineStyle(2, 0x808890, 1); g.beginPath(); g.moveTo(14, 18); g.lineTo(32, 4); g.lineTo(50, 18); g.strokePath();
    g.fillStyle(0xff6060, 1); g.fillCircle(32, 4, 3);
  });
  bake(scene, 'moon-rock', 44, 24, (g) => {
    g.fillStyle(REG_SHADE, 1); g.fillEllipse(22, 15, 42, 18);
    g.fillStyle(REG_DARK, 1); g.fillEllipse(19, 12, 34, 14);
    g.fillStyle(REG, 0.8); g.fillEllipse(15, 9, 14, 5);
  });
  bake(scene, 'moon-rock-small', 26, 16, (g) => {
    g.fillStyle(REG_SHADE, 1); g.fillEllipse(13, 10, 24, 11);
    g.fillStyle(REG_DARK, 1); g.fillEllipse(11, 8, 18, 8);
  });

  // crystal spikes (Moon + moon cave)
  bake(scene, 'spike-moon', T, 16, (g) => {
    g.fillStyle(REG_SHADE, 1); g.fillRect(0, 13, T, 3);
    [[3, 9, CRYSTAL], [11, 15, CRYSTAL_PINK], [20, 11, CRYSTAL], [27, 8, CRYSTAL_PINK]].forEach(([x, h, col]) => {
      g.fillStyle(col, 1); g.fillTriangle(x - 3, 14, x + 3, 14, x, 14 - h);
      g.fillStyle(0xffffff, 0.7); g.fillTriangle(x - 1, 13, x, 13, x, 15 - h);
    });
  });
  // cracking regolith slab (crumbling one-way block)
  const slab = (g, cracked) => {
    g.fillStyle(REG_SHADE, 1); g.fillRect(0, 0, T, 12);
    g.fillStyle(cracked ? 0x8a7a6a : REG, 1); g.fillRect(1, 1, 30, 9);
    g.fillStyle(REG_LIGHT, 1); g.fillRect(1, 1, 30, 2);
    if (cracked) { g.lineStyle(2, REG_SHADE, 1); g.beginPath(); g.moveTo(8, 0); g.lineTo(12, 6); g.lineTo(9, 12); g.moveTo(22, 0); g.lineTo(19, 5); g.lineTo(24, 12); g.strokePath(); }
    else { g.fillStyle(REG_DARK, 1); g.fillCircle(10, 6, 1.5); g.fillCircle(23, 5, 2); }
  };
  bake(scene, 'crumble-moon', T, T, (g) => slab(g, false));
  bake(scene, 'crumble-crack-moon', T, T, (g) => slab(g, true));

  // meteors: the rock with its trail (falling to the lower left), the target mark, the impact flash
  bake(scene, 'meteor', 48, 48, (g) => {
    g.fillStyle(0xff8a30, 0.25); g.fillPoints([{ x: 14, y: 22 }, { x: 46, y: 0 }, { x: 48, y: 4 }, { x: 26, y: 34 }], true);
    g.fillStyle(0xffc040, 0.5); g.fillPoints([{ x: 16, y: 26 }, { x: 40, y: 8 }, { x: 42, y: 11 }, { x: 22, y: 32 }], true);
    g.fillStyle(0xff7030, 1); g.fillCircle(14, 34, 11);
    g.fillStyle(ROCK_DARK, 1); g.fillCircle(13, 35, 8);
    g.fillStyle(ROCK, 1); g.fillCircle(11, 33, 5);
  });
  bake(scene, 'meteor-mark', 36, 12, (g) => {
    g.lineStyle(2, 0xff4848, 1); g.strokeEllipse(18, 6, 34, 10);
    g.fillStyle(0xff4848, 0.35); g.fillEllipse(18, 6, 18, 5);
  });
  bake(scene, 'meteor-boom', 72, 72, (g) => {
    g.fillStyle(0xff7030, 0.45); g.fillCircle(36, 36, 34);
    g.fillStyle(0xffc040, 0.8); g.fillCircle(36, 36, 22);
    g.fillStyle(0xfff4c0, 1); g.fillCircle(36, 36, 11);
    g.fillStyle(REG_DARK, 1); [[10, 20], [60, 16], [8, 52], [64, 54], [36, 4]].forEach(([x, y]) => g.fillCircle(x, y, 4));
  });

  // moon rover (crawler, 32x24): six wheels, solar panel, a red camera eye
  const drawRover = (g, f) => {
    g.fillStyle(HULL_DARK, 1); g.fillRect(4, 13, 24, 5);
    g.fillStyle(0xd8a840, 1); g.fillRoundedRect(5, 7, 22, 8, 2);
    g.fillStyle(0x3456a0, 1); g.fillRect(3, 4, 18, 4);
    g.fillStyle(HULL, 1); g.fillRect(24, 2, 2, 6); g.fillStyle(0x10141f, 1); g.fillRect(24, 1, 6, 4); g.fillStyle(0xff4848, 1); g.fillRect(f ? 28 : 27, 2, 2, 2);
    [7, 16, 25].forEach((x) => {
      g.fillStyle(0x2a2a30, 1); g.fillCircle(x, 20, 3.6);
      g.fillStyle(0x8a8a94, 1); g.fillRect(x - 1, f ? 18 : 19, 2, 2);
    });
  };
  bake(scene, 'rover-1', 32, 24, (g) => drawRover(g, 0));
  bake(scene, 'rover-2', 32, 24, (g) => drawRover(g, 1));

  // ================================================================ moon cave
  bake(scene, 'ctile-top', T, T, (g) => {
    g.fillStyle(CAVE, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(CAVE_DARK, 0.6); g.fillRect(0, 22, T, 10);
    g.fillStyle(CAVE_LIGHT, 1); g.fillRect(0, 0, T, 4);
    g.fillStyle(0x6a7898, 1); g.fillRect(4, 0, 7, 2); g.fillRect(20, 0, 8, 2);
    g.fillStyle(CRYSTAL, 0.8); g.fillRect(24, 14, 2, 2); g.fillStyle(CRYSTAL_PINK, 0.7); g.fillRect(8, 20, 2, 2);
  });
  bake(scene, 'ctile-rock', T, T, (g) => {
    g.fillStyle(CAVE, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(CAVE_DARK, 0.8); g.fillCircle(9, 10, 5); g.fillCircle(24, 22, 6);
    g.fillStyle(CAVE_LIGHT, 0.4); g.fillCircle(8, 9, 2); g.fillCircle(23, 21, 2);
    g.fillStyle(CRYSTAL, 0.55); g.fillRect(20, 6, 2, 2); g.fillRect(5, 26, 1, 1);
  });
  bake(scene, 'ctile-walk', T, T, (g) => {
    g.fillStyle(CAVE_DARK, 1); g.fillRoundedRect(0, 0, T, 10, 3);
    g.fillStyle(CAVE_LIGHT, 1); g.fillRect(1, 0, 30, 3);
    g.fillStyle(CRYSTAL, 0.7); g.fillRect(10, 5, 2, 2);
  });
  tileset('tileset-mooncave', [null, 'ctile-top', 'ctile-rock', 'ctile-rock', 'ctile-walk', 'stile-ladder']);

  bake(scene, 'mooncave-bg', 320, 256, (g) => {
    g.fillStyle(0x121624, 1); g.fillRect(0, 0, 320, 256);
    g.fillStyle(0x1a2032, 1);
    for (let i = 0; i < 14; i++) g.fillEllipse((i * 83) % 320, (i * 59) % 256, 90 + (i % 3) * 30, 50 + (i % 4) * 14);
    g.fillStyle(0x0c0f1a, 1);
    for (let i = 0; i < 10; i++) g.fillEllipse((i * 131 + 40) % 320, (i * 97 + 20) % 256, 40, 24);
    // faint crystal veins
    g.lineStyle(2, CRYSTAL, 0.18);
    g.beginPath(); g.moveTo(10, 200); g.lineTo(60, 170); g.lineTo(90, 182); g.lineTo(150, 140); g.strokePath();
    g.lineStyle(2, CRYSTAL_PINK, 0.16);
    g.beginPath(); g.moveTo(200, 30); g.lineTo(240, 60); g.lineTo(300, 50); g.strokePath();
    g.fillStyle(CRYSTAL, 0.3); [[60, 170], [150, 140], [240, 60], [280, 210]].forEach(([x, y]) => g.fillCircle(x, y, 2));
  });
  bake(scene, 'moon-crystal', 26, 28, (g) => {
    [[7, 16, CRYSTAL_PINK], [13, 24, CRYSTAL], [20, 14, CRYSTAL]].forEach(([x, h, col]) => {
      g.fillStyle(col, 1); g.fillPoints([{ x: x - 4, y: 28 }, { x: x - 3, y: 28 - h + 4 }, { x, y: 28 - h }, { x: x + 3, y: 28 - h + 4 }, { x: x + 4, y: 28 }], true);
      g.fillStyle(0xffffff, 0.6); g.fillRect(x - 1, 28 - h + 4, 1, h - 8);
    });
  });
  bake(scene, 'crystal-glow-moon', 56, 56, (g) => {
    g.fillStyle(CRYSTAL, 0.12); g.fillCircle(28, 28, 28); g.fillStyle(CRYSTAL, 0.18); g.fillCircle(28, 28, 18);
  });
  bake(scene, 'cave-vein', 52, 34, (g) => {
    g.lineStyle(3, CRYSTAL, 0.5); g.beginPath(); g.moveTo(2, 30); g.lineTo(16, 18); g.lineTo(26, 22); g.lineTo(42, 6); g.lineTo(50, 4); g.strokePath();
    g.lineStyle(2, CRYSTAL_PINK, 0.45); g.beginPath(); g.moveTo(16, 18); g.lineTo(18, 4); g.moveTo(26, 22); g.lineTo(38, 30); g.strokePath();
    g.fillStyle(0xffffff, 0.7); g.fillCircle(42, 6, 1.5); g.fillCircle(16, 18, 1.5);
  });
  // rock crusher (Stage 3 crusher in the moon cave) on a crystal-studded cable
  bake(scene, 'crusher-moon', T, T, (g) => {
    g.fillStyle(CAVE_DARK, 1); g.fillRect(0, 0, T, 24);
    g.fillStyle(CAVE_LIGHT, 1); g.fillRect(1, 1, 30, 20);
    g.fillStyle(CAVE, 1); g.fillCircle(9, 10, 4); g.fillCircle(23, 14, 5);
    g.fillStyle(CRYSTAL, 1); for (let x = 0; x < T; x += 8) g.fillTriangle(x, 22, x + 8, 22, x + 4, 32);
    g.fillStyle(0xffffff, 0.6); for (let x = 0; x < T; x += 8) g.fillRect(x + 3, 23, 1, 6);
  });
  bake(scene, 'chain-moon', 6, 8, (g) => {
    g.fillStyle(0x5a6680, 1); g.fillRect(2, 0, 2, 8); g.fillStyle(CRYSTAL, 0.8); g.fillRect(1, 3, 4, 2);
  });
  // crystal shooter in a wall (dart trap) and its shard
  bake(scene, 'dart-trap-moon', T, T, (g) => {
    g.fillStyle(CAVE, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(CAVE_DARK, 1); g.fillCircle(16, 17, 10);
    g.fillStyle(CRYSTAL_PINK, 1); g.fillCircle(16, 17, 6);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(14, 15, 2);
    g.fillStyle(CAVE_DARK, 1); g.fillRect(20, 14, 12, 6);
  });
  bake(scene, 'dart-moon', 22, 6, (g) => {
    g.fillStyle(CRYSTAL_PINK, 1); g.fillTriangle(0, 3, 22, 0, 22, 6);
    g.fillStyle(0xffffff, 0.8); g.fillRect(8, 2, 12, 1);
  });
  // the layer hatch: a glowing energy grate across the floor hole
  bake(scene, 'hatch-mooncave', T, T, (g) => {
    g.fillStyle(CAVE_DARK, 1); g.fillRect(0, 0, T, 12);
    g.fillStyle(0x3a4460, 1); g.fillRect(0, 0, T, 3);
    g.fillStyle(CRYSTAL, 0.85); for (let x = 2; x < T; x += 6) g.fillRect(x, 3, 3, 8);
    g.fillStyle(0xffe066, 1); g.fillRect(12, 4, 8, 6); g.fillStyle(CAVE_DARK, 1); g.fillRect(15, 6, 2, 3);
    g.fillStyle(CRYSTAL, 0.3); g.fillRect(0, 12, T, 20);
  });
  // the exit: a crystal portal in a rock arch
  const portal = (g, open) => {
    g.fillStyle(CAVE_DARK, 1); g.fillRoundedRect(0, 0, 40, 64, { tl: 20, tr: 20, bl: 0, br: 0 });
    g.fillStyle(CAVE_LIGHT, 1); g.fillRoundedRect(3, 3, 34, 61, { tl: 17, tr: 17, bl: 0, br: 0 });
    g.fillStyle(open ? 0x2a6a8a : 0x10141f, 1); g.fillRoundedRect(8, 10, 24, 54, { tl: 12, tr: 12, bl: 0, br: 0 });
    if (open) { g.fillStyle(CRYSTAL, 0.6); g.fillRoundedRect(11, 14, 18, 50, 9); g.fillStyle(0xffffff, 0.6); g.fillRect(17, 20, 6, 44); }
    else { g.fillStyle(CRYSTAL_PINK, 0.9); [11, 17, 23].forEach((x) => g.fillRect(x, 12, 4, 52)); }
    g.fillStyle(open ? 0x40ff80 : 0xff4848, 1); g.fillCircle(20, 6, 3);
  };
  bake(scene, 'door-locked-mooncave', 40, 64, (g) => portal(g, false));
  bake(scene, 'door-open-mooncave', 40, 64, (g) => portal(g, true));
  // moon grub (crawler, 32x24): a pale segmented larva with glowing spots
  const drawGrub = (g, f) => {
    for (let i = 0; i < 4; i++) {
      const x = 7 + i * 6, y = 16 - (i === (f ? 1 : 2) ? 2 : 0);
      g.fillStyle(0xc8c0e0, 1); g.fillCircle(x, y, 5);
      g.fillStyle(CRYSTAL_PINK, 0.8); g.fillCircle(x, y - 3, 1.3);
    }
    g.fillStyle(0xe0d8f4, 1); g.fillCircle(27, 15, 5);
    g.fillStyle(0x10141f, 1); g.fillCircle(29, 14, 1.5);
    g.fillStyle(0x8a80a8, 1); g.fillRect(29, 18, 3, 2);
  };
  bake(scene, 'grub-1', 32, 24, (g) => drawGrub(g, 0));
  bake(scene, 'grub-2', 32, 24, (g) => drawGrub(g, 1));
  // treasures
  bake(scene, 'gem-moonstone', 20, 20, (g) => {
    g.fillStyle(CRYSTAL, 0.3); g.fillCircle(10, 10, 10);
    g.fillStyle(CRYSTAL, 1); g.fillPoints([{ x: 10, y: 1 }, { x: 17, y: 8 }, { x: 10, y: 19 }, { x: 3, y: 8 }], true);
    g.fillStyle(0xd8f8ff, 1); g.fillPoints([{ x: 10, y: 3 }, { x: 14, y: 8 }, { x: 10, y: 9 }, { x: 6, y: 8 }], true);
    g.fillStyle(0xffffff, 1); g.fillRect(8, 5, 2, 2);
  });
  bake(scene, 'gem-starcore', 24, 24, (g) => {
    g.fillStyle(0xffe066, 0.3); g.fillCircle(12, 12, 12);
    g.fillStyle(0xffd040, 1);
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.5 : 10; pts.push({ x: 12 + Math.cos(a) * r, y: 12 + Math.sin(a) * r }); }
    g.fillPoints(pts, true);
    g.fillStyle(0xfff8d0, 1); g.fillCircle(12, 12, 3.5);
    g.fillStyle(CRYSTAL_PINK, 1); g.fillCircle(12, 12, 1.5);
  });
}
