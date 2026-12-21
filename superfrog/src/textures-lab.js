// ============================================================================
// textures-lab.js — procedural art for Stage 10's secret laboratory (10-4):
// white lab tiles + catwalks ("tileset-lab"), the lab wall, lamps, specimen
// tubes, consoles, the Doomsday Ray cannon, the window with the Earth, acid
// vats (the lab's '^'), slime blobs, and Professor Krank in his hover-pod with
// his acid flasks, puddles, sparks and the electrified floor. Everything else
// in the lab (lasers, presses, turrets, gravity tubes, doors) is the
// spaceship's art via themeTex()'s lab -> space fallback.
// Called from generateAllTextures().
// ============================================================================

function generateLabTextures(scene) {
  const T = TILE_SIZE;
  const WHITE = 0xe8eef0, TILE_C = 0xc8d2d8, SEAM = 0x8a98a2, DARK = 0x4a5862, TEAL = 0x2fb8a8, ACID = 0x7cff4a, ACID_DARK = 0x2f8a20;

  // ---------------------------------------------------------------- tiles
  const labPanel = (g) => {
    g.fillStyle(SEAM, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(TILE_C, 1); g.fillRect(1, 1, 14, 14); g.fillRect(17, 1, 14, 14); g.fillRect(1, 17, 14, 14); g.fillRect(17, 17, 14, 14);
    g.fillStyle(WHITE, 0.8); g.fillRect(1, 1, 14, 2); g.fillRect(17, 1, 14, 2); g.fillRect(1, 17, 14, 2); g.fillRect(17, 17, 14, 2);
  };
  bake(scene, 'ltile-top', T, T, (g) => {
    labPanel(g);
    g.fillStyle(DARK, 1); g.fillRect(0, 0, T, 8);
    g.fillStyle(WHITE, 1); g.fillRect(0, 0, T, 5);
    g.fillStyle(TEAL, 1); g.fillRect(0, 5, T, 2);
  });
  bake(scene, 'ltile-fill', T, T, labPanel);
  bake(scene, 'ltile-dark', T, T, (g) => {
    g.fillStyle(DARK, 1); g.fillRect(0, 0, T, T);
    g.fillStyle(0x5e6e78, 1); g.fillRect(1, 1, 30, 30);
    g.fillStyle(TEAL, 0.6); g.fillRect(1, 14, 30, 3);
  });
  bake(scene, 'ltile-walk', T, T, (g) => {
    g.fillStyle(DARK, 1); g.fillRect(0, 0, T, 9);
    g.fillStyle(WHITE, 1); g.fillRect(0, 0, T, 3);
    g.fillStyle(TEAL, 1); for (let x = 3; x < T; x += 8) g.fillRect(x, 4, 4, 3);
  });
  {
    const keys = [null, 'ltile-top', 'ltile-fill', 'ltile-dark', 'ltile-walk', 'stile-ladder'];
    const rt = scene.add.renderTexture(0, 0, T * keys.length, T);
    keys.forEach((k, i) => { if (k) rt.draw(k, i * T, 0); });
    rt.saveTexture('tileset-lab');
    rt.destroy();
  }

  // ---------------------------------------------------------------- lab wall (scrolled behind everything)
  bake(scene, 'lab-bg', 320, 256, (g) => {
    g.fillStyle(0x3a4650, 1); g.fillRect(0, 0, 320, 256);
    g.fillStyle(0x44525e, 1); for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 320; x += 32) g.fillRect(x + 1, y + 1, 30, 30);
    g.fillStyle(0x2c363e, 1); g.fillRect(0, 196, 320, 6);
    // a blackboard of scribbles, a shelf of jars, pipes, a hazard sign
    g.fillStyle(0x1e2a24, 1); g.fillRect(24, 40, 110, 70); g.fillStyle(0x6a5030, 1); g.fillRect(20, 108, 118, 5);
    g.lineStyle(1, 0xdde8e0, 0.6);
    g.beginPath(); g.moveTo(32, 56); g.lineTo(60, 56); g.moveTo(32, 66); g.lineTo(52, 66); g.lineTo(58, 60); g.moveTo(70, 52); g.lineTo(84, 70); g.lineTo(98, 52); g.moveTo(32, 84); g.lineTo(120, 84); g.moveTo(40, 96); g.lineTo(104, 96); g.strokePath();
    g.strokeCircle(112, 62, 10);
    g.fillStyle(0x6a5030, 1); g.fillRect(170, 70, 120, 5);
    [[178, ACID], [198, 0xff70c0], [218, 0x60c0ff], [238, ACID], [262, 0xffd040]].forEach(([x, c], i) => {
      g.fillStyle(0xbfe6ee, 0.5); g.fillRoundedRect(x, 46 + (i % 2) * 6, 14, 24 - (i % 2) * 6, 3);
      g.fillStyle(c, 0.8); g.fillRect(x + 2, 58, 10, 10);
    });
    g.fillStyle(0x5e6e78, 1); g.fillRect(0, 150, 320, 8); g.fillRect(300, 0, 8, 150);
    g.fillStyle(0x2c363e, 1); g.fillRect(0, 156, 320, 2);
    g.fillStyle(0xf5c542, 1); g.fillTriangle(190, 140, 210, 106, 230, 140); g.fillStyle(0x2c363e, 1); g.fillRect(208, 116, 4, 14); g.fillRect(208, 133, 4, 4);
  });

  // ---------------------------------------------------------------- decor
  bake(scene, 'lab-lamp', 40, 22, (g) => {
    g.fillStyle(0xeaffff, 0.12); g.fillEllipse(20, 12, 40, 22);
    g.fillStyle(DARK, 1); g.fillRect(4, 4, 32, 8);
    g.fillStyle(0xf4ffff, 1); g.fillRect(6, 6, 28, 4);
  });
  bake(scene, 'specimen-tube', 30, 66, (g) => {
    g.fillStyle(DARK, 1); g.fillRect(2, 0, 26, 7); g.fillRect(2, 58, 26, 8);
    g.fillStyle(ACID, 0.35); g.fillRect(5, 7, 20, 51);
    g.fillStyle(0x3a8a5a, 0.9); g.fillEllipse(15, 32, 12, 18); g.fillCircle(15, 21, 5);   // something floating in it
    g.fillStyle(0x10141f, 1); g.fillCircle(17, 20, 1.3);
    g.fillStyle(0xffffff, 0.5); g.fillRect(7, 9, 2, 46); g.fillCircle(20, 44, 1.5); g.fillCircle(12, 50, 1);
    g.fillStyle(TEAL, 1); g.fillRect(4, 60, 6, 2); g.fillStyle(0xff4848, 1); g.fillRect(20, 60, 6, 2);
  });
  bake(scene, 'lab-console', 52, 44, (g) => {
    g.fillStyle(DARK, 1); g.fillRect(4, 18, 44, 26);
    g.fillStyle(0x5e6e78, 1); g.fillPoints([{ x: 0, y: 20 }, { x: 52, y: 20 }, { x: 46, y: 8 }, { x: 6, y: 8 }], true);
    g.fillStyle(0x06202a, 1); g.fillRect(12, 0, 28, 14);
    g.fillStyle(0xff4848, 1); g.fillRect(16, 4, 20, 3); g.fillStyle(ACID, 1); g.fillRect(16, 9, 12, 2);
    [[10, 0xff4848], [20, 0xffd040], [30, ACID], [40, 0x60c0ff]].forEach(([x, c]) => { g.fillStyle(c, 1); g.fillCircle(x, 14, 2.4); });
    g.fillStyle(0xff3030, 1); g.fillCircle(26, 30, 6); g.fillStyle(0xff9090, 1); g.fillCircle(24, 28, 2);   // the big red button
  });
  // the Doomsday Ray: a huge cannon aimed up at the roof window
  bake(scene, 'doom-cannon', 150, 270, (g) => {
    g.fillStyle(DARK, 1); g.fillRect(20, 220, 110, 50); g.fillRect(0, 258, 150, 12);
    g.fillStyle(0x5e6e78, 1); g.fillRect(24, 224, 102, 30);
    g.fillStyle(0xf5c542, 1); for (let x = 26; x < 124; x += 16) g.fillPoints([{ x, y: 246 }, { x: x + 8, y: 246 }, { x: x + 14, y: 234 }, { x: x + 6, y: 234 }], true);
    g.fillStyle(0x6a7882, 1); g.fillRoundedRect(44, 120, 62, 104, 10);
    g.fillStyle(DARK, 1); g.fillRect(44, 150, 62, 6); g.fillRect(44, 190, 62, 6);
    g.fillStyle(0x6a7882, 1); g.fillRect(58, 20, 34, 104);
    g.fillStyle(DARK, 1); for (let y = 30; y < 120; y += 18) g.fillRect(56, y, 38, 5);
    g.fillStyle(0x2c363e, 1); g.fillRect(52, 0, 46, 22);
    g.fillStyle(0xff3030, 0.9); g.fillRect(60, 4, 30, 10);
    g.fillStyle(0xff9090, 1); g.fillRect(64, 6, 22, 3);
    g.fillStyle(0xff3030, 0.6); g.fillCircle(75, 172, 16); g.fillStyle(0xffd0d0, 0.9); g.fillCircle(75, 172, 6);
  });
  bake(scene, 'earth-window', 230, 120, (g) => {
    g.fillStyle(DARK, 1); g.fillRoundedRect(0, 0, 230, 120, 12);
    g.fillStyle(0x070914, 1); g.fillRoundedRect(8, 8, 214, 104, 8);
    g.fillStyle(0xffffff, 0.8); [[30, 24], [60, 80], [190, 30], [200, 90], [120, 20], [40, 100]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
    g.fillStyle(0x6ab8ff, 0.25); g.fillCircle(115, 64, 44);
    g.fillStyle(0x1f5fb8, 1); g.fillCircle(115, 64, 38);
    g.fillStyle(0x3fa64a, 1); g.fillPoints([{ x: 92, y: 50 }, { x: 112, y: 40 }, { x: 118, y: 60 }, { x: 108, y: 84 }, { x: 96, y: 72 }], true);
    g.fillPoints([{ x: 126, y: 56 }, { x: 144, y: 62 }, { x: 138, y: 86 }, { x: 126, y: 76 }], true);
    g.fillStyle(0xffffff, 0.8); g.fillEllipse(110, 90, 40, 6); g.fillEllipse(124, 42, 30, 5);
    g.fillStyle(DARK, 1); g.fillRect(113, 8, 4, 104); g.fillRect(8, 62, 214, 4);
  });

  // acid vat: what '^' looks like in the lab
  bake(scene, 'spike-lab', T, 16, (g) => {
    g.fillStyle(DARK, 1); g.fillRect(0, 4, T, 12);
    g.fillStyle(ACID_DARK, 1); g.fillRect(2, 6, 28, 9);
    g.fillStyle(ACID, 1); g.fillRect(2, 6, 28, 3);
    g.fillStyle(0xd8ffc0, 1); g.fillCircle(8, 5, 2); g.fillCircle(19, 4, 2.5); g.fillCircle(26, 6, 1.5);
    g.fillStyle(0xf5c542, 1); for (let x = 1; x < T; x += 8) g.fillRect(x, 14, 4, 2);
  });

  // slime blob (crawler, 32x24)
  const drawBlob = (g, f) => {
    const s = f ? 2 : 0;
    g.fillStyle(ACID_DARK, 1); g.fillEllipse(16, 18 + s / 2, 28 + s * 2, 12 - s);
    g.fillStyle(ACID, 0.95); g.fillEllipse(16, 15 + s / 2, 24 + s * 2, 16 - s);
    g.fillStyle(0xd8ffc0, 0.8); g.fillEllipse(11, 10 + s, 8, 4);
    g.fillStyle(0xffffff, 1); g.fillCircle(19, 13 + s / 2, 3.5); g.fillCircle(25, 14 + s / 2, 2.5);
    g.fillStyle(0x10141f, 1); g.fillCircle(20, 13 + s / 2, 1.6); g.fillCircle(25.5, 14 + s / 2, 1.2);
  };
  bake(scene, 'blob-1', 32, 24, (g) => drawBlob(g, 0));
  bake(scene, 'blob-2', 32, 24, (g) => drawBlob(g, 1));

  // ---------------------------------------------------------------- boss: Professor Krank (84x88, faces right)
  // pose: 'idle' (grinning, hands on the pod's rim), 'throw' (arm up with a flask), 'console' (turned to the
  // console, working the controls: back of the head, no face), 'hurt' (dizzy: X eyes, hair frazzled)
  const drawProf = (g, pose) => {
    const back = pose === 'console', hurt = pose === 'hurt';
    // pod: a purple saucer bowl with lights and a jet below
    g.fillStyle(0xff9030, 0.75); g.fillTriangle(30, 80, 54, 80, 42, 88);
    g.fillStyle(0x3a2a6a, 1); g.fillEllipse(42, 70, 80, 26);
    g.fillStyle(0x6a52c8, 1); g.fillEllipse(42, 64, 78, 22);
    g.fillStyle(0x8a74e8, 1); g.fillEllipse(42, 58, 70, 10);
    [14, 28, 42, 56, 70].forEach((x, i) => { g.fillStyle(i % 2 ? 0xffe066 : 0xff6060, 1); g.fillCircle(x, 68, 2.2); });
    // lab coat shoulders / torso
    g.fillStyle(0xd8dde2, 1); g.fillRoundedRect(22, 36, 40, 24, 8);
    g.fillStyle(0xf8fafc, 1); g.fillRoundedRect(24, 36, 36, 20, 7);
    if (!back) {
      g.fillStyle(0x3a4a5a, 1); g.fillTriangle(38, 36, 46, 36, 42, 48);   // shirt + tie
      g.fillStyle(0xc82a2a, 1); g.fillTriangle(40, 38, 44, 38, 42, 50);
    } else { g.fillStyle(0xd8dde2, 1); g.fillRect(41, 38, 2, 18); }
    // head
    g.fillStyle(0xf2c8a0, 1); g.fillCircle(42, 26, 12);
    // wild white hair
    g.fillStyle(hurt ? 0xb8b8b8 : 0xffffff, 1);
    const tufts = hurt ? [[26, 22, 7], [58, 22, 7], [30, 12, 7], [54, 12, 7], [42, 8, 8], [22, 30, 5], [62, 30, 5]]
      : [[28, 22, 6], [56, 22, 6], [31, 13, 6], [53, 13, 6], [42, 11, 7]];
    tufts.forEach(([x, y, r]) => g.fillCircle(x, y, r));
    if (back) {
      g.fillStyle(0xffffff, 1); g.fillCircle(42, 22, 11);   // the back of his head: all hair
      // arms reaching forward to the console
      g.fillStyle(0xf8fafc, 1); g.fillRect(60, 42, 18, 6); g.fillStyle(0xf2c8a0, 1); g.fillCircle(80, 45, 4);
    } else {
      g.fillStyle(0xf2c8a0, 1); g.fillCircle(42, 28, 10);
      if (hurt) {
        g.lineStyle(2, 0x10141f, 1);
        [[37, 26], [49, 26]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 3, y - 3); g.lineTo(x + 3, y + 3); g.moveTo(x + 3, y - 3); g.lineTo(x - 3, y + 3); g.strokePath(); });
        g.fillStyle(0x6a2020, 1); g.fillEllipse(44, 34, 8, 5);
      } else {
        // goggles + manic grin
        g.fillStyle(0x3a3a3a, 1); g.fillRect(32, 22, 22, 3);
        g.fillStyle(0x3a3a3a, 1); g.fillCircle(38, 25, 5.5); g.fillCircle(50, 25, 5.5);
        g.fillStyle(0x9fffb0, 1); g.fillCircle(38, 25, 4); g.fillCircle(50, 25, 4);
        g.fillStyle(0x10141f, 1); g.fillCircle(39, 25, 1.6); g.fillCircle(51, 25, 1.6);
        g.fillStyle(0x6a2020, 1); g.fillRoundedRect(38, 31, 14, 5, 2);
        g.fillStyle(0xffffff, 1); g.fillRect(39, 31, 12, 2);
      }
      g.fillStyle(0xe2b08a, 1); g.fillCircle(56, 27, 2.5);   // nose / ear
      if (pose === 'throw') {
        // arm up holding a flask
        g.fillStyle(0xf8fafc, 1); g.fillRect(58, 22, 6, 18);
        g.fillStyle(0xf2c8a0, 1); g.fillCircle(61, 20, 4);
        g.fillStyle(0xbfe6ee, 0.8); g.fillRoundedRect(60, 4, 10, 14, 3); g.fillStyle(ACID, 1); g.fillRect(61, 10, 8, 7);
      } else {
        g.fillStyle(0xf8fafc, 1); g.fillRect(18, 44, 8, 12); g.fillRect(58, 44, 8, 12);
        g.fillStyle(0xf2c8a0, 1); g.fillCircle(22, 57, 4); g.fillCircle(62, 57, 4);
      }
    }
  };
  ['idle', 'throw', 'console', 'hurt'].forEach((pose) => bake(scene, `prof-${pose}`, 84, 88, (g) => drawProf(g, pose)));

  bake(scene, 'flask', 14, 18, (g) => {
    g.fillStyle(0x8a6a4a, 1); g.fillRect(5, 0, 4, 3);
    g.fillStyle(0xbfe6ee, 0.9); g.fillRect(5, 3, 4, 5); g.fillCircle(7, 12, 6);
    g.fillStyle(ACID, 1); g.fillCircle(7, 13, 4.5);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(5, 11, 1.3);
  });
  bake(scene, 'acid-puddle', 56, 12, (g) => {
    g.fillStyle(ACID_DARK, 1); g.fillEllipse(28, 8, 54, 8);
    g.fillStyle(ACID, 0.95); g.fillEllipse(28, 7, 46, 6);
    g.fillStyle(0xd8ffc0, 1); g.fillCircle(16, 4, 2); g.fillCircle(34, 3, 2.5); g.fillCircle(44, 5, 1.5);
  });
  bake(scene, 'acid-splash', 36, 26, (g) => {
    g.fillStyle(ACID, 0.9);
    [[18, 14, 7], [8, 10, 4], [28, 9, 4], [12, 3, 2.5], [25, 2, 2.5], [4, 20, 3], [32, 20, 3]].forEach(([x, y, r]) => g.fillCircle(x, y, r));
    g.fillStyle(0xbfe6ee, 0.9); g.fillTriangle(14, 20, 18, 26, 10, 25); g.fillTriangle(24, 18, 30, 24, 22, 25);
  });
  // electrified floor strip (tiled sideways, bottom-anchored)
  bake(scene, 'zap-floor', 32, 28, (g) => {
    g.fillStyle(0x60c0ff, 0.25); g.fillRect(0, 10, 32, 18);
    g.lineStyle(2, 0x9fe4ff, 1);
    g.beginPath(); g.moveTo(0, 22); g.lineTo(6, 12); g.lineTo(11, 24); g.lineTo(17, 8); g.lineTo(23, 22); g.lineTo(28, 14); g.lineTo(32, 22); g.strokePath();
    g.lineStyle(1, 0xffffff, 1);
    g.beginPath(); g.moveTo(0, 24); g.lineTo(8, 18); g.lineTo(14, 26); g.lineTo(22, 16); g.lineTo(32, 25); g.strokePath();
  });
  bake(scene, 'lab-spark', 16, 16, (g) => {
    g.fillStyle(0xfff4a0, 1); g.fillTriangle(8, 0, 10, 8, 6, 8); g.fillTriangle(8, 16, 6, 8, 10, 8);
    g.fillTriangle(0, 8, 8, 6, 8, 10); g.fillTriangle(16, 8, 8, 10, 8, 6);
    g.fillStyle(0xffffff, 1); g.fillCircle(8, 8, 2);
  });
}
