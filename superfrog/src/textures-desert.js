// ============================================================================
// textures-desert.js — procedural art for Stage 2 (desert): tiles (+ a second
// packed tileset with the same TILE ids), background, decor, hazards, desert
// enemies and the Sandstinger boss. Called from generateAllTextures().
// ============================================================================

function generateDesertTextures(scene) {
  const T = TILE_SIZE;

  // ---------------------------------------------------------------- tiles
  // TILE.GRASS -> sand-topped sandstone
  bake(scene, 'dtile-sand', T, T, (g) => {
    g.fillStyle(COLORS.sandstone, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.sandstoneDark, 1); g.fillRect(0, T - 6, T, 6);
    noiseDots(g, T, T, 10, COLORS.sandstoneShadow, 0.45);
    g.fillStyle(COLORS.sand, 1); g.fillRect(0, 0, T, 11);
    g.fillStyle(COLORS.sandDark, 1); g.fillRect(0, 9, T, 3);
    g.fillStyle(COLORS.sandLight, 1);
    for (let x = 0; x < T; x += 8) g.fillEllipse(x + 4, 1, 9, 4);
    g.fillStyle(COLORS.sandDark, 0.6);
    g.fillRect(3, 5, 6, 1); g.fillRect(17, 6, 8, 1);
  });

  // TILE.DIRT -> layered sandstone
  bake(scene, 'dtile-sandstone', T, T, (g) => {
    g.fillStyle(COLORS.sandstone, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(COLORS.sandstoneDark, 0.5);
    g.fillRect(0, 10, T, 2); g.fillRect(0, 22, T, 2);
    noiseDots(g, T, T, 12, COLORS.sandstoneShadow, 0.4);
    g.lineStyle(1, COLORS.sandstoneDark, 0.6);
    g.strokeRect(0.5, 0.5, T - 1, T - 1);
  });

  // TILE.CAVE -> ruin brick
  bake(scene, 'dtile-ruin', T, T, (g) => {
    g.fillStyle(COLORS.ruin, 1); g.fillRect(0, 0, T, T);
    noiseDots(g, T, T, 12, COLORS.ruinDark, 0.55);
    g.fillStyle(COLORS.ruinMortar, 0.55);
    g.fillRect(0, 0, T, 2); g.fillRect(0, 15, T, 2);
    g.fillRect(15, 0, 2, 15); g.fillRect(7, 17, 2, 15); g.fillRect(23, 17, 2, 15);
    g.lineStyle(1, COLORS.ruinDark, 0.9);
    g.strokeRect(0.5, 0.5, T - 1, T - 1);
    g.fillStyle(COLORS.ruinDark, 0.5);
    g.fillTriangle(T - 2, T - 2, T - 10, T - 2, T - 2, T - 10);
  });

  // TILE.ISLAND -> wooden ledge (one-way)
  bake(scene, 'dtile-ledge', T, T, (g) => {
    // short square posts under the plank (not pointed, so they don't read as spikes)
    g.fillStyle(COLORS.ledgeWoodDark, 1);
    g.fillRect(5, 12, 4, 7); g.fillRect(T - 9, 12, 4, 7);
    g.fillStyle(COLORS.ledgeWoodDark, 1); g.fillRoundedRect(0, 1, T, 13, 3);
    g.fillStyle(COLORS.ledgeWood, 1); g.fillRoundedRect(1, 2, T - 2, 9, 2);
    g.fillStyle(COLORS.ledgeWoodDark, 1);
    g.fillRect(10, 2, 1, 9); g.fillRect(21, 2, 1, 9);
    g.fillStyle(COLORS.sandLight, 1);
    g.fillRect(4, 5, 2, 2); g.fillRect(26, 5, 2, 2);
  });

  // TILE.LADDER -> rope ladder
  bake(scene, 'dtile-rope', T, T, (g) => {
    g.fillStyle(COLORS.ropeDark, 1);
    g.fillRect(5, 0, 3, T); g.fillRect(T - 8, 0, 3, T);
    g.fillStyle(COLORS.rope, 1);
    for (let y = 3; y < T; y += 8) { g.fillRect(6, y, T - 12, 3); g.fillRect(9, y + 3, T - 18, 1); }
  });

  const tileKeys = [null, 'dtile-sand', 'dtile-sandstone', 'dtile-ruin', 'dtile-ledge', 'dtile-rope'];
  const rt = scene.add.renderTexture(0, 0, T * tileKeys.length, T);
  tileKeys.forEach((key, i) => { if (key) rt.draw(key, i * T, 0); });
  rt.saveTexture('tileset-desert');
  rt.destroy();

  // ---------------------------------------------------------------- mechanics
  bake(scene, 'quicksand', T, T, (g) => {
    g.fillStyle(COLORS.quicksand, 1); g.fillRect(0, 0, T, T);
    g.lineStyle(2, COLORS.quicksandDark, 0.7);
    g.beginPath(); g.arc(9, 10, 6, Math.PI * 0.1, Math.PI * 1.4); g.strokePath();
    g.beginPath(); g.arc(24, 24, 5, Math.PI * 1.1, Math.PI * 2.3); g.strokePath();
    g.fillStyle(COLORS.quicksandLight, 0.8);
    g.fillRect(20, 6, 3, 2); g.fillRect(5, 25, 4, 2); g.fillRect(14, 17, 2, 2);
  });
  bake(scene, 'quicksand-top', T, 8, (g) => {
    g.fillStyle(COLORS.quicksandLight, 1);
    for (let x = 0; x < T; x += 8) g.fillEllipse(x + 4, 4, 10, 6);
    g.fillStyle(COLORS.quicksandDark, 0.6); g.fillRect(0, 6, T, 2);
  });

  const drawCrumble = (g, cracks) => {
    g.fillStyle(COLORS.sandstoneDark, 1); g.fillRoundedRect(0, 0, T, T, 3);
    g.fillStyle(COLORS.crumble, 1); g.fillRoundedRect(2, 2, T - 4, T - 6, 2);
    g.fillStyle(COLORS.sandLight, 0.7); g.fillRect(3, 3, T - 6, 3);
    g.lineStyle(2, COLORS.crumbleCrack, 0.9);
    g.beginPath(); g.moveTo(9, 4); g.lineTo(13, 12); g.lineTo(10, 19); g.strokePath();
    if (cracks) {
      g.beginPath(); g.moveTo(22, 3); g.lineTo(19, 14); g.lineTo(24, 22); g.lineTo(21, 28); g.strokePath();
      g.beginPath(); g.moveTo(4, 20); g.lineTo(12, 24); g.lineTo(16, 29); g.strokePath();
      g.fillStyle(COLORS.crumbleCrack, 0.8); g.fillRect(14, 13, 3, 3);
    }
  };
  bake(scene, 'crumble', T, T, (g) => drawCrumble(g, false));
  bake(scene, 'crumble-crack', T, T, (g) => drawCrumble(g, true));

  bake(scene, 'spike-desert', T, 16, (g) => {
    g.fillStyle(COLORS.spikeSandDark, 1);
    for (let x = 0; x < T; x += 8) g.fillTriangle(x, 16, x + 8, 16, x + 4, 2);
    g.fillStyle(COLORS.spikeSand, 1);
    for (let x = 0; x < T; x += 8) g.fillTriangle(x + 1, 16, x + 7, 16, x + 4, 4);
  });
  // low prickly cactus clump (same footprint/hitbox as a spike)
  bake(scene, 'spike-cactus', T, 16, (g) => {
    g.fillStyle(COLORS.cactusDark, 1); g.fillEllipse(16, 11, 30, 12);
    g.fillStyle(COLORS.cactus, 1); g.fillEllipse(16, 10, 26, 9);
    g.fillStyle(COLORS.cactusLight, 1); g.fillEllipse(12, 8, 8, 3);
    g.lineStyle(1.5, COLORS.bone, 1);
    [[4, 8, 1, 3], [10, 5, 9, 0], [16, 5, 17, 0], [22, 5, 24, 0], [28, 8, 31, 4], [7, 6, 4, 1], [25, 6, 28, 1]]
      .forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokePath(); });
  });

  // ---------------------------------------------------------------- decor
  const cactusShape = (g, color, o, w, h, arms) => {
    g.fillStyle(color, 1);
    const tw = w * 0.32, tx = w / 2 - tw / 2;
    g.fillRoundedRect(tx - o, 4 - o, tw + o * 2, h - 4 + o, tw / 2);
    arms.forEach(([side, y, len]) => {
      const ax = side < 0 ? 3 : w - 3 - tw * 0.8;
      g.fillRoundedRect(ax - o, y - len - o, tw * 0.8 + o * 2, len + o * 2, tw * 0.4);
      g.fillRect(side < 0 ? ax + tw * 0.4 - o : tx + tw - 2 - o, y - 2 - o, (side < 0 ? tx - ax - tw * 0.4 + 2 : ax - tx - tw + 2 + tw * 0.4) + o * 2, tw * 0.6 + o * 2);
    });
  };
  [[44, 72, [[-1, 40, 20], [1, 48, 18]]], [30, 44, [[1, 28, 12]]]].forEach(([w, h, arms], i) => {
    bake(scene, `cactus-${i + 1}`, w, h, (g) => {
      cactusShape(g, COLORS.cactusDark, 2, w, h, arms);
      cactusShape(g, COLORS.cactus, 0, w, h, arms);
      g.fillStyle(COLORS.cactusLight, 0.8);
      g.fillRect(w / 2 - 2, 8, 2, h - 14);
      g.fillStyle(COLORS.cactusDark, 0.7);
      g.fillRect(w / 2 + 3, 10, 1, h - 16);
    });
  });

  bake(scene, 'skull', 28, 20, (g) => {
    g.fillStyle(COLORS.boneDark, 1); g.fillEllipse(14, 9, 24, 17);
    g.fillStyle(COLORS.bone, 1); g.fillEllipse(14, 8, 21, 14); g.fillRect(8, 12, 12, 7);
    g.fillStyle(COLORS.vultureDark, 1);
    g.fillEllipse(9, 9, 6, 6); g.fillEllipse(19, 9, 6, 6); g.fillTriangle(13, 12, 15, 12, 14, 15);
    g.fillStyle(COLORS.boneDark, 1); g.fillRect(10, 17, 1, 2); g.fillRect(13, 17, 1, 2); g.fillRect(16, 17, 1, 2);
  });
  bake(scene, 'bones', 34, 14, (g) => {
    const bone = (x1, y1, x2, y2) => {
      g.lineStyle(4, COLORS.boneDark, 1); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokePath();
      g.lineStyle(2, COLORS.bone, 1); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokePath();
      g.fillStyle(COLORS.bone, 1);
      g.fillCircle(x1, y1 - 1, 2.5); g.fillCircle(x1, y1 + 2, 2.5); g.fillCircle(x2, y2 - 1, 2.5); g.fillCircle(x2, y2 + 2, 2.5);
    };
    bone(4, 4, 30, 10); bone(5, 11, 28, 4);
  });

  const drawPillar = (g, h, broken) => {
    g.fillStyle(COLORS.sandstoneDark, 1); g.fillRect(4, 8, 20, h - 16);
    g.fillStyle(COLORS.sandstone, 1); g.fillRect(6, 8, 16, h - 16);
    g.fillStyle(COLORS.sandstoneDark, 0.7);
    g.fillRect(10, 10, 2, h - 20); g.fillRect(16, 10, 2, h - 20);
    g.fillStyle(COLORS.sandstoneDark, 1); g.fillRect(0, h - 10, 28, 10);
    g.fillStyle(COLORS.sandLight, 1); g.fillRect(2, h - 9, 24, 3);
    if (broken) {
      g.fillStyle(0x000000, 0); // jagged top cut
      g.fillStyle(COLORS.sandstone, 1);
      g.fillTriangle(4, 8, 24, 8, 14, 2);
      g.fillStyle(COLORS.sandstoneDark, 1);
      g.fillTriangle(4, 9, 11, 9, 6, 3); g.fillTriangle(18, 9, 24, 9, 22, 4);
    } else {
      g.fillStyle(COLORS.sandstoneDark, 1); g.fillRect(0, 0, 28, 10);
      g.fillStyle(COLORS.sandLight, 1); g.fillRect(2, 2, 24, 4);
    }
  };
  bake(scene, 'pillar', 28, 88, (g) => drawPillar(g, 88, false));
  bake(scene, 'pillar-broken', 28, 52, (g) => drawPillar(g, 52, true));

  bake(scene, 'palm', 76, 104, (g) => {
    // curved trunk made of stacked rings
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const x = 34 + Math.sin(t * 1.4) * 10, y = 100 - t * 70;
      g.fillStyle(COLORS.palmTrunkDark, 1); g.fillEllipse(x, y, 13, 9);
      g.fillStyle(COLORS.palmTrunk, 1); g.fillEllipse(x, y - 1, 11, 6);
    }
    const cx = 44, cy = 28;
    const frond = (ang, len, color) => {
      const tipX = cx + Math.cos(ang) * len, tipY = cy + Math.sin(ang) * len;
      const nx = -Math.sin(ang) * 7, ny = Math.cos(ang) * 7;
      const mx = cx + Math.cos(ang) * len * 0.5, my = cy + Math.sin(ang) * len * 0.5;
      g.fillStyle(color, 1);
      g.fillTriangle(cx, cy, mx + nx, my + ny, tipX, tipY + 6);
      g.fillTriangle(cx, cy, mx - nx, my - ny, tipX, tipY + 6);
    };
    [-2.9, -2.2, -1.6, -1.0, -0.3, 0.3].forEach((a) => frond(a, 36, COLORS.palmLeafDark));
    [-2.7, -2.0, -1.3, -0.6, 0.0].forEach((a) => frond(a, 32, COLORS.palmLeaf));
    g.fillStyle(COLORS.palmTrunkDark, 1); g.fillCircle(40, 32, 4); g.fillCircle(47, 33, 4);
  });

  // ---------------------------------------------------------------- background
  bake(scene, 'sky-desert', 960, 540, (g) => {
    const steps = 40;
    const top = Phaser.Display.Color.ValueToColor(COLORS.desertSkyTop);
    const bottom = Phaser.Display.Color.ValueToColor(COLORS.desertSkyBottom);
    for (let i = 0; i < steps; i++) {
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, steps, i);
      g.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      g.fillRect(0, Math.floor((540 / steps) * i), 960, Math.ceil(540 / steps) + 1);
    }
  });

  bake(scene, 'sun-desert', 170, 170, (g) => {
    const c = 85;
    g.fillStyle(COLORS.desertSun, 0.18); g.fillCircle(c, c, 84);
    g.fillStyle(COLORS.desertSun, 0.3); g.fillCircle(c, c, 70);
    g.fillStyle(COLORS.desertSun, 1); g.fillCircle(c, c, 54);
    g.fillStyle(COLORS.desertSunCore, 1); g.fillCircle(c, c, 40);
  });

  // seamless 400px-wide far dune band
  bake(scene, 'dune-tile', 400, 220, (g) => {
    const band = (base, a1, a2, color) => {
      g.fillStyle(color, 1);
      g.beginPath(); g.moveTo(0, 220);
      for (let x = 0; x <= 400; x += 8) {
        g.lineTo(x, base + Math.sin((x / 400) * Math.PI * 2) * a1 + Math.sin((x / 400) * Math.PI * 6 + 1) * a2);
      }
      g.lineTo(400, 220); g.closePath(); g.fillPath();
    };
    band(120, 22, 10, COLORS.duneFar);
    band(160, 14, 8, COLORS.duneFarShade);
  });

  // near layer: flat-topped mesas + a pyramid
  bake(scene, 'mesa-tile', 400, 220, (g) => {
    const mesa = (x, w, top, h) => {
      g.fillStyle(COLORS.mesaDark, 1);
      g.fillPoints([{ x: x, y: 220 }, { x: x + 14, y: top }, { x: x + w - 14, y: top }, { x: x + w, y: 220 }], true);
      g.fillStyle(COLORS.mesa, 1);
      g.fillPoints([{ x: x + 8, y: 220 }, { x: x + 18, y: top + 3 }, { x: x + w * 0.6, y: top + 3 }, { x: x + w * 0.55, y: 220 }], true);
      g.fillStyle(COLORS.mesaDark, 0.6); g.fillRect(x + 16, top + h * 0.35, w - 32, 3);
    };
    mesa(10, 110, 120, 100);
    mesa(320, 70, 150, 70);
    // pyramid
    g.fillStyle(COLORS.pyramidDark, 1); g.fillTriangle(170, 220, 300, 220, 235, 100);
    g.fillStyle(COLORS.pyramid, 1); g.fillTriangle(170, 220, 240, 220, 235, 100);
    g.lineStyle(1, COLORS.pyramidDark, 0.5);
    for (let y = 120; y < 220; y += 14) {
      const half = ((y - 100) / 120) * 65;
      g.beginPath(); g.moveTo(235 - half, y); g.lineTo(235 + half * 0.08, y); g.strokePath();
    }
  });

  bake(scene, 'haze-tile', 400, 40, (g) => {
    g.lineStyle(2, COLORS.haze, 0.5);
    for (let row = 0; row < 3; row++) {
      g.beginPath();
      for (let x = 0; x <= 400; x += 10) {
        const y = 8 + row * 12 + Math.sin((x / 400) * Math.PI * 8 + row) * 3;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.strokePath();
    }
  });

  bake(scene, 'sand-streak', 28, 3, (g) => {
    g.fillStyle(COLORS.sandLight, 1); g.fillRect(0, 0, 28, 3);
    g.fillStyle(COLORS.sand, 1); g.fillRect(0, 1, 10, 1);
  });
  bake(scene, 'dust', 16, 16, (g) => {
    g.fillStyle(COLORS.sandLight, 0.85); g.fillCircle(8, 9, 6);
    g.fillStyle(COLORS.sand, 0.9); g.fillCircle(5, 10, 4); g.fillCircle(11, 10, 4);
  });

  // ---------------------------------------------------------------- scorpion (crawler re-skin, 32x26, faces right)
  const drawScorpion = (g, frame, windup) => {
    const b = frame === 1 ? 1 : 0;
    g.fillStyle(COLORS.scorpionDark, 1);
    for (let i = 0; i < 3; i++) g.fillRect(9 + i * 5 + (frame ? 1 : 0), 20 - b, 2, 5);
    // tail: three segments curling up over the back, stinger pointing forward
    const tail = windup ? [[6, 15], [4, 9], [7, 3], [13, 1]] : [[6, 16], [4, 11], [6, 6], [11, 4]];
    tail.forEach(([x, y], i) => {
      g.fillStyle(COLORS.scorpionDark, 1); g.fillCircle(x, y - b, 3.6 - i * 0.3);
      g.fillStyle(COLORS.scorpion, 1); g.fillCircle(x, y - b, 2.6 - i * 0.3);
    });
    const [sx, sy] = tail[tail.length - 1];
    g.fillStyle(COLORS.stinger, 1); g.fillTriangle(sx + 1, sy - 2 - b, sx + 1, sy + 2 - b, sx + 6, sy + 2 - b);
    // body
    g.fillStyle(COLORS.scorpionDark, 1); g.fillEllipse(16, 17 - b, 20, 10);
    g.fillStyle(COLORS.scorpion, 1); g.fillEllipse(16, 16 - b, 17, 7);
    g.fillStyle(COLORS.scorpionBelly, 1); g.fillEllipse(16, 19 - b, 12, 3);
    // pincers
    const open = windup ? 3 : 1;
    g.fillStyle(COLORS.scorpionDark, 1);
    g.fillEllipse(27, 13 - b - open, 7, 4); g.fillEllipse(27, 19 - b + open, 7, 4);
    g.fillStyle(COLORS.scorpion, 1);
    g.fillEllipse(28, 13 - b - open, 5, 2.5); g.fillEllipse(28, 19 - b + open, 5, 2.5);
    // eyes
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(22, 13 - b, 2.2);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(23, 13 - b, 1);
  };
  bake(scene, 'scorpion-1', 32, 26, (g) => drawScorpion(g, 0, false));
  bake(scene, 'scorpion-2', 32, 26, (g) => drawScorpion(g, 1, false));
  bake(scene, 'scorpion-wind', 32, 26, (g) => drawScorpion(g, 0, true));

  // ---------------------------------------------------------------- vulture (flyer re-skin, 32x22, faces right)
  const drawVulture = (g, frame) => {
    const up = frame === 1;
    g.fillStyle(COLORS.vultureDark, 1);
    if (up) g.fillTriangle(6, 12, 22, 12, 10, 0); else g.fillTriangle(6, 11, 22, 11, 8, 21);
    g.fillStyle(COLORS.vulture, 1); g.fillEllipse(14, 13, 18, 10);
    g.fillStyle(COLORS.vultureDark, 1); g.fillTriangle(2, 12, 7, 10, 7, 15);
    g.fillStyle(COLORS.bone, 1); g.fillEllipse(22, 10, 7, 6);
    g.fillStyle(COLORS.vultureHead, 1); g.fillCircle(26, 8, 4);
    g.fillStyle(COLORS.vultureBeak, 1); g.fillTriangle(29, 6, 29, 10, 32, 10);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(27, 7, 1.1);
  };
  bake(scene, 'vulture-1', 32, 22, (g) => drawVulture(g, 0));
  bake(scene, 'vulture-2', 32, 22, (g) => drawVulture(g, 1));

  // ---------------------------------------------------------------- sand worm (28x40) + its sand mound (32x12)
  const drawWorm = (g, open) => {
    for (let i = 0; i < 5; i++) {
      const y = 36 - i * 7, x = 14 + Math.sin(i * 0.9) * 1.5;
      g.fillStyle(COLORS.wormDark, 1); g.fillEllipse(x, y, 20 - i, 10);
      g.fillStyle(COLORS.worm, 1); g.fillEllipse(x, y - 1, 17 - i, 7);
    }
    g.fillStyle(COLORS.wormDark, 1); g.fillEllipse(14, 6, 18, 12);
    g.fillStyle(COLORS.worm, 1); g.fillEllipse(14, 5, 15, 9);
    g.fillStyle(COLORS.wormMouth, 1);
    if (open) g.fillEllipse(14, 4, 9, 6); else g.fillRect(9, 4, 10, 2);
    g.fillStyle(COLORS.bone, 1);
    if (open) { g.fillTriangle(10, 2, 12, 2, 11, 5); g.fillTriangle(16, 2, 18, 2, 17, 5); }
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(8, 9, 2.4); g.fillCircle(20, 9, 2.4);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(8, 9, 1.1); g.fillCircle(20, 9, 1.1);
  };
  bake(scene, 'worm-1', 28, 40, (g) => drawWorm(g, true));
  bake(scene, 'worm-2', 28, 40, (g) => drawWorm(g, false));
  bake(scene, 'worm-mound', 32, 12, (g) => {
    g.fillStyle(COLORS.sandDark, 1); g.fillEllipse(16, 9, 30, 10);
    g.fillStyle(COLORS.sand, 1); g.fillEllipse(16, 8, 24, 7);
    g.fillStyle(COLORS.sandLight, 1); g.fillEllipse(12, 6, 8, 3);
    g.fillStyle(COLORS.sandstoneShadow, 0.8); g.fillRect(15, 5, 2, 3); g.fillRect(20, 7, 2, 2);
  });

  // ---------------------------------------------------------------- boss: Sandstinger (96x60, faces right)
  const drawSandstinger = (g, mode, frame) => {
    const b = frame === 1 ? 2 : 0;
    const wind = mode === 'wind';
    // legs
    g.fillStyle(COLORS.sbossDark, 1);
    for (let i = 0; i < 4; i++) {
      const x = 26 + i * 11 + (frame ? 2 : 0);
      g.fillTriangle(x, 48 - b, x + 6, 48 - b, x + (i % 2 ? 7 : -2), 60);
    }
    // tail arching over the back; raised higher + glowing stinger when winding up
    const tail = wind
      ? [[16, 40], [8, 30], [6, 18], [12, 8], [22, 3], [32, 4]]
      : [[16, 42], [9, 34], [7, 24], [11, 15], [19, 10], [28, 10]];
    tail.forEach(([x, y], i) => {
      g.fillStyle(COLORS.sbossDark, 1); g.fillCircle(x, y - b, 7 - i * 0.5);
      g.fillStyle(COLORS.sbossShell, 1); g.fillCircle(x, y - b, 5.5 - i * 0.5);
    });
    const [sx, sy] = tail[tail.length - 1];
    if (wind) { g.fillStyle(COLORS.sbossGlow, 0.55); g.fillCircle(sx + 6, sy + 2 - b, 9); }
    g.fillStyle(COLORS.stinger, 1); g.fillTriangle(sx + 2, sy - 4 - b, sx + 2, sy + 4 - b, sx + 13, sy + 5 - b);
    // body
    g.fillStyle(COLORS.sbossDark, 1); g.fillEllipse(48, 40 - b, 66, 28);
    g.fillStyle(COLORS.sbossShell, 1); g.fillEllipse(48, 38 - b, 60, 22);
    g.fillStyle(COLORS.sbossDark, 0.6);
    for (let i = 0; i < 4; i++) g.fillRect(28 + i * 11, 30 - b, 2, 14);
    g.fillStyle(COLORS.sbossBelly, 1); g.fillEllipse(50, 47 - b, 46, 7);
    // head + crown
    g.fillStyle(COLORS.sbossDark, 1); g.fillEllipse(75, 38 - b, 22, 20);
    g.fillStyle(COLORS.sbossShell, 1); g.fillEllipse(75, 37 - b, 18, 16);
    g.fillStyle(COLORS.coinDark, 1); g.fillRect(67, 24 - b, 16, 4);
    g.fillStyle(COLORS.coin, 1);
    g.fillTriangle(67, 25 - b, 70, 17 - b, 73, 25 - b); g.fillTriangle(73, 25 - b, 76, 15 - b, 79, 25 - b);
    g.fillTriangle(79, 25 - b, 82, 17 - b, 83, 25 - b);
    // angry eyes
    g.fillStyle(COLORS.frogEye, 1); g.fillCircle(72, 35 - b, 4); g.fillCircle(81, 35 - b, 4);
    g.fillStyle(COLORS.frogPupil, 1); g.fillCircle(73, 36 - b, 1.8); g.fillCircle(82, 36 - b, 1.8);
    g.lineStyle(2, COLORS.sbossDark, 1);
    g.beginPath(); g.moveTo(67, 29 - b); g.lineTo(75, 32 - b); g.strokePath();
    g.beginPath(); g.moveTo(86, 29 - b); g.lineTo(79, 32 - b); g.strokePath();
    // claws
    const open = wind ? 5 : 2;
    [[38 - open, -1], [50 + open, 1]].forEach(([y, s]) => {
      g.fillStyle(COLORS.sbossDark, 1); g.fillEllipse(88, y - b, 15, 10);
      g.fillStyle(COLORS.sbossShell, 1); g.fillEllipse(89, y - b, 12, 7);
      g.fillStyle(COLORS.sbossDark, 1); g.fillTriangle(92, y - b - s * 1, 96, y - b - s * 4, 95, y - b + s * 2);
    });
  };
  bake(scene, 'sboss-1', 96, 60, (g) => drawSandstinger(g, 'walk', 0));
  bake(scene, 'sboss-2', 96, 60, (g) => drawSandstinger(g, 'walk', 1));
  bake(scene, 'sboss-wind', 96, 60, (g) => drawSandstinger(g, 'wind', 0));
  bake(scene, 'sboss-burrow', 96, 60, (g) => {
    g.fillStyle(COLORS.sbossDark, 1); g.fillEllipse(48, 50, 56, 22);
    g.fillStyle(COLORS.sbossShell, 1); g.fillEllipse(48, 48, 50, 16);
    [[22, 44], [16, 36], [16, 26], [22, 19]].forEach(([x, y], i) => {
      g.fillStyle(COLORS.sbossDark, 1); g.fillCircle(x, y, 6 - i * 0.5);
      g.fillStyle(COLORS.sbossShell, 1); g.fillCircle(x, y, 4.5 - i * 0.5);
    });
    g.fillStyle(COLORS.stinger, 1); g.fillTriangle(24, 15, 24, 23, 34, 22);
    g.fillStyle(COLORS.sandDark, 1); g.fillEllipse(48, 56, 96, 14);
    g.fillStyle(COLORS.sand, 1); g.fillEllipse(48, 55, 86, 9);
    g.fillStyle(COLORS.sandLight, 1); g.fillEllipse(30, 52, 18, 4); g.fillEllipse(66, 53, 14, 3);
  });
  bake(scene, 'sboss-shadow', 88, 22, (g) => {
    g.fillStyle(0x3a1a0a, 0.35); g.fillEllipse(44, 14, 84, 14);
    g.fillStyle(COLORS.sandLight, 0.9);
    [10, 26, 44, 62, 78].forEach((x, i) => g.fillCircle(x, 8 + (i % 2) * 3, 4));
    g.fillStyle(COLORS.sandDark, 1);
    [18, 36, 52, 70].forEach((x) => g.fillRect(x, 4, 2, 6));
  });
  bake(scene, 'stinger', 24, 12, (g) => {
    g.fillStyle(COLORS.sbossGlow, 0.45); g.fillEllipse(12, 6, 24, 12);
    g.fillStyle(COLORS.stinger, 1); g.fillTriangle(2, 2, 2, 10, 23, 6);
    g.fillStyle(COLORS.sbossShell, 1); g.fillTriangle(2, 4, 2, 8, 12, 6);
  });
}
