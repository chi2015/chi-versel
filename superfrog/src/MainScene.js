// ============================================================================
// MainScene.js — builds the tilemap from level data, spawns entities, wires
// up physics/camera/HUD, and runs the per-frame game loop.
// ============================================================================

class MainScene extends Phaser.Scene {
  constructor() { super('MainScene'); }

  init(data) {
    this.levelIndex = (data && data.levelIndex) || 0;
    // the score carries over from level to level; a retry starts again from
    // the score the level was entered with
    this.startScore = (data && data.score) || 0;
  }

  create() {
    this.score = this.startScore;
    this.highScoreAtStart = HighScore.best;
    this.gameEnded = false;
    // Phaser reuses this scene object between levels, so clear everything that
    // only some levels create (otherwise a later level sees a destroyed group).
    ['crumblesGroup', 'dartsGroup', 'fishGroup', 'gatesGroup', 'liliesGroup', 'moversGroup', 'summonsGroup',
      'treasuresGroup', 'wormsGroup', 'cloudLayer', 'mountainLayer', 'duneLayer', 'mesaLayer', 'hazeLayer',
      'pyramidBg', 'riverHills', 'riverTrees', 'barrelsGroup', 'bouncersGroup', 'seaFar', 'farShips', 'pendingBounce',
      'boss', 'bossName', 'bossHint', 'lastSafe', 'iceGrid', 'peaksLayer', 'ridgeLayer', 'snowFar', 'snowNear', 'castleHills',
      'starsLayer', 'beltGrid', 'beltLayer', 'moonFar', 'moonNear', 'hatchGroup', 'bandLeft'].forEach((k) => { this[k] = null; });
    // Same reason: listeners added below are removed when the level shuts down,
    // or they would pile up (and e.g. pay the boss bonus once per restart).
    this.levelListeners = [];
    this.events.once('shutdown', () => {
      this.levelListeners.forEach(([emitter, name, fn]) => emitter.off(name, fn));
      this.levelListeners = [];
    });

    const level = buildLevel(this.levelIndex);
    this.level = level;
    const worldW = level.cols * TILE_SIZE;
    const worldH = level.rows * TILE_SIZE;
    this.worldW = worldW;
    this.worldH = worldH;

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.physics.world.gravity.y = 0; // per-body gravity is set explicitly
    this.theme = level.theme || 'forest';
    // levels with bottomless pits: no floor at the world's bottom edge, so a fall really is a fall
    if (level.hasPits) this.physics.world.setBoundsCollision(true, true, true, false);

    this.buildBackground(worldW, worldH);
    this.buildTilemapLayers(level);
    this.spawnDecor(level);

    this.coins = [];
    this.mushrooms = [];
    this.fruits = [];
    this.treasures = [];
    this.crawlers = [];
    this.flyers = [];
    this.worms = [];
    this.crumbles = [];
    this.gusts = [];
    this.quicksand = [];
    this.env = { quicksand: false, windX: 0, ice: false }; // reused every frame, passed to Player.update
    // Stage 3 traps
    this.dartTraps = [];
    this.crushers = [];
    this.levers = [];
    this.gates = {};      // lever id -> [gate images]
    this.fakeWalls = [];
    // Stage 4 (river)
    this.waterRects = [];
    this.movers = [];
    this.lilies = [];
    this.fishes = [];
    this.lastSafe = null;
    // Stage 5 (ships)
    this.barrelChutes = [];
    this.bouncers = [];
    this.liftRopes = [];
    this.liftHangers = []; // Stage 7 chairlifts: { m, pole, grip }
    this.liftChains = [];  // Stage 8 chain lifts: { m, a, b, top }
    this.pendulums = [];   // Stage 8 pendulum blades
    // Stage 9 (spaceship)
    this.lasers = [];
    this.gravFields = [];  // { x0, x1, y0, y1, img }
    this.belts = [];       // { img, dir }
    // Stage 10 (space, the Moon)
    this.meteorShowers = [];
    this.hatches = {};     // cave layer -> [hatch images]
    this.nextHatchHintAt = 0;
    this.seaStrips = [];
    this.inSandSince = 0;
    this.spikesGroup = this.physics.add.staticGroup();

    this.spawnEntities(level);
    // Stage 9 machinery (lasers, gravity fields, belts) also turns up on Stage 10
    this.shipTech = this.theme === 'space' || this.lasers.length > 0 || this.gravFields.length > 0 || this.belts.length > 0;

    // ---- player ----
    const start = level.entities.playerStart;
    this.player = new Player(this, start.col * TILE_SIZE + 16, start.row * TILE_SIZE + 16);
    this.lastSafe = { x: this.player.x, y: this.player.y }; // river levels respawn here until the frog stands somewhere else

    this.physics.add.collider(this.player, this.solidLayer);
    this.physics.add.collider(this.player, this.islandLayer, null, this.oneWayProcess, this);

    this.crawlersGroup = this.physics.add.group();
    this.crawlers.forEach((c) => this.crawlersGroup.add(c));
    this.physics.add.collider(this.crawlersGroup, this.solidLayer);

    this.flyersGroup = this.physics.add.group();
    this.flyers.forEach((f) => this.flyersGroup.add(f));

    this.physics.add.overlap(this.player, this.crawlersGroup, this.onEnemyOverlap, undefined, this);
    this.physics.add.overlap(this.player, this.flyersGroup, this.onEnemyOverlap, undefined, this);
    this.physics.add.overlap(this.player, this.spikesGroup, (p, s) => p.hurt(s.x), undefined, this);

    // ---- Stage 2 mechanics ----
    if (this.worms.length) {
      this.wormsGroup = this.physics.add.group({ allowGravity: false });
      this.worms.forEach((w) => { this.wormsGroup.add(w); w.body.moves = false; w.body.enable = false; });
      this.physics.add.overlap(this.player, this.wormsGroup, this.onEnemyOverlap, undefined, this);
    }
    if (this.crumbles.length) {
      this.crumblesGroup = this.physics.add.group({ allowGravity: false, immovable: true });
      this.crumbles.forEach((b) => { this.crumblesGroup.add(b); b.initBody(); });
      this.physics.add.collider(this.player, this.crumblesGroup, (p, b) => {
        if (p.body.touching.down) b.trigger(this.time.now);
      }, (p, b) => b.isSolid() && this.oneWayBodyProcess(p, b), this);
    }

    this.coinsGroup = this.physics.add.group();
    this.coins.forEach((c) => this.coinsGroup.add(c));
    this.physics.add.overlap(this.player, this.coinsGroup, (p, c) => {
      if (!c.active || !c.body.enable) return;
      c.collect();
      this.addScore(100);
      this.coinsLeft -= 1;
      this.hud.setCoinsLeft(this.coinsLeft);
      if (c.band !== undefined && this.bandLeft) this.onBandCoin(c.band);
      this.checkDoorUnlock();
    }, undefined, this);

    this.mushroomsGroup = this.physics.add.group();
    this.mushrooms.forEach((m) => this.mushroomsGroup.add(m));
    this.physics.add.overlap(this.player, this.mushroomsGroup, (p, m) => {
      if (!m.active || !m.body.enable) return;
      m.collect();
      p.applyBoost(6000);
      this.addScore(500);
      this.hud.flashMessage('Speed Boost!', 1500);
    }, undefined, this);

    if (this.treasures.length) {
      this.treasuresGroup = this.physics.add.group();
      this.treasures.forEach((t) => { this.treasuresGroup.add(t); t.body.moves = false; t.body.setAllowGravity(false); });
      this.physics.add.overlap(this.player, this.treasuresGroup, (p, t) => {
        if (!t.active || !t.body.enable) return;
        const info = t.collect();
        this.addScore(info.score);
        this.hud.flashMessage(`${info.name}! +${info.score}`, 1500);
      }, undefined, this);
    }

    this.fruitsGroup = this.physics.add.group();
    this.fruits.forEach((f) => this.fruitsGroup.add(f));
    this.physics.add.overlap(this.player, this.fruitsGroup, (p, f) => {
      if (!f.active || !f.body.enable) return;
      f.collect();
      this.addScore(50);
    }, undefined, this);

    // level-end door: locked until every coin is collected (and, on boss
    // levels, the boss is beaten). Sprite + a plain trigger zone.
    const doorData = level.entities.door;
    this.coinsLeft = this.coins.length;
    this.doorUnlocked = false;
    this.bossDefeated = false;
    this.nextLockedHintAt = 0;
    this.door = this.add.image(
      doorData.col * TILE_SIZE + 16, (doorData.row + 1) * TILE_SIZE, themeTex(this, 'door-locked')
    ).setOrigin(0.5, 1);
    // Same depth as the frog, but drawn just before it: the frog walks in
    // front of the door, while scenery around it stays behind the door.
    this.children.moveBelow(this.door, this.player);
    this.doorTrigger = this.add.zone(
      doorData.col * TILE_SIZE + 16, doorData.row * TILE_SIZE + 16, TILE_SIZE, TILE_SIZE * 2
    );
    this.physics.add.existing(this.doorTrigger, true);
    this.physics.add.overlap(this.player, this.doorTrigger, () => this.onDoorOverlap(), undefined, this);

    if (this.boss) {
      this.physics.add.collider(this.boss, this.solidLayer);
      this.physics.add.overlap(this.player, this.boss, this.onBossOverlap, undefined, this);
      if (this.boss.stingers) {
        this.physics.add.overlap(this.player, this.boss.stingers, (p, s) => {
          if (!s.active) return;
          if (p.hurt(s.x)) this.boss.retireStinger(s);
        }, undefined, this);
      }
      if (this.boss.projectiles) {
        this.physics.add.overlap(this.player, this.boss.projectiles, (p, o) => {
          if (!o.active) return;
          if (p.hurt(o.x)) this.boss.retireProjectile(o);
        }, undefined, this);
      }
      if (this.boss instanceof CrocKing) {
        const T = TILE_SIZE, e = level.entities, b = e.boss;
        this.boss.setPool(
          e.water.map((w) => [w.c0 * T, (w.c1 + 1) * T]),
          { x0: b.islandC0 * T, x1: (b.islandC1 + 1) * T, topY: level.surfaceRow[b.islandC0] * T },
          level.waterRow * T,
        );
      }
      if (this.boss instanceof Pharaoh || this.boss instanceof MadScientist) {
        // it walks the chamber's tiers, and its summoned scarabs land on them too (Professor Krank: slime blobs)
        if (this.boss instanceof Pharaoh) this.physics.add.collider(this.boss, this.islandLayer, null, this.oneWayProcess, this);
        this.summonsGroup = this.physics.add.group();
        this.physics.add.collider(this.summonsGroup, this.solidLayer);
        this.physics.add.collider(this.summonsGroup, this.islandLayer, null, this.oneWayProcess, this);
        this.physics.add.overlap(this.player, this.summonsGroup, this.onEnemyOverlap, undefined, this);
      }
    }

    // ---- Stage 3 traps ----
    if (this.dartsGroup) {
      this.physics.add.collider(this.dartsGroup, this.solidLayer, (d) => this.retireDart(d));
      this.physics.add.overlap(this.player, this.dartsGroup, (p, d) => {
        if (!d.active) return;
        if (p.hurt(d.x)) this.retireDart(d);
      }, undefined, this);
    }
    // ---- Stage 4 colliders ----
    if (this.movers.length) {
      this.moversGroup = this.physics.add.group({ allowGravity: false, immovable: true });
      this.movers.forEach((m) => { this.moversGroup.add(m); m.initBody(); });
      this.physics.add.collider(this.player, this.moversGroup, null, (p, m) => this.riderProcess(p, m), this);
    }
    if (this.lilies.length) {
      this.liliesGroup = this.physics.add.group({ allowGravity: false, immovable: true });
      this.lilies.forEach((l) => { this.liliesGroup.add(l); l.initBody(); });
      this.physics.add.collider(this.player, this.liliesGroup, (p, l) => {
        if (p.body.touching.down) l.trigger(this.time.now);
      }, (p, l) => l.isSolid() && this.oneWayBodyProcess(p, l), this);
    }
    if (this.fishes.length) {
      this.fishGroup = this.physics.add.group();
      this.fishes.forEach((f) => { this.fishGroup.add(f); f.initBody(); });
      this.physics.add.overlap(this.player, this.fishGroup, this.onEnemyOverlap, undefined, this);
    }
    // ---- Stage 5 colliders ----
    if (this.barrelChutes.length || this.boss instanceof CaptainBarnacle) {
      this.barrelsGroup = this.physics.add.group({ gravityY: PHYSICS.gravityDown });
      this.physics.add.collider(this.barrelsGroup, this.solidLayer);
      this.physics.add.collider(this.barrelsGroup, this.islandLayer, null, this.oneWayProcess, this);
      this.physics.add.overlap(this.player, this.barrelsGroup, this.onEnemyOverlap, undefined, this);
    }
    if (this.bouncers.length) {
      this.bouncersGroup = this.physics.add.group({ allowGravity: false, immovable: true });
      this.bouncers.forEach((b) => { this.bouncersGroup.add(b); b.initBody(); });
      // the launch itself is applied in update(), after Player.update, so a buffered jump can't cancel it
      this.physics.add.collider(this.player, this.bouncersGroup, (p, b) => {
        if (p.body.touching.down) this.pendingBounce = b;
      }, (p, b) => this.oneWayBodyProcess(p, b), this);
    }
    if (this.gatesGroup) {
      this.physics.add.collider(this.player, this.gatesGroup);
      this.physics.add.collider(this.crawlersGroup, this.gatesGroup);
      if (this.dartsGroup) this.physics.add.collider(this.dartsGroup, this.gatesGroup, (d) => this.retireDart(d));
    }
    // ---- Stage 10: moon cave hatches (solid floor until their layer's coins are all collected) ----
    if (this.hatchGroup) {
      this.physics.add.collider(this.player, this.hatchGroup, (p, h) => {
        if (!p.body.blocked.down && !p.body.touching.down) return;
        if (this.time.now < this.nextHatchHintAt) return;
        this.nextHatchHintAt = this.time.now + 2500;
        const n = this.bandLeft[h.band];
        this.hud.flashMessage(`HATCH LOCKED: ${n} coin${n === 1 ? '' : 's'} left on this level`, 1800);
      });
      this.physics.add.collider(this.crawlersGroup, this.hatchGroup);
    }

    // ---- camera ----
    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setDeadzone(140, 100);

    // ---- input ----
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE');
    this.touch = new TouchControls(this);

    // ---- pause: P / Esc, or the ⏸ button on touch screens ----
    this.listen(this.input.keyboard, 'keydown-P', () => this.pauseGame());
    this.listen(this.input.keyboard, 'keydown-ESC', () => this.pauseGame());
    if (this.touch.active) {
      const pb = this.add.text(this.scale.width - 28, 92, '⏸', {
        fontFamily: 'monospace', fontSize: '26px', color: '#ffffff', stroke: '#000000', strokeThickness: 4,
      }).setOrigin(0.5).setScrollFactor(0).setDepth(1001).setInteractive({ useHandCursor: true });
      pb.on('pointerdown', () => this.pauseGame());
    }
    // coming back from the pause menu: forget keys/touches held while paused
    this.listen(this.events, 'resume', () => {
      this.input.keyboard.resetKeys();
      this.touch.reset();
      this.prevTouchJump = false;
    });
    this.prevTouchJump = false;

    SFX.unlock();
    this.input.once('pointerdown', () => SFX.unlock());
    this.input.keyboard.once('keydown', () => SFX.unlock());

    // ---- HUD ----
    this.hud = new HUD(this, this.player.maxHealth);
    this.hud.setHealth(this.player.health);
    this.hud.setScore(this.score);
    this.hud.setCoinsLeft(this.coinsLeft);
    this.hud.showLevelTitle(`LEVEL ${level.number} ${level.title}`);

    this.listen(this.events, 'playerHurt', (health) => this.hud.setHealth(health));
    this.listen(this.events, 'playerDied', () => this.onPlayerDied());
    this.listen(this.events, 'bossAwake', (health, max) => {
      this.hud.showBossHealth(health, max);
      this.hud.flashMessage(`${this.bossName.toUpperCase()}! ${this.bossHint}`, 2600);
    });
    this.listen(this.events, 'leverPulled', (id) => this.openGates(id));
    this.listen(this.events, 'bossEnraged', () => this.hud.flashMessage(`${this.bossName.toUpperCase()} IS ENRAGED!`, 1800));
    this.listen(this.events, 'bossHit', (health) => this.hud.setBossHealth(health));
    this.listen(this.events, 'bossTaunt', (text) => this.hud.flashMessage(text, 1500));
    this.listen(this.events, 'bossDefeated', () => {
      this.bossDefeated = true;
      this.bossDefeatedAt = this.time.now;
      this.addScore(5000);
      const won = (level.entities.boss && level.entities.boss.defeatText) || 'BOSS DEFEATED!';
      this.hud.flashMessage(this.coinsLeft > 0
        ? `${won} Collect ${this.coinsLeft} more coin${this.coinsLeft === 1 ? '' : 's'}!`
        : won, 2500);
      this.checkDoorUnlock();
    });
  }

  /** What still keeps the door shut, or null when it can open. */
  doorLockReason() {
    const parts = [];
    if (this.coinsLeft > 0) parts.push(`${this.coinsLeft} coin${this.coinsLeft === 1 ? '' : 's'} left`);
    if (this.boss && !this.bossDefeated) parts.push(`beat the ${this.bossName}`);
    return parts.length ? parts.join(' + ') : null;
  }

  checkDoorUnlock() {
    if (this.doorUnlocked) return;
    if (this.doorLockReason()) {
      if (this.coinsLeft === 0) this.hud.flashMessage(`ALL COINS! Now beat the ${this.bossName}!`, 2200);
      return;
    }
    this.doorUnlocked = true;
    SFX.powerup();
    this.door.setTexture(themeTex(this, 'door-open'));
    this.tweens.add({ targets: this.door, scaleX: 1.2, scaleY: 1.2, duration: 160, yoyo: true, repeat: 1 });
    // if the boss just died, let its "BOSS DEFEATED!" message show first
    const justBeatBoss = this.bossDefeated && this.time.now - this.bossDefeatedAt < 500;
    this.time.delayedCall(justBeatBoss ? 2600 : 0, () => {
      if (!this.gameEnded) this.hud.flashMessage('DOOR UNLOCKED! Head to the exit!', 2500);
    });
  }

  /** Stage 10 moon cave: a coin of cave layer `band` was collected; the last one opens that layer's hatch. */
  onBandCoin(band) {
    this.bandLeft[band] -= 1;
    if (this.bandLeft[band] > 0) return;
    this.openHatch(band);
  }

  openHatch(band) {
    const imgs = this.hatches[band] || [];
    if (!imgs.length) return;
    SFX.gate();
    this.cameras.main.shake(300, 0.004);
    this.hud.flashMessage('HATCH OPEN! Drop down to the next cave!', 2200);
    imgs.forEach((img) => {
      this.physics.world.disable(img);
      this.tweens.add({ targets: img, alpha: 0, scaleX: 0.1, duration: 500 });
    });
  }

  /** True when the frog stands on the door's floor with its whole body
   *  between the door posts — not just brushing the frame or passing by. */
  isPlayerInsideDoor() {
    const b = this.player.body, d = this.doorTrigger.body;
    const pad = 4; // the door art is 40 px wide over a 32 px tile
    return (b.blocked.down || b.touching.down)
      && b.left >= d.left - pad && b.right <= d.right + pad
      && Math.abs(b.bottom - this.door.y) <= 4; // door sprite sits on its floor (origin bottom)
  }

  onDoorOverlap() {
    if (this.doorUnlocked) { if (this.isPlayerInsideDoor()) this.completeLevel(); return; }
    if (this.time.now < this.nextLockedHintAt) return;
    this.nextLockedHintAt = this.time.now + 2000;
    SFX.blip();
    this.hud.flashMessage(`LOCKED: ${this.doorLockReason()}`, 1800);
    this.tweens.add({ targets: this.door, x: this.door.x + 3, duration: 50, yoyo: true, repeat: 2 });
  }

  // ------------------------------------------------------------ background
  buildBackground(worldW, worldH) {
    if (this.theme === 'desert') { this.buildDesertBackground(worldW, worldH); return; }
    if (this.theme === 'river') {
      const vw = this.scale.width, vh = this.scale.height;
      this.add.image(0, 0, 'sky-river').setOrigin(0, 0).setScrollFactor(0).setDepth(-100).setDisplaySize(vw, vh);
      this.add.image(worldW * 0.25, 90, 'sun').setScrollFactor(0.15, 0.05).setDepth(-90);
      this.cloudLayer = this.add.tileSprite(0, 20, vw, 160, 'cloud-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-80).setAlpha(0.8);
      this.riverHills = this.add.tileSprite(0, vh - 330, vw, 220, 'hills-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-70);
      this.riverTrees = this.add.tileSprite(0, vh - 260, vw, 160, 'treeline-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-60);
      return;
    }
    if (this.theme === 'ship') {
      const vw = this.scale.width, vh = this.scale.height;
      this.add.image(0, 0, 'sky-sea').setOrigin(0, 0).setScrollFactor(0).setDepth(-100).setDisplaySize(vw, vh);
      // horizon 300 px above the bottom of the screen (visible above the decks), sun setting on it
      const hz = vh - 300;
      this.add.image(worldW * 0.3, hz - 10, 'sun-sea').setScrollFactor(0.06, 0).setDepth(-90);
      this.cloudLayer = this.add.tileSprite(0, 20, vw, 160, 'cloud-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-80).setAlpha(0.55);
      this.farShips = this.add.tileSprite(0, hz - 108, vw, 110, 'far-ships-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-70);
      this.seaFar = this.add.tileSprite(0, hz - 20, vw, 240, 'sea-far-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-72);
      return;
    }
    if (this.theme === 'mountain') { this.buildMountainBackground(worldW); return; }
    if (this.theme === 'orbit' || this.theme === 'moon') {
      // Stage 10 outside: stars, the Earth hanging in the sky; an asteroid belt (space) or grey hills (Moon)
      const vw = this.scale.width, vh = this.scale.height;
      this.starsLayer = this.add.tileSprite(0, 0, vw, vh, 'space-stars').setOrigin(0, 0).setScrollFactor(0).setDepth(-101);
      this.add.image(vw * 0.74, this.theme === 'orbit' ? 150 : 110, 'earth-big').setScrollFactor(0).setDepth(-99).setScale(this.theme === 'orbit' ? 1.25 : 0.8);
      if (this.theme === 'orbit') {
        this.add.image(vw * 0.42, 64, 'moon-far').setScrollFactor(0).setDepth(-99);
        this.beltLayer = this.add.tileSprite(0, vh - 210, vw, 150, 'asteroid-belt').setOrigin(0, 0).setScrollFactor(0).setDepth(-90).setAlpha(0.85);
      } else {
        this.moonFar = this.add.tileSprite(0, vh - 300, vw, 180, 'moon-hills-far').setOrigin(0, 0).setScrollFactor(0).setDepth(-90);
        this.moonNear = this.add.tileSprite(0, vh - 230, vw, 170, 'moon-hills-near').setOrigin(0, 0).setScrollFactor(0).setDepth(-80);
      }
      return;
    }
    if (this.theme === 'pyramid' || this.theme === 'ice' || this.theme === 'castle' || this.theme === 'space' || this.theme === 'mooncave' || this.theme === 'lab') {
      // inside: a dim carved back wall (Stage 6: frozen cave wall, Stage 8: tower bricks, Stage 9: ship wall,
      // Stage 10: moon rock / lab wall) that scrolls at half speed in both directions
      const bgKey = { ice: 'ice-bg', castle: 'castle-bg', space: 'space-bg', mooncave: 'mooncave-bg', lab: 'lab-bg' }[this.theme] || 'pyr-bg';
      // the ship's wall has open windows: stars drift by behind it
      if (this.theme === 'space') this.starsLayer = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, 'space-stars').setOrigin(0, 0).setScrollFactor(0).setDepth(-101);
      this.pyramidBg = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, bgKey)
        .setOrigin(0, 0).setScrollFactor(0).setDepth(-100);
      if (this.theme === 'castle') this.buildCastleSky(worldW);
      return;
    }
    const cam = this.cameras.main;
    const vw = this.scale.width, vh = this.scale.height;

    this.add.image(0, 0, 'sky-gradient').setOrigin(0, 0).setScrollFactor(0).setDepth(-100)
      .setDisplaySize(vw, vh);

    this.mountainLayer = this.add.tileSprite(0, vh - 260, vw, 260, 'mountain-tile')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-60).setAlpha(0.9);
    this.cloudLayer = this.add.tileSprite(0, 20, vw, 160, 'cloud-tile')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-70).setAlpha(0.8);

    this.add.image(worldW * 0.22, 90, 'sun').setScrollFactor(0.15, 0.05).setDepth(-30);
  }

  /** Stage 7: cold sky, far snowy peaks, a pine ridge and two layers of falling snow. */
  buildMountainBackground(worldW) {
    const vw = this.scale.width, vh = this.scale.height;
    this.add.image(0, 0, 'sky-mountain').setOrigin(0, 0).setScrollFactor(0).setDepth(-100).setDisplaySize(vw, vh);
    this.add.image(worldW * 0.3, 110, 'sun-mountain').setScrollFactor(0.08, 0.04).setDepth(-90);
    this.cloudLayer = this.add.tileSprite(0, 10, vw, 160, 'cloud-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-85).setAlpha(0.6);
    this.peaksLayer = this.add.tileSprite(0, vh - 420, vw, 260, 'peaks-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-80);
    this.ridgeLayer = this.add.tileSprite(0, vh - 300, vw, 200, 'ridge-tile').setOrigin(0, 0).setScrollFactor(0).setDepth(-70);
    this.snowFar = this.add.tileSprite(0, 0, vw, vh, 'snowfall-far').setOrigin(0, 0).setScrollFactor(0).setDepth(-50).setAlpha(0.7);
    this.snowNear = this.add.tileSprite(0, 0, vw, vh, 'snowfall-near').setOrigin(0, 0).setScrollFactor(0).setDepth(900).setAlpha(0.55);
  }

  /** Stage 8: night sky, moon and far hills above the tower roof (world space, covers the inner wall up there). */
  buildCastleSky(worldW) {
    const h = (this.level.roofRow || 0) * TILE_SIZE;
    if (!h) return;
    this.add.tileSprite(0, 0, worldW, h, 'castle-sky').setOrigin(0, 0).setDepth(-95);
    this.add.image(worldW * 0.72, Math.min(90, h * 0.3), 'castle-moon').setDepth(-94);
    this.castleHills = this.add.tileSprite(0, h - 140, worldW, 140, 'castle-hills').setOrigin(0, 0).setDepth(-93);
  }

  buildDesertBackground(worldW) {
    const vw = this.scale.width, vh = this.scale.height;
    this.add.image(0, 0, 'sky-desert').setOrigin(0, 0).setScrollFactor(0).setDepth(-100).setDisplaySize(vw, vh);
    this.add.image(worldW * 0.3, 120, 'sun-desert').setScrollFactor(0.08, 0.04).setDepth(-90);
    // far dunes + near mesas/pyramid, high enough to show above the horizon line
    this.duneLayer = this.add.tileSprite(0, vh - 390, vw, 220, 'dune-tile')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-70);
    this.mesaLayer = this.add.tileSprite(0, vh - 350, vw, 220, 'mesa-tile')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-60);
    this.hazeLayer = this.add.tileSprite(0, vh - 300, vw, 40, 'haze-tile')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-55).setAlpha(0.35);
  }

  // ------------------------------------------------------------ tilemap
  buildTilemapLayers(level) {
    const T = TILE_SIZE;
    const rows = level.rows, cols = level.cols;
    const only = (keep) => {
      const out = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) row.push(keep.includes(level.grid[r][c]) ? level.grid[r][c] : 0);
        out.push(row);
      }
      return out;
    };

    const makeLayer = (data, depth) => {
      const map = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
      const tilesetKey = { desert: 'tileset-desert', pyramid: 'tileset-pyramid', river: 'tileset-river', ship: 'tileset-ship', ice: 'tileset-ice', mountain: 'tileset-mountain', castle: 'tileset-castle', space: 'tileset-space',
        orbit: 'tileset-orbit', moon: 'tileset-moon', mooncave: 'tileset-mooncave', lab: 'tileset-lab' }[this.theme] || 'tileset';
      const tileset = map.addTilesetImage('tiles', tilesetKey, T, T, 0, 0);
      const layer = map.createLayer(0, tileset, 0, 0).setDepth(depth);
      return layer;
    };

    this.solidLayer = makeLayer(only([TILE.GRASS, TILE.DIRT, TILE.CAVE]), 0);
    this.solidLayer.setCollision([TILE.GRASS, TILE.DIRT, TILE.CAVE]);

    this.islandLayer = makeLayer(only([TILE.ISLAND]), 0);
    this.islandLayer.setCollision([TILE.ISLAND]);

    this.ladderLayer = makeLayer(only([TILE.LADDER]), -10);
  }

  /** One-way check against a physics body (crumbling blocks) instead of a tile. */
  oneWayBodyProcess(player, body) {
    if (player.body.velocity.y < 0) return false;
    const prevBottom = player.body.bottom - player.body.deltaY();
    return prevBottom <= body.body.top + 4;
  }

  /**
   * One-way check for moving platforms: compares speeds relative to the
   * platform, so a frog carried up by a rising lift stays on it (a plain
   * "moving up = pass through" test drops it), while a real jump still leaves.
   */
  riderProcess(player, m) {
    if (player.body.velocity.y < m.body.velocity.y - 20) return false;
    const prevBottom = player.body.bottom - player.body.deltaY();
    return prevBottom <= m.body.top - m.body.deltaY() + 6;
  }

  oneWayProcess(player, tile) {
    if (player.body.velocity.y < 0) return false;
    const prevBottom = player.body.bottom - player.body.deltaY();
    return prevBottom <= tile.pixelY + 2;
  }

  // ------------------------------------------------------------ decor
  spawnDecor(level) {
    level.entities.trees.forEach((t) => {
      spawnTree(this, t.col * TILE_SIZE + 16, (t.row + 1) * TILE_SIZE, t.scale);
    });
    (level.entities.decor || []).forEach((d) => {
      if (this.theme === 'pyramid') spawnPyramidDecor(this, d.type, d.col, d.row);
      else if (this.theme === 'ship') spawnShipDecor(this, d.type, d.col, d.row);
      else if (this.theme === 'ice') spawnIceDecor(this, d.type, d.col, d.row);
      else if (this.theme === 'mountain') spawnMountainDecor(this, d.type, d.col, d.row);
      else if (this.theme === 'castle') spawnCastleDecor(this, d.type, d.col, d.row);
      else if (this.theme === 'space') spawnSpaceDecor(this, d.type, d.col, d.row);
      else if (THEME_FALLBACK[this.theme]) spawnStage10Decor(this, this.theme, d.type, d.col, d.row);
      else if (this.theme === 'river') spawnRiverDecor(this, d.type, d.col, d.row);
      else spawnDesertDecor(this, d.type, d.col * TILE_SIZE + 16, (d.row + 1) * TILE_SIZE, d.scale);
    });
  }

  /** Stage 5: hold back walls, masts (pole, sails, crow's nest, flag). Static images only. */
  spawnShipScenery(level) {
    const T = TILE_SIZE, e = level.entities;
    (e.backs || []).forEach((b) => {
      this.add.tileSprite(b.c0 * T, b.r0 * T, (b.c1 - b.c0 + 1) * T, (b.r1 - b.r0 + 1) * T, 'hold-back').setOrigin(0, 0).setDepth(-14);
    });
    (e.masts || []).forEach((m) => {
      const x = m.col * T + 16;
      m.sails.forEach(([c0, c1, r0, r1]) => {
        this.add.image(c0 * T + 4, r0 * T + 10, 'sail').setOrigin(0, 0).setDepth(-13)
          .setDisplaySize((c1 - c0 + 1) * T - 8, (r1 - r0) * T - 12);
      });
      this.add.tileSprite(x - 7, m.top * T - 46, 14, (m.deck - m.top) * T + 46, 'mast-pole').setOrigin(0, 0).setDepth(-12);
      this.add.image(x, m.top * T + 8, 'crows-nest').setOrigin(0.5, 0).setDepth(-1);
      const flag = this.add.image(x + 7, m.top * T - 46, 'jolly-flag').setOrigin(0, 0).setDepth(-12);
      this.tweens.add({ targets: flag, scaleX: { from: 1, to: 0.86 }, duration: 600 + (m.col % 5) * 60, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
  }

  // ------------------------------------------------------------ entities
  spawnEntities(level) {
    if (this.theme === 'ship') this.spawnShipScenery(level);
    const e = level.entities;
    e.coins.forEach((c) => {
      const coin = new Coin(this, c.col * TILE_SIZE + 16, c.row * TILE_SIZE + 16);
      if (c.band !== undefined) coin.band = c.band;   // Stage 10 moon cave layer
      this.coins.push(coin);
    });
    e.mushrooms.forEach((m) => this.mushrooms.push(new Mushroom(this, m.col * TILE_SIZE + 16, m.row * TILE_SIZE + 16)));
    e.fruits.forEach((f) => this.fruits.push(new Fruit(this, f.col * TILE_SIZE + 16, f.row * TILE_SIZE + 16, f.type)));
    (e.treasures || []).forEach((t) => this.treasures.push(new Treasure(this, t.col * TILE_SIZE + 16, t.row * TILE_SIZE + 16, t.type)));

    const spikeKey = (s) => (s.kind === 'cactus' ? 'spike-cactus' : THEME_FALLBACK[this.theme] ? themeTex(this, 'spike') : this.theme === 'desert' ? 'spike-desert' : this.theme === 'ice' ? 'spike-ice' : this.theme === 'mountain' ? 'spike-mountain' : this.theme === 'castle' ? 'spike-castle' : this.theme === 'space' ? 'spike-space' : 'spike');
    e.spikes.forEach((s) => {
      const spr = this.spikesGroup.create(s.col * TILE_SIZE + 16, s.row * TILE_SIZE + 24, spikeKey(s));
      spr.setSize(26, 12).setOffset(3, 4).refreshBody();
    });

    e.crawlers.forEach((c) => {
      const minX = c.minCol * TILE_SIZE + 8, maxX = c.maxCol * TILE_SIZE + 24;
      let crawler;
      if (c.kind === 'scorpion') crawler = new Scorpion(this, minX, c.row * TILE_SIZE + 16, minX, maxX);
      else if (c.kind === 'mummy') crawler = new Mummy(this, minX, c.row * TILE_SIZE + 12, minX, maxX);
      else if (c.kind === 'golem') crawler = new Mummy(this, minX, c.row * TILE_SIZE + 12, minX, maxX, 'golem');
      else if (c.kind === 'knight') crawler = new Mummy(this, minX, c.row * TILE_SIZE + 12, minX, maxX, 'knight');
      else if (c.kind === 'robot') crawler = new Mummy(this, minX, c.row * TILE_SIZE + 12, minX, maxX, 'robot');
      else if (c.kind === 'penguin') { crawler = new Crawler(this, minX, c.row * TILE_SIZE + 19, minX, maxX, 'penguin'); crawler.setOffset(5, 10); }
      else if (c.kind === 'pirate') crawler = new Pirate(this, minX, c.row * TILE_SIZE + 12, minX, maxX);
      else if (c.kind === 'goat') crawler = new Pirate(this, minX, c.row * TILE_SIZE + 16, minX, maxX, 'goat');
      else if (c.kind === 'hare') crawler = new Crawler(this, minX, c.row * TILE_SIZE + 20, minX, maxX, 'hare');
      else if (c.kind === 'rat') crawler = new Crawler(this, minX, c.row * TILE_SIZE + 19, minX, maxX, 'rat');
      else if (c.kind === 'vacbot') crawler = new Crawler(this, minX, c.row * TILE_SIZE + 19, minX, maxX, 'vacbot');
      else if (c.kind === 'alien') crawler = new Mummy(this, minX, c.row * TILE_SIZE + 12, minX, maxX, 'alien');
      else if (c.kind === 'rover' || c.kind === 'grub' || c.kind === 'blob') crawler = new Crawler(this, minX, c.row * TILE_SIZE + 19, minX, maxX, c.kind);
      else crawler = new Crawler(this, minX, c.row * TILE_SIZE + 16, minX, maxX, c.kind === 'scarab' || c.kind === 'crab' ? c.kind : undefined);
      if (c.speed) crawler.speed = c.speed;
      this.crawlers.push(crawler);
    });

    e.flyers.forEach((f) => {
      const minX = f.minCol * TILE_SIZE + 8, maxX = f.maxCol * TILE_SIZE + 24;
      this.flyers.push(new Flyer(this, minX, f.row * TILE_SIZE + 16, minX, maxX, f.amp, f.speed, f.kind));
    });

    (e.worms || []).forEach((w) => this.worms.push(new SandWorm(this, w.col * TILE_SIZE + 16, (w.row + 1) * TILE_SIZE)));
    (e.crumbles || []).forEach((b) => this.crumbles.push(new CrumbleBlock(this, b.col * TILE_SIZE + 16, b.row * TILE_SIZE + 16)));
    (e.gusts || []).forEach((g) => this.gusts.push(new GustZone(this,
      g.c0 * TILE_SIZE, g.r0 * TILE_SIZE, (g.c1 + 1) * TILE_SIZE, (g.r1 + 1) * TILE_SIZE, g.dir, g.onMs, g.offMs, g.phaseMs)));
    (e.quicksand || []).forEach((q) => {
      const x = q.c0 * TILE_SIZE, y = q.row * TILE_SIZE, w = (q.c1 - q.c0 + 1) * TILE_SIZE, h = q.depth * TILE_SIZE;
      const body = this.add.tileSprite(x, y, w, h, 'quicksand').setOrigin(0, 0).setDepth(3).setAlpha(0.96);
      const top = this.add.tileSprite(x, y - 4, w, 8, 'quicksand-top').setOrigin(0, 0).setDepth(3);
      // the frog counts as "in" once its feet are below the sand surface
      this.quicksand.push({ x0: x, x1: x + w, y0: y, y1: y + h, body, top });
    });

    // ---- Stage 3: darts, crushers, levers + gates, fake walls ----
    const T = TILE_SIZE;
    if ((e.darts || []).length || (e.cannons || []).length) {
      this.dartsGroup = this.physics.add.group({ allowGravity: false });
      (e.darts || []).forEach((d, i) => this.dartTraps.push(new DartTrap(this, d.col * T + 16, d.row * T + 16, d.dir, (i * 900) % 2600, this.dartsGroup)));
      // Stage 5 cannons fire through the same pool (cannonballs burst on walls like darts)
      (e.cannons || []).forEach((c) => this.dartTraps.push(new Cannon(this, c.col * T + 16, c.row * T, c.dir, c.periodMs, c.phaseMs, this.dartsGroup)));
    }
    (e.crushers || []).forEach((c, i) => this.crushers.push(new Crusher(this, c.col * T, c.row * T, c.width, c.floorRow * T, (i * 700) % 2000)));
    (e.levers || []).forEach((lv) => {
      const img = this.add.image(lv.col * T + 16, (lv.row + 1) * T, themeTex(this, `lever-off-${lv.id}`)).setOrigin(0.5, 1).setDepth(1);
      this.levers.push({ id: lv.id, img, x: lv.col * T + 16, y: lv.row * T + 16, pulled: false });
    });
    if ((e.gates || []).length) {
      this.gatesGroup = this.physics.add.staticGroup();
      e.gates.forEach((g) => {
        const img = this.gatesGroup.create(g.col * T + 16, g.row * T + 16, themeTex(this, `gate-${g.id}`)).setDepth(1);
        (this.gates[g.id] = this.gates[g.id] || []).push(img);
      });
    }
    // ---- Stage 4: water, moving platforms, lily pads, fish ----
    if (this.theme === 'ship') {
      // the open sea runs the whole width, in front of the hulls, so ships sit in it
      // (drawn in 40-column strips); the water rects below are logic only
      const y = level.waterRow * T, h = (level.rows - level.waterRow) * T;
      for (let c = 0; c < level.cols; c += 40) {
        const wd = Math.min(40, level.cols - c) * T;
        this.seaStrips.push(this.add.tileSprite(c * T, y, wd, h, 'sea').setOrigin(0, 0).setDepth(3).setAlpha(0.94));
        this.seaStrips.push(this.add.tileSprite(c * T, y - 5, wd, 10, 'sea-top').setOrigin(0, 0).setDepth(3));
      }
    }
    (e.water || []).forEach((w) => {
      const x = w.c0 * T, y = w.row * T, wd = (w.c1 - w.c0 + 1) * T, h = w.depth * T;
      if (this.theme === 'ship') { this.waterRects.push({ x0: x, x1: x + wd, y0: y, body: null, top: null }); return; }
      const body = this.add.tileSprite(x, y, wd, h, 'water').setOrigin(0, 0).setDepth(3).setAlpha(0.88);
      const top = this.add.tileSprite(x, y - 5, wd, 10, 'water-top').setOrigin(0, 0).setDepth(3);
      this.waterRects.push({ x0: x, x1: x + wd, y0: y, body, top });
    });
    // logs (Stage 5: rowboats) and rafts (Stage 5: cargo lifts on ropes)
    (e.logs || []).forEach((l) => {
      const m = new MovingPlatform(this, l.minCol * T, l.row * T + (l.yOff || 0), l.key || `log-${l.width}`,
        { mode: 'log', minX: l.minCol * T, maxX: l.maxCol * T, speed: l.speed });
      this.movers.push(m);
      if (l.cable) {
        // Stage 7 chairlift: a cable 3 rows up between two towers, the seat hangs from a grip on it
        const cableY = (l.row - 3) * T, x0 = l.minCol * T - T, x1 = (l.maxCol + l.width) * T + T;
        this.add.tileSprite(x0, cableY - 1, x1 - x0, 3, 'cable').setOrigin(0, 0).setDepth(1);
        [x0, x1].forEach((x) => {
          const col = Math.max(0, Math.min(level.cols - 1, Math.floor(x / T)));
          const groundY = level.surfaceRow[col] * T;
          this.add.tileSprite(x, cableY, 6, Math.max(8, groundY - cableY), 'chair-pole').setOrigin(0.5, 0).setDepth(-1);
          this.add.image(x, cableY + 2, 'chair-grip').setDepth(1);
        });
        const cx = m.x + (l.width * T) / 2;
        const pole = this.add.tileSprite(cx, cableY, 4, m.y - cableY + 4, 'chair-pole').setOrigin(0.5, 0).setDepth(1);
        const grip = this.add.image(cx, cableY + 2, 'chair-grip').setDepth(2);
        this.liftHangers.push({ m, pole, grip, half: (l.width * T) / 2 });
      }
    });
    (e.rafts || []).forEach((l, i) => {
      const m = l.lift
        // Stage 8 chain lift: starts at its bottom stop (row = the floor it stands on); its deck sits 1 px
        // above the floor surface at both stops, so the frog walks on and off without catching a tile edge
        ? new MovingPlatform(this, l.col * T + (l.xOff || 0), l.row * T - 2, l.key,
          { mode: 'lift', bottomY: l.row * T - 2, travel: l.travel * T, periodMs: l.periodMs, dwellMs: l.dwellMs, phaseMs: l.phaseMs })
        : new MovingPlatform(this, l.col * T, l.row * T, l.key || `raft-${l.width}`,
          { mode: 'raft', amp: l.amp * T * 0.5, periodMs: l.periodMs, phase: i * 1.7 });
      this.movers.push(m);
      if (l.chain) {
        // Stage 8 chain lift: two chains from a pulley under the ceiling of the storey above; resized each frame
        const top = l.pulleyRow * T + 12, cx = m.x + (l.width * T) / 2;
        const a = this.add.tileSprite(m.x + 6, top, 6, 16, 'castle-chain').setOrigin(0.5, 0).setDepth(1);
        const b = this.add.tileSprite(m.x + l.width * T - 6, top, 6, 16, 'castle-chain').setOrigin(0.5, 0).setDepth(1);
        this.add.tileSprite(m.x + 6, top - 12, l.width * T - 12, 4, 'pendulum-rod').setOrigin(0, 0).setDepth(1);
        this.add.image(cx, top - 6, 'pulley').setDepth(2);
        this.liftChains.push({ m, a, b, top });
      }
      if (l.rope) {
        // ropes run from the lift up out of the top of the world; moved with it each frame
        const a = this.add.tileSprite(m.x + 4, m.y + 2, 4, 20 * T, 'lift-rope').setOrigin(0.5, 1).setDepth(1);
        const b = this.add.tileSprite(m.x + l.width * T - 4, m.y + 2, 4, 20 * T, 'lift-rope').setOrigin(0.5, 1).setDepth(1);
        this.liftRopes.push({ m, a, b });
      }
    });
    (e.drifters || []).forEach((l) => {
      // spread the logs evenly over the distance a log actually travels before it wraps
      // (minX..maxX), so they stay evenly spaced forever instead of bunching up in pairs
      const minX = l.minCol * T, maxX = l.maxCol * T - (l.width - 1) * T;
      for (let k = 0; k < l.count; k++) {
        this.movers.push(new MovingPlatform(this, minX + ((maxX - minX) / l.count) * k, l.row * T, `log-${l.width}`,
          { mode: 'drift', minX, maxX, speed: l.speed }));
      }
    });
    (e.lilies || []).forEach((l) => this.lilies.push(new LilyPad(this, l.col * T + 16, level.waterRow * T - 3)));
    (e.fish || []).forEach((f) => this.fishes.push(new Fish(this, f.col * T + 16, level.waterRow * T, f.rows, f.periodMs, f.phaseMs, f.skin)));
    (e.chutes || []).forEach((c) => this.barrelChutes.push(new BarrelChute(this, c.col * T + 16, c.row * T, c.dir, c.periodMs, c.phaseMs, c.speed)));
    (e.bouncers || []).forEach((b) => this.bouncers.push(new Bouncer(this, b.col * T, b.row * T)));

    (e.pendulums || []).forEach((p, i) => this.pendulums.push(new Pendulum(this, p.col * T + 16, p.row * T + 16, i * Math.PI)));

    // ---- Stage 9: laser barriers, gravity fields, conveyor belts ----
    (e.lasers || []).forEach((l, i) => this.lasers.push(new LaserBarrier(this, l.col * T + 16, l.row * T, l.floorRow * T, i * 1150)));
    (e.gravs || []).forEach((z) => {
      const x = z.c0 * T, y = z.r0 * T, w = (z.c1 - z.c0 + 1) * T, h = (z.r1 - z.r0 + 1) * T;
      const img = this.add.tileSprite(x, y, w, h, 'grav-field').setOrigin(0, 0).setDepth(-4);
      this.add.tileSprite(x, y + h - 5, w, 6, 'grav-pad').setOrigin(0, 0).setDepth(1);
      this.gravFields.push({ x0: x, x1: x + w, y0: y, y1: y + h, img });
    });
    if ((e.belts || []).length) {
      this.beltGrid = new Int8Array(level.rows * level.cols);   // 1 / -1 = belt cell moving right / left
      e.belts.forEach((b) => {
        for (let c = b.c0; c <= b.c1; c++) this.beltGrid[b.row * level.cols + c] = b.dir;
        const img = this.add.tileSprite(b.c0 * T, b.row * T, (b.c1 - b.c0 + 1) * T, 12, 'space-belt').setOrigin(0, 0).setDepth(1).setFlipX(b.dir < 0);
        this.belts.push({ img, dir: b.dir });
      });
    }

    // ---- Stage 10: meteor showers, moon cave hatches ----
    (e.meteors || []).forEach((m) => this.meteorShowers.push(new MeteorShower(this, m.c0 * T, (m.c1 + 1) * T, m.periodMs)));
    if ((e.hatches || []).length) {
      this.hatchGroup = this.physics.add.staticGroup();
      this.bandLeft = [];
      e.coins.forEach((c) => { if (c.band !== undefined) this.bandLeft[c.band] = (this.bandLeft[c.band] || 0) + 1; });
      e.hatches.forEach((h) => {
        const img = this.hatchGroup.create(h.col * T + 16, h.row * T + 16, themeTex(this, 'hatch')).setDepth(1);
        img.band = h.band;
        (this.hatches[h.band] = this.hatches[h.band] || []).push(img);
      });
      // a layer without coins starts open (the generator always gives each layer some, but just in case)
      Object.keys(this.hatches).forEach((b) => { if (!this.bandLeft[b]) this.time.delayedCall(0, () => this.openHatch(+b)); });
    }

    (e.fakeWalls || []).forEach((f) => {
      this.fakeWalls.push(this.add.image(f.col * T + 16, f.row * T + 16, themeTex(this, 'fake-wall')).setDepth(4));
    });
    // Stage 6: slippery ice floors -> a frosted strip on top + a cell lookup for updateEnvironment
    if ((e.iceFloors || []).length) {
      this.iceGrid = new Uint8Array(level.rows * level.cols);
      e.iceFloors.forEach((f) => {
        for (let c = f.c0; c <= f.c1; c++) this.iceGrid[f.row * level.cols + c] = 1;
        this.add.tileSprite(f.c0 * T, f.row * T - 2, (f.c1 - f.c0 + 1) * T, 10, 'ice-sheet').setOrigin(0, 0).setDepth(1);
      });
    }

    if (e.boss) {
      const b = e.boss;
      const BossClass = { sandstinger: Sandstinger, pharaoh: Pharaoh, croc: CrocKing, captain: CaptainBarnacle, yeti: FrostYeti, eagle: StormEagle, knight: IronKnight, sentinel: CoreSentinel, scientist: MadScientist }[b.type] || Boss;
      this.boss = new BossClass(this, b.col * TILE_SIZE + 16, b.row * TILE_SIZE + 16,
        b.minCol * TILE_SIZE + 32, b.maxCol * TILE_SIZE, b.triggerCol * TILE_SIZE);
      if (b.spots && this.boss.setSpots) this.boss.setSpots(b.spots, b.topRow);
      if (b.ceilingRow !== undefined && this.boss.setChamber) this.boss.setChamber(b.ceilingRow * TILE_SIZE);
      if (b.floorRow !== undefined && this.boss.setArena) this.boss.setArena(b.floorRow * TILE_SIZE, b.hoverRow * TILE_SIZE);
      if (b.triggerRow !== undefined && this.boss.setTriggerY) this.boss.setTriggerY(b.triggerRow * TILE_SIZE);
      this.bossName = b.name || 'King Beetle';
      this.bossHint = b.hint || 'Jump on it 3 times!';
    } else {
      this.boss = null;
    }
  }

  // ------------------------------------------------------------ Stage 4: river
  spawnSplash(x) {
    const img = this.add.image(x, this.level.waterRow * TILE_SIZE, 'splash').setOrigin(0.5, 1).setDepth(4);
    this.tweens.add({ targets: img, scaleY: 1.4, alpha: 0, duration: 450, onComplete: () => img.destroy() });
  }

  /** Falling in the river: lose a heart and go back to the last solid ground. */
  splashDown() {
    const p = this.player;
    SFX.splash();
    this.spawnSplash(p.x);
    if (p.health <= 1 || !this.lastSafe) { this.killPlayer(); return; }
    p.health -= 1;
    this.hud.setHealth(p.health);
    p.setPosition(this.lastSafe.x, this.lastSafe.y);
    p.setVelocity(0, 0);
    p.setAcceleration(0, 0);
    p.invincible = true;
    p.invincibleUntil = this.time.now + PHYSICS.invincibleMs;
    this.cameras.main.flash(200, 200, 230, 255);
    this.hud.flashMessage('SPLASH! -1 heart', 1200);
  }

  updateRiver(time) {
    const p = this.player, pb = p.body;
    for (let i = 0; i < this.waterRects.length; i++) {
      const w = this.waterRects[i];
      if (!w.body) continue;
      w.body.tilePositionX = time * 0.02;
      w.top.tilePositionX = -time * 0.03;
    }
    for (let i = 0; i < this.movers.length; i++) this.movers[i].update(time);
    for (let i = 0; i < this.lilies.length; i++) this.lilies[i].update(time);
    for (let i = 0; i < this.fishes.length; i++) if (this.fishes[i].active) this.fishes[i].update(time);
    if (!p.alive) return;
    // remember the last spot of solid ground / dock (not moving platforms or lilies)
    if (pb.blocked.down) {
      if (this.hasGround(p.x, pb.bottom + 2)) {
        if (!this.lastSafe) this.lastSafe = { x: 0, y: 0 };
        this.lastSafe.x = p.x; this.lastSafe.y = p.y - 2;
      }
    }
    for (let i = 0; i < this.waterRects.length; i++) {
      const w = this.waterRects[i];
      if (p.x > w.x0 && p.x < w.x1 && pb.bottom > w.y0 + 12) { this.splashDown(); break; }
    }
  }

  // ------------------------------------------------------------ Stage 5: ships
  /** A rolling barrel from the pool (chutes and Captain Barnacle). */
  spawnBarrel(x, y, dir, speed, time) {
    if (!this.barrelsGroup) return;
    const list = this.barrelsGroup.getChildren();
    let b = null;
    for (let i = 0; i < list.length; i++) if (list[i].dead) { b = list[i]; break; }
    if (!b) {
      if (list.length >= 16) return;
      b = new Barrel(this, x, y);
      this.barrelsGroup.add(b);
    }
    b.launch(x, y, dir, speed, time);
  }

  updateShip(time, delta) {
    for (let i = 0; i < this.seaStrips.length; i++) this.seaStrips[i].tilePositionX = (i % 2 ? -0.03 : 0.02) * time;
    for (let i = 0; i < this.barrelChutes.length; i++) this.barrelChutes[i].update(time);
    if (this.barrelsGroup) {
      const bs = this.barrelsGroup.getChildren();
      const seaY = this.level.waterRow * TILE_SIZE;
      for (let i = 0; i < bs.length; i++) if (!bs[i].dead) bs[i].update(time, delta, seaY);
    }
    for (let i = 0; i < this.bouncers.length; i++) this.bouncers[i].update(time);
    for (let i = 0; i < this.liftRopes.length; i++) {
      const r = this.liftRopes[i];
      r.a.y = r.m.y + 2; r.b.y = r.m.y + 2;
    }
  }

  /** Stage 7: chairlift hangers follow their seats; avalanche heaps + snowballs (no sea: they fall into crevasses). */
  updateMountain(time, delta) {
    for (let i = 0; i < this.liftHangers.length; i++) {
      const h = this.liftHangers[i];
      h.pole.x = h.m.x + h.half; h.grip.x = h.pole.x;
    }
    for (let i = 0; i < this.barrelChutes.length; i++) this.barrelChutes[i].update(time);
    if (this.barrelsGroup) {
      const bs = this.barrelsGroup.getChildren();
      for (let i = 0; i < bs.length; i++) if (!bs[i].dead) bs[i].update(time, delta, null);
    }
  }

  /** Pharaoh's summon: a scarab dropped from the ceiling. */
  spawnSummon(x, y, minX, maxX) {
    const s = new Crawler(this, x, y, minX, maxX, 'scarab');
    this.summonsGroup.add(s);
    s.body.setGravityY(PHYSICS.gravityDown);
    s.speed = 80;
    s.dir = this.player.x < x ? -1 : 1;
    this.crawlers.push(s);
    if (this.boss && this.boss.summons) this.boss.summons.push(s);
  }

  /** Core Sentinel's drones: ordinary flyers patrolling its chamber (worth little, as there are always more). */
  spawnDrone(x, y, minX, maxX, dir) {
    const d = new Flyer(this, Phaser.Math.Clamp(x, minX, maxX), y, minX, maxX, 0.5, 80, 'drone');
    d.dir = dir;
    d.stompScore = 100;
    this.flyers.push(d);
    this.flyersGroup.add(d);
    return d;
  }

  /** Professor Krank's slime blobs: crawlers dropped from his pod onto the chamber floor or a catwalk. */
  spawnBlob(x, y, minX, maxX) {
    const s = new Crawler(this, x, y, minX, maxX, 'blob');
    this.summonsGroup.add(s);
    s.body.setGravityY(PHYSICS.gravityDown);
    s.speed = 70;
    s.dir = this.player.x < x ? -1 : 1;
    s.stompScore = 200;
    this.crawlers.push(s);
    return s;
  }

  /** Stage 10: falling off into space / a chasm costs a heart and puts the frog back on the last solid ground. */
  updateVoid() {
    const p = this.player, pb = p.body;
    if (!p.alive) return;
    if (pb.blocked.down && this.hasGround(p.x - 8, pb.bottom + 2) && this.hasGround(p.x + 8, pb.bottom + 2)) {
      if (!this.lastSafe) this.lastSafe = { x: 0, y: 0 };
      this.lastSafe.x = p.x; this.lastSafe.y = p.y - 2;
    }
    if (p.y < this.worldH + 40) return;
    if (p.health <= 1 || !this.lastSafe) { this.killPlayer(); return; }
    SFX.hit();
    p.health -= 1;
    this.hud.setHealth(p.health);
    p.setPosition(this.lastSafe.x, this.lastSafe.y);
    p.setVelocity(0, 0);
    p.setAcceleration(0, 0);
    p.invincible = true;
    p.invincibleUntil = this.time.now + PHYSICS.invincibleMs;
    this.cameras.main.flash(200, 160, 200, 255);
    this.hud.flashMessage(this.theme === 'orbit' ? 'LOST IN SPACE! -1 heart' : 'FELL INTO A CHASM! -1 heart', 1400);
  }

  /** Stage 9, right after Player.update: gravity fields float the frog up, belts change its top speed. */
  updateShipPhysics(time, delta) {
    for (let i = 0; i < this.belts.length; i++) this.belts[i].img.tilePositionX = time * 0.06;
    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      l.update(time);
      if (this.player.alive && l.hurts(this.player.body)) this.player.hurt(l.x);
    }
    const p = this.player, b = p.body;
    let inside = false, tube = null;
    for (let i = 0; i < this.gravFields.length; i++) {
      const z = this.gravFields[i];
      z.img.tilePositionY = time * 0.07;
      if (p.alive && b.center.x > z.x0 && b.center.x < z.x1 && b.center.y > z.y0 && b.center.y < z.y1) { inside = true; if (z.x1 - z.x0 <= TILE_SIZE * 2) tube = z; }
    }
    if (inside) {
      b.setGravityY(0);   // Player.update sets it again next frame
      // eased in and frame-rate independent (25% per 60 Hz frame); no jumping out of a field
      const k = 1 - Math.pow(0.75, Math.min(delta, 50) / 16.667);
      p.setVelocityY(b.velocity.y + (SPACE.gravLift - b.velocity.y) * k);
      p.lastGroundedTime = -9999;
      // a tube draws the frog to its middle when no arrow is held, or when its head catches on the rim above
      if (tube && (b.acceleration.x === 0 || b.blocked.up)) {
        p.setAccelerationX(0);
        p.setVelocityX(Phaser.Math.Clamp(((tube.x0 + tube.x1) / 2 - b.center.x) * 8, -120, 120));
      }
      if (!this.env.floating) SFX.hover();
    }
    this.env.floating = inside;
    if (this.env.belt) {
      const dir = Math.sign(b.acceleration.x - this.env.windX);   // which way the frog is running
      if (dir) b.maxVelocity.x += dir === this.env.belt ? SPACE.beltSpeed : -SPACE.beltSpeed;
    }
  }

  retireDart(d) {
    d.setActive(false).setVisible(false);
    d.body.enable = false;
    d.setVelocity(0, 0);
  }

  openGates(id) {
    const names = { a: 'GOLD', b: 'TURQUOISE', c: 'RED' };
    SFX.gate();
    this.cameras.main.shake(400, 0.004);
    const field = this.theme === 'space' || !!THEME_FALLBACK[this.theme];
    this.hud.flashMessage(field ? `${{ a: 'YELLOW', b: 'BLUE', c: 'RED' }[id]} FORCE FIELD OFF!` : `${names[id]} GATE OPENED!`, 2200);
    (this.gates[id] || []).forEach((img) => {
      this.physics.world.disable(img);
      if (field) { this.tweens.add({ targets: img, alpha: 0, scaleX: 0.1, duration: 500 }); return; }
      this.tweens.add({ targets: img, y: img.y - TILE_SIZE * 3, alpha: 0.2, duration: 1100, ease: 'Sine.easeIn' });
    });
  }

  /** Stage 3 traps, levers and fake walls (no allocations). */
  updateTraps(time, delta) {
    const p = this.player, pb = p.body;
    for (let i = 0; i < this.dartTraps.length; i++) this.dartTraps[i].update(time);
    if (this.dartsGroup) {
      const ds = this.dartsGroup.getChildren();
      for (let i = 0; i < ds.length; i++) if (ds[i].active && time > ds[i].expireAt) this.retireDart(ds[i]);
    }
    for (let i = 0; i < this.crushers.length; i++) {
      const c = this.crushers[i];
      c.update(time, delta);
      if (p.alive && c.hurts(pb)) p.hurt(c.x);
    }
    for (let i = 0; i < this.levers.length; i++) {
      const lv = this.levers[i];
      if (!lv.pulled && Math.abs(p.x - lv.x) < 18 && Math.abs(p.y - lv.y) < 24) {
        lv.pulled = true;
        lv.img.setTexture(themeTex(this, `lever-on-${lv.id}`));
        SFX.lever();
        this.events.emit('leverPulled', lv.id);
      }
    }
    for (let i = 0; i < this.pendulums.length; i++) {
      const pd = this.pendulums[i];
      pd.update(time);
      if (p.alive && pd.hurts(pb)) p.hurt(pd.x);
    }
    for (let i = 0; i < this.fakeWalls.length; i++) {
      const f = this.fakeWalls[i];
      f.setAlpha(Math.abs(p.x - f.x) < 30 && Math.abs(p.y - f.y) < 40 ? 0.45 : 1);
    }
  }

  onBossOverlap(player, boss) {
    if (boss.dead || !player.alive) return;
    const time = this.time.now;
    // a stomp = falling, and the frog's feet were above the boss's back last frame
    const prevBottom = player.body.bottom - player.body.deltaY();
    const stomping = player.body.velocity.y > 0 && prevBottom <= boss.body.top + 10;
    // King Beetle is always stompable; Sandstinger only while patrolling/recovering
    const stompable = boss.canBeStomped ? boss.canBeStomped(time) || boss.isInvulnerable(time) : true;
    if (stomping && stompable) {
      player.setVelocityY(PHYSICS.jumpVelocity * 0.85);
      if (boss.hit(time)) this.addScore(1000);
    } else if (!boss.isInvulnerable(time)) {
      player.hurt(boss.x);
    }
  }

  onEnemyOverlap(player, enemy) {
    if (enemy.dead || !player.alive) return;
    const stomping = player.body.velocity.y > 0 && player.y < enemy.y - 6;
    if (stomping) {
      enemy.stomp();
      player.setVelocityY(PHYSICS.jumpVelocity * 0.6);
      this.addScore(enemy.stompScore || 500);
    } else {
      player.hurt(enemy.x);
    }
  }

  addScore(n) {
    this.score += n;
    this.hud.setScore(this.score);
    HighScore.submit(this.score); // saved as soon as it's beaten, so quitting mid-level keeps it
  }

  /** Data every exit from this level hands on (score, and whether it beat the old best). */
  scoreData() {
    return { score: this.score, startScore: this.startScore, newHighScore: this.score > this.highScoreAtStart };
  }

  onPlayerDied() {
    if (this.gameEnded) return;
    this.gameEnded = true;
    SFX.gameover();
    this.time.delayedCall(700, () => this.scene.start('GameOverScene', {
      win: false, ...this.scoreData(), levelIndex: this.levelIndex, levelNumber: this.level.number,
    }));
  }

  completeLevel() {
    if (this.gameEnded) return;
    this.gameEnded = true;
    SFX.win();
    this.player.setVelocity(0, 0);
    this.player.body.moves = false;
    const hasNext = this.levelIndex + 1 < LEVEL_BUILDERS.length;
    this.time.delayedCall(900, () => this.scene.start('GameOverScene', {
      win: true, ...this.scoreData(), levelIndex: this.levelIndex, levelNumber: this.level.number,
      hasNext, nextLevelIndex: hasNext ? this.levelIndex + 1 : null,
    }));
  }

  // ------------------------------------------------------------ update
  /** Is there a real ground or ledge tile at this world point? (empty cells are index 0, not -1) */
  hasGround(x, y) {
    const a = this.solidLayer.getTileAtWorldXY(x, y);
    if (a && a.index > 0) return true;
    const b = this.islandLayer.getTileAtWorldXY(x, y);
    return !!(b && b.index > 0);
  }

  /** emitter.on(name, fn), removed again when this level shuts down. */
  listen(emitter, name, fn) {
    emitter.on(name, fn);
    this.levelListeners.push([emitter, name, fn]);
  }

  pauseGame() {
    if (this.gameEnded || !this.scene.isActive()) return;
    SFX.blip();
    this.scene.launch('PauseScene', { levelLabel: `LEVEL ${this.level.number} ${this.level.title}` });
    this.scene.pause();
  }

  update(time, delta) {
    if (this.mountainLayer) this.mountainLayer.tilePositionX = this.cameras.main.scrollX * 0.3;
    if (this.cloudLayer) this.cloudLayer.tilePositionX = this.cameras.main.scrollX * 0.5;
    if (this.riverHills) {
      this.riverHills.tilePositionX = this.cameras.main.scrollX * 0.2;
      this.riverTrees.tilePositionX = this.cameras.main.scrollX * 0.4;
    }
    if (this.seaFar) {
      this.seaFar.tilePositionX = this.cameras.main.scrollX * 0.08 + time * 0.004;
      this.farShips.tilePositionX = this.cameras.main.scrollX * 0.04;
    }
    if (this.peaksLayer) {
      const sx = this.cameras.main.scrollX;
      this.peaksLayer.tilePositionX = sx * 0.1;
      this.ridgeLayer.tilePositionX = sx * 0.3;
      this.snowFar.tilePositionX = sx * 0.4 - time * 0.01; this.snowFar.tilePositionY = -time * 0.03 + this.cameras.main.scrollY * 0.4;
      this.snowNear.tilePositionX = sx * 0.9 - time * 0.02; this.snowNear.tilePositionY = -time * 0.06 + this.cameras.main.scrollY * 0.9;
    }
    if (this.pyramidBg) {
      this.pyramidBg.tilePositionX = this.cameras.main.scrollX * 0.5;
      this.pyramidBg.tilePositionY = this.cameras.main.scrollY * 0.5;
    }
    if (this.starsLayer) {
      this.starsLayer.tilePositionX = this.cameras.main.scrollX * 0.12 + time * 0.006;
      this.starsLayer.tilePositionY = this.cameras.main.scrollY * 0.12;
    }
    if (this.castleHills) this.castleHills.tilePositionX = time * 0.004;
    if (this.beltLayer) this.beltLayer.tilePositionX = this.cameras.main.scrollX * 0.2 + time * 0.004;
    if (this.moonFar) {
      this.moonFar.tilePositionX = this.cameras.main.scrollX * 0.12;
      this.moonNear.tilePositionX = this.cameras.main.scrollX * 0.3;
    }
    if (this.duneLayer) {
      this.duneLayer.tilePositionX = this.cameras.main.scrollX * 0.15;
      this.mesaLayer.tilePositionX = this.cameras.main.scrollX * 0.35;
      this.hazeLayer.tilePositionX = this.cameras.main.scrollX * 0.35 + time * 0.02;
    }

    if (this.gameEnded) return;

    const touchState = this.touch.getState();
    const touchJumpJustDown = touchState.jump && !this.prevTouchJump;
    this.prevTouchJump = touchState.jump;

    const input = {
      left: this.cursors.left.isDown || this.keys.A.isDown || touchState.left,
      right: this.cursors.right.isDown || this.keys.D.isDown || touchState.right,
      up: this.cursors.up.isDown || this.keys.W.isDown || touchState.up,
      down: this.cursors.down.isDown || this.keys.S.isDown || touchState.down,
      jump: this.cursors.up.isDown || this.keys.SPACE.isDown || this.keys.W.isDown || touchState.jump,
      jumpJustDown:
        Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
        Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
        Phaser.Input.Keyboard.JustDown(this.keys.W) ||
        touchJumpJustDown,
    };

    const ladderTile = this.ladderLayer.getTileAtWorldXY(this.player.x, this.player.y, true);
    const onLadder = !!(ladderTile && ladderTile.index === TILE.LADDER);

    this.updateEnvironment(time, delta);
    this.player.update(input, time, delta, onLadder, this.env);
    // Stage 10 low gravity: Player.update set this frame's gravity, scale it (gravity fields below may zero it)
    if (this.level.gravMul && this.level.gravMul !== 1) this.player.body.setGravityY(this.player.body.gravity.y * this.level.gravMul);
    if (this.shipTech) this.updateShipPhysics(time, delta);
    if (this.pendingBounce) {
      // sail trampoline: overrides any jump this frame and cancels coyote time
      const p = this.player;
      if (p.alive) {
        p.setVelocityY(SHIP.bounceVelocity);
        p.lastGroundedTime = -9999;
        p.jumpPressedTime = -9999;
      }
      this.pendingBounce.boing(time);
      this.pendingBounce = null;
    }

    this.crawlers = this.crawlers.filter((c) => c.active);
    this.flyers = this.flyers.filter((f) => f.active);
    this.coins = this.coins.filter((c) => c.active);
    this.mushrooms = this.mushrooms.filter((m) => m.active);
    this.fruits = this.fruits.filter((f) => f.active);

    this.crawlers.forEach((c) => c.update(time));
    this.flyers.forEach((f) => f.update(time));
    this.coins.forEach((c) => c.update(time));
    this.mushrooms.forEach((m) => m.update(time));
    this.fruits.forEach((f) => f.update(time));
    for (let i = 0; i < this.treasures.length; i++) if (this.treasures[i].active) this.treasures[i].update(time);
    if (this.boss && this.boss.active) this.boss.update(time, this.player);
    for (let i = 0; i < this.worms.length; i++) if (this.worms[i].active) this.worms[i].update(time);
    for (let i = 0; i < this.crumbles.length; i++) this.crumbles[i].update(time);
    this.updateTraps(time, delta);
    if (this.theme === 'river' || this.theme === 'ship') this.updateRiver(time);
    else for (let i = 0; i < this.movers.length; i++) this.movers[i].update(time); // Stage 6 ice sliders, Stage 7 chairlifts
    if (this.theme === 'mountain') this.updateMountain(time, delta);
    for (let i = 0; i < this.liftChains.length; i++) {
      // Stage 8: the lift's chains reach from the pulley down to the platform
      const lc = this.liftChains[i], h = Math.max(4, lc.m.y + 4 - lc.top);
      lc.a.setSize(6, h); lc.b.setSize(6, h);
    }
    if (this.theme === 'ship') this.updateShip(time, delta);
    for (let i = 0; i < this.meteorShowers.length; i++) this.meteorShowers[i].update(time, this.player);
    if (this.level.voidRespawn) this.updateVoid();

    // safety net: falling out of the world counts as a hit-to-death
    if (this.player.y > this.worldH + 100) {
      this.player.health = 0;
      this.player.alive = false;
      this.onPlayerDied();
    }
  }

  /** Stage 2: quicksand + gusts -> this.env for Player.update (no allocations). */
  updateEnvironment(time, delta) {
    const p = this.player;
    let windX = 0;
    for (let i = 0; i < this.gusts.length; i++) {
      const g = this.gusts[i];
      g.update(time, delta);
      windX += g.pushAt(p.x, p.y);
    }
    let inSand = false;
    for (let i = 0; i < this.quicksand.length; i++) {
      const q = this.quicksand[i];
      q.body.tilePositionX = time * 0.01;
      if (p.alive && p.x >= q.x0 && p.x <= q.x1 && p.body.bottom > q.y0 + 2 && p.body.top < q.y1) {
        inSand = true;
        // fully under the surface -> sunk
        if (p.body.top > q.y0 + 2) { this.killPlayer(); break; }
      }
    }
    if (inSand && !this.env.quicksand) SFX.sink();
    this.env.quicksand = inSand;
    // Stage 6: standing on an ice cell (checked under the middle and both edges of the feet)
    let onIce = false;
    if (this.iceGrid && p.body.blocked.down) {
      const cols = this.level.cols, row = Math.floor((p.body.bottom + 2) / TILE_SIZE);
      if (row >= 0 && row < this.level.rows) {
        const base = row * cols;
        const cl = Math.floor((p.body.left + 2) / TILE_SIZE), cm = Math.floor(p.body.center.x / TILE_SIZE), cr = Math.floor((p.body.right - 2) / TILE_SIZE);
        onIce = (cm >= 0 && cm < cols && this.iceGrid[base + cm] === 1)
          || (cl >= 0 && cl < cols && this.iceGrid[base + cl] === 1)
          || (cr >= 0 && cr < cols && this.iceGrid[base + cr] === 1);
      }
    }
    this.env.ice = onIce;
    // Stage 9: standing on a conveyor belt (it drifts an idle frog the same way a gust does)
    let belt = 0;
    if (this.beltGrid && p.body.blocked.down) {
      const col = Math.floor(p.body.center.x / TILE_SIZE), row = Math.floor((p.body.bottom + 2) / TILE_SIZE);
      if (row >= 0 && row < this.level.rows && col >= 0 && col < this.level.cols) belt = this.beltGrid[row * this.level.cols + col];
    }
    this.env.belt = belt;
    windX += belt * SPACE.beltPush;
    this.env.windX = windX;
  }

  killPlayer() {
    if (!this.player.alive) return;
    this.player.health = 0;
    this.player.alive = false;
    this.hud.setHealth(0);
    this.onPlayerDied();
  }
}
