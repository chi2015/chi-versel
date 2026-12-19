// ============================================================================
// textures-mountain.js — procedural art for Stage 7 (the snowy mountain):
// tiles (+ "tileset-mountain" with the same TILE ids), cold sky, far peaks,
// pine ridges, falling snow, mountain versions of shared hazards (snow cannon,
// avalanche snowballs, snow cornices, blizzard streaks, ice shards),
// chairlifts, mountain goat / snow hare / snowy owl, decor and the Storm
// Eagle boss. Mountain versions of shared textures are named "<key>-mountain";
// entities pick them up through themeTex(). Called from generateAllTextures().
// ============================================================================

function generateMountainTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  const rock = (g) => {
    g.fillStyle(COLORS.rockDark, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.rock, 1);
    g.fillRect(1, 1, 18, 13); g.fillRect(21, 1, 10, 13); g.fillRect(1, 16, 9, 15); g.fillRect(12, 16, 19, 15);
    g.fillStyle(COLORS.rockLight, 0.6); g.fillRect(2, 2, 7, 2); g.fillRect(22, 2, 4, 2); g.fillRect(13, 17, 8, 2);
    g.fillStyle(COLORS.snow, 0.5); g.fillRect(6, 9, 2, 2); g.fillRect(25, 24, 2, 2); g.fillRect(4, 26, 2, 2);
  };
  // TILE.GRASS -> rock with a thick snow cap
  bake(scene, 'mtile-top', T, T, (g) => {
    rock(g);
    g.fillStyle(COLORS.snowShade, 1); g.fillRect(0, 0, T, 11);
    g.fillStyle(COLORS.snow, 1); g.fillRect(0, 0, T, 9);
    g.fillCircle(5, 10, 3); g.fillCircle(17, 11, 3.5); g.fillCircle(27, 10, 3);
    g.fillStyle(0xffffff, 1); g.fillRect(3, 2, 8, 2); g.fillRect(19, 3, 6, 1);
  });
  bake(scene, 'mtile-rock', T, T, (g) => rock(g));
  // TILE.CAVE -> dark granite blocks (walls, tunnels)
  bake(scene, 'mtile-cave', T, T, (g) => {
    g.fillStyle(COLORS.granite, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.graniteLight, 1); g.fillRect(1, 1, 14, 14); g.fillRect(17, 1, 14, 14); g.fillRect(1, 17, 22, 14); g.fillRect(25, 17, 6, 14);
    g.fillStyle(COLORS.rockLight, 0.35); g.fillRect(2, 2, 5, 1); g.fillRect(18, 2, 6, 1); g.fillRect(3, 18, 8, 1);
  });
  // TILE.ISLAND -> snowy wooden plank (one-way)
  bake(scene, 'mtile-ledge', T, T, (g) => {
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(0, 3, T, 10);
    g.fillStyle(COLORS.wood, 1); g.fillRect(0, 4, T, 7);
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(15, 4, 1, 7);
    g.fillStyle(COLORS.snow, 1); g.fillRect(0, 0, T, 4); g.fillCircle(8, 4, 2); g.fillCircle(24, 4, 2.5);
    g.fillStyle(COLORS.iceLight, 0.9); g.fillTriangle(5, 13, 8, 13, 6.5, 18); g.fillTriangle(22, 13, 24, 13, 23, 17);
  });
  bake(scene, 'mtile-ladder', T, T, (g) => {
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(5, 0, 4, T); g.fillRect(23, 0, 4, T);
    g.fillStyle(COLORS.wood, 1); g.fillRect(6, 0, 2, T); g.fillRect(24, 0, 2, T);
    for (let y = 4; y < T; y += 9) { g.fillStyle(COLORS.wood, 1); g.fillRect(5, y, 22, 3); g.fillStyle(COLORS.snow, 0.8); g.fillRect(8, y - 1, 15, 1); }
  });
  {
    const keys = [null, 'mtile-top', 'mtile-rock', 'mtile-cave', 'mtile-ledge', 'mtile-ladder'];
    const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
    keys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
    rt.saveTexture('tileset-mountain');
  }

  // ---------------------------------------------------------------- sky, sun, far peaks, pine ridge, snowfall
  bake(scene, 'sky-mountain', 960, 540, (g) => {
    const steps = 40;
    const top = Phaser.Display.Color.ValueToColor(COLORS.mSkyTop);
    const bottom = Phaser.Display.Color.ValueToColor(COLORS.mSkyBottom);
    for (let i = 0; i < steps; i++) {
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, steps, i);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      g.fillRect(0, Math.floor((540 / steps) * i), 960, Math.ceil(540 / steps) + 1);
    }
  });
  bake(scene, 'sun-mountain', 120, 120, (g) => {
    g.fillStyle(0xffffff, 0.12); g.fillCircle(60, 60, 58);
    g.fillStyle(0xffffff, 0.2); g.fillCircle(60, 60, 44);
    g.fillStyle(0xfffbe8, 1); g.fillCircle(60, 60, 28);
  });
  bake(scene, 'peaks-tile', 480, 260, (g) => {
    const peaks = [[0, 150], [70, 60], [150, 130], [235, 20], [320, 120], [400, 50], [480, 150]];
    g.fillStyle(COLORS.peakFar, 1);
    g.beginPath(); g.moveTo(0, 260);
    peaks.forEach(([x, y]) => g.lineTo(x, y));
    g.lineTo(480, 260); g.closePath(); g.fillPath();
    // snow caps: a triangle under every summit
    g.fillStyle(COLORS.peakSnow, 1);
    for (let i = 1; i < peaks.length - 1; i++) {
      const [x, y] = peaks[i], [xl, yl] = peaks[i - 1], [xr, yr] = peaks[i + 1];
      const d = 45, tl = d / (yl - y), tr = d / (yr - y);
      const lx = x + (xl - x) * tl, rx = x + (xr - x) * tr;
      g.beginPath(); g.moveTo(x, y); g.lineTo(rx, y + d); g.lineTo(x + (rx - x) * 0.4, y + d - 10);
      g.lineTo(x, y + d + 4); g.lineTo(x - (x - lx) * 0.5, y + d - 8); g.lineTo(lx, y + d); g.closePath(); g.fillPath();
    }
    g.fillStyle(COLORS.peakShade, 0.35);
    for (let i = 1; i < peaks.length - 1; i++) {
      const [x, y] = peaks[i], [xr, yr] = peaks[i + 1];
      g.fillTriangle(x, y, xr, yr, x + 10, 260);
    }
  });
  bake(scene, 'ridge-tile', 400, 200, (g) => {
    g.fillStyle(COLORS.peakNear, 1);
    g.beginPath(); g.moveTo(0, 200);
    for (let x = 0; x <= 400; x += 10) g.lineTo(x, 90 + Math.sin((x / 400) * Math.PI * 2) * 26 + Math.sin((x / 400) * Math.PI * 6) * 8);
    g.lineTo(400, 200); g.closePath(); g.fillPath();
    // pine silhouettes
    for (let i = 0; i < 26; i++) {
      const x = (i * 157) % 400, base = 112 + Math.sin((x / 400) * Math.PI * 2) * 26 + ((i * 7) % 18);
      const h = 26 + ((i * 13) % 18);
      g.fillStyle(COLORS.pineDark, 1);
      g.fillTriangle(x - 8, base, x + 8, base, x, base - h);
      g.fillTriangle(x - 6, base - h * 0.4, x + 6, base - h * 0.4, x, base - h * 1.1);
      g.fillStyle(COLORS.snow, 0.7); g.fillTriangle(x - 3, base - h * 0.75, x + 3, base - h * 0.75, x, base - h * 1.1);
    }
    g.fillStyle(COLORS.snowShade, 1); g.fillRect(0, 170, 400, 30);
  });
  const flakes = (g, n, rMin, rMax, alpha) => {
    for (let i = 0; i < n; i++) {
      const x = (i * 73 + (i % 7) * 29) % 256, y = (i * 151 + (i % 5) * 41) % 256;
      g.fillStyle(0xffffff, alpha * (0.6 + ((i * 17) % 10) / 25));
      g.fillCircle(x, y, rMin + ((i * 11) % 10) / 10 * (rMax - rMin));
    }
  };
  bake(scene, 'snowfall-far', 256, 256, (g) => flakes(g, 60, 0.8, 1.6, 0.8));
  bake(scene, 'snowfall-near', 256, 256, (g) => flakes(g, 18, 1.8, 3, 0.9));

  // ---------------------------------------------------------------- hazards (mountain versions of shared textures)
  bake(scene, 'spike-mountain', T, 16, (g) => {
    g.fillStyle(COLORS.iceDark, 1);
    [[0, 9, 4], [8, 18, 13], [17, 26, 21], [24, 32, 28]].forEach(([a, b, tip]) => g.fillTriangle(a, 16, b, 16, tip, 1));
    g.fillStyle(COLORS.iceLight, 1);
    [[2, 6, 4], [10, 14, 13], [19, 23, 21], [26, 30, 28]].forEach(([a, b, tip]) => g.fillTriangle(a, 16, b, 16, tip, 4));
    g.fillStyle(COLORS.snow, 1); g.fillRect(0, 13, T, 3);
  });
  // snow cornice: a packed-snow block that cracks and falls
  const drawCornice = (g, cracked) => {
    g.fillStyle(COLORS.snowShade, 1); g.fillRoundedRect(0, 0, T, T - 4, 5);
    g.fillStyle(COLORS.snow, 1); g.fillRoundedRect(0, 0, T, T - 8, 5);
    g.fillStyle(COLORS.snowShade, 1); g.fillCircle(6, T - 5, 4); g.fillCircle(17, T - 3, 4); g.fillCircle(27, T - 6, 4);
    g.fillStyle(0xffffff, 1); g.fillRect(4, 3, 10, 2);
    if (cracked) {
      g.lineStyle(2, COLORS.iceDark, 1);
      g.beginPath(); g.moveTo(9, 0); g.lineTo(13, 9); g.lineTo(10, 16); g.lineTo(15, 26); g.moveTo(22, 0); g.lineTo(20, 10); g.lineTo(25, 19); g.strokePath();
    }
  };
  bake(scene, 'crumble-mountain', T, T, (g) => drawCornice(g, false));
  bake(scene, 'crumble-crack-mountain', T, T, (g) => drawCornice(g, true));
  bake(scene, 'sand-streak-mountain', 28, 3, (g) => {
    g.fillStyle(0xffffff, 1); g.fillRect(0, 1, 28, 1); g.fillStyle(0xffffff, 0.5); g.fillRect(4, 0, 16, 3);
  });
  // avalanche snowball (rolls like a barrel)
  bake(scene, 'barrel-roll-mountain', 26, 26, (g) => {
    g.fillStyle(COLORS.snowShade, 1); g.fillCircle(13, 13, 13);
    g.fillStyle(COLORS.snow, 1); g.fillCircle(12, 12, 11);
    g.fillStyle(COLORS.snowShade, 1); g.fillCircle(17, 8, 2.5); g.fillCircle(8, 17, 2); g.fillCircle(16, 18, 1.5);
    g.fillStyle(COLORS.rockDark, 0.8); g.fillCircle(7, 8, 1.5); g.fillCircle(19, 15, 1.2);
    g.fillStyle(0xffffff, 1); g.fillCircle(8, 6, 2.5);
  });
  bake(scene, 'splinters-mountain', 36, 20, (g) => {
    g.fillStyle(COLORS.snow, 1);
    [[6, 12, 5], [16, 8, 6], [27, 12, 5], [11, 4, 3], [24, 4, 3], [32, 16, 3], [3, 17, 2]].forEach(([x, y, r]) => g.fillCircle(x, y, r));
    g.fillStyle(COLORS.snowShade, 1); g.fillCircle(17, 10, 2); g.fillCircle(7, 14, 1.5);
  });
  // avalanche heap: a pile of snowballs behind a warning sign
  bake(scene, 'barrel-chute-mountain', 40, 48, (g) => {
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(4, 10, 3, 38);
    g.fillStyle(COLORS.warnYellow, 1); g.fillTriangle(5, 0, 17, 20, -7, 20);
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(4, 7, 2, 7); g.fillRect(4, 16, 2, 2);
    g.fillStyle(COLORS.snowShade, 1); g.fillEllipse(24, 44, 34, 14);
    [[16, 36, 8], [30, 36, 8], [23, 25, 8]].forEach(([x, y, r]) => {
      g.fillStyle(COLORS.snowShade, 1); g.fillCircle(x, y, r);
      g.fillStyle(COLORS.snow, 1); g.fillCircle(x - 1, y - 1, r - 1.5);
    });
  });
  // snow cannon: a snow-making fan on a sled, fires packed snowballs
  bake(scene, 'cannon-mountain', 44, 30, (g) => {
    g.fillStyle(COLORS.cannonDark, 1); g.fillRect(4, 25, 36, 4); g.fillRect(2, 23, 4, 4);
    g.fillStyle(COLORS.cannonDark, 1); g.fillRect(14, 14, 5, 12);
    g.fillStyle(COLORS.snowCannon, 1); g.fillRoundedRect(8, 3, 30, 16, 4);
    g.fillStyle(COLORS.cannonDark, 1); g.fillCircle(13, 11, 7);
    g.fillStyle(COLORS.rockLight, 1); g.fillCircle(13, 11, 5);
    g.fillStyle(COLORS.cannonDark, 1); g.fillRect(12, 6, 2, 10); g.fillRect(8, 10, 10, 2);
    g.fillStyle(COLORS.cannonDark, 1); g.fillRect(36, 7, 8, 9);
    g.fillStyle(COLORS.snow, 1); g.fillRect(20, 4, 14, 2); g.fillRect(8, 3, 30, 1);
  });
  bake(scene, 'cannonball-mountain', 16, 16, (g) => {
    g.fillStyle(COLORS.snowShade, 1); g.fillCircle(8, 8, 7);
    g.fillStyle(COLORS.snow, 1); g.fillCircle(7, 7, 5.5);
    g.fillStyle(0xffffff, 1); g.fillCircle(5, 5, 2);
  });
  bake(scene, 'fuse-spark-mountain', 14, 14, (g) => {
    g.fillStyle(COLORS.crystal, 0.5); g.fillCircle(7, 7, 7);
    g.fillStyle(0xffffff, 1); g.fillCircle(7, 7, 3);
  });

  // ---------------------------------------------------------------- chairlift (moving platform) + cable bits
  bake(scene, 'chairlift-2', 2 * T, 18, (g) => {
    g.fillStyle(COLORS.cannonDark, 1); g.fillRect(0, 2, 2 * T, 4); g.fillRect(2, 6, 3, 12); g.fillRect(2 * T - 5, 6, 3, 12);
    g.fillStyle(COLORS.liftSeat, 1); g.fillRect(2, 3, 2 * T - 4, 6);
    g.fillStyle(COLORS.liftSeatDark, 1); g.fillRect(2, 8, 2 * T - 4, 2);
    g.fillStyle(COLORS.snow, 1); g.fillRect(4, 0, 2 * T - 8, 3); g.fillCircle(14, 2, 2); g.fillCircle(44, 2, 2.5);
  });
  bake(scene, 'chair-pole', 4, 8, (g) => { g.fillStyle(COLORS.cannonDark, 1); g.fillRect(0, 0, 4, 8); g.fillStyle(COLORS.rockLight, 1); g.fillRect(1, 0, 1, 8); });
  bake(scene, 'chair-grip', 18, 12, (g) => {
    g.fillStyle(COLORS.cannonDark, 1); g.fillRoundedRect(0, 2, 18, 10, 3);
    g.fillStyle(COLORS.rockLight, 1); g.fillCircle(5, 4, 3); g.fillCircle(13, 4, 3);
  });
  bake(scene, 'cable', 8, 3, (g) => { g.fillStyle(COLORS.cannonDark, 1); g.fillRect(0, 0, 8, 3); g.fillStyle(COLORS.rockLight, 0.7); g.fillRect(0, 0, 8, 1); });
  bake(scene, 'cable-tower', 24, 64, (g) => {
    g.fillStyle(COLORS.cannonDark, 1); g.fillRect(9, 4, 6, 60); g.fillRect(0, 0, 24, 6);
    g.lineStyle(2, COLORS.cannonDark, 1); g.beginPath(); g.moveTo(12, 20); g.lineTo(2, 6); g.moveTo(12, 20); g.lineTo(22, 6); g.strokePath();
    g.fillStyle(COLORS.snow, 1); g.fillRect(0, 0, 24, 2);
  });

  // ---------------------------------------------------------------- mountain goat (charging walker, 36x32, faces right)
  const drawGoat = (g, f, lunge) => {
    const b = f ? 2 : 0, h = lunge ? 4 : 0;   // lunging: head down, horns forward
    g.fillStyle(COLORS.goatShade, 1);
    g.fillRect(8 - b, 22, 4, 10); g.fillRect(25 + b, 22, 4, 10);
    g.fillStyle(COLORS.goat, 1);
    g.fillRect(11 + b, 22, 4, 10); g.fillRect(21 - b, 22, 4, 10);
    g.fillEllipse(17, 18, 26, 14);
    g.fillStyle(COLORS.goatShade, 1); g.fillEllipse(15, 22, 20, 5);
    // head + beard
    g.fillStyle(COLORS.goat, 1); g.fillEllipse(30, 11 + h, 10, 12); g.fillRect(25, 9 + h, 6, 10);
    g.fillTriangle(30, 16 + h, 34, 16 + h, 31, 23 + h);
    g.fillStyle(COLORS.goatHorn, 1);
    g.fillTriangle(27, 6 + h, 30, 6 + h, lunge ? 36 : 24, lunge ? 6 : 0);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(31, 10 + h, 1.4);
    g.fillStyle(COLORS.goatHorn, 1); g.fillRect(4, 13, 4, 3);
    g.fillStyle(COLORS.goatHorn, 1); g.fillRect(8 - b, 30, 4, 2); g.fillRect(25 + b, 30, 4, 2); g.fillRect(11 + b, 30, 4, 2); g.fillRect(21 - b, 30, 4, 2);
  };
  bake(scene, 'goat-1', 36, 32, (g) => drawGoat(g, 0, false));
  bake(scene, 'goat-2', 36, 32, (g) => drawGoat(g, 1, false));
  bake(scene, 'goat-lunge', 36, 32, (g) => drawGoat(g, 1, true));

  // ---------------------------------------------------------------- snow hare (fast crawler, 32x24, faces right)
  const drawHare = (g, f) => {
    const b = f ? 3 : 0;
    g.fillStyle(COLORS.hareShade, 1); g.fillEllipse(13 - b, 20, 14, 7);
    g.fillStyle(COLORS.hare, 1); g.fillEllipse(14, 15, 20, 13);
    g.fillCircle(4, 13, 3);
    g.fillEllipse(24, 11, 11, 10);
    g.fillEllipse(21, 3, 4, 12); g.fillEllipse(25, 3, 4, 11);
    g.fillStyle(COLORS.hareEar, 1); g.fillEllipse(21, 3, 1.6, 8); g.fillEllipse(25, 3, 1.6, 7);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(26, 10, 1.4);
    g.fillStyle(COLORS.hareEar, 1); g.fillCircle(29.5, 12, 1.2);
    g.fillStyle(COLORS.hare, 1); g.fillEllipse(22 + b, 21, 8, 4);
  };
  bake(scene, 'hare-1', 32, 24, (g) => drawHare(g, 0));
  bake(scene, 'hare-2', 32, 24, (g) => drawHare(g, 1));

  // ---------------------------------------------------------------- snowy owl (flyer re-skin, 32x22)
  const drawOwl = (g, up) => {
    g.fillStyle(COLORS.owlSpot, 1);
    if (up) { g.fillTriangle(16, 10, 0, 1, 7, 13); g.fillTriangle(16, 10, 32, 1, 25, 13); }
    else { g.fillTriangle(16, 9, 0, 17, 8, 8); g.fillTriangle(16, 9, 32, 17, 24, 8); }
    g.fillStyle(COLORS.owl, 1);
    if (up) { g.fillTriangle(16, 11, 2, 3, 8, 12); g.fillTriangle(16, 11, 30, 3, 24, 12); }
    else { g.fillTriangle(16, 10, 2, 16, 9, 9); g.fillTriangle(16, 10, 30, 16, 23, 9); }
    g.fillEllipse(16, 12, 13, 15);
    g.fillStyle(COLORS.owlSpot, 1); g.fillRect(13, 15, 2, 1); g.fillRect(18, 16, 2, 1); g.fillRect(15, 18, 2, 1);
    g.fillStyle(COLORS.owlEye, 1); g.fillCircle(13.5, 9, 2.4); g.fillCircle(18.5, 9, 2.4);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(13.5, 9, 1.1); g.fillCircle(18.5, 9, 1.1);
    g.fillStyle(COLORS.owlBeak, 1); g.fillTriangle(15, 11, 17, 11, 16, 14);
  };
  bake(scene, 'owl-1', 32, 22, (g) => drawOwl(g, false));
  bake(scene, 'owl-2', 32, 22, (g) => drawOwl(g, true));

  // ---------------------------------------------------------------- decor
  const drawPine = (g, w, h) => {
    const cx = w / 2;
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(cx - 3, h - 12, 6, 12);
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const y0 = h - 10 - i * (h - 14) / tiers * 0.9, wd = (w / 2) * (1 - i * 0.2), th = (h - 10) / tiers * 1.4;
      g.fillStyle(COLORS.pineDark, 1); g.fillTriangle(cx - wd, y0, cx + wd, y0, cx, y0 - th);
      g.fillStyle(COLORS.pine, 1); g.fillTriangle(cx - wd + 4, y0 - 2, cx + 2, y0 - 2, cx, y0 - th + 2);
      g.fillStyle(COLORS.snow, 1); g.fillTriangle(cx - wd * 0.55, y0 - th * 0.45, cx + wd * 0.55, y0 - th * 0.45, cx, y0 - th);
      g.fillRect(cx - wd, y0 - 3, wd * 0.6, 3);
    }
  };
  bake(scene, 'pine', 56, 100, (g) => drawPine(g, 56, 100));
  bake(scene, 'pine-small', 40, 64, (g) => drawPine(g, 40, 64));
  bake(scene, 'rock-snow', 44, 26, (g) => {
    g.fillStyle(COLORS.rockDark, 1); g.fillEllipse(22, 18, 42, 18);
    g.fillStyle(COLORS.rock, 1); g.fillEllipse(19, 16, 32, 14);
    g.fillStyle(COLORS.snow, 1); g.fillEllipse(20, 10, 30, 8);
  });
  bake(scene, 'snowman', 30, 44, (g) => {
    g.fillStyle(COLORS.snowShade, 1); g.fillCircle(15, 33, 11);
    g.fillStyle(COLORS.snow, 1); g.fillCircle(14, 32, 10); g.fillCircle(15, 17, 8); g.fillCircle(15, 6, 6);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(13, 5, 1); g.fillCircle(17, 5, 1); g.fillCircle(15, 16, 1); g.fillCircle(15, 21, 1);
    g.fillStyle(COLORS.penguinBeak, 1); g.fillTriangle(15, 7, 15, 9, 22, 8);
    g.fillStyle(COLORS.liftSeat, 1); g.fillRect(9, 10, 12, 3); g.fillRect(17, 12, 3, 7);
    g.lineStyle(2, COLORS.woodDark, 1); g.beginPath(); g.moveTo(8, 16); g.lineTo(1, 10); g.moveTo(22, 16); g.lineTo(29, 11); g.strokePath();
  });
  bake(scene, 'sign-ski', 26, 40, (g) => {
    g.fillStyle(COLORS.woodDark, 1); g.fillRect(11, 12, 4, 28);
    g.fillStyle(COLORS.wood, 1); g.fillRect(0, 2, 26, 14);
    g.fillStyle(COLORS.woodDark, 1); g.fillTriangle(16, 5, 22, 9, 16, 13); g.fillRect(5, 8, 11, 2);
    g.fillStyle(COLORS.snow, 1); g.fillRect(0, 0, 26, 3);
  });
  bake(scene, 'flag-summit', 34, 64, (g) => {
    g.fillStyle(COLORS.cannonDark, 1); g.fillRect(3, 0, 3, 64);
    g.fillStyle(COLORS.liftSeat, 1); g.fillTriangle(6, 3, 34, 11, 6, 20);
    g.fillStyle(COLORS.snow, 1); g.fillTriangle(10, 8, 18, 11, 10, 15);
    g.fillStyle(COLORS.snowShade, 1); g.fillEllipse(5, 62, 14, 5);
  });

  // ---------------------------------------------------------------- boss: Storm Eagle (100x76, faces right)
  // pose: 'up' / 'down' (flapping), 'spread' (wind-up), 'dive' (wings folded, beak down), 'stuck' (beak in the snow)
  const W = 100, H = 76;
  const drawEagle = (g, pose) => {
    const wing = (tipX, tipY, rootY) => {
      g.fillStyle(COLORS.eagleDark, 1); g.fillTriangle(40, rootY, 62, rootY, tipX, tipY);
      g.fillStyle(COLORS.eagle, 1); g.fillTriangle(44, rootY + 2, 60, rootY + 2, tipX + (tipX < 50 ? 6 : -6), tipY + (tipY < rootY ? 6 : -6));
      g.fillStyle(COLORS.eagleIce, 0.9);
      for (let k = 0; k < 4; k++) { const t = 0.55 + k * 0.12; g.fillTriangle(40 + (tipX - 40) * t, rootY + (tipY - rootY) * t, 44 + (tipX - 44) * t, rootY + 3 + (tipY - rootY) * t, 38 + (tipX - 40) * t, rootY + 8 + (tipY - rootY) * t); }
    };
    if (pose === 'dive') {
      // head down, wings swept back up
      wing(30, 2, 26); wing(70, 2, 26);
      g.fillStyle(COLORS.eagle, 1); g.fillEllipse(50, 36, 22, 40);
      g.fillStyle(COLORS.eagleDark, 1); g.fillTriangle(42, 14, 58, 14, 50, 0);
      g.fillStyle(COLORS.eagleHead, 1); g.fillCircle(50, 58, 10);
      g.fillStyle(COLORS.eagleBeak, 1); g.fillTriangle(45, 64, 55, 64, 50, 76);
      g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(46, 58, 1.6); g.fillCircle(54, 58, 1.6);
      return;
    }
    if (pose === 'stuck') {
      // body tipped forward, beak buried in a snow pile, wings drooping
      g.fillStyle(COLORS.eagleDark, 1); g.fillTriangle(30, 30, 10, 62, 44, 50); g.fillTriangle(70, 30, 92, 62, 58, 50);
      g.fillStyle(COLORS.eagle, 1); g.fillEllipse(50, 36, 40, 30);
      g.fillStyle(COLORS.eagleDark, 1); g.fillTriangle(36, 26, 26, 14, 44, 22);
      g.fillStyle(COLORS.eagleHead, 1); g.fillCircle(62, 52, 11);
      g.fillStyle(COLORS.frogPupil, 1); g.fillRect(60, 48, 5, 2); g.fillRect(66, 48, 4, 2);
      g.fillStyle(COLORS.snowShade, 1); g.fillEllipse(68, 70, 40, 14);
      g.fillStyle(COLORS.snow, 1); g.fillEllipse(66, 68, 36, 11);
      g.fillStyle(COLORS.eagleBeak, 1); g.fillTriangle(70, 56, 76, 58, 72, 64);
      g.fillStyle(COLORS.owlEye, 1); g.fillCircle(52, 10, 3); g.fillCircle(66, 6, 3); g.fillCircle(78, 12, 3);
      return;
    }
    if (pose === 'up') { wing(6, 4, 30); wing(94, 4, 30); }
    else if (pose === 'spread') { wing(0, 22, 30); wing(100, 22, 30); }
    else { wing(10, 64, 34); wing(90, 64, 34); }
    // tail + talons
    g.fillStyle(COLORS.eagleDark, 1); g.fillTriangle(38, 44, 30, 60, 46, 54);
    g.fillStyle(COLORS.eagleBeak, 1); g.fillRect(48, 54, 3, 8); g.fillRect(55, 54, 3, 8);
    g.fillStyle(COLORS.eagle, 1); g.fillEllipse(52, 40, 34, 28);
    g.fillStyle(COLORS.eagleDark, 1); g.fillEllipse(48, 44, 22, 14);
    // head (white) + hooked beak
    g.fillStyle(COLORS.eagleHead, 1); g.fillCircle(68, 24, 11); g.fillEllipse(62, 32, 16, 10);
    g.fillStyle(COLORS.eagleBeak, 1); g.fillTriangle(76, 20, 88, 26, 76, 30); g.fillTriangle(84, 25, 88, 26, 84, 31);
    g.fillStyle(COLORS.owlEye, 1); g.fillCircle(72, 21, 2.6);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(72.6, 21, 1.3);
    g.fillStyle(COLORS.eagleDark, 1); g.fillRect(67, 17, 8, 2);
  };
  bake(scene, 'eagle-1', W, H, (g) => drawEagle(g, 'up'));
  bake(scene, 'eagle-2', W, H, (g) => drawEagle(g, 'down'));
  bake(scene, 'eagle-spread', W, H, (g) => drawEagle(g, 'spread'));
  bake(scene, 'eagle-dive', W, H, (g) => drawEagle(g, 'dive'));
  bake(scene, 'eagle-stuck', W, H, (g) => drawEagle(g, 'stuck'));
  bake(scene, 'ice-feather', 26, 10, (g) => {
    g.fillStyle(COLORS.eagleIce, 1); g.fillEllipse(12, 5, 22, 7);
    g.fillStyle(0xffffff, 1); g.fillRect(2, 4, 22, 1);
    g.fillStyle(COLORS.iceDark, 1); g.fillTriangle(22, 2, 26, 5, 22, 8);
  });
  bake(scene, 'eagle-shadow', 60, 12, (g) => { g.fillStyle(COLORS.rockDark, 0.45); g.fillEllipse(30, 6, 58, 10); });
}
