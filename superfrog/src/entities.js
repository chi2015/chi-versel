// ============================================================================
// entities.js — Player controller + enemy/collectible/prop classes.
// ============================================================================

/**
 * Texture key for the current level's theme: "<key>-<theme>" if that texture
 * exists (e.g. 'crusher-ice' in the ice cave), otherwise the shared key.
 * Stage 10 themes fall back along THEME_FALLBACK first (the moon cave borrows
 * the Moon's art, then the spaceship's), so they only redraw what differs.
 */
const THEME_FALLBACK = { orbit: 'space', moon: 'space', mooncave: 'moon', lab: 'space' };
function themeTex(scene, key) {
  for (let t = scene.theme; t; t = THEME_FALLBACK[t]) {
    const k = `${key}-${t}`;
    if (scene.textures.exists(k)) return k;
  }
  return key;
}

// ---------------------------------------------------------------- Player
class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'frog-idle');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setSize(20, 24).setOffset(6, 8);
    this.setCollideWorldBounds(true);
    this.setMaxVelocity(260, 900);
    this.setDragX(PHYSICS.runDrag);
    this.body.setGravityY(PHYSICS.gravityDown);

    this.health = 3;
    this.maxHealth = 3;
    this.invincible = false;
    this.invincibleUntil = 0;
    this.facing = 1;
    this.lastGroundedTime = -9999;
    this.jumpPressedTime = -9999;
    this.isClimbing = false;
    this.boostUntil = 0;
    this.alive = true;

    this.anims.create({ key: 'frog-walk', frames: [{ key: 'frog-walk1' }, { key: 'frog-walk2' }], frameRate: 8, repeat: -1 });
  }

  get isBoosted() { return this.scene.time.now < this.boostUntil; }

  applyBoost(durationMs) {
    this.boostUntil = this.scene.time.now + durationMs;
    this.setTint(0x9fffb0);
  }

  hurt(sourceX) {
    if (this.invincible || !this.alive) return false;
    this.health = Math.max(0, this.health - 1);
    this.invincible = true;
    this.invincibleUntil = this.scene.time.now + PHYSICS.invincibleMs;
    const dir = this.x < sourceX ? -1 : 1;
    this.setVelocityX(dir * PHYSICS.hurtKnockbackX);
    this.setVelocityY(PHYSICS.hurtKnockbackY);
    this.setTexture('frog-hurt');
    SFX.hit();
    this.scene.events.emit('playerHurt', this.health);
    if (this.health <= 0) {
      this.alive = false;
      this.scene.events.emit('playerDied');
    }
    return true;
  }

  update(input, time, delta, onLadderTile, env) {
    if (!this.alive) return;

    // Stage 2 environment: quicksand (slow, weak hops, sinking) and gusts (sideways push).
    const sand = !!(env && env.quicksand);
    const ice = !!(env && env.ice);   // Stage 6: standing on a slippery ice floor
    const windX = env ? env.windX : 0;
    const left = input.left, right = input.right, jumpDown = input.jump, jumpJustDown = input.jumpJustDown;
    const speedMul = this.isBoosted ? 1.6 : 1;

    // ---- climbing ----
    if (onLadderTile && (input.up || input.down || this.isClimbing)) {
      this.isClimbing = true;
      this.body.setAllowGravity(false);
      let climbY = 0;
      if (input.up) climbY = -PHYSICS.climbSpeed;
      else if (input.down) climbY = PHYSICS.climbSpeed;
      this.setVelocityY(climbY);
      this.setVelocityX(left ? -PHYSICS.runSpeed * 0.6 : right ? PHYSICS.runSpeed * 0.6 : 0);
      if (jumpJustDown) {
        this.isClimbing = false;
        this.body.setAllowGravity(true);
        this.setVelocityY(PHYSICS.jumpVelocity * 0.7);
      }
    } else {
      if (this.isClimbing) { this.isClimbing = false; this.body.setAllowGravity(true); }

      // ---- horizontal movement ----
      // on ice: little grip (slow to speed up / turn) and almost no drag (you keep sliding)
      const accel = ice ? PHYSICS.runAccel * ICE.accelMul : PHYSICS.runAccel;
      this.setDragX(ice ? ICE.drag : PHYSICS.runDrag);
      if (left && !right) {
        this.setAccelerationX(-accel + windX);
        this.facing = -1;
      } else if (right && !left) {
        this.setAccelerationX(accel + windX);
        this.facing = 1;
      } else {
        // no input: a gust drifts you, but only up to a slow drift speed
        const drifting = windX !== 0 && this.body.velocity.x * windX > 0
          && Math.abs(this.body.velocity.x) >= DESERT.gustDriftMax;
        this.setAccelerationX(drifting ? 0 : windX);
      }
      const maxSpd = sand ? PHYSICS.runSpeed * DESERT.quicksandSpeedMul : PHYSICS.runSpeed * speedMul * (ice ? ICE.speedMul : 1);
      this.setMaxVelocity(maxSpd, 900);

      // ---- jump (coyote time + variable gravity for floaty arc) ----
      const grounded = this.body.blocked.down || this.body.touching.down;
      if (grounded) this.lastGroundedTime = time;
      if (jumpJustDown) this.jumpPressedTime = time;

      const withinCoyote = time - this.lastGroundedTime <= PHYSICS.coyoteMs;
      const withinBuffer = time - this.jumpPressedTime <= PHYSICS.jumpBufferMs;
      if (sand) {
        // quicksand: you can always hop, but only weakly
        if (withinBuffer) {
          this.setVelocityY(PHYSICS.jumpVelocity * DESERT.quicksandJumpMul);
          this.lastGroundedTime = -9999;
          this.jumpPressedTime = -9999;
          SFX.jump();
        }
      } else if (withinBuffer && withinCoyote) {
        this.setVelocityY(PHYSICS.jumpVelocity);
        this.lastGroundedTime = -9999;
        this.jumpPressedTime = -9999;
        SFX.jump();
      }

      // floaty ascent, snappier fall
      if (this.body.velocity.y < 0) {
        this.body.setGravityY(jumpDown ? PHYSICS.gravityUp : PHYSICS.gravityDown);
      } else {
        this.body.setGravityY(PHYSICS.gravityDown);
      }
      // quicksand: no gravity while sinking, just a slow steady sink (hops still arc normally)
      if (sand && this.body.velocity.y >= 0) {
        this.body.setGravityY(0);
        this.setVelocityY(DESERT.quicksandSinkSpeed);
      }
    }

    // ---- invincibility flicker ----
    if (this.invincible) {
      this.setVisible(Math.floor(time / 80) % 2 === 0);
      if (time > this.invincibleUntil) { this.invincible = false; this.setVisible(true); }
    }
    if (this.isBoosted) this.setTint(0x9fffb0); else if (!this.invincible) this.clearTint();

    // ---- animation state ----
    if (!this.invincible || Math.floor(time / 80) % 2 === 0) {
      const grounded = this.body.blocked.down || this.body.touching.down;
      if (!grounded && !this.isClimbing) {
        this.setTexture('frog-jump');
      } else if (Math.abs(this.body.velocity.x) > 20) {
        this.setTexture(Math.floor(time / 110) % 2 === 0 ? 'frog-walk1' : 'frog-walk2');
      } else {
        this.setTexture('frog-idle');
      }
    }
    this.setFlipX(this.facing < 0);
  }
}

// ---------------------------------------------------------------- Crawler enemy
class Crawler extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, skin) {
    super(scene, x, y, `${skin || 'crawler'}-1`);
    this.skin = skin || 'crawler';
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(22, 16).setOffset(5, 8);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.minX = minX; this.maxX = maxX;
    this.dir = 1;
    this.speed = 45;
    this.dead = false;
    this.setCollideWorldBounds(false);
  }

  update(time) {
    if (this.dead) return;
    if (this.x <= this.minX) this.dir = 1;
    if (this.x >= this.maxX) this.dir = -1;
    if (this.body.blocked.right) this.dir = -1;
    if (this.body.blocked.left) this.dir = 1;
    this.setVelocityX(this.speed * this.dir);
    this.setFlipX(this.dir < 0);
    this.setTexture(Math.floor(time / 220) % 2 === 0 ? `${this.skin}-1` : `${this.skin}-2`);
  }

  stomp() {
    if (this.dead) return;
    this.dead = true;
    SFX.stomp();
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this, scaleY: 0.15, scaleX: 1.2, y: this.y + 8, alpha: 0.6,
      duration: 180, onComplete: () => this.destroy(),
    });
  }
}

// ---------------------------------------------------------------- Flyer enemy
class Flyer extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, amp, speed, skin) {
    super(scene, x, y, `${skin || 'flyer'}-1`);
    this.skin = skin || 'flyer';
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.setSize(22, 16).setOffset(5, 4);
    this.minX = minX; this.maxX = maxX;
    this.baseY = y;
    this.amp = amp * TILE_SIZE;
    this.hspeed = speed;
    this.dir = 1;
    this.phase = Math.random() * Math.PI * 2;
    this.dead = false;
  }

  update(time) {
    if (this.dead) return;
    if (this.x <= this.minX) this.dir = 1;
    if (this.x >= this.maxX) this.dir = -1;
    this.setVelocityX(this.hspeed * this.dir);
    this.y = this.baseY + Math.sin(time / 450 + this.phase) * this.amp;
    this.setFlipX(this.dir < 0);
    this.setTexture(Math.floor(time / 180) % 2 === 0 ? `${this.skin}-1` : `${this.skin}-2`);
  }

  stomp() {
    if (this.dead) return;
    this.dead = true;
    SFX.stomp();
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this, scale: 0.1, alpha: 0, angle: 180,
      duration: 200, onComplete: () => this.destroy(),
    });
  }
}

// ---------------------------------------------------------------- Boss: King Beetle
// Sleeps until the player passes triggerX, then patrols its arena and hops.
// Takes 3 stomps; after each one it flashes, is briefly invulnerable, and
// gets faster and hops more often.
class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'boss-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(48, 32).setOffset(8, 14);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.maxHealth = 3;
    this.health = 3;
    this.dir = -1;
    this.awake = false;
    this.dead = false;
    this.invulnerableUntil = 0;
    this.nextHopAt = 0;
  }

  get speed() { return [0, 150, 110, 75][this.health]; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }

  update(time, player) {
    if (this.dead) return;
    this.setTexture(Math.floor(time / (this.awake ? 160 : 400)) % 2 === 0 ? 'boss-1' : 'boss-2');
    if (!this.awake) {
      this.setVelocityX(0);
      if (player.x > this.triggerX) {
        this.awake = true;
        this.nextHopAt = time + 1500;
        this.scene.events.emit('bossAwake', this.health, this.maxHealth);
      }
      return;
    }
    if (this.x <= this.minX || this.body.blocked.left) this.dir = 1;
    if (this.x >= this.maxX || this.body.blocked.right) this.dir = -1;
    this.setVelocityX(this.speed * this.dir);

    const grounded = this.body.blocked.down;
    if (grounded && time > this.nextHopAt) {
      const anger = this.maxHealth - this.health;
      this.setVelocityY(-380 - anger * 60);
      this.nextHopAt = time + 2200 - anger * 500 + Math.random() * 900;
    }

    this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  hit(time) {
    if (this.dead || this.isInvulnerable(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(120, () => { if (this.active) this.clearTint(); });
    this.scene.cameras.main.shake(150, 0.006);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) this.die();
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.setAlpha(1);
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 14, alpha: 0, angle: 10,
      duration: 700, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ============================================================================
// Stage 2 (desert) entities
// ============================================================================

// ---------------------------------------------------------------- Scorpion
// A crawler that, when the frog is close and level with it, stops, raises its
// tail (telegraph, ~0.45 s), then lunges a few tiles, rests, and resumes.
class Scorpion extends Crawler {
  constructor(scene, x, y, minX, maxX) {
    super(scene, x, y, minX, maxX, 'scorpion');
    this.speed = 55;
    this.mode = 'walk';
    this.modeUntil = 0;
    this.nextLungeAt = 0;
  }

  update(time) {
    if (this.dead) return;
    const p = this.scene.player;
    if (this.mode === 'walk') {
      if (this.x <= this.minX) this.dir = 1;
      if (this.x >= this.maxX) this.dir = -1;
      if (this.body.blocked.right) this.dir = -1;
      if (this.body.blocked.left) this.dir = 1;
      this.setVelocityX(this.speed * this.dir);
      this.setTexture(Math.floor(time / 200) % 2 === 0 ? 'scorpion-1' : 'scorpion-2');
      const dx = p.x - this.x;
      if (p.alive && time > this.nextLungeAt && Math.abs(dx) < TILE_SIZE * 4.5 && Math.abs(p.y - this.y) < TILE_SIZE
        && p.x > this.minX - TILE_SIZE && p.x < this.maxX + TILE_SIZE) {
        this.mode = 'windup';
        this.modeUntil = time + 450;
        this.dir = dx < 0 ? -1 : 1;
        this.setVelocityX(0);
        this.setTexture('scorpion-wind');
        this.setTint(0xffb0a0);
      }
    } else if (this.mode === 'windup') {
      this.setVelocityX(0);
      if (time >= this.modeUntil) { this.mode = 'lunge'; this.modeUntil = time + 380; }
    } else if (this.mode === 'lunge') {
      const out = (this.dir < 0 && this.x <= this.minX) || (this.dir > 0 && this.x >= this.maxX);
      this.setVelocityX(out ? 0 : 240 * this.dir);
      if (time >= this.modeUntil || out) {
        this.mode = 'rest'; this.modeUntil = time + 650;
        this.setVelocityX(0); this.clearTint(); this.setTexture('scorpion-1');
      }
    } else if (this.mode === 'rest') {
      this.setVelocityX(0);
      if (time >= this.modeUntil) { this.mode = 'walk'; this.nextLungeAt = time + 1400; }
    }
    this.setFlipX(this.dir < 0);
  }
}

// ---------------------------------------------------------------- Sand worm
// Hides under the sand at a fixed column (only a small mound shows). When the
// frog comes within ~3.5 tiles the mound shakes (0.65 s telegraph), the worm
// bursts up, stays up ~1.3 s (stompable on the head, hurts from the side),
// then sinks and waits before it can pop up again.
class SandWorm extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, groundY) {
    super(scene, x, groundY + 26, 'worm-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.moves = false;
    this.setSize(18, 34).setOffset(5, 4);
    this.setDepth(-5); // behind the ground tiles, so it looks like it comes out of the sand
    this.groundY = groundY;
    this.hiddenY = groundY + 26;
    this.upY = groundY - 16;
    this.mound = scene.add.image(x, groundY + 2, 'worm-mound').setOrigin(0.5, 1).setDepth(1);
    this.mode = 'hidden';
    this.modeUntil = 0;
    this.dead = false;
    this.body.enable = false;
    this.setVisible(false);
  }

  update(time) {
    if (this.dead) return;
    const p = this.scene.player;
    const m = this.mode;
    if (m === 'hidden') {
      if (time >= this.modeUntil && p.alive && Math.abs(p.x - this.x) < TILE_SIZE * 3.5 && Math.abs(p.y - this.groundY) < TILE_SIZE * 3.5) {
        this.mode = 'rumble'; this.modeUntil = time + 650;
        SFX.rumble();
      }
    } else if (m === 'rumble') {
      this.mound.x = this.x + Math.sin(time / 25) * 2.5;
      if (time >= this.modeUntil) {
        this.mound.x = this.x;
        this.mode = 'rise'; this.modeUntil = time + 170;
        this.setVisible(true);
        this.body.enable = true;
      }
    } else if (m === 'rise') {
      const t = Math.min(1, 1 - (this.modeUntil - time) / 170);
      this.y = this.hiddenY + (this.upY - this.hiddenY) * t;
      if (time >= this.modeUntil) { this.mode = 'up'; this.modeUntil = time + 1300; }
    } else if (m === 'up') {
      this.y = this.upY + Math.sin(time / 120) * 2;
      this.setTexture(Math.floor(time / 200) % 2 === 0 ? 'worm-1' : 'worm-2');
      if (time >= this.modeUntil) { this.mode = 'sink'; this.modeUntil = time + 220; this.body.enable = false; }
    } else if (m === 'sink') {
      const t = Math.min(1, 1 - (this.modeUntil - time) / 220);
      this.y = this.upY + (this.hiddenY - this.upY) * t;
      if (time >= this.modeUntil) { this.mode = 'hidden'; this.modeUntil = time + 1500; this.setVisible(false); }
    }
    if (this.body.enable) this.body.reset(this.x, this.y);
  }

  stomp() {
    if (this.dead) return;
    this.dead = true;
    SFX.stomp();
    this.body.enable = false;
    this.scene.tweens.add({ targets: this.mound, alpha: 0, duration: 400, onComplete: () => this.mound.destroy() });
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 14, alpha: 0,
      duration: 220, onComplete: () => this.destroy(),
    });
  }
}

// ---------------------------------------------------------------- Crumbling sandstone block
// One-way platform. Standing on it starts a ~0.5 s shake (cracked texture),
// then it falls away; it reappears in place a few seconds later.
class CrumbleBlock extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, themeTex(scene, 'crumble'));
    this.scene = scene;
    scene.add.existing(this);
    this.texIdle = themeTex(scene, 'crumble'); this.texCrack = themeTex(scene, 'crumble-crack');  // thin ice in the cave
    this.homeX = x; this.homeY = y;
    this.mode = 'idle';
    this.modeUntil = 0;
    this.setDepth(1);
  }

  /** Call after it has been added to a physics group. */
  initBody() {
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.moves = false;
  }

  isSolid() { return this.mode !== 'falling'; }

  trigger(time) {
    if (this.mode !== 'idle') return;
    this.mode = 'shaking';
    this.modeUntil = time + DESERT.crumbleDelayMs;
    this.setTexture(this.texCrack);
  }

  update(time) {
    if (this.mode === 'shaking') {
      this.x = this.homeX + (Math.floor(time / 30) % 2 ? 1.5 : -1.5);
      if (time >= this.modeUntil) {
        this.mode = 'falling';
        this.modeUntil = time + DESERT.crumbleRespawnMs;
        this.x = this.homeX;
        this.body.moves = true;
        this.body.setAllowGravity(true);
        this.body.setGravityY(1400);
        SFX.crumble();
        this.scene.tweens.add({ targets: this, alpha: 0, duration: 700 });
      }
    } else if (this.mode === 'falling' && time >= this.modeUntil) {
      this.body.moves = false;
      this.body.setAllowGravity(false);
      this.body.setVelocity(0, 0);
      this.setPosition(this.homeX, this.homeY);
      this.body.reset(this.homeX, this.homeY);
      this.setTexture(this.texIdle);
      this.mode = 'idle';
      this.scene.tweens.add({ targets: this, alpha: { from: 0, to: 1 }, duration: 300 });
    }
  }
}

// ---------------------------------------------------------------- Gust (sandstorm) zone
// Periodic sideways wind inside a rect: calm -> warning (0.8 s of faint
// drifting sand) -> blowing (strong streaks + haze, pushes the frog).
class GustZone {
  constructor(scene, x0, y0, x1, y1, dir, onMs, offMs, phaseMs) {
    this.scene = scene;
    this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1;
    this.dir = dir; this.onMs = onMs; this.offMs = offMs; this.phaseMs = phaseMs || 0;
    this.state = 'calm';
    // Stage 7: a white blizzard instead of a sandstorm
    this.haze = scene.add.rectangle((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, scene.theme === 'mountain' ? COLORS.snow : COLORS.sandLight, 1)
      .setDepth(4).setAlpha(0);
    this.streaks = [];
    const w = x1 - x0, h = y1 - y0;
    for (let i = 0; i < 18; i++) {
      // deterministic scatter (no Math.random so the pattern is stable)
      const sx = x0 + ((i * 97) % 100) / 100 * w;
      const sy = y0 + ((i * 53 + 17) % 100) / 100 * h;
      this.streaks.push(scene.add.image(sx, sy, themeTex(scene, 'sand-streak')).setDepth(4).setAlpha(0).setFlipX(dir < 0));
    }
  }

  update(time, delta) {
    const t = (time + this.phaseMs) % (this.onMs + this.offMs);
    const prev = this.state;
    this.state = t < this.offMs - 800 ? 'calm' : t < this.offMs ? 'warn' : 'blow';
    if (this.state === 'blow' && prev !== 'blow') {
      const v = this.scene.cameras.main.worldView;
      if (this.x1 > v.x && this.x0 < v.right) SFX.gust();
    }
    const speed = this.state === 'blow' ? 560 : this.state === 'warn' ? 110 : 0;
    const alpha = this.state === 'blow' ? 0.8 : this.state === 'warn' ? 0.35 : 0;
    this.haze.setAlpha(this.state === 'blow' ? 0.14 : this.state === 'warn' ? 0.05 : 0);
    const dx = this.dir * speed * delta / 1000;
    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i];
      s.x += dx;
      if (s.x > this.x1) s.x -= this.x1 - this.x0;
      if (s.x < this.x0) s.x += this.x1 - this.x0;
      s.setAlpha(alpha);
    }
  }

  /** Sideways acceleration on a point, 0 when calm or outside. */
  pushAt(x, y) {
    return this.state === 'blow' && x >= this.x0 && x <= this.x1 && y >= this.y0 && y <= this.y1
      ? this.dir * DESERT.gustAccel : 0;
  }
}

// ---------------------------------------------------------------- Boss: Sandstinger
// Stage 2 boss, 5 stomps. Wakes like King Beetle, then loops:
//   patrol (stompable) -> attack -> recover (stompable) -> patrol ...
// Attacks rotate charge -> sting -> burrow, each with a readable telegraph:
//   charge: rears up flashing (0.68 s / 0.48 s enraged), then rams across the
//           arena until it hits the edge and is dazed. Ledges are safe.
//   sting:  tail glows, then fires a low stinger along the ground (two when
//           enraged). Jump it, or stand on a ledge.
//   burrow: digs in (unstompable), a dust shadow follows the frog, locks in
//           place and flickers, then it bursts up there. Move off the shadow.
// At 2 HP it enrages: red flashes, faster patrol, shorter windups and pauses.
// Touching it while it attacks or is mid-burst hurts.
class Sandstinger extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'sboss-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(70, 32).setOffset(14, 26);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.maxHealth = 5;
    this.health = 5;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.groundY = null;
    this.shadowX = x;
    this.shotsLeft = 0;
    this.nextShotAt = 0;
    this.burstAt = 0;
    this.shadow = scene.add.image(x, 0, 'sboss-shadow').setOrigin(0.5, 1).setDepth(6).setVisible(false);
    this.stingers = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 3; i++) {
      const s = this.stingers.create(-200, -200, 'stinger');
      s.body.setSize(18, 6);
      s.expireAt = 0;
      this.retireStinger(s);
    }
  }

  get patrolSpeed() { return [0, 210, 185, 150, 135, 120][this.health]; }
  get pauseMs() { return [0, 900, 1100, 1600, 1900, 2200][this.health]; }
  get windupMs() { return this.enraged ? 480 : 680; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return (this.mode === 'patrol' || this.mode === 'recover') && !this.isInvulnerable(time); }

  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { this.dir = px < this.x ? -1 : 1; }

  retireStinger(s) {
    s.setActive(false).setVisible(false);
    s.body.enable = false;
    s.setVelocity(0, 0);
  }

  fireStinger(time) {
    const s = this.stingers.getFirst(false);
    if (!s) return;
    const y = (this.groundY || this.body.bottom) - 16;
    s.setActive(true).setVisible(true);
    s.body.enable = true;
    s.body.reset(this.x + this.dir * 44, y);
    s.setFlipX(this.dir < 0);
    s.setVelocityX(this.dir * (this.enraged ? 320 : 260));
    s.expireAt = time + 3500;
    SFX.shoot();
  }

  update(time, player) {
    if (this.dead) return;
    const grounded = this.body.enable && this.body.blocked.down;
    if (grounded) this.groundY = this.body.bottom;

    const shots = this.stingers.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (s.active && (time > s.expireAt || s.x < this.minX - 120 || s.x > this.maxX + 120)) this.retireStinger(s);
    }

    switch (this.mode) {
      case 'sleep':
        this.setVelocityX(0);
        this.setTexture(Math.floor(time / 400) % 2 === 0 ? 'sboss-1' : 'sboss-2');
        if (player.x > this.triggerX) {
          SFX.roar();
          this.scene.cameras.main.shake(300, 0.008);
          this.setMode('patrol', 1600, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'patrol':
        if (this.x <= this.minX || this.body.blocked.left) this.dir = 1;
        if (this.x >= this.maxX || this.body.blocked.right) this.dir = -1;
        this.setVelocityX(this.patrolSpeed * this.dir);
        this.setTexture(Math.floor(time / 140) % 2 === 0 ? 'sboss-1' : 'sboss-2');
        if (time >= this.modeUntil && grounded) this.startAttack(time, player);
        break;
      case 'chargeWind':
        this.setVelocityX(0);
        this.setTexture('sboss-wind');
        if (time >= this.modeUntil) {
          this.setMode('charge', 4000, time);
          this.setVelocityX(this.dir * (this.enraged ? 430 : 340));
        }
        break;
      case 'charge': {
        this.setVelocityX(this.dir * (this.enraged ? 430 : 340));
        this.setTexture(Math.floor(time / 80) % 2 === 0 ? 'sboss-1' : 'sboss-2');
        const atEdge = (this.dir < 0 && (this.x <= this.minX || this.body.blocked.left))
          || (this.dir > 0 && (this.x >= this.maxX || this.body.blocked.right));
        if (atEdge || time >= this.modeUntil) {
          this.setVelocityX(0);
          this.scene.cameras.main.shake(140, 0.006);
          SFX.stomp();
          this.setMode('recover', this.enraged ? 900 : 1300, time);
        }
        break;
      }
      case 'stingWind':
        this.setVelocityX(0);
        this.setTexture('sboss-wind');
        if (time >= this.modeUntil) {
          this.mode = 'sting';
          this.shotsLeft = this.enraged ? 2 : 1;
          this.nextShotAt = time;
        }
        break;
      case 'sting':
        this.setVelocityX(0);
        if (this.shotsLeft > 0 && time >= this.nextShotAt) {
          this.fireStinger(time);
          this.shotsLeft -= 1;
          this.nextShotAt = time + 380;
        }
        if (this.shotsLeft === 0) this.setMode('recover', 1000, time);
        break;
      case 'burrowDown':
        this.setVelocityX(0);
        if (time >= this.modeUntil) {
          this.setVisible(false);
          this.shadow.setVisible(true);
          this.setMode('underground', this.enraged ? 750 : 1050, time);
        }
        break;
      case 'underground': {
        const target = Phaser.Math.Clamp(player.x, this.minX, this.maxX);
        const step = 260 * this.scene.game.loop.delta / 1000;
        this.shadowX += Phaser.Math.Clamp(target - this.shadowX, -step, step);
        this.shadow.setPosition(this.shadowX, this.groundY).setAlpha(0.7 + Math.sin(time / 90) * 0.3);
        if (time >= this.modeUntil) { this.setMode('warning', this.enraged ? 380 : 520, time); SFX.rumble(); }
        break;
      }
      case 'warning':
        this.shadow.setPosition(this.shadowX + (Math.floor(time / 40) % 2 ? 2 : -2), this.groundY)
          .setAlpha(Math.floor(time / 70) % 2 ? 1 : 0.4);
        if (time >= this.modeUntil) {
          this.shadow.setVisible(false);
          this.setVisible(true).setAlpha(1).setTexture('sboss-wind');
          this.body.enable = true;
          this.body.reset(this.shadowX, this.groundY - 28);
          this.setVelocity(0, -560);
          this.burstAt = time;
          this.mode = 'burst';
          SFX.burrow();
          this.scene.cameras.main.shake(200, 0.01);
        }
        break;
      case 'burst':
        this.setVelocityX(0);
        if (time - this.burstAt > 200 && grounded) { this.face(player.x); this.setMode('recover', 1100, time); }
        break;
      case 'recover':
        this.setVelocityX(0);
        this.setTexture('sboss-1');
        if (time >= this.modeUntil) { this.face(player.x); this.setMode('patrol', this.pauseMs, time); }
        break;
      default:
        break;
    }

    this.setFlipX(this.dir < 0);
    // tint: hit flash > attack telegraph flash > enraged pulse
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (this.mode === 'chargeWind' || this.mode === 'stingWind') {
      if (Math.floor(time / 90) % 2) this.setTint(0xff7050); else this.clearTint();
    } else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    if (this.visible) this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  startAttack(time, player) {
    const kind = ['charge', 'sting', 'burrow'][this.attackIndex % 3];
    this.attackIndex += 1;
    this.face(player.x);
    this.setVelocityX(0);
    if (kind === 'charge') {
      SFX.roar();
      this.setMode('chargeWind', this.windupMs, time);
    } else if (kind === 'sting') {
      this.setMode('stingWind', this.windupMs, time);
    } else {
      SFX.burrow();
      this.body.enable = false;
      this.shadowX = this.x;
      this.setTexture('sboss-burrow');
      this.scene.tweens.add({ targets: this, alpha: 0, duration: 380 });
      this.setMode('burrowDown', 400, time);
    }
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    // hop away and get back to patrolling quickly
    this.setVelocityY(-360);
    this.face(this.scene.player.x);
    this.dir = -this.dir;
    this.setMode('patrol', 900, time);
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.shadow.destroy();
    this.stingers.getChildren().forEach((s) => this.retireStinger(s));
    this.clearTint();
    this.setAlpha(1);
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 18, alpha: 0, angle: -8,
      duration: 900, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ============================================================================
// Stage 3 (pyramid) entities
// ============================================================================

// ---------------------------------------------------------------- Mummy
// Shambles slowly; when the frog is on its floor within ~5 tiles it turns and
// lurches toward it at double speed (still within its patrol bounds).
class Mummy extends Crawler {
  constructor(scene, x, y, minX, maxX, skin) {
    super(scene, x, y, minX, maxX, skin || 'mummy');   // 'golem' = Stage 6 snow golem
    this.setSize(16, 28).setOffset(6, 6);
    this.speed = 32;
    this.tex1 = `${this.skin}-1`; this.tex2 = `${this.skin}-2`;
  }

  update(time) {
    if (this.dead) return;
    const p = this.scene.player;
    const dx = p.x - this.x;
    const near = p.alive && Math.abs(dx) < TILE_SIZE * 5 && Math.abs(p.y - this.y) < TILE_SIZE;
    if (near) this.dir = dx < 0 ? -1 : 1;
    if (this.x <= this.minX) this.dir = 1;
    if (this.x >= this.maxX) this.dir = -1;
    if (this.body.blocked.right) this.dir = -1;
    if (this.body.blocked.left) this.dir = 1;
    this.setVelocityX((near ? 68 : this.speed) * this.dir);
    this.setFlipX(this.dir < 0);
    this.setTexture(Math.floor(time / (near ? 160 : 300)) % 2 === 0 ? this.tex1 : this.tex2);
  }
}

// ---------------------------------------------------------------- Dart trap
// A face carved into a wall tile. Every 2.6 s it fires a dart along the floor;
// for the last 0.6 s before each shot the face flashes red (telegraph).
class DartTrap {
  constructor(scene, x, y, dir, phaseMs, darts) {
    this.scene = scene;
    this.x = x; this.y = y; this.dir = dir;
    this.period = 2600;
    this.phaseMs = phaseMs;
    this.darts = darts;
    this.lastT = -1;
    this.face = scene.add.image(x, y, themeTex(scene, 'dart-trap')).setDepth(1).setFlipX(dir < 0);
    this.dartKey = themeTex(scene, 'dart');   // ice shards from frost vents in the cave
    this.glow = scene.add.image(x + dir * 10, y + 2, 'trap-glow').setDepth(2).setVisible(false);
  }

  update(time) {
    const t = (time + this.phaseMs) % this.period;
    this.glow.setVisible(t > this.period - 600 && Math.floor(t / 90) % 2 === 1);
    if (this.lastT >= 0 && t < this.lastT) this.fire(time);
    this.lastT = t;
  }

  fire(time) {
    const d = this.darts.get(this.x + this.dir * 28, this.y + 4, this.dartKey);
    if (!d) return;
    d.setTexture(this.dartKey).setActive(true).setVisible(true).setFlipX(this.dir < 0);
    d.body.enable = true;
    d.body.setAllowGravity(false);
    d.body.setSize(16, 4);
    d.body.reset(this.x + this.dir * 28, this.y + 4);
    d.setVelocityX(this.dir * 320);
    d.expireAt = time + 4000;
    const v = this.scene.cameras.main.worldView;
    if (this.x > v.x - 64 && this.x < v.right + 64 && this.y > v.y - 64 && this.y < v.bottom + 64) SFX.dart();
  }
}

// ---------------------------------------------------------------- Crusher
// A spiked stone block hanging from the ceiling on a chain. Cycle: wait up ->
// shake (0.45 s telegraph) -> slam down -> sit (0.65 s) -> slowly winch back up.
// Hurts while slamming or sitting on the floor; harmless while rising/up.
class Crusher {
  constructor(scene, x0, topY, width, floorY, phaseMs) {
    this.scene = scene;
    this.x0 = x0; this.topY = topY; this.w = width * TILE_SIZE; this.floorY = floorY;
    this.block = scene.add.tileSprite(x0, topY, this.w, TILE_SIZE, themeTex(scene, 'crusher')).setOrigin(0, 0).setDepth(2);
    this.chain = scene.add.tileSprite(x0 + this.w / 2 - 3, topY, 6, 8, themeTex(scene, 'chain')).setOrigin(0, 0).setDepth(1).setVisible(false);
    this.mode = 'up';
    this.modeUntil = 1200 + phaseMs;
    this.y = topY;
  }

  get x() { return this.x0 + this.w / 2; }

  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }

  update(time, delta) {
    const dt = delta / 1000;
    if (this.mode === 'up') {
      if (time >= this.modeUntil) this.setMode('shake', 450, time);
    } else if (this.mode === 'shake') {
      this.block.x = this.x0 + (Math.floor(time / 35) % 2 ? 1.5 : -1.5);
      if (time >= this.modeUntil) { this.block.x = this.x0; this.mode = 'fall'; }
    } else if (this.mode === 'fall') {
      this.y = Math.min(this.floorY - TILE_SIZE, this.y + 720 * dt);
      if (this.y >= this.floorY - TILE_SIZE) {
        this.setMode('down', 650, time);
        const v = this.scene.cameras.main.worldView;
        if (this.x > v.x && this.x < v.right && this.y > v.y && this.y < v.bottom) {
          SFX.crush();
          this.scene.cameras.main.shake(90, 0.004);
        }
      }
    } else if (this.mode === 'down') {
      if (time >= this.modeUntil) this.mode = 'rise';
    } else if (this.mode === 'rise') {
      this.y = Math.max(this.topY, this.y - 75 * dt);
      if (this.y <= this.topY) this.setMode('up', 1500, time);
    }
    this.block.y = this.y;
    const len = this.y - this.topY;
    this.chain.setVisible(len > 1);
    if (len > 1) this.chain.setSize(6, len);
  }

  /** Does it hurt a body right now? */
  hurts(body) {
    if (this.mode !== 'fall' && this.mode !== 'down') return false;
    return body.right > this.x0 + 3 && body.left < this.x0 + this.w - 3
      && body.bottom > this.y + 6 && body.top < this.y + TILE_SIZE;
  }
}

// ---------------------------------------------------------------- Boss: Mummy Pharaoh
// Stage 3 boss, 6 stomps, in a tall chamber with five tiers of ledges. Loops:
//   walk (stompable) -> cast (unstompable, arms raised, eyes glow) -> recover (stompable)
// Casts rotate:
//   curse orb: a slow green orb aimed at the frog (a fan of 3 when enraged)
//   summon:    dust trickles from the ceiling above the frog for the whole cast,
//              then two scarabs drop there (max 4 alive)
//   teleport:  vanishes; a green sparkle marks the tier it will appear on
// At 2 HP it enrages: faster walk, shorter casts, 3-orb fans.
class Pharaoh extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'pharaoh-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(28, 58).setOffset(14, 14);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.maxHealth = 6;
    this.health = 6;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.spots = [];
    this.topY = 0;
    this.target = null;
    this.summons = [];
    this.sparkle = scene.add.image(0, 0, 'sparkle').setDepth(6).setVisible(false);
    this.dust = [0, 1].map(() => scene.add.image(0, 0, 'dustfall').setOrigin(0.5, 0).setDepth(6).setVisible(false));
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 5; i++) {
      const o = this.projectiles.create(-200, -200, 'curse-orb');
      o.body.setCircle(6, 3, 3);
      o.expireAt = 0;
      this.retireProjectile(o);
    }
  }

  /** spots: [{col,row}] cells it can stand/teleport on; topRow: first air row of the chamber. */
  setSpots(spots, topRow) {
    this.spots = spots.map((s) => ({ x: s.col * TILE_SIZE + 16, y: (s.row + 1) * TILE_SIZE - 36 }));
    this.topY = topRow * TILE_SIZE;
  }

  get walkSpeed() { return [0, 150, 135, 115, 100, 85, 75][this.health]; }
  get pauseMs() { return [0, 900, 1000, 1400, 1700, 2000, 2200][this.health]; }
  get castMs() { return this.enraged ? 520 : 760; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return (this.mode === 'walk' || this.mode === 'recover') && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { this.dir = px < this.x ? -1 : 1; }

  retireProjectile(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.setVelocity(0, 0);
  }

  update(time, player) {
    if (this.dead) return;
    const grounded = this.body.enable && this.body.blocked.down;
    const shots = this.projectiles.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const o = shots[i];
      if (!o.active) continue;
      o.rotation += 0.15;
      if (time > o.expireAt) this.retireProjectile(o);
    }

    switch (this.mode) {
      case 'sleep':
        this.setVelocityX(0);
        if (player.x > this.triggerX) {
          SFX.cast();
          this.scene.cameras.main.shake(300, 0.007);
          this.setMode('walk', 1500, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'walk': {
        // turn at walls, arena bounds and ledge edges
        const aheadX = this.x + this.dir * 22, footY = this.body.bottom + 6;
        const floorAhead = this.scene.hasGround(aheadX, footY);
        if ((grounded && !floorAhead) || (this.dir < 0 && (this.x <= this.minX || this.body.blocked.left))
          || (this.dir > 0 && (this.x >= this.maxX || this.body.blocked.right))) this.dir = -this.dir;
        this.setVelocityX(grounded ? this.walkSpeed * this.dir : 0);
        this.setTexture(Math.floor(time / 180) % 2 === 0 ? 'pharaoh-1' : 'pharaoh-2');
        if (time >= this.modeUntil && grounded) this.startAttack(time, player);
        break;
      }
      case 'castOrb':
        this.setVelocityX(0);
        this.face(player.x);
        if (time >= this.modeUntil) { this.fireOrbs(time, player); this.setMode('recover', 900, time); }
        break;
      case 'castSummon':
        this.setVelocityX(0);
        for (let i = 0; i < this.dust.length; i++) {
          const d = this.dust[i];
          d.y = this.topY + ((time / 4) % 12);
          d.setAlpha(0.6 + Math.sin(time / 80 + i) * 0.4);
        }
        if (time >= this.modeUntil) {
          this.dust.forEach((d) => { d.setVisible(false); this.scene.spawnSummon(d.x, this.topY + 24, this.minX, this.maxX); });
          this.setMode('recover', 900, time);
        }
        break;
      case 'vanish':
        this.sparkle.setAlpha(0.5 + Math.sin(time / 60) * 0.5);
        if (time >= this.modeUntil) {
          this.sparkle.setVisible(false);
          this.setVisible(true).setAlpha(1);
          this.body.enable = true;
          this.body.reset(this.target.x, this.target.y);
          this.setVelocity(0, 0);
          SFX.teleport();
          this.face(player.x);
          this.setMode('recover', 1000, time);
        }
        break;
      case 'recover':
        this.setVelocityX(0);
        this.setTexture('pharaoh-1');
        if (time >= this.modeUntil) { this.face(player.x); this.setMode('walk', this.pauseMs, time); }
        break;
      default:
        break;
    }

    this.setFlipX(this.dir < 0);
    if (this.mode === 'castOrb' || this.mode === 'castSummon') this.setTexture('pharaoh-cast');
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (this.mode === 'castOrb' || this.mode === 'castSummon') {
      if (Math.floor(time / 90) % 2) this.setTint(0x9affa8); else this.clearTint();
    } else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    if (this.visible && this.mode !== 'vanish') this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  startAttack(time, player) {
    const kind = ['orb', 'summon', 'teleport'][this.attackIndex % 3];
    this.attackIndex += 1;
    this.face(player.x);
    this.setVelocityX(0);
    if (kind === 'orb') {
      SFX.cast();
      this.setMode('castOrb', this.castMs, time);
    } else if (kind === 'summon') {
      this.summons = this.summons.filter((s) => s.active && !s.dead);
      if (this.summons.length >= 4) { this.setMode('castOrb', this.castMs, time); SFX.cast(); return; }
      SFX.cast();
      const xs = [player.x - 56, player.x + 56].map((x) => Phaser.Math.Clamp(x, this.minX, this.maxX));
      this.dust.forEach((d, i) => d.setPosition(xs[i], this.topY).setVisible(true));
      this.setMode('castSummon', this.castMs + 300, time);
    } else {
      // reappear on one of the three spots nearest the frog (never where it is now)
      const options = this.spots
        .filter((s) => Math.abs(s.x - this.x) + Math.abs(s.y - this.y) > 48)
        .sort((a, b) => (Math.abs(a.x - player.x) + Math.abs(a.y - player.y) * 1.5) - (Math.abs(b.x - player.x) + Math.abs(b.y - player.y) * 1.5))
        .slice(0, 3);
      this.target = options[Math.floor(Math.random() * options.length)] || this.spots[0];
      SFX.teleport();
      this.body.enable = false;
      this.setVisible(false);
      this.sparkle.setPosition(this.target.x, this.target.y).setVisible(true);
      this.setMode('vanish', this.enraged ? 600 : 850, time);
    }
  }

  fireOrbs(time, player) {
    const n = this.enraged ? 3 : 1;
    const base = Math.atan2(player.y - (this.y - 10), player.x - this.x);
    const speed = this.enraged ? 200 : 165;
    for (let i = 0; i < n; i++) {
      const o = this.projectiles.getFirst(false);
      if (!o) break;
      const a = base + (i - (n - 1) / 2) * 0.32;
      o.setActive(true).setVisible(true);
      o.body.enable = true;
      o.body.reset(this.x + this.dir * 18, this.y - 10);
      o.setVelocity(Math.cos(a) * speed, Math.sin(a) * speed);
      o.expireAt = time + 4500;
    }
    SFX.shoot();
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    this.setVelocityY(-320);
    this.face(this.scene.player.x);
    this.dir = -this.dir;
    this.setMode('walk', 800, time);
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.sparkle.destroy();
    this.dust.forEach((d) => d.destroy());
    this.projectiles.getChildren().forEach((o) => this.retireProjectile(o));
    this.clearTint();
    this.setAlpha(1).setVisible(true);
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 24, alpha: 0, angle: 8,
      duration: 900, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ============================================================================
// Stage 4 (river) entities
// ============================================================================

// ---------------------------------------------------------------- Moving platform (log / raft / drifting log)
// One-way platform driven by velocity, so Arcade carries a frog riding it.
//   mode 'log':   floats back and forth between minX and maxX (left edge, px)
//   mode 'raft':  bobs up and down around baseY by amp px
//   mode 'drift': drifts one way at speed; fades out over the last tile and a
//                 half, then reappears at the upstream end (rapids)
class MovingPlatform extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y, key, opts) {
    super(scene, x, y, key);
    this.scene = scene;
    scene.add.existing(this);
    this.setOrigin(0, 0).setDepth(2);
    Object.assign(this, opts);
    this.baseY = y;
    this.dir = opts.speed < 0 ? -1 : 1;
  }

  /** Call after it has been added to a physics group. */
  initBody() {
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(this.width, 12).setOffset(0, 1);
    this.body.friction.x = 1;
    this.body.checkCollision.down = false;
    this.body.checkCollision.left = false;
    this.body.checkCollision.right = false;
  }

  update(time) {
    if (this.mode === 'log') {
      if (this.x <= this.minX) this.dir = 1;
      if (this.x >= this.maxX) this.dir = -1;
      this.setVelocityX(Math.abs(this.speed) * this.dir);
    } else if (this.mode === 'raft') {
      const w = (Math.PI * 2) / this.periodMs;
      // velocity = derivative of the bob, so riders move with it smoothly
      this.setVelocityY(Math.cos(time * w + this.phase) * this.amp * w * 1000);
      if (Math.abs(this.y - (this.baseY + Math.sin(time * w + this.phase) * this.amp)) > 6) {
        this.body.reset(this.x, this.baseY + Math.sin(time * w + this.phase) * this.amp);
      }
    } else if (this.mode === 'lift') {
      // Stage 8 chain lift: waits at the bottom, eases up, waits at the top, eases down.
      // Velocity is the derivative of the position, so riders move with it smoothly.
      const P = this.periodMs, dwell = this.dwellMs, move = P / 2 - dwell;
      const t = (time + this.phaseMs) % P;
      let u = 0, du = 0;   // u: 0 = bottom stop, 1 = top stop; du per ms
      if (t < dwell) { u = 0; } else if (t < dwell + move) {
        const k = (t - dwell) / move; u = k * k * (3 - 2 * k); du = (6 * k * (1 - k)) / move;
      } else if (t < 2 * dwell + move) { u = 1; } else {
        const k = (t - 2 * dwell - move) / move; u = 1 - k * k * (3 - 2 * k); du = (-6 * k * (1 - k)) / move;
      }
      const y = this.bottomY - u * this.travel;
      this.setVelocityY(-du * this.travel * 1000);
      if (Math.abs(this.y - y) > 3) this.body.reset(this.x, y);
    } else if (this.mode === 'drift') {
      this.setVelocityX(this.speed);
      const end = this.speed > 0 ? this.maxX : this.minX;
      const left = this.speed > 0 ? end - this.x : this.x - end;
      this.setAlpha(Phaser.Math.Clamp(left / (TILE_SIZE * 1.5), 0, 1));
      if (left <= 0) {
        this.body.reset(this.speed > 0 ? this.minX : this.maxX, this.baseY);
        this.setVelocityX(this.speed);
      }
    }
  }
}

// ---------------------------------------------------------------- Lily pad
// Floats on the surface; ~0.7 s after the frog lands it sinks (frog goes in
// the water if still on it), then resurfaces 2.5 s later.
class LilyPad extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, 'lily');
    this.scene = scene;
    scene.add.existing(this);
    this.setDepth(4);
    this.homeY = y;
    this.mode = 'idle';
    this.modeUntil = 0;
  }

  initBody() {
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.moves = false;
    this.body.setSize(32, 8).setOffset(2, 1);
  }

  isSolid() { return this.mode === 'idle' || this.mode === 'wobble'; }

  trigger(time) {
    if (this.mode !== 'idle') return;
    this.mode = 'wobble';
    this.modeUntil = time + 700;
  }

  update(time) {
    if (this.mode === 'wobble') {
      this.angle = Math.sin(time / 40) * 4;
      if (time >= this.modeUntil) {
        this.mode = 'sunk';
        this.modeUntil = time + 2500;
        this.angle = 0;
        SFX.plop();
        this.scene.tweens.add({ targets: this, y: this.homeY + 14, alpha: 0.25, duration: 250 });
      }
    } else if (this.mode === 'sunk' && time >= this.modeUntil) {
      this.mode = 'rising';
      this.scene.tweens.add({
        targets: this, y: this.homeY, alpha: 1, duration: 400,
        onComplete: () => { this.mode = 'idle'; this.body.reset(this.x, this.homeY); },
      });
    }
  }
}

// ---------------------------------------------------------------- Leaping fish
// Waits under the water; a ripple shows for 0.6 s, then it leaps straight up
// `rows` tiles and falls back in. Stompable on the way down; hurts otherwise.
class Fish extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, waterY, rows, periodMs, phaseMs, skin) {
    super(scene, x, waterY + 20, `${skin || 'fish'}-1`);
    this.scene = scene;
    this.tex1 = `${skin || 'fish'}-1`; this.tex2 = `${skin || 'fish'}-2`;  // 'shark' at sea
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(2);
    this.waterY = waterY;
    this.rows = rows; this.periodMs = periodMs; this.phaseMs = phaseMs;
    this.ripple = scene.add.image(x, waterY + 1, 'ripple').setDepth(4).setVisible(false);
    this.mode = 'wait';
    this.dead = false;
    this.lastT = -1;
  }

  /** Call after it has been added to a physics group. */
  initBody() {
    this.body.setSize(16, 22).setOffset(6, 4);
    this.body.enable = false;
    this.setVisible(false);
  }

  update(time) {
    if (this.dead) return;
    const t = (time + this.phaseMs) % this.periodMs;
    if (this.mode === 'wait') {
      this.ripple.setVisible(t > this.periodMs - 600).setScale(1 + (Math.floor(time / 120) % 2) * 0.2, 1);
      if (this.lastT >= 0 && t < this.lastT) {
        this.ripple.setVisible(false);
        this.mode = 'jump';
        this.setVisible(true).setFlipY(false);
        this.body.enable = true;
        this.body.reset(this.x, this.waterY + 10);
        this.body.setGravityY(PHYSICS.gravityDown);
        this.setVelocityY(-Math.sqrt(2 * PHYSICS.gravityDown * this.rows * TILE_SIZE));
      }
    } else if (this.mode === 'jump') {
      this.setTexture(Math.floor(time / 100) % 2 ? this.tex1 : this.tex2);
      this.setFlipY(this.body.velocity.y > 0);
      if (this.body.velocity.y > 0 && this.y > this.waterY + 16) {
        this.mode = 'wait';
        this.body.enable = false;
        this.setVisible(false);
        this.setVelocity(0, 0);
      }
    }
    this.lastT = t;
  }

  stomp() {
    if (this.dead) return;
    this.dead = true;
    SFX.stomp();
    this.body.enable = false;
    this.ripple.destroy();
    this.scene.tweens.add({ targets: this, scaleY: 0.2, alpha: 0, angle: 90, duration: 250, onComplete: () => this.destroy() });
  }
}

// ---------------------------------------------------------------- Boss: Croc King
// Stage 4 boss, 5 stomps. Swims the pool (only snout, eyes and crown show; it
// can't be hit or hurt you then) and rotates three moves:
//   leap: a trail of bubbles follows the frog's x along the water, stops and
//         flickers, then the croc bursts straight up there, jaws first (reaches
//         the low docks, not the high perches)
//   spit: surfaces with its mouth glowing, then lobs water balls at the frog
//         (2, or 3 when enraged)
//   bask: swims to the central island and lies on it — the only time it can
//         be stomped (touching its side hurts). Every other move is a bask.
// At 2 HP it enrages: faster swimming, shorter warnings, shorter basking.
class CrocKing extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'croc-eyes');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(5);
    this.body.setAllowGravity(false);
    this.body.enable = false;
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.maxHealth = 5;
    this.health = 5;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.dir = -1;
    this.waterRuns = [];
    this.waterY = y;
    this.island = null;
    this.targetX = x;
    this.shotsLeft = 0;
    this.bubbles = scene.add.image(x, y, 'bubbles').setDepth(4).setVisible(false);
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 6; i++) {
      const o = this.projectiles.create(-200, -200, 'water-ball');
      o.body.setCircle(6, 2, 2);
      o.expireAt = 0;
      this.retireProjectile(o);
    }
  }

  /** waterRuns: [[x0, x1]] px of open water; island: { x0, x1, topY } px. */
  setPool(waterRuns, island, waterY) {
    this.waterRuns = waterRuns;
    this.island = island;
    this.waterY = waterY;
    this.y = waterY + 4;
  }

  get swimSpeed() { return [0, 170, 150, 130, 115, 100][this.health]; }
  get pauseMs() { return [0, 1100, 1300, 1500, 1700, 1900][this.health]; }
  get warnMs() { return this.enraged ? 900 : 1200; }
  get baskMs() { return this.enraged ? 2600 : 3500; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return this.mode === 'bask' && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }

  isWater(x) { return this.waterRuns.some(([a, b]) => x >= a + 8 && x <= b - 8); }
  /** nearest open-water x to px (inside the pool bounds) */
  waterX(px) {
    let best = null, bestD = Infinity;
    const x = Phaser.Math.Clamp(px, this.minX, this.maxX);
    for (let i = 0; i < this.waterRuns.length; i++) {
      const [a, b] = this.waterRuns[i];
      const cx = Phaser.Math.Clamp(x, a + 24, b - 24);
      if (b - a < 48 || cx < this.minX - 32 || cx > this.maxX + 32) continue;
      const d = Math.abs(cx - x);
      if (d < bestD) { bestD = d; best = cx; }
    }
    return best === null ? this.x : best;
  }

  retireProjectile(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.setVelocity(0, 0);
  }

  swimToward(x, speed, dt) {
    const step = speed * dt;
    const d = x - this.x;
    if (Math.abs(d) > 2) this.dir = d < 0 ? -1 : 1;
    this.x += Phaser.Math.Clamp(d, -step, step);
    this.y = this.waterY + 4 + Math.sin(this.scene.time.now / 300) * 2;
    this.setVisible(this.isWater(this.x));
  }

  submerge() {
    this.body.enable = false;
    this.setTexture('croc-eyes').setAngle(0);
    this.setVelocity(0, 0);
    this.y = this.waterY + 4;
  }

  update(time, player) {
    if (this.dead) return;
    const dt = this.scene.game.loop.delta / 1000;
    const shots = this.projectiles.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const o = shots[i];
      if (o.active && (time > o.expireAt || o.y > this.waterY + 12)) this.retireProjectile(o);
    }

    switch (this.mode) {
      case 'sleep':
        this.y = this.waterY + 4 + Math.sin(time / 400) * 2;
        if (player.x > this.triggerX) {
          SFX.roar();
          this.scene.cameras.main.shake(300, 0.006);
          this.setMode('swim', 1500, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'swim':
        this.swimToward(this.waterX(player.x), this.swimSpeed, dt);
        if (time >= this.modeUntil) this.startAttack(time, player);
        break;
      case 'stalk': {
        // bubbles follow the frog, then stop and flicker for the last 0.3 s
        if (this.modeUntil - time > 300) this.targetX = this.waterX(player.x);
        this.bubbles.setPosition(this.targetX, this.waterY - 4)
          .setVisible(this.modeUntil - time > 300 || Math.floor(time / 60) % 2 === 0);
        if (time >= this.modeUntil) {
          this.bubbles.setVisible(false);
          this.x = this.targetX;
          this.setTexture('croc-leap').setVisible(true).setAngle(0);
          this.body.enable = true;
          this.body.setSize(30, 84).setOffset(15, 8);
          this.body.reset(this.targetX, this.waterY + 40);
          this.body.setAllowGravity(true);
          this.body.setGravityY(PHYSICS.gravityDown);
          this.setVelocity(0, -760);
          SFX.splash();
          this.scene.spawnSplash(this.targetX);
          this.mode = 'leap';
        }
        break;
      }
      case 'leap':
        // back in once it falls past the surface (it can also land on the riverbed)
        if ((this.body.velocity.y > 0 && this.y > this.waterY) || (this.body.blocked.down && time - this.modeUntil > 300)) {
          this.body.setAllowGravity(false);
          SFX.splash();
          this.scene.spawnSplash(this.x);
          this.submerge();
          this.setMode('swim', this.pauseMs, time);
        }
        break;
      case 'spitWind':
        if (Math.floor(time / 90) % 2) this.setTint(0xff9a7a); else this.clearTint();
        if (time >= this.modeUntil) {
          this.clearTint();
          this.shotsLeft = this.enraged ? 3 : 2;
          this.fireBalls(time, player);
          this.setMode('spitDone', 500, time);
        }
        break;
      case 'spitDone':
        if (time >= this.modeUntil) { this.submerge(); this.setMode('swim', this.pauseMs, time); }
        break;
      case 'toIsland': {
        const edge = Math.abs(this.x - this.island.x0) < Math.abs(this.x - this.island.x1) ? this.island.x0 - 30 : this.island.x1 + 30;
        this.swimToward(edge, this.swimSpeed * 1.3, dt);
        if (Math.abs(this.x - edge) < 4 || time >= this.modeUntil) {
          // climb out and lie on the island
          this.setVisible(true).setTexture('croc-bask-1');
          this.dir = this.x < this.island.x0 ? 1 : -1;
          const cx = (this.island.x0 + this.island.x1) / 2;
          this.body.enable = true;
          this.body.setAllowGravity(false);
          this.body.setSize(100, 26).setOffset(14, 12);
          this.body.reset(cx, this.island.topY - 18);
          this.setVelocity(0, 0);
          SFX.splash();
          this.setMode('bask', this.baskMs, time);
        }
        break;
      }
      case 'bask':
        this.setTexture(Math.floor(time / 500) % 2 ? 'croc-bask-1' : 'croc-bask-2');
        if (time >= this.modeUntil) this.leaveIsland(time);
        break;
      default:
        break;
    }

    this.setFlipX(this.dir < 0);
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (this.mode !== 'spitWind') {
      if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a); else this.clearTint();
    }
    if (this.visible) this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  leaveIsland(time) {
    // slide off the near side back into the water
    const toLeft = this.x - this.island.x0 < this.island.x1 - this.x;
    this.x = toLeft ? this.island.x0 - 30 : this.island.x1 + 30;
    SFX.splash();
    this.scene.spawnSplash(this.x);
    this.submerge();
    this.setMode('swim', this.pauseMs, time);
  }

  startAttack(time, player) {
    const kind = ['leap', 'bask', 'spit', 'bask'][this.attackIndex % 4];
    this.attackIndex += 1;
    if (kind === 'leap') {
      this.setVisible(false);
      this.targetX = this.waterX(player.x);
      this.setMode('stalk', this.warnMs + 300, time);
    } else if (kind === 'spit') {
      // pop up where it is, facing the frog
      this.dir = player.x < this.x ? -1 : 1;
      this.x = this.waterX(this.x);
      this.setTexture('croc-surface').setVisible(true);
      this.body.enable = true;
      this.body.setAllowGravity(false);
      this.body.setSize(60, 20).setOffset(20, 8);
      this.body.reset(this.x, this.waterY - 10);
      this.setVelocity(0, 0);
      SFX.cast();
      this.setMode('spitWind', this.warnMs - 200, time);
    } else {
      this.setMode('toIsland', 3000, time);
    }
  }

  fireBalls(time, player) {
    const n = this.shotsLeft;
    const g = 900;
    for (let i = 0; i < n; i++) {
      const o = this.projectiles.getFirst(false);
      if (!o) break;
      const t = 0.75 + i * 0.12;                   // different flight times = a spread
      const sx = this.x + this.dir * 40, sy = this.waterY - 20;
      const tx = player.x + (i - (n - 1) / 2) * 24;
      o.setActive(true).setVisible(true);
      o.body.enable = true;
      o.body.setAllowGravity(true);
      o.body.setGravityY(g);
      o.body.reset(sx, sy);
      o.setVelocity((tx - sx) / t, (player.y - sy) / t - 0.5 * g * t);
      o.expireAt = time + 3000;
    }
    SFX.shoot();
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    this.leaveIsland(time);
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.bubbles.destroy();
    this.projectiles.getChildren().forEach((o) => this.retireProjectile(o));
    this.clearTint();
    this.setAlpha(1).setVisible(true);
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.2, y: this.y + 10, alpha: 0, duration: 900, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ============================================================================
// Stage 5 (pirate ships) entities
// ============================================================================

// ---------------------------------------------------------------- Deckhand pirate
// Patrols its stretch of deck; when the frog is on the same deck within ~5
// tiles it turns and lunges at it with its cutlass (faster than a mummy).
class Pirate extends Crawler {
  // skin 'goat' = Stage 7 mountain goat (same patrol + charge, own body size)
  constructor(scene, x, y, minX, maxX, skin) {
    super(scene, x, y, minX, maxX, skin || 'pirate');
    if (this.skin === 'goat') this.setSize(26, 22).setOffset(5, 10);
    else this.setSize(18, 30).setOffset(7, 10);
    this.speed = 40;
    this.tex1 = `${this.skin}-1`; this.tex2 = `${this.skin}-2`; this.texLunge = `${this.skin}-lunge`;
  }

  update(time) {
    if (this.dead) return;
    const p = this.scene.player;
    const dx = p.x - this.x;
    const near = p.alive && Math.abs(dx) < TILE_SIZE * 5 && Math.abs(p.y - this.y) < TILE_SIZE;
    if (near) this.dir = dx < 0 ? -1 : 1;
    if (this.x <= this.minX) this.dir = 1;
    if (this.x >= this.maxX) this.dir = -1;
    if (this.body.blocked.right) this.dir = -1;
    if (this.body.blocked.left) this.dir = 1;
    this.setVelocityX((near ? 90 : this.speed) * this.dir);
    this.setFlipX(this.dir < 0);
    if (near) this.setTexture(Math.floor(time / 200) % 2 ? this.texLunge : this.tex2);
    else this.setTexture(Math.floor(time / 260) % 2 === 0 ? this.tex1 : this.tex2);
  }
}

// ---------------------------------------------------------------- Cannon
// Sits on a deck and fires a cannonball straight ahead every periodMs; its
// fuse sparks for the last 0.7 s before each shot (telegraph). Balls fly level
// at knee-to-head height (jump them) and burst on the first wall they hit.
// Balls come from the scene's dart pool, so they share its wall/expiry handling.
class Cannon {
  constructor(scene, x, groundY, dir, periodMs, phaseMs, balls) {
    this.scene = scene;
    this.x = x; this.dir = dir;
    this.y = groundY - 17;   // muzzle height
    this.period = periodMs;
    this.phaseMs = phaseMs;
    this.balls = balls;
    this.lastT = -1;
    // Stage 7: a snow cannon firing packed snowballs
    this.img = scene.add.image(x, groundY, themeTex(scene, 'cannon')).setOrigin(0.5, 1).setDepth(1).setFlipX(dir < 0);
    this.spark = scene.add.image(x - dir * 18, groundY - 27, themeTex(scene, 'fuse-spark')).setDepth(2).setVisible(false);
    this.ballKey = themeTex(scene, 'cannonball');
  }

  update(time) {
    const t = (time + this.phaseMs) % this.period;
    const warn = t > this.period - SHIP.cannonWarnMs;
    this.spark.setVisible(warn).setScale(warn && Math.floor(t / 70) % 2 ? 1.3 : 0.9);
    if (this.lastT >= 0 && t < this.lastT) this.fire(time);
    this.lastT = t;
  }

  fire(time) {
    const x = this.x + this.dir * 26, y = this.y;
    const b = this.balls.get(x, y, this.ballKey);
    if (!b) return;
    b.setTexture(this.ballKey).setActive(true).setVisible(true).setFlipX(false);
    b.body.enable = true;
    b.body.setAllowGravity(false);
    b.body.setCircle(7, 1, 1);
    b.body.reset(x, y);
    b.setVelocity(this.dir * SHIP.cannonballSpeed, 0);
    b.expireAt = time + (this.range || 3500);   // ~25 tiles, so shots don't cross half the level
    this.scene.tweens.add({ targets: this.img, x: this.x - this.dir * 5, duration: 70, yoyo: true });
    const v = this.scene.cameras.main.worldView;
    if (this.x > v.x - 64 && this.x < v.right + 64 && this.y > v.y - 64 && this.y < v.bottom + 64) {
      SFX.boom();
      const puff = this.scene.add.image(x + this.dir * 6, y, 'smoke').setDepth(4);
      this.scene.tweens.add({ targets: puff, scale: 1.8, alpha: 0, y: y - 16, duration: 500, onComplete: () => puff.destroy() });
    }
  }
}

// ---------------------------------------------------------------- Rolling barrel
// Rolls along decks and gangplanks, drops off edges, splashes into the sea and
// smashes against walls. Stompable (it bursts). Pooled by MainScene.spawnBarrel.
class Barrel extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, themeTex(scene, 'barrel-roll'));   // Stage 7: an avalanche snowball
    this.scene = scene;
    this.bitsKey = themeTex(scene, 'splinters');
    scene.add.existing(this);
    this.setDepth(3);
    this.dead = true;
    this.stompScore = 100;   // endless supply, so worth less than a real enemy
    this.dir = 1; this.speed = SHIP.barrelSpeed;
    this.expireAt = 0;
  }

  /** (Re)launch from the pool. Call once it is in the barrels group. */
  launch(x, y, dir, speed, time) {
    this.dead = false;
    this.dir = dir; this.speed = speed;
    this.setActive(true).setVisible(true).setAlpha(1).setScale(1).setAngle(0);
    this.body.enable = true;
    this.body.setCircle(12, 1, 1);
    this.body.setAllowGravity(true);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.body.reset(x, y);
    this.setVelocity(dir * speed, 0);
    this.expireAt = time + 25000;
  }

  retire() {
    this.dead = true;
    this.setActive(false).setVisible(false);
    this.body.enable = false;
    this.setVelocity(0, 0);
  }

  update(time, delta, seaY) {
    if (this.dead) return;
    const b = this.body;
    if ((this.dir > 0 && b.blocked.right) || (this.dir < 0 && b.blocked.left)) { this.smash(); return; }
    this.setVelocityX(this.dir * this.speed);
    this.angle += this.dir * this.speed * delta * 0.0044; // rolls without slipping (r = 13 px)
    if (seaY !== null && this.y > seaY) {
      const v = this.scene.cameras.main.worldView;
      if (this.x > v.x && this.x < v.right) { SFX.plop(); this.scene.spawnSplash(this.x); }
      this.retire();
    } else if (time > this.expireAt || this.y > this.scene.worldH + 64 || this.x < -40 || this.x > this.scene.worldW + 40) this.retire();   // fell into a crevasse / rolled off the world
  }

  smash() {
    if (this.dead) return;
    this.dead = true;
    this.body.enable = false;
    const v = this.scene.cameras.main.worldView;
    if (this.x > v.x - 32 && this.x < v.right + 32) {
      SFX.crumble();
      const bits = this.scene.add.image(this.x, this.y, this.bitsKey).setDepth(4);
      this.scene.tweens.add({ targets: bits, y: this.y - 14, alpha: 0, duration: 380, onComplete: () => bits.destroy() });
    }
    this.retire();
  }

  stomp() { SFX.stomp(); this.smash(); }
}

// ---------------------------------------------------------------- Barrel chute
// A stack of barrels on a deck that rolls one out every periodMs (only while
// it is near the camera, so the pool stays small).
class BarrelChute {
  constructor(scene, x, groundY, dir, periodMs, phaseMs, speed) {
    this.scene = scene;
    this.x = x; this.groundY = groundY; this.dir = dir;
    this.period = periodMs; this.phaseMs = phaseMs; this.speed = speed || SHIP.barrelSpeed;
    this.lastT = -1;
    scene.add.image(x, groundY, themeTex(scene, 'barrel-chute')).setOrigin(0.5, 1).setDepth(-1).setFlipX(dir < 0);
  }

  update(time) {
    const t = (time + this.phaseMs) % this.period;
    if (this.lastT >= 0 && t < this.lastT) {
      const v = this.scene.cameras.main.worldView;
      if (this.x > v.x - 700 && this.x < v.right + 700) this.scene.spawnBarrel(this.x + this.dir * 22, this.groundY - 14, this.dir, this.speed, time);
    }
    this.lastT = t;
  }
}

// ---------------------------------------------------------------- Sail trampoline
// Taut canvas between two posts (2 tiles wide). Landing on it launches the
// frog ~5 rows up (~9 if jump is held). Walking into it from the side does nothing.
class Bouncer extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, groundY) {
    super(scene, x, groundY - 24, 'bouncer');
    this.scene = scene;
    scene.add.existing(this);
    this.setOrigin(0, 0).setDepth(1);
    this.restoreAt = 0;
  }

  initBody() {
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.moves = false;
    this.body.setSize(52, 10).setOffset(6, 4);
    this.body.checkCollision.down = false;
    this.body.checkCollision.left = false;
    this.body.checkCollision.right = false;
  }

  boing(time) {
    this.setTexture('bouncer-squash');
    this.restoreAt = time + 150;
    SFX.boing();
  }

  update(time) {
    if (this.restoreAt && time > this.restoreAt) { this.setTexture('bouncer'); this.restoreAt = 0; }
  }
}

// ---------------------------------------------------------------- Boss: Captain Barnacle
// Stage 5 boss, 6 stomps. Stomps only land while he is dazed, and he only gets
// dazed by charging into a wall. Rotates:
//   charge:  raises his cutlass (flashes red), then charges along the deck at
//            the frog; jump over him or onto a beam so he hits the wall
//   shoot:   aims his blunderbuss, then lobs 3 cannonballs (5 when enraged)
//   barrels: whistles, and barrels roll out at the frog (2, or 3 when enraged)
// At 2 HP he enrages: faster, shorter warnings, shorter daze.
class CaptainBarnacle extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'captain-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(40, 62).setOffset(16, 18);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.maxHealth = 6;
    this.health = 6;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.groundY = null;
    this.shotsLeft = 0;
    this.nextShotAt = 0;
    this.dizzy = scene.add.image(x, y, 'dizzy').setDepth(6).setVisible(false);
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 6; i++) {
      const o = this.projectiles.create(-200, -200, 'boss-shot');
      o.body.setCircle(7, 2, 2);
      o.expireAt = 0;
      this.retireProjectile(o);
    }
  }

  get walkSpeed() { return [0, 150, 130, 110, 95, 85, 75][this.health]; }
  get pauseMs() { return [0, 800, 1000, 1300, 1500, 1700, 1900][this.health]; }
  get windupMs() { return this.enraged ? 480 : 700; }
  get stunMs() { return this.enraged ? 1700 : 2300; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return this.mode === 'stunned' && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { if (Math.abs(px - this.x) > 4) this.dir = px < this.x ? -1 : 1; }

  retireProjectile(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.setVelocity(0, 0);
  }

  update(time, player) {
    if (this.dead) return;
    const grounded = this.body.enable && this.body.blocked.down;
    if (grounded) this.groundY = this.body.bottom;
    const shots = this.projectiles.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const o = shots[i];
      if (o.active && (time > o.expireAt || (this.groundY && o.y > this.groundY - 6))) this.retireProjectile(o);
    }

    switch (this.mode) {
      case 'sleep':
        this.setVelocityX(0);
        this.setTexture(Math.floor(time / 500) % 2 === 0 ? 'captain-1' : 'captain-2');
        if (player.x > this.triggerX) {
          SFX.roar();
          this.scene.cameras.main.shake(300, 0.008);
          this.setMode('walk', 1500, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'walk': {
        this.face(player.x);
        const close = Math.abs(player.x - this.x) < 12;
        let vx = close ? 0 : this.walkSpeed * this.dir;
        if ((vx < 0 && this.x <= this.minX) || (vx > 0 && this.x >= this.maxX)) vx = 0;
        this.setVelocityX(vx);
        this.setTexture(vx !== 0 && Math.floor(time / 150) % 2 === 0 ? 'captain-2' : 'captain-1');
        if (time >= this.modeUntil && grounded) this.startAttack(time, player);
        break;
      }
      case 'chargeWind':
        this.setVelocityX(0);
        this.setTexture('captain-wind');
        if (time >= this.modeUntil) this.setMode('charge', 5000, time);
        break;
      case 'charge': {
        this.setVelocityX(this.dir * (this.enraged ? 420 : 340));
        this.setTexture(Math.floor(time / 80) % 2 === 0 ? 'captain-wind' : 'captain-2');
        const atWall = (this.dir < 0 && (this.x <= this.minX || this.body.blocked.left))
          || (this.dir > 0 && (this.x >= this.maxX || this.body.blocked.right));
        if (atWall) {
          // crashes into the wall: dazed (the only time stomps land)
          this.setVelocityX(0);
          this.scene.cameras.main.shake(220, 0.01);
          SFX.crush();
          this.setMode('stunned', this.stunMs, time);
        } else if (time >= this.modeUntil) {
          this.setMode('walk', this.pauseMs, time);
        }
        break;
      }
      case 'stunned':
        this.setVelocityX(0);
        this.setTexture('captain-stun');
        if (time >= this.modeUntil) { this.face(player.x); this.setMode('walk', this.pauseMs, time); }
        break;
      case 'aimWind':
        this.setVelocityX(0);
        this.face(player.x);
        this.setTexture('captain-aim');
        if (time >= this.modeUntil) {
          this.mode = 'shoot';
          this.shotsLeft = this.enraged ? 5 : 3;
          this.nextShotAt = time;
        }
        break;
      case 'shoot':
        this.setVelocityX(0);
        this.face(player.x);
        if (this.shotsLeft > 0 && time >= this.nextShotAt) {
          this.fireShot(time, player);
          this.shotsLeft -= 1;
          this.nextShotAt = time + 300;
        }
        if (this.shotsLeft === 0 && time >= this.nextShotAt) this.setMode('walk', this.pauseMs, time);
        break;
      case 'whistle':
        this.setVelocityX(0);
        this.face(player.x);
        this.setTexture(Math.floor(time / 120) % 2 ? 'captain-1' : 'captain-2');
        if (time >= this.modeUntil) {
          this.mode = 'barrels';
          this.shotsLeft = this.enraged ? 3 : 2;
          this.nextShotAt = time;
        }
        break;
      case 'barrels':
        this.setVelocityX(0);
        if (this.shotsLeft > 0 && time >= this.nextShotAt && this.groundY) {
          this.scene.spawnBarrel(this.x + this.dir * 34, this.groundY - 14, this.dir, this.enraged ? 175 : 145, time);
          this.shotsLeft -= 1;
          this.nextShotAt = time + 520;
        }
        if (this.shotsLeft === 0) this.setMode('walk', this.pauseMs, time);
        break;
      default:
        break;
    }

    this.dizzy.setVisible(this.mode === 'stunned');
    if (this.mode === 'stunned') this.dizzy.setPosition(this.x + Math.sin(time / 120) * 6, this.body.top - 8);
    this.setFlipX(this.dir < 0);
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (this.mode === 'chargeWind' || this.mode === 'aimWind') {
      if (Math.floor(time / 90) % 2) this.setTint(0xff7050); else this.clearTint();
    } else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  startAttack(time, player) {
    const kind = ['charge', 'shoot', 'charge', 'barrels'][this.attackIndex % 4];
    this.attackIndex += 1;
    this.face(player.x);
    this.setVelocityX(0);
    if (kind === 'charge') {
      SFX.roar();
      this.setMode('chargeWind', this.windupMs, time);
    } else if (kind === 'shoot') {
      SFX.cast();
      this.setMode('aimWind', this.windupMs, time);
    } else {
      SFX.whistle();
      this.setMode('whistle', 500, time);
    }
  }

  fireShot(time, player) {
    const o = this.projectiles.getFirst(false);
    if (!o) return;
    const g = 900, t = 0.85 + (this.shotsLeft % 2) * 0.15;
    const sx = this.x + this.dir * 40, sy = this.y - 8;
    const spread = (this.shotsLeft - 1 - ((this.enraged ? 5 : 3) - 1) / 2) * 30;
    const tx = player.x + spread;
    o.setActive(true).setVisible(true);
    o.body.enable = true;
    o.body.setAllowGravity(true);
    o.body.setGravityY(g);
    o.body.reset(sx, sy);
    o.setVelocity((tx - sx) / t, (player.y - sy) / t - 0.5 * g * t);
    o.expireAt = time + 3000;
    SFX.boom();
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    // shakes it off, hops away from the wall and goes back to walking
    this.setVelocityY(-360);
    this.dir = this.x < (this.minX + this.maxX) / 2 ? 1 : -1;
    this.setMode('walk', 900, time);
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.dizzy.destroy();
    this.projectiles.getChildren().forEach((o) => this.retireProjectile(o));
    this.clearTint();
    this.setAlpha(1).setTexture('captain-stun');
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 26, alpha: 0, angle: 8,
      duration: 900, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ---------------------------------------------------------------- ship decor helper (cell coords)
function spawnShipDecor(scene, type, col, row) {
  const x = col * TILE_SIZE + 16, y = (row + 1) * TILE_SIZE;
  if (type === 'lantern') {
    // hangs from the beam above: glow + a gentle swing
    scene.add.image(x, row * TILE_SIZE + 16, 'prop-glow').setDepth(-3).setBlendMode(Phaser.BlendModes.ADD);
    const img = scene.add.image(x, row * TILE_SIZE + 4, 'prop-lantern').setOrigin(0.5, 0).setDepth(-2);
    scene.tweens.add({ targets: img, angle: { from: -6, to: 6 }, duration: 1300 + ((col * 37) % 400), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return img;
  }
  return scene.add.image(x, y, `prop-${type}`).setOrigin(0.5, 1).setDepth(-2);
}

// ============================================================================
// Stage 6 (ice cave) entities
// ============================================================================

// ---------------------------------------------------------------- Boss: Frost Yeti
// Stage 6 boss, 7 stomps, in a tall ice chamber with tiers of ledges. Stomps
// only land while its feet are frozen into the floor after a ground pound.
// Rotates:
//   throw:  winds up, then lobs snowballs at the frog (3, or 5 when enraged)
//   pound:  crouches, leaps at the frog and slams down: icicles shake loose
//           from the ceiling (one above the frog), then fall. Its feet freeze
//           in for 4 s (3 s enraged): the stomp window, long enough to dodge
//           the icicles first
//   breath: inhales (flashes blue), then breathes a cone of frost along the
//           floor for ~1 s. Get up on a ledge.
// At 2 HP it enrages: faster, shorter warnings, more icicles, shorter freeze.
class FrostYeti extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'yeti-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(48, 66).setOffset(18, 22);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.maxHealth = 7;
    this.health = 7;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.groundY = null;
    this.ceilingY = 0;
    this.shotsLeft = 0;
    this.nextShotAt = 0;
    this.leftGroundAt = 0;
    this.breathScale = 0;
    this.breath = scene.add.image(x, y, 'frost-breath').setOrigin(0, 0.5).setDepth(6).setVisible(false);
    // snowballs + icicles share one pool (MainScene hurts the frog on overlap)
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 6; i++) {
      const o = this.projectiles.create(-200, -200, 'snowball');
      o.kind = 'snowball'; o.body.setCircle(7, 2, 2); o.expireAt = 0;
      this.retireProjectile(o);
    }
    for (let i = 0; i < 8; i++) {
      const o = this.projectiles.create(-200, -200, 'icicle');
      o.kind = 'icicle'; o.body.setSize(10, 28).setOffset(3, 6); o.expireAt = 0; o.fallAt = 0; o.homeX = 0; o.hanging = false;
      this.retireProjectile(o);
    }
  }

  /** ceilingY: px of the chamber ceiling (icicles hang just under it). */
  setChamber(ceilingY) { this.ceilingY = ceilingY; }

  get walkSpeed() { return [0, 130, 115, 100, 90, 80, 70, 60][this.health]; }
  get pauseMs() { return [0, 700, 900, 1100, 1300, 1500, 1700, 1900][this.health]; }
  get windupMs() { return this.enraged ? 450 : 700; }
  get stuckMs() { return this.enraged ? 3000 : 4000; }
  get icicleWarnMs() { return this.enraged ? 550 : 800; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return this.mode === 'stuck' && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { if (Math.abs(px - this.x) > 4) this.dir = px < this.x ? -1 : 1; }

  retireProjectile(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.hanging = false;
    o.setVelocity(0, 0);
  }

  shatter(o) {
    const v = this.scene.cameras.main.worldView;
    if (o.x > v.x && o.x < v.right) {
      const bits = this.scene.add.image(o.x, o.y + 10, 'ice-shatter').setDepth(4);
      this.scene.tweens.add({ targets: bits, y: bits.y - 10, alpha: 0, duration: 350, onComplete: () => bits.destroy() });
    }
    this.retireProjectile(o);
  }

  update(time, player) {
    if (this.dead) return;
    const grounded = this.body.enable && this.body.blocked.down;
    if (grounded) this.groundY = this.body.bottom;
    const floorY = this.groundY || this.body.bottom;
    const shots = this.projectiles.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const o = shots[i];
      if (!o.active) continue;
      if (o.hanging) {
        o.x = o.homeX + (Math.floor(time / 40) % 2 ? 1.5 : -1.5);
        if (time >= o.fallAt) {
          o.hanging = false;
          o.x = o.homeX;
          o.body.enable = true;
          o.body.reset(o.homeX, o.y);
          o.body.setAllowGravity(true);
          o.body.setGravityY(PHYSICS.gravityDown);
        }
      } else if (o.kind === 'icicle' && o.y > floorY - 18) this.shatter(o);
      else if (time > o.expireAt || o.y > floorY - 6) this.retireProjectile(o);
    }

    switch (this.mode) {
      case 'sleep':
        this.setVelocityX(0);
        this.setTexture(Math.floor(time / 500) % 2 === 0 ? 'yeti-1' : 'yeti-2');
        if (player.x > this.triggerX) {
          SFX.roar();
          this.scene.cameras.main.shake(300, 0.008);
          this.setMode('walk', 1500, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'walk': {
        this.face(player.x);
        const close = Math.abs(player.x - this.x) < 16;
        let vx = close ? 0 : this.walkSpeed * this.dir;
        if ((vx < 0 && this.x <= this.minX) || (vx > 0 && this.x >= this.maxX)) vx = 0;
        this.setVelocityX(vx);
        this.setTexture(vx !== 0 && Math.floor(time / 170) % 2 === 0 ? 'yeti-2' : 'yeti-1');
        if (time >= this.modeUntil && grounded) this.startAttack(time, player);
        break;
      }
      case 'throwWind':
        this.setVelocityX(0); this.face(player.x);
        this.setTexture('yeti-throw');
        if (time >= this.modeUntil) { this.mode = 'throw'; this.shotsLeft = this.enraged ? 5 : 3; this.nextShotAt = time; }
        break;
      case 'throw':
        this.setVelocityX(0); this.face(player.x);
        if (this.shotsLeft > 0 && time >= this.nextShotAt) {
          this.throwSnowball(time, player);
          this.shotsLeft -= 1;
          this.nextShotAt = time + 280;
          this.setTexture(this.shotsLeft % 2 ? 'yeti-throw' : 'yeti-1');
        }
        if (this.shotsLeft === 0 && time >= this.nextShotAt) this.setMode('walk', this.pauseMs, time);
        break;
      case 'poundWind':
        this.setVelocityX(0); this.face(player.x);
        this.setTexture('yeti-wind');
        if (time >= this.modeUntil) {
          // leap at the frog
          const vx = Phaser.Math.Clamp((player.x - this.x) / 0.9, -280, 280);
          this.setVelocity(vx, -720);
          this.leftGroundAt = time;
          this.mode = 'air';
          SFX.jump();
        }
        break;
      case 'air':
        this.setTexture('yeti-air');
        if ((this.body.velocity.x < 0 && this.x <= this.minX) || (this.body.velocity.x > 0 && this.x >= this.maxX)) this.setVelocityX(0);
        if (grounded && time - this.leftGroundAt > 200) this.land(time, player);
        break;
      case 'stuck':
        this.setVelocityX(0);
        this.setTexture('yeti-stuck');
        if (time >= this.modeUntil) { this.face(player.x); this.setMode('walk', this.pauseMs, time); }
        break;
      case 'breathWind':
        this.setVelocityX(0); this.face(player.x);
        this.setTexture('yeti-wind');
        if (time >= this.modeUntil) { this.setMode('breath', 1100, time); this.breathScale = 0.15; SFX.gust(); }
        break;
      case 'breath': {
        this.setVelocityX(0);
        this.setTexture('yeti-wind');
        this.breathScale = Math.min(1, this.breathScale + 0.08);
        const mx = this.x + this.dir * 30, my = floorY - 26;
        this.breath.setVisible(true).setOrigin(this.dir > 0 ? 0 : 1, 0.5).setFlipX(this.dir < 0)
          .setPosition(mx, my).setScale(this.breathScale, 0.6 + this.breathScale * 0.4)
          .setAlpha(0.75 + Math.sin(time / 50) * 0.2);
        // hitbox: the cone along the floor in front of the mouth
        const reach = 200 * this.breathScale;
        const x0 = this.dir > 0 ? mx : mx - reach, x1 = this.dir > 0 ? mx + reach : mx;
        const pb = player.body;
        if (player.alive && pb.right > x0 && pb.left < x1 && pb.bottom > floorY - 52 && pb.top < floorY) player.hurt(this.x);
        if (time >= this.modeUntil) { this.breath.setVisible(false); this.setMode('walk', this.pauseMs, time); }
        break;
      }
      default:
        break;
    }

    this.setFlipX(this.dir < 0);
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (this.mode === 'throwWind' || this.mode === 'poundWind') {
      if (Math.floor(time / 90) % 2) this.setTint(0xff7050); else this.clearTint();
    } else if (this.mode === 'breathWind') {
      if (Math.floor(time / 90) % 2) this.setTint(0x60d0ff); else this.clearTint();
    } else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  startAttack(time, player) {
    const kind = ['throw', 'pound', 'breath', 'pound'][this.attackIndex % 4];
    this.attackIndex += 1;
    this.face(player.x);
    this.setVelocityX(0);
    if (kind === 'throw') this.setMode('throwWind', this.windupMs, time);
    else if (kind === 'pound') { SFX.roar(); this.setMode('poundWind', this.windupMs, time); }
    else { SFX.cast(); this.setMode('breathWind', this.windupMs + 200, time); }
  }

  land(time, player) {
    this.setVelocityX(0);
    SFX.crush();
    this.scene.cameras.main.shake(300, 0.012);
    // icicles shake loose: one right above the frog, the rest spread over the chamber
    const n = this.enraged ? 6 : 4;
    const span = this.maxX - this.minX;
    for (let i = 0; i < n; i++) {
      const o = this.projectiles.getChildren().find((x) => x.kind === 'icicle' && !x.active);
      if (!o) break;
      let x = i === 0 ? player.x : this.minX + ((i - 0.5 + Math.random() * 0.8) / (n - 1)) * span;
      x = Phaser.Math.Clamp(x, this.minX - 20, this.maxX + 20);
      o.homeX = x; o.hanging = true;
      o.fallAt = time + this.icicleWarnMs + i * 90;
      o.setActive(true).setVisible(true);
      o.body.enable = false;
      o.setPosition(x, this.ceilingY + 18);
    }
    this.setMode('stuck', this.stuckMs, time);
  }

  throwSnowball(time, player) {
    const o = this.projectiles.getChildren().find((x) => x.kind === 'snowball' && !x.active);
    if (!o) return;
    const g = 900, t = 0.8 + (this.shotsLeft % 2) * 0.18;
    const sx = this.x + this.dir * 24, sy = this.y - 40;
    const n = this.enraged ? 5 : 3;
    const tx = player.x + (this.shotsLeft - 1 - (n - 1) / 2) * 34;
    o.setActive(true).setVisible(true);
    o.body.enable = true;
    o.body.setAllowGravity(true);
    o.body.setGravityY(g);
    o.body.reset(sx, sy);
    o.setVelocity((tx - sx) / t, (player.y - sy) / t - 0.5 * g * t);
    o.expireAt = time + 3000;
    SFX.shoot();
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    // breaks free with a hop and goes back to walking
    this.setVelocityY(-320);
    this.setMode('walk', 900, time);
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.breath.destroy();
    this.projectiles.getChildren().forEach((o) => this.retireProjectile(o));
    this.clearTint();
    this.setAlpha(1).setTexture('yeti-stuck');
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 30, alpha: 0, duration: 900, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ---------------------------------------------------------------- Boss: Storm Eagle
// Stage 7 boss, 6 stomps. Sleeps on its crag until the frog enters the summit
// arena, then flies above it. Stomps only land while its beak is stuck in the
// snow after a missed dive. Rotates:
//   feathers: spreads its wings (flashes red), then fires a fan of 3 ice
//             feathers at the frog (5 when enraged)
//   dive:     hovers over the frog with its shadow on the snow (flashes red),
//             locks on and plunges straight down; sidestep, then stomp it
//   storm:    climbs and beats its wings (flashes blue): snowballs rain down
//             over the arena, one right above the frog
// At 2 HP it enrages: faster flight, shorter warnings, shorter stuck time.
class StormEagle extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'eagle-2');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.setSize(56, 40).setOffset(22, 18);
    this.feetOff = 20;   // body bottom = y + 20 (offset 18 + height 40 - origin 38)
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.maxHealth = 6;
    this.health = 6;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.floorY = y + 40;
    this.hoverY = y - 160;
    this.homeY = y;
    this.stormEndsAt = 0;
    this.shadow = scene.add.image(x, this.floorY, 'eagle-shadow').setDepth(1).setVisible(false);
    // ice feathers + falling snowballs share one pool (MainScene hurts the frog on overlap)
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 6; i++) {
      const o = this.projectiles.create(-200, -200, 'ice-feather');
      o.kind = 'feather'; o.body.setSize(18, 6).setOffset(4, 2); o.expireAt = 0; o.fallAt = 0; o.pending = false;
      this.retireProjectile(o);
    }
    for (let i = 0; i < 10; i++) {
      const o = this.projectiles.create(-200, -200, 'snowball');
      o.kind = 'rock'; o.body.setCircle(7, 2, 2); o.expireAt = 0; o.fallAt = 0; o.pending = false;
      this.retireProjectile(o);
    }
  }

  /** floorY: px of the arena floor top; hoverY: px where it flies between attacks. */
  setArena(floorY, hoverY) { this.floorY = floorY; this.hoverY = hoverY; this.shadow.y = floorY - 2; }

  get pauseMs() { return [0, 900, 1100, 1300, 1500, 1700, 1900][this.health]; }
  get windupMs() { return this.enraged ? 450 : 700; }
  get aimMs() { return this.enraged ? 750 : 1100; }
  get stuckMs() { return this.enraged ? 1600 : 2300; }
  get flySpeed() { return this.enraged ? 270 : 200; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return this.mode === 'stuck' && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { if (Math.abs(px - this.x) > 4) this.dir = px < this.x ? -1 : 1; }

  retireProjectile(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.pending = false;
    o.setVelocity(0, 0);
  }

  shatter(o) {
    const v = this.scene.cameras.main.worldView;
    if (o.x > v.x && o.x < v.right) {
      const bits = this.scene.add.image(o.x, this.floorY - 8, 'splinters-mountain').setDepth(4).setScale(0.6);
      this.scene.tweens.add({ targets: bits, y: bits.y - 8, alpha: 0, duration: 300, onComplete: () => bits.destroy() });
    }
    this.retireProjectile(o);
  }

  /** Steer toward (tx, ty); true once there. */
  flyTo(tx, ty, speed) {
    const dx = tx - this.x, dy = ty - this.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 6) { this.setVelocity(0, 0); return true; }
    const v = Math.min(speed, d * 5);
    this.setVelocity((dx / d) * v, (dy / d) * v);
    return false;
  }

  flap(time) { this.setTexture(Math.floor(time / 130) % 2 === 0 ? 'eagle-1' : 'eagle-2'); }

  update(time, player) {
    if (this.dead) return;
    const shots = this.projectiles.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const o = shots[i];
      if (!o.active) continue;
      if (o.pending) {
        if (time >= o.fallAt) {
          o.pending = false;
          o.setVisible(true);
          o.body.enable = true;
          o.body.reset(o.x, o.y);
          o.body.setAllowGravity(true);
          o.body.setGravityY(700);
        }
      } else if (o.kind === 'rock' && o.y > this.floorY - 8) this.shatter(o);
      else if (time > o.expireAt || o.y > this.floorY + 4) this.retireProjectile(o);
    }
    this.shadow.setVisible(false);

    switch (this.mode) {
      case 'sleep':
        this.setVelocity(0, 0);
        this.y = this.homeY + Math.sin(time / 400) * 2;
        this.setTexture('eagle-2');
        if (player.x > this.triggerX) {
          SFX.roar();
          this.scene.cameras.main.shake(300, 0.008);
          this.setMode('hover', 1600, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'hover': {
        // keep a few tiles to the side of the frog, high above the snow
        this.face(player.x);
        const side = this.x < player.x ? -1 : 1;
        const tx = Phaser.Math.Clamp(player.x + side * 4 * TILE_SIZE, this.minX, this.maxX);
        const there = this.flyTo(tx, this.hoverY + Math.sin(time / 300) * 10, this.flySpeed)
          || Math.abs(tx - this.x) < 3 * TILE_SIZE;
        this.flap(time);
        // attack once it's in position (or has been trying for a while)
        if (time >= this.modeUntil && (there || time >= this.modeUntil + 2500)) this.startAttack(time, player);
        break;
      }
      case 'featherWind':
        this.setVelocity(0, 0); this.face(player.x);
        this.setTexture('eagle-spread');
        if (time >= this.modeUntil) { this.fireFeathers(time, player); this.setMode('hover', this.pauseMs, time); }
        break;
      case 'diveAim': {
        // track the frog from above; the shadow shows where it will land
        const tx = Phaser.Math.Clamp(player.x, this.minX, this.maxX);
        this.flyTo(tx, this.hoverY - TILE_SIZE, this.flySpeed * 1.5);
        this.flap(time);
        this.shadow.setVisible(true).setPosition(this.x, this.floorY - 2).setAlpha(Math.floor(time / 90) % 2 ? 1 : 0.5);
        if (time >= this.modeUntil) {
          this.mode = 'dive';
          this.setVelocity(0, 780);
          SFX.whistle();
        }
        break;
      }
      case 'dive':
        this.setVelocityX(0);
        this.setTexture('eagle-dive');
        this.shadow.setVisible(true).setPosition(this.x, this.floorY - 2).setAlpha(1);
        if (this.body.blocked.down || this.y + this.feetOff >= this.floorY - 1) {
          this.setVelocity(0, 0);
          this.body.reset(this.x, this.floorY - this.feetOff);
          SFX.crush();
          this.scene.cameras.main.shake(250, 0.01);
          const v = this.scene.cameras.main.worldView;
          if (this.x > v.x && this.x < v.right) {
            const puff = this.scene.add.image(this.x, this.floorY - 10, 'splinters-mountain').setDepth(6).setScale(1.6);
            this.scene.tweens.add({ targets: puff, y: puff.y - 16, alpha: 0, scale: 2.2, duration: 500, onComplete: () => puff.destroy() });
          }
          this.setMode('stuck', this.stuckMs, time);
        }
        break;
      case 'stuck':
        this.setVelocity(0, 0);
        this.setTexture('eagle-stuck');
        if (time >= this.modeUntil) { SFX.jump(); this.face(player.x); this.setMode('hover', this.pauseMs, time); }
        break;
      case 'stormWind':
        this.flyTo((this.minX + this.maxX) / 2, this.hoverY - TILE_SIZE, this.flySpeed);
        this.setTexture(Math.floor(time / 70) % 2 === 0 ? 'eagle-1' : 'eagle-spread');
        if (time >= this.modeUntil) { this.dropStorm(time, player); this.mode = 'storm'; }
        break;
      case 'storm':
        this.setVelocity(0, 0);
        this.flap(time);
        if (time >= this.stormEndsAt) this.setMode('hover', this.pauseMs, time);
        break;
      default:
        break;
    }

    this.setFlipX(this.dir < 0);
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (this.mode === 'featherWind' || this.mode === 'diveAim') {
      if (Math.floor(time / 90) % 2) this.setTint(0xff7050); else this.clearTint();
    } else if (this.mode === 'stormWind') {
      if (Math.floor(time / 90) % 2) this.setTint(0x60d0ff); else this.clearTint();
    } else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  startAttack(time, player) {
    const kind = ['feathers', 'dive', 'storm', 'dive'][this.attackIndex % 4];
    this.attackIndex += 1;
    this.face(player.x);
    if (kind === 'feathers') { SFX.cast(); this.setMode('featherWind', this.windupMs, time); }
    else if (kind === 'dive') { SFX.roar(); this.setMode('diveAim', this.aimMs, time); }
    else { SFX.gust(); this.setMode('stormWind', this.windupMs + 500, time); }
  }

  fireFeathers(time, player) {
    const n = this.enraged ? 5 : 3;
    const sx = this.x + this.dir * 30, sy = this.y + 6;
    const base = Math.atan2(player.y - sy, player.x - sx);
    let k = 0;
    const list = this.projectiles.getChildren();
    for (let i = 0; i < list.length && k < n; i++) {
      const o = list[i];
      if (o.kind !== 'feather' || o.active) continue;
      const a = base + (k - (n - 1) / 2) * 0.2;
      o.setActive(true).setVisible(true).setRotation(a);
      o.body.enable = true;
      o.body.setAllowGravity(false);
      o.body.reset(sx, sy);
      o.setVelocity(Math.cos(a) * 300, Math.sin(a) * 300);
      o.expireAt = time + 3500;
      k++;
    }
    SFX.shoot();
  }

  dropStorm(time, player) {
    const n = this.enraged ? 8 : 6;
    const span = this.maxX - this.minX;
    const topY = this.hoverY - 3 * TILE_SIZE;
    let k = 0;
    const list = this.projectiles.getChildren();
    for (let i = 0; i < list.length && k < n; i++) {
      const o = list[i];
      if (o.kind !== 'rock' || o.active) continue;
      let x = k === 0 ? player.x : this.minX + ((k - 0.5 + Math.random() * 0.8) / (n - 1)) * span;
      x = Phaser.Math.Clamp(x, this.minX - 20, this.maxX + 20);
      o.setActive(true).setVisible(false).setRotation(0);
      o.body.enable = false;
      o.setPosition(x, topY);
      o.pending = true;
      o.fallAt = time + k * 160;
      o.expireAt = time + 6000;
      k++;
    }
    this.stormEndsAt = time + n * 160 + 900;
    this.scene.cameras.main.shake(400, 0.005);
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    // pulls free and takes off again
    this.setMode('hover', 900, time);
    this.setVelocity(0, -220);
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.shadow.destroy();
    this.projectiles.getChildren().forEach((o) => this.retireProjectile(o));
    this.clearTint();
    this.setAlpha(1).setTexture('eagle-stuck');
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 30, alpha: 0, duration: 900, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ============================================================================
// Stage 8 (castle tower) entities
// ============================================================================

// ---------------------------------------------------------------- Pendulum blade
// An axe blade on an iron rod, hung from a pivot just under the ceiling. It
// swings ±60° across the floor (2.4 s per swing back and forth); at the bottom
// of its arc the blade sweeps through anything standing there. No physics body:
// MainScene asks hurts(playerBody) each frame.
class Pendulum {
  constructor(scene, x, y, phase) {
    this.scene = scene;
    this.x0 = x; this.y0 = y;
    this.len = TILE_SIZE * 3.5;
    this.amp = 1.05;
    this.period = 2400;
    this.phase = phase;
    this.sa = 0; this.ca = 1;
    scene.add.image(x, y - 10, 'pendulum-mount').setDepth(3);
    this.rod = scene.add.tileSprite(x, y - 4, 6, this.len, 'pendulum-rod').setOrigin(0.5, 0).setDepth(2);
    this.blade = scene.add.image(x, y + this.len, 'pendulum-blade').setOrigin(0.5, 6 / 30).setDepth(3);
  }

  update(time) {
    const a = Math.sin((time / this.period) * Math.PI * 2 + this.phase) * this.amp;
    this.sa = Math.sin(a); this.ca = Math.cos(a);
    this.rod.setRotation(-a);
    this.blade.setPosition(this.x0 + this.sa * this.len, this.y0 + this.ca * this.len).setRotation(-a);
  }

  /** Does the blade's edge touch this body? (circle around the cutting edge vs the body box) */
  hurts(body) {
    const r = this.len + 14;
    const cx = this.x0 + this.sa * r, cy = this.y0 + this.ca * r;
    const nx = Math.max(body.left, Math.min(cx, body.right)), ny = Math.max(body.top, Math.min(cy, body.bottom));
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < 16 * 16;
  }

  get x() { return this.x0 + this.sa * this.len; }
}

// ---------------------------------------------------------------- Boss: Iron Knight
// Stage 8 boss, 6 stomps, on the tower roof between two parapet walls. Its
// spiked helmet hurts if you land on it — it can only be stomped while DAZED.
// Loops walk -> attack, attacks rotate:
//   charge: lowers its lance (red flash), then charges straight across the
//           roof; dodge onto a ledge and it crashes into the parapet, dazed
//   axes:   throws 2 spinning axes in arcs at the frog (3 when enraged)
//   slam:   leaps at the frog; landing sends a shockwave along the roof each
//           way (jump it) and leaves it dazed for a moment
// At 2 HP it enrages: faster walk/charge, shorter windups and dazes.
class IronKnight extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'iknight-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(36, 58).setOffset(22, 24);
    this.body.setGravityY(PHYSICS.gravityDown);
    this.setCollideWorldBounds(true);
    this.setDepth(5);
    this.minX = minX; this.maxX = maxX; this.triggerX = triggerX;
    this.triggerY = -1;
    this.floorY = y + 48;
    this.maxHealth = 6;
    this.health = 6;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.leftGround = false;
    this.lastPuff = 0;
    this.stars = scene.add.image(x, y - 50, 'dizzy-stars').setDepth(6).setVisible(false);
    // thrown axes + slam shockwaves share one pool (MainScene hurts the frog on overlap)
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 4; i++) {
      const o = this.projectiles.create(-200, -200, 'thrown-axe');
      o.kind = 'axe'; o.body.setCircle(9, 3, 3); o.expireAt = 0; o.spin = 0;
      this.retireProjectile(o);
    }
    for (let i = 0; i < 4; i++) {
      const o = this.projectiles.create(-200, -200, 'shockwave');
      o.kind = 'wave'; o.body.setSize(26, 14).setOffset(5, 8); o.expireAt = 0; o.spin = 0;
      this.retireProjectile(o);
    }
  }

  /** floorY: px of the roof's top surface. */
  setArena(floorY) { this.floorY = floorY; }
  /** Wakes up once the frog climbs above this y (onto the roof). */
  setTriggerY(y) { this.triggerY = y; }

  get pauseMs() { return [0, 900, 1100, 1300, 1500, 1700, 1900][this.health]; }
  get windupMs() { return this.enraged ? 450 : 700; }
  get dazedMs() { return this.enraged ? 1700 : 2400; }
  get walkSpeed() { return this.enraged ? 95 : 60; }
  get chargeSpeed() { return this.enraged ? 430 : 360; }

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return this.mode === 'dazed' && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { if (Math.abs(px - this.x) > 4) this.dir = px < this.x ? -1 : 1; }

  retireProjectile(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.setVelocity(0, 0);
  }

  puff(x, y, scale) {
    const v = this.scene.cameras.main.worldView;
    if (x < v.x - 40 || x > v.right + 40 || y < v.y - 40 || y > v.bottom + 40) return;
    const img = this.scene.add.image(x, y, 'stone-dust').setDepth(6).setScale(scale);
    this.scene.tweens.add({ targets: img, y: y - 14, alpha: 0, scale: scale * 1.4, duration: 450, onComplete: () => img.destroy() });
  }

  update(time, player) {
    if (this.dead) return;
    const dt = this.scene.game.loop.delta / 1000;
    const shots = this.projectiles.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const o = shots[i];
      if (!o.active) continue;
      if (o.kind === 'axe') {
        o.rotation += o.spin * dt;
        if (o.y > this.floorY - 8) { this.puff(o.x, this.floorY - 6, 0.5); this.retireProjectile(o); continue; }
      }
      if (time > o.expireAt || o.x < this.minX - 60 || o.x > this.maxX + 60) this.retireProjectile(o);
    }
    this.stars.setVisible(false);
    const grounded = this.body.blocked.down;

    switch (this.mode) {
      case 'sleep':
        this.setVelocityX(0);
        this.setTexture('iknight-1');
        if (player.alive && player.y < this.triggerY) {
          SFX.roar();
          this.scene.cameras.main.shake(300, 0.008);
          this.face(player.x);
          this.setMode('walk', 1800, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'walk':
        this.face(player.x);
        this.setVelocityX(Math.abs(player.x - this.x) > 20 ? this.walkSpeed * this.dir : 0);
        this.setTexture(Math.floor(time / 200) % 2 === 0 ? 'iknight-1' : 'iknight-2');
        if (time >= this.modeUntil && grounded) this.startAttack(time, player);
        break;
      case 'chargeWind':
        this.setVelocityX(0);
        this.setTexture('iknight-wind');
        if (Math.floor(time / 120) !== this.lastPuff) { this.lastPuff = Math.floor(time / 120); this.puff(this.x - this.dir * 18, this.floorY - 6, 0.5); }
        if (time >= this.modeUntil) { this.mode = 'charge'; SFX.whistle(); }
        break;
      case 'charge': {
        this.setVelocityX(this.chargeSpeed * this.dir);
        this.setTexture('iknight-charge');
        const hitWall = (this.dir < 0 && (this.body.blocked.left || this.x <= this.minX - 12))
          || (this.dir > 0 && (this.body.blocked.right || this.x >= this.maxX + 12));
        if (hitWall) {
          this.setVelocityX(-this.dir * 60);
          SFX.crush();
          this.scene.cameras.main.shake(300, 0.012);
          this.puff(this.x + this.dir * 24, this.y - 10, 1.4);
          this.setMode('dazed', this.dazedMs, time);
        }
        break;
      }
      case 'axesWind':
        this.setVelocityX(0); this.face(player.x);
        this.setTexture('iknight-throw');
        if (time >= this.modeUntil) { this.throwAxes(time, player); this.setMode('walk', this.pauseMs, time); }
        break;
      case 'slamWind':
        this.setVelocityX(0);
        this.setTexture('iknight-wind');
        if (time >= this.modeUntil) {
          this.face(player.x);
          const vx = Phaser.Math.Clamp((player.x - this.x) / 0.68, -330, 330);
          this.setVelocity(vx, -640);
          this.leftGround = false;
          this.mode = 'air';
          this.modeUntil = time + 2500;
          SFX.jump();
        }
        break;
      case 'air':
        this.setTexture('iknight-air');
        if (!grounded) this.leftGround = true;
        if ((this.leftGround && grounded) || time >= this.modeUntil) {
          this.setVelocityX(0);
          SFX.crush();
          this.scene.cameras.main.shake(350, 0.012);
          this.puff(this.x, this.floorY - 8, 1.6);
          this.launchWaves(time);
          this.setMode('dazed', this.enraged ? 800 : 1100, time);
        }
        break;
      case 'dazed':
        if (grounded) this.setVelocityX(0);
        this.setTexture('iknight-dazed');
        this.stars.setVisible(true).setPosition(this.x + Math.sin(time / 120) * 4, this.y - 40);
        if (time >= this.modeUntil) { SFX.blip(); this.face(player.x); this.setMode('walk', this.pauseMs, time); }
        break;
      default:
        break;
    }

    this.setFlipX(this.dir < 0);
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (this.mode === 'chargeWind' || this.mode === 'slamWind' || this.mode === 'axesWind') {
      if (Math.floor(time / 90) % 2) this.setTint(0xff7050); else this.clearTint();
    } else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  startAttack(time, player) {
    const kind = ['charge', 'axes', 'charge', 'slam'][this.attackIndex % 4];
    this.attackIndex += 1;
    this.face(player.x);
    if (kind === 'charge') { SFX.roar(); this.setMode('chargeWind', this.windupMs, time); }
    else if (kind === 'axes') { SFX.cast(); this.setMode('axesWind', this.enraged ? 420 : 600, time); }
    else { SFX.rumble(); this.setMode('slamWind', this.enraged ? 380 : 550, time); }
  }

  throwAxes(time, player) {
    const n = this.enraged ? 3 : 2;
    const sx = this.x + this.dir * 14, sy = this.y - 30;
    const t = 0.9, g = 900;
    let k = 0;
    const list = this.projectiles.getChildren();
    for (let i = 0; i < list.length && k < n; i++) {
      const o = list[i];
      if (o.kind !== 'axe' || o.active) continue;
      const tx = player.x + (k - (n - 1) / 2) * 80;
      const ty = Math.min(player.y, this.floorY - 16);
      o.setActive(true).setVisible(true).setRotation(0);
      o.body.enable = true;
      o.body.reset(sx, sy);
      o.body.setAllowGravity(true);
      o.body.setGravityY(g);
      o.setVelocity(Phaser.Math.Clamp((tx - sx) / t, -420, 420), (ty - sy) / t - 0.5 * g * t);
      o.spin = (tx < sx ? -1 : 1) * 14;
      o.expireAt = time + 3000;
      k++;
    }
    SFX.shoot();
  }

  launchWaves(time) {
    let k = 0;
    const list = this.projectiles.getChildren();
    for (let i = 0; i < list.length && k < 2; i++) {
      const o = list[i];
      if (o.kind !== 'wave' || o.active) continue;
      const d = k === 0 ? -1 : 1;
      o.setActive(true).setVisible(true).setFlipX(d < 0);
      o.body.enable = true;
      o.body.setAllowGravity(false);
      o.body.reset(this.x + d * 24, this.floorY - 11);
      o.setVelocity(d * 270, 0);
      o.expireAt = time + 4000;
      k++;
    }
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    // shakes it off and gets back up
    this.setMode('walk', 900, time);
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.stars.destroy();
    this.projectiles.getChildren().forEach((o) => this.retireProjectile(o));
    this.clearTint();
    this.setAlpha(1).setTexture('iknight-dazed');
    SFX.gameover();
    this.scene.tweens.add({
      targets: this, scaleY: 0.2, scaleX: 1.3, y: this.y + 30, alpha: 0, angle: -12, duration: 900, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ============================================================================
// Stage 9 (spaceship) entities
// ============================================================================

// ---------------------------------------------------------------- Laser barrier
// A beam from an emitter under the ceiling down to the floor. Cycle: off ->
// flickers (0.5 s warning, harmless) -> on. No physics body: MainScene asks
// hurts(playerBody) each frame.
class LaserBarrier {
  constructor(scene, x, topY, floorY, phaseMs) {
    this.scene = scene;
    this.x = x; this.topY = topY; this.floorY = floorY;
    this.phaseMs = phaseMs;
    this.on = false;
    scene.add.image(x, topY, 'laser-emitter').setOrigin(0.5, 0).setDepth(3);
    scene.add.image(x, floorY, 'laser-emitter').setOrigin(0.5, 0).setFlipY(true).setY(floorY - 6).setDepth(1);
    this.beam = scene.add.tileSprite(x, topY + 8, 12, floorY - topY - 8, 'laser-beam').setOrigin(0.5, 0).setDepth(2).setVisible(false);
  }

  update(time) {
    const t = (time + this.phaseMs) % (SPACE.laserOffMs + SPACE.laserOnMs);
    const on = t >= SPACE.laserOffMs;
    if (on) {
      this.beam.setVisible(true).setAlpha(1);
      this.beam.scaleX = Math.floor(time / 50) % 2 ? 1.15 : 0.95;
      if (!this.on) {
        const v = this.scene.cameras.main.worldView;
        if (this.x > v.x && this.x < v.right && this.topY < v.bottom && this.floorY > v.y) SFX.zap();
      }
    } else if (t >= SPACE.laserOffMs - SPACE.laserWarnMs) {
      this.beam.setVisible(Math.floor(time / 60) % 2 === 0).setAlpha(0.35);
      this.beam.scaleX = 0.4;
    } else this.beam.setVisible(false);
    this.on = on;
  }

  hurts(body) {
    return this.on && body.right > this.x - 3 && body.left < this.x + 3 && body.bottom > this.topY && body.top < this.floorY;
  }
}

// ---------------------------------------------------------------- Boss: Core Sentinel
// Stage 9 boss, 6 stomps. Hovers above the chamber behind an electric shield
// (touching it hurts); stomps only land while it is OVERHEATED. Attacks rotate:
//   plasma: eye glows yellow, then a fan of 3 plasma orbs at the frog (5 enraged)
//   laser:  flies to the end farther from the frog and lands; a thin line marks
//           the floor, then a laser sweeps the whole floor (get on a catwalk).
//           Firing overheats it: shield down, hatch open, sitting still
//   drones: launches 2 drones (never more than 3 in the air)
// At 2 HP it enrages: faster, shorter warnings and overheating.
class CoreSentinel extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'sentinel-idle');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(52, 58).setOffset(18, 13);
    this.body.setAllowGravity(false);
    this.setDepth(5);
    this.minX = minX + 16; this.maxX = maxX - 16; this.triggerX = triggerX;
    this.hoverY = y; this.floorY = y + 300;
    this.maxHealth = 6;
    this.health = 6;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.lastSmoke = 0;
    this.drones = [];
    this.shield = scene.add.image(x, y, 'sentinel-shield').setDepth(6);
    this.beam = scene.add.tileSprite(0, 0, 16, 36, 'floor-laser').setOrigin(0, 0.5).setDepth(4).setVisible(false);
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 10; i++) {
      const o = this.projectiles.create(-200, -200, 'plasma-orb');
      o.body.setCircle(7, 3, 3); o.expireAt = 0;
      this.retireProjectile(o);
    }
  }

  /** floorY / hoverY: px of the chamber floor's surface and of the hover height. */
  setArena(floorY, hoverY) { this.floorY = floorY; this.hoverY = hoverY; }

  get pauseMs() { return this.enraged ? 900 : 1500; }
  get overheatMs() { return this.enraged ? 2000 : 2800; }
  get flySpeed() { return this.enraged ? 330 : 250; }
  get landedY() { return this.floorY - 33; }   // sprite centre when its body stands on the floor

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return this.mode === 'hot' && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { if (Math.abs(px - this.x) > 4) this.dir = px < this.x ? -1 : 1; }

  retireProjectile(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.setVelocity(0, 0);
  }

  /** Velocity toward a point; true once there. */
  flyTo(tx, ty, speed) {
    const dx = tx - this.x, dy = ty - this.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 5) { this.setVelocity(0, 0); return true; }
    const v = Math.min(speed, d * 8);
    this.setVelocity((dx / d) * v, (dy / d) * v);
    return false;
  }

  update(time, player) {
    if (this.dead) return;
    const shots = this.projectiles.getChildren();
    for (let i = 0; i < shots.length; i++) {
      const o = shots[i];
      if (o.active && (time > o.expireAt || o.y > this.floorY - 6 || o.x < this.minX - 60 || o.x > this.maxX + 60)) this.retireProjectile(o);
    }

    switch (this.mode) {
      case 'sleep':
        this.setVelocity(0, 0);
        if (player.alive && player.x > this.triggerX) {
          SFX.roar();
          this.scene.cameras.main.shake(300, 0.008);
          this.setMode('hover', 1800, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'hover': {
        this.face(player.x);
        const tx = Phaser.Math.Clamp(player.x, this.minX, this.maxX);
        this.setVelocityX(Math.abs(tx - this.x) > 12 ? Math.sign(tx - this.x) * (this.enraged ? 100 : 65) : 0);
        this.setVelocityY(Phaser.Math.Clamp((this.hoverY + Math.sin(time / 420) * 12 - this.y) * 4, -200, 200));
        if (time >= this.modeUntil) this.startAttack(time, player);
        break;
      }
      case 'plasmaWind':
        this.setVelocity(0, 0); this.face(player.x);
        if (time >= this.modeUntil) { this.firePlasma(time, player); this.setMode('hover', this.pauseMs, time); }
        break;
      case 'dronesWind':
        this.setVelocity(0, 0);
        if (time >= this.modeUntil) { this.launchDrones(); this.setMode('hover', this.pauseMs, time); }
        break;
      case 'landing':
        // first along the ceiling, then straight down
        if (Math.abs(this.x - this.landX) > 8) this.flyTo(this.landX, this.hoverY, this.flySpeed);
        else if (this.flyTo(this.landX, this.landedY, this.flySpeed) || time >= this.modeUntil) {
          this.setVelocity(0, 0);
          this.dir = this.landX < (this.minX + this.maxX) / 2 ? 1 : -1;
          this.setMode('laserWind', this.enraged ? 700 : 1000, time);
          SFX.cast();
        }
        break;
      case 'laserWind':
        this.setVelocity(0, 0);
        this.aimBeam(Math.floor(time / 70) % 2 ? 0.5 : 0.25, 0.12);   // thin line: where the laser will be
        if (time >= this.modeUntil) { this.setMode('laser', 1100, time); SFX.beam(); this.scene.cameras.main.shake(500, 0.005); }
        break;
      case 'laser': {
        this.aimBeam(1, Math.floor(time / 50) % 2 ? 1.1 : 0.95);
        const b = player.body, x0 = this.beam.x, x1 = x0 + this.beam.width;
        if (player.alive && b.bottom > this.floorY - 40 && b.right > x0 && b.left < x1) player.hurt(this.x);
        if (time >= this.modeUntil) { this.beam.setVisible(false); this.setMode('hot', this.overheatMs, time); SFX.sink(); }
        break;
      }
      case 'hot':
        this.setVelocity(0, 0);
        if (Math.floor(time / 180) !== this.lastSmoke) { this.lastSmoke = Math.floor(time / 180); this.smoke(); }
        if (time >= this.modeUntil) { SFX.hover(); this.setMode('hover', this.pauseMs, time); }
        break;
      default:
        break;
    }

    const hot = this.mode === 'hot';
    this.setTexture(hot ? 'sentinel-hot'
      : this.mode === 'laser' || this.mode === 'laserWind' ? 'sentinel-fire'
        : this.mode === 'plasmaWind' || this.mode === 'dronesWind' ? 'sentinel-aim' : 'sentinel-idle');
    this.setFlipX(this.dir < 0);
    this.shield.setVisible(!hot).setPosition(this.x, this.y + 4).setAlpha(0.7 + Math.sin(time / 110) * 0.3);
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if ((this.mode === 'plasmaWind' || this.mode === 'laserWind' || this.mode === 'dronesWind') && Math.floor(time / 90) % 2) this.setTint(0xffa080);
    else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  /** Lay the floor laser from the muzzle to the far wall. */
  aimBeam(alpha, thickness) {
    const x0 = this.dir > 0 ? this.x + 40 : this.minX - 48, x1 = this.dir > 0 ? this.maxX + 48 : this.x - 40;
    this.beam.setVisible(true).setPosition(x0, this.floorY - 22).setAlpha(alpha).setSize(x1 - x0, 36);
    this.beam.scaleY = thickness;
  }

  smoke() {
    const img = this.scene.add.image(this.x + Phaser.Math.Between(-10, 10), this.y - 30, 'smoke').setDepth(6).setScale(0.6).setAlpha(0.7);
    this.scene.tweens.add({ targets: img, y: img.y - 46, scale: 1.2, alpha: 0, duration: 800, onComplete: () => img.destroy() });
  }

  startAttack(time, player) {
    const kind = ['plasma', 'laser', 'drones', 'laser'][this.attackIndex % 4];
    this.attackIndex += 1;
    if (kind === 'plasma') { SFX.cast(); this.setMode('plasmaWind', this.enraged ? 450 : 700, time); }
    else if (kind === 'drones') { SFX.rumble(); this.setMode('dronesWind', this.enraged ? 400 : 600, time); }
    else {
      SFX.whistle();
      this.landX = player.x < (this.minX + this.maxX) / 2 ? this.maxX : this.minX;
      this.setMode('landing', 8000, time);
    }
  }

  firePlasma(time, player) {
    const n = this.enraged ? 5 : 3, speed = this.enraged ? 250 : 210;
    const base = Math.atan2(player.y - this.y, player.x - this.x);
    const list = this.projectiles.getChildren();
    let k = 0;
    for (let i = 0; i < list.length && k < n; i++) {
      const o = list[i];
      if (o.active) continue;
      const a = base + (k - (n - 1) / 2) * 0.3;
      o.setActive(true).setVisible(true);
      o.body.enable = true;
      o.body.reset(this.x + this.dir * 12, this.y);
      o.setVelocity(Math.cos(a) * speed, Math.sin(a) * speed);
      o.expireAt = time + 5000;
      k++;
    }
    SFX.shoot();
  }

  launchDrones() {
    this.drones = this.drones.filter((d) => d.active && !d.dead);
    for (let k = 0; k < 2 && this.drones.length < 3; k++) {
      this.drones.push(this.scene.spawnDrone(this.x + (k ? 40 : -40), this.floorY - (k ? 150 : 80), this.minX, this.maxX, k ? 1 : -1));
    }
    SFX.hover();
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    this.setMode('hover', this.pauseMs, time);   // shield back up, lifts off
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.shield.destroy();
    this.beam.destroy();
    this.projectiles.getChildren().forEach((o) => this.retireProjectile(o));
    this.drones.forEach((d) => { if (d.active) d.stomp(); });
    this.clearTint();
    this.setAlpha(1).setTexture('sentinel-hot');
    SFX.gameover(); SFX.boom();
    this.scene.tweens.add({
      targets: this, angle: 20, scale: 0.3, y: this.y + 24, alpha: 0, duration: 1000, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ---------------------------------------------------------------- spaceship decor helper (cell coords)
// 'torch' -> wall lamp, 'glyph' -> wall screen, 'urn' -> fuel cells, 'shuttle' / 'reactor' (big, centred on the cell)
function spawnSpaceDecor(scene, type, col, row) {
  const x = col * TILE_SIZE + 16, y = row * TILE_SIZE + 16;
  if (type === 'torch') scene.add.image(x, y, 'space-lamp').setDepth(-3);
  else if (type === 'glyph') scene.add.image(x, y, 'space-screen').setDepth(-3);
  else if (type === 'urn') scene.add.image(x, (row + 1) * TILE_SIZE + 1, 'space-cells').setOrigin(0.5, 1).setDepth(-2);
  else if (type === 'shuttle') scene.add.image(x, y, 'space-shuttle').setDepth(-5).setAlpha(0.75);
  else if (type === 'reactor') {
    const img = scene.add.image(x, (row + 1) * TILE_SIZE, 'space-reactor').setOrigin(0.5, 1).setDepth(1);
    scene.tweens.add({ targets: img, alpha: { from: 1, to: 0.86 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

// ============================================================================
// Stage 10 (open space, the Moon, the moon cave, the secret lab)
// ============================================================================

// ---------------------------------------------------------------- Meteor shower
// While the frog is near its stretch of ground, a meteor comes down every
// ~periodMs: a red mark blinks where it will land (usually close to the frog),
// the rock streaks in from the upper right, and the impact hurts anything near.
// Rooftops and ledges catch meteors too, so standing under cover is safe.
class MeteorShower {
  constructor(scene, x0, x1, periodMs) {
    this.scene = scene;
    this.x0 = x0; this.x1 = x1; this.periodMs = periodMs;
    this.nextAt = 0;
    this.rocks = [];
    for (let i = 0; i < 3; i++) {
      this.rocks.push({
        on: false, t0: 0, tx: 0, ty: 0,
        img: scene.add.image(0, 0, 'meteor').setDepth(4).setVisible(false),
        mark: scene.add.image(0, 0, 'meteor-mark').setDepth(1).setVisible(false),
      });
    }
  }

  /** Top of the first solid tile or ledge in this column (px), or -1 over a chasm. */
  groundY(x) {
    const L = this.scene.level, c = Math.floor(x / TILE_SIZE);
    if (c < 0 || c >= L.cols) return -1;
    for (let r = 0; r < L.rows; r++) {
      const t = L.grid[r][c];
      if (t !== TILE.EMPTY && t !== TILE.LADDER) return r * TILE_SIZE;
    }
    return -1;
  }

  update(time, player) {
    const p = player;
    if (p.alive && time >= this.nextAt && p.x > this.x0 - 200 && p.x < this.x1 + 200) {
      this.nextAt = time + this.periodMs * (0.75 + Math.random() * 0.5);
      let r = null;
      for (let i = 0; i < this.rocks.length; i++) if (!this.rocks[i].on) { r = this.rocks[i]; break; }
      const inside = p.x > this.x0 && p.x < this.x1;
      for (let tries = 0; r && tries < 4; tries++) {
        const want = inside && Math.random() < 0.7 ? p.x + Phaser.Math.Between(-100, 100) : Phaser.Math.Between(this.x0, this.x1);
        const tx = Phaser.Math.Clamp(want, this.x0, this.x1), ty = this.groundY(tx);
        if (ty < 0) continue;
        r.on = true; r.t0 = time; r.tx = tx; r.ty = ty;
        r.img.setVisible(true);
        r.mark.setPosition(tx, ty - 3).setVisible(true);
        const v = this.scene.cameras.main.worldView;
        if (tx > v.x - 60 && tx < v.right + 60) SFX.meteor();
        break;
      }
    }
    for (let i = 0; i < this.rocks.length; i++) {
      const r = this.rocks[i];
      if (!r.on) continue;
      const k = (time - r.t0) / MOON.meteorFallMs;
      if (k >= 1) { this.impact(r, p); continue; }
      r.img.setPosition(r.tx + (1 - k) * 220, r.ty - 14 - (1 - k) * 440);
      r.mark.setVisible(Math.floor(time / 90) % 2 === 0).setScale(0.6 + 0.4 * k);
      if (p.alive && Math.abs(p.x - r.img.x) < 18 && Math.abs(p.y - r.img.y) < 22) p.hurt(r.img.x);
    }
  }

  impact(r, p) {
    r.on = false;
    r.img.setVisible(false); r.mark.setVisible(false);
    const fx = this.scene.add.image(r.tx, r.ty - 10, 'meteor-boom').setDepth(5).setScale(0.4);
    this.scene.tweens.add({ targets: fx, scale: 1.3, alpha: 0, duration: 380, onComplete: () => fx.destroy() });
    const v = this.scene.cameras.main.worldView;
    if (r.tx > v.x - 40 && r.tx < v.right + 40 && r.ty > v.y - 40 && r.ty < v.bottom + 40) {
      SFX.boom();
      this.scene.cameras.main.shake(120, 0.004);
    }
    const b = p.body;
    if (p.alive && Math.abs(p.x - r.tx) < MOON.meteorRadius && b.bottom > r.ty - 48 && b.top < r.ty + 8) p.hurt(r.tx);
  }
}

// ---------------------------------------------------------------- Boss: Professor Krank
// Stage 10 boss, 6 stomps. A mad scientist in a hover-pod who wants to blow up
// the Earth with his Doomsday Ray (touching the pod hurts). His turns rotate,
// with a visit to a console every other turn:
//   flasks:  winds up, then lobs 3 acid flasks (5 enraged) that burst into
//            puddles which hurt for a moment
//   zap:     points at the half of the floor the frog is on; it sparks, then is
//            electrified for a second (get onto a catwalk). Enraged: then the
//            other half too. The zap also fries his own slime blobs
//   blobs:   drops 2 slime blobs (never more than 3 about)
//   console: lands at the console at the end away from the frog and charges
//            the Doomsday Ray, back to the room: the only time he can be stomped
// At 2 HP he enrages: faster, shorter wind-ups and console visits.
class MadScientist extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, minX, maxX, triggerX) {
    super(scene, x, y, 'prof-idle');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setSize(54, 60).setOffset(15, 24);   // 84x88 texture: head, shoulders and pod
    this.body.setAllowGravity(false);
    this.setDepth(5);
    this.minX = minX + 16; this.maxX = maxX - 16; this.triggerX = triggerX;
    this.floorX0 = minX - 64; this.floorX1 = maxX + 96;   // the chamber floor (zap zones)
    this.hoverY = y; this.floorY = y + 300;
    this.maxHealth = 6;
    this.health = 6;
    this.dir = -1;
    this.mode = 'sleep';
    this.modeUntil = 0;
    this.invulnerableUntil = 0;
    this.flashUntil = 0;
    this.hurtUntil = 0;
    this.dead = false;
    this.enraged = false;
    this.attackIndex = 0;
    this.doom = 0;          // Doomsday Ray charge, % (only for show)
    this.lastSpark = 0;
    this.zoneX0 = 0; this.zoneX1 = 0; this.zapSecond = false;
    this.summons = [];
    this.zapFx = scene.add.tileSprite(0, 0, 32, 28, 'zap-floor').setOrigin(0, 1).setDepth(4).setVisible(false);
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    for (let i = 0; i < 8; i++) {
      const o = this.projectiles.create(-200, -200, 'flask');
      o.body.setSize(12, 14);
      o.expireAt = 0;
      this.hideFlask(o);
    }
    this.puddles = [];
    for (let i = 0; i < 6; i++) {
      this.puddles.push({ img: scene.add.image(-200, -200, 'acid-puddle').setOrigin(0.5, 1).setDepth(3).setVisible(false), x: 0, y: 0, until: 0 });
    }
  }

  /** floorY / hoverY: px of the chamber floor's surface and of the hover height. */
  setArena(floorY, hoverY) { this.floorY = floorY; this.hoverY = hoverY; }

  get pauseMs() { return this.enraged ? 800 : 1300; }
  get consoleMs() { return this.enraged ? 2300 : 3200; }
  get flySpeed() { return this.enraged ? 320 : 240; }
  get landedY() { return this.floorY - 40; }   // sprite centre when the pod sits on the floor

  isInvulnerable(time) { return time < this.invulnerableUntil; }
  canBeStomped(time) { return this.mode === 'console' && !this.isInvulnerable(time); }
  setMode(mode, ms, time) { this.mode = mode; this.modeUntil = time + ms; }
  face(px) { if (Math.abs(px - this.x) > 4) this.dir = px < this.x ? -1 : 1; }

  hideFlask(o) {
    o.on = false;
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.body.setAllowGravity(false);
    o.setVelocity(0, 0);
    o.setAngularVelocity(0);
  }

  /** A flask hit the frog (MainScene's overlap). */
  retireProjectile(o) {
    if (o.on) this.splash(o.x, o.y);
    this.hideFlask(o);
  }

  /** Velocity toward a point; true once there. */
  flyTo(tx, ty, speed) {
    const dx = tx - this.x, dy = ty - this.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 5) { this.setVelocity(0, 0); return true; }
    const v = Math.min(speed, d * 8);
    this.setVelocity((dx / d) * v, (dy / d) * v);
    return false;
  }

  update(time, player) {
    if (this.dead) return;
    // flasks burst on the floor or on a catwalk
    const fl = this.projectiles.getChildren();
    for (let i = 0; i < fl.length; i++) {
      const o = fl[i];
      if (!o.on) continue;
      if (time > o.expireAt || o.x < this.floorX0 - 60 || o.x > this.floorX1 + 60) this.hideFlask(o);
      else if (o.body.velocity.y > 0 && (o.y >= this.floorY - 8 || this.scene.hasGround(o.x, o.y + 8))) this.burst(o, time);
    }
    const b = player.body;
    for (let i = 0; i < this.puddles.length; i++) {
      const pd = this.puddles[i];
      if (!pd.until) continue;
      if (time >= pd.until) { pd.until = 0; pd.img.setVisible(false); continue; }
      pd.img.setAlpha(time > pd.until - 300 ? (pd.until - time) / 300 : 1);
      pd.img.scaleX = 1 + Math.sin(time / 90) * 0.06;
      if (player.alive && b.bottom > pd.y - 12 && b.bottom < pd.y + 4 && Math.abs(player.x - pd.x) < 26) player.hurt(pd.x);
    }

    switch (this.mode) {
      case 'sleep':
        this.setVelocity(0, 0);
        if (player.alive && player.x > this.triggerX) {
          SFX.laugh();
          this.scene.cameras.main.shake(300, 0.006);
          this.setMode('hover', 1800, time);
          this.scene.events.emit('bossAwake', this.health, this.maxHealth);
        }
        break;
      case 'hover': {
        this.face(player.x);
        const tx = Phaser.Math.Clamp(player.x, this.minX, this.maxX);
        this.setVelocityX(Math.abs(tx - this.x) > 12 ? Math.sign(tx - this.x) * (this.enraged ? 110 : 75) : 0);
        this.setVelocityY(Phaser.Math.Clamp((this.hoverY + Math.sin(time / 380) * 14 - this.y) * 4, -220, 220));
        if (time >= this.modeUntil) this.startAttack(time, player);
        break;
      }
      case 'flaskWind':
      case 'blobWind':
        this.setVelocity(0, 0);
        this.face(player.x);
        if (time >= this.modeUntil) {
          if (this.mode === 'flaskWind') this.throwFlasks(time, player); else this.dropBlobs();
          this.setMode('hover', this.pauseMs, time);
        }
        break;
      case 'zapWind':
        this.setVelocity(0, 0);
        this.face((this.zoneX0 + this.zoneX1) / 2);
        this.showZap(time, false);
        if (time >= this.modeUntil) { this.setMode('zap', 1000, time); SFX.beam(); this.scene.cameras.main.shake(400, 0.005); }
        break;
      case 'zap':
        this.showZap(time, true);
        if (player.alive && b.bottom > this.floorY - 6 && player.x > this.zoneX0 && player.x < this.zoneX1) player.hurt(player.x + (player.x < this.x ? 1 : -1));
        for (let i = 0; i < this.summons.length; i++) {
          const s = this.summons[i];
          if (s.active && !s.dead && s.body.bottom > this.floorY - 6 && s.x > this.zoneX0 && s.x < this.zoneX1) s.stomp();
        }
        if (time >= this.modeUntil) {
          this.zapFx.setVisible(false);
          if (this.enraged && !this.zapSecond) {
            // ... and now the other half
            this.zapSecond = true;
            const mid = (this.zoneX0 === this.floorX0) ? this.zoneX1 : this.zoneX0;
            if (this.zoneX0 === this.floorX0) { this.zoneX0 = mid; this.zoneX1 = this.floorX1; } else { this.zoneX0 = this.floorX0; this.zoneX1 = mid; }
            SFX.whistle();
            this.setMode('zapWind', 650, time);
          } else this.setMode('hover', this.pauseMs, time);
        }
        break;
      case 'flyConsole':
        // along the ceiling first, then straight down onto the console's landing pad
        if (Math.abs(this.x - this.landX) > 8) this.flyTo(this.landX, this.hoverY, this.flySpeed);
        else if (this.flyTo(this.landX, this.landedY, this.flySpeed) || time >= this.modeUntil) {
          this.setVelocity(0, 0);
          this.dir = this.landX < (this.minX + this.maxX) / 2 ? -1 : 1;   // facing the console, back to the room
          this.setMode('console', this.consoleMs, time);
          this.doom = Math.min(99, this.doom + 17);
          SFX.cast();
          this.scene.events.emit('bossTaunt', `DOOMSDAY RAY CHARGING: ${this.doom}%`);
        }
        break;
      case 'console':
        this.setVelocity(0, 0);
        if (Math.floor(time / 260) !== this.lastSpark) {
          this.lastSpark = Math.floor(time / 260);
          this.spark(this.x + this.dir * 40, this.y - 6 + Phaser.Math.Between(-10, 10));
        }
        if (time >= this.modeUntil) { SFX.laugh(); this.setMode('hover', this.pauseMs, time); }
        break;
      default:
        break;
    }

    const wind = this.mode === 'flaskWind' || this.mode === 'blobWind' || this.mode === 'zapWind';
    this.setTexture(time < this.hurtUntil ? 'prof-hurt'
      : this.mode === 'console' ? 'prof-console'
        : wind || this.mode === 'zap' ? 'prof-throw' : 'prof-idle');
    this.setFlipX(this.dir < 0);
    this.angle = this.mode === 'hover' || this.mode === 'sleep' ? Math.sin(time / 300) * 3 : 0;
    if (time < this.flashUntil) this.setTintFill(0xffffff);
    else if (wind && Math.floor(time / 90) % 2) this.setTint(0xffa080);
    else if (this.enraged && Math.floor(time / 160) % 2) this.setTint(0xff8a7a);
    else this.clearTint();
    this.setAlpha(this.isInvulnerable(time) && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
  }

  /** The zap strip along the floor: a flickering warning, then live. */
  showZap(time, live) {
    this.zapFx.setVisible(live || Math.floor(time / 80) % 2 === 0)
      .setPosition(this.zoneX0, this.floorY).setSize(this.zoneX1 - this.zoneX0, 28).setAlpha(live ? 1 : 0.4);
    this.zapFx.tilePositionX = time * (live ? 0.5 : 0.1);
    this.zapFx.scaleY = live ? (Math.floor(time / 50) % 2 ? 1.15 : 0.9) : 0.45;
  }

  spark(x, y) {
    const img = this.scene.add.image(x, y, 'lab-spark').setDepth(6).setScale(0.6);
    this.scene.tweens.add({ targets: img, scale: 1.2, alpha: 0, angle: 90, duration: 260, onComplete: () => img.destroy() });
  }

  splash(x, y) {
    const img = this.scene.add.image(x, y, 'acid-splash').setDepth(6).setScale(0.5);
    this.scene.tweens.add({ targets: img, scale: 1.2, alpha: 0, y: y - 8, duration: 300, onComplete: () => img.destroy() });
  }

  startAttack(time, player) {
    const kind = ['flasks', 'console', 'zap', 'console', 'blobs', 'console'][this.attackIndex % 6];
    this.attackIndex += 1;
    const mid = (this.minX + this.maxX) / 2;
    if (kind === 'flasks') { SFX.cast(); this.setMode('flaskWind', this.enraged ? 400 : 650, time); }
    else if (kind === 'blobs') { SFX.rumble(); this.setMode('blobWind', 550, time); }
    else if (kind === 'zap') {
      SFX.whistle();
      this.zapSecond = false;
      if (player.x < mid) { this.zoneX0 = this.floorX0; this.zoneX1 = mid; } else { this.zoneX0 = mid; this.zoneX1 = this.floorX1; }
      this.setMode('zapWind', this.enraged ? 750 : 1000, time);
    } else {
      SFX.whistle();
      this.landX = player.x < mid ? this.maxX : this.minX;
      this.setMode('flyConsole', 8000, time);
    }
  }

  throwFlasks(time, player) {
    const n = this.enraged ? 5 : 3, flight = 0.95, g = 650;
    const list = this.projectiles.getChildren();
    let k = 0;
    for (let i = 0; i < list.length && k < n; i++) {
      const o = list[i];
      if (o.on) continue;
      const tx = Phaser.Math.Clamp(player.x + (k - (n - 1) / 2) * 64, this.floorX0 + 20, this.floorX1 - 20);
      const sx = this.x + this.dir * 20, sy = this.y - 10;
      o.on = true;
      o.setActive(true).setVisible(true);
      o.body.enable = true;
      o.body.reset(sx, sy);
      o.body.setAllowGravity(true);
      o.body.setGravityY(g);
      // aimed to come down on the floor after `flight` seconds
      o.setVelocity((tx - sx) / flight, (this.floorY - 8 - sy - 0.5 * g * flight * flight) / flight);
      o.setAngularVelocity(this.dir * 420);
      o.expireAt = time + 4000;
      k++;
    }
    SFX.shoot();
  }

  burst(o, time) {
    const x = o.x, y = o.y >= this.floorY - 8 ? this.floorY : Math.floor((o.y + 8) / TILE_SIZE) * TILE_SIZE;
    this.hideFlask(o);
    this.splash(x, y - 6);
    SFX.glass();
    for (let i = 0; i < this.puddles.length; i++) {
      const pd = this.puddles[i];
      if (pd.until) continue;
      pd.x = x; pd.y = y; pd.until = time + 1400;
      pd.img.setPosition(x, y + 2).setVisible(true).setAlpha(1);
      break;
    }
  }

  dropBlobs() {
    this.summons = this.summons.filter((s) => s.active && !s.dead);
    for (let k = 0; k < 2 && this.summons.length < 3; k++) {
      this.summons.push(this.scene.spawnBlob(this.x + (k ? 22 : -22), this.y + 30, this.floorX0 + 16, this.floorX1 - 16));
    }
    SFX.plop();
  }

  hit(time) {
    if (this.dead || !this.canBeStomped(time)) return false;
    this.health -= 1;
    SFX.stomp();
    this.invulnerableUntil = time + 1000;
    this.flashUntil = time + 120;
    this.hurtUntil = time + 700;
    this.doom = Math.max(0, this.doom - 10);
    this.scene.cameras.main.shake(150, 0.007);
    this.scene.events.emit('bossHit', this.health, this.maxHealth);
    if (this.health <= 0) { this.die(); return true; }
    if (!this.enraged && this.health <= 2) {
      this.enraged = true;
      SFX.roar();
      this.scene.cameras.main.shake(350, 0.012);
      this.scene.events.emit('bossEnraged');
    }
    this.setMode('hover', this.pauseMs, time);   // takes off again
    return true;
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.zapFx.destroy();
    this.projectiles.getChildren().forEach((o) => this.hideFlask(o));
    this.puddles.forEach((pd) => pd.img.destroy());
    this.summons.forEach((s) => { if (s.active && !s.dead) s.stomp(); });
    this.clearTint();
    this.setAlpha(1).setTexture('prof-hurt');
    SFX.gameover(); SFX.boom();
    // the pod sputters and spins away out of the chamber
    this.scene.tweens.add({
      targets: this, angle: 540, x: this.x - this.dir * 140, y: this.y - 380, scale: 0.4, alpha: 0, duration: 1600, ease: 'Quad.easeIn',
      onComplete: () => {
        this.scene.events.emit('bossDefeated');
        this.destroy();
      },
    });
  }
}

// ---------------------------------------------------------------- Stage 10 decor helper (cell coords)
// orbit:    'torch' -> beacon, 'window' -> porthole (on a module), 'satellite', 'antenna', 'solar'
// moon:     'lander', 'flag', 'dish', 'rock', 'rock-small' (standing on the cell's floor), 'window'
// mooncave: 'torch' -> glowing crystal, 'glyph' -> crystal vein in the rock
// lab:      'torch' -> lamp, 'glyph' -> specimen tube, 'console', 'doom' (Doomsday Ray), 'earthwin'
function spawnStage10Decor(scene, theme, type, col, row) {
  const x = col * TILE_SIZE + 16, y = row * TILE_SIZE + 16, floorY = (row + 1) * TILE_SIZE;
  const pulse = (img, from, ms) => scene.tweens.add({ targets: img, alpha: { from, to: 1 }, duration: ms + ((col * 37 + row * 11) % 500), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  if (type === 'window') { scene.add.image(x, y, 'porthole').setDepth(1); return; }
  if (theme === 'orbit') {
    if (type === 'torch') {
      scene.add.image(x, floorY + 1, 'beacon').setOrigin(0.5, 1).setDepth(-2);
      const light = scene.add.image(x, floorY - 27, 'beacon-light').setDepth(-1).setBlendMode(Phaser.BlendModes.ADD);
      scene.tweens.add({ targets: light, alpha: { from: 0.15, to: 1 }, duration: 500, yoyo: true, repeat: -1, hold: 300 });
    } else if (type === 'satellite') {
      const img = scene.add.image(x, y, 'satellite').setDepth(-6).setAlpha(0.85);
      scene.tweens.add({ targets: img, angle: { from: -6, to: 6 }, duration: 5000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } else if (type === 'antenna') scene.add.image(x, floorY + 1, 'antenna').setOrigin(0.5, 1).setDepth(-2);
    else if (type === 'solar') scene.add.image(x, y, 'solar-array').setDepth(-6).setAlpha(0.8);
  } else if (theme === 'moon') {
    const img = scene.add.image(x, floorY + 3, `moon-${type}`).setOrigin(0.5, 1).setDepth(-2);
    if (type === 'flag') scene.tweens.add({ targets: img, scaleX: { from: 1, to: 0.94 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (type === 'dish') scene.tweens.add({ targets: img, angle: { from: -4, to: 4 }, duration: 3600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  } else if (theme === 'mooncave') {
    if (type === 'torch') {
      pulse(scene.add.image(x, y, 'crystal-glow-moon').setDepth(-3).setBlendMode(Phaser.BlendModes.ADD), 0.5, 1300);
      scene.add.image(x, y + 2, 'moon-crystal').setDepth(-2);
    } else if (type === 'glyph') scene.add.image(x, y, 'cave-vein').setDepth(-3).setAlpha(0.9);
  } else if (theme === 'lab') {
    if (type === 'torch') scene.add.image(x, y, 'lab-lamp').setDepth(-3);
    else if (type === 'glyph') pulse(scene.add.image(x, y + 8, 'specimen-tube').setDepth(-2), 0.85, 1500);
    else if (type === 'console') scene.add.image(x, floorY + 1, 'lab-console').setOrigin(0.5, 1).setDepth(-2);
    else if (type === 'doom') pulse(scene.add.image(x, floorY + 1, 'doom-cannon').setOrigin(0.5, 1).setDepth(-4), 0.8, 900);
    else if (type === 'earthwin') scene.add.image(x, y, 'earth-window').setDepth(-6);
  }
}

// ---------------------------------------------------------------- castle decor helper (cell coords)
// 'torch' (the pyramid torch), 'glyph' -> red banner, 'urn' -> crates, 'window', 'flag' (roof)
function spawnCastleDecor(scene, type, col, row) {
  const x = col * TILE_SIZE + 16, y = row * TILE_SIZE + 16;
  if (type === 'torch') { spawnPyramidDecor(scene, 'torch', col, row); return; }
  if (type === 'glyph') {
    const img = scene.add.image(x, y - 6, 'banner').setOrigin(0.5, 0.2).setDepth(-3);
    scene.tweens.add({ targets: img, angle: { from: -1.5, to: 1.5 }, duration: 2400 + ((col * 37 + row * 11) % 700), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  } else if (type === 'window') {
    scene.add.image(x, y + 4, 'castle-window').setDepth(-3);
  } else if (type === 'urn') {
    scene.add.image(x, (row + 1) * TILE_SIZE + 1, 'crates').setOrigin(0.5, 1).setDepth(-2);
  } else if (type === 'flag') {
    const img = scene.add.image(x - 2, (row + 1) * TILE_SIZE + 2, 'castle-flag').setOrigin(0.1, 1).setDepth(-2);
    scene.tweens.add({ targets: img, scaleX: { from: 1, to: 0.9 }, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

// ---------------------------------------------------------------- mountain decor helper (cell coords)
// pine / pine-small / rock-snow / snowman / sign-ski / flag-summit, standing on the cell's floor
function spawnMountainDecor(scene, type, col, row) {
  const img = scene.add.image(col * TILE_SIZE + 16, (row + 1) * TILE_SIZE + 3, type).setOrigin(0.5, 1).setDepth(-2);
  if (type === 'flag-summit') scene.tweens.add({ targets: img, scaleX: { from: 1, to: 0.92 }, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return img;
}

// ---------------------------------------------------------------- ice cave decor helper (cell coords)
// 'torch' -> glowing crystal cluster, 'glyph' -> frost pattern on the wall, 'urn' -> snow pile
function spawnIceDecor(scene, type, col, row) {
  const x = col * TILE_SIZE + 16, y = row * TILE_SIZE + 16;
  if (type === 'torch') {
    const glow = scene.add.image(x, y, 'crystal-glow').setDepth(-3).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: glow, alpha: { from: 0.6, to: 1 }, duration: 1400 + ((col * 37 + row * 11) % 600), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.add.image(x, y + 2, 'crystal').setDepth(-2);
  } else if (type === 'glyph') {
    scene.add.image(x, y, 'frost').setDepth(-3).setAlpha(0.85);
  } else if (type === 'urn') {
    scene.add.image(x, (row + 1) * TILE_SIZE + 2, 'snowpile').setOrigin(0.5, 1).setDepth(-2);
  }
}

// ---------------------------------------------------------------- river decor helper (cell coords)
function spawnRiverDecor(scene, type, col, row) {
  const x = col * TILE_SIZE + 16, y = (row + 1) * TILE_SIZE;
  const img = scene.add.image(x, y + 2, type).setOrigin(0.5, 1).setDepth(-2);
  if (type === 'reeds' || type === 'cattail') {
    scene.tweens.add({ targets: img, angle: { from: -3, to: 3 }, duration: 1400 + ((col * 53) % 600), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  return img;
}

// ---------------------------------------------------------------- pyramid decor helper (cell coords)
function spawnPyramidDecor(scene, type, col, row) {
  const x = col * TILE_SIZE + 16, y = row * TILE_SIZE + 16;
  if (type === 'torch') {
    scene.add.image(x, y, 'torch-glow').setDepth(-3).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.9);
    scene.add.image(x, y + 4, 'torch').setDepth(-2);
    const flame = scene.add.image(x, y - 10, 'torch-flame').setOrigin(0.5, 0.9).setDepth(-2);
    scene.tweens.add({
      targets: flame, scaleY: { from: 0.85, to: 1.12 }, scaleX: { from: 1.05, to: 0.92 },
      duration: 140 + ((col * 37 + row * 11) % 90), yoyo: true, repeat: -1,
    });
  } else if (type === 'glyph') {
    scene.add.image(x, y, 'glyph').setDepth(-3).setAlpha(0.9);
  } else if (type === 'urn') {
    scene.add.image(x, (row + 1) * TILE_SIZE, 'urn').setOrigin(0.5, 1).setDepth(-2);
  }
}

// ---------------------------------------------------------------- desert decor helper
function spawnDesertDecor(scene, type, x, groundY, scale) {
  const key = { cactus: 'cactus-1', 'cactus-small': 'cactus-2', skull: 'skull', bones: 'bones',
    pillar: 'pillar', 'pillar-broken': 'pillar-broken', palm: 'palm' }[type];
  const img = scene.add.image(x, groundY + (type === 'bones' || type === 'skull' ? 2 : 0), key)
    .setOrigin(0.5, 1).setScale(scale || 1).setDepth(-2);
  if (type === 'palm' || type === 'cactus' || type === 'cactus-small') {
    scene.tweens.add({
      targets: img, angle: { from: type === 'palm' ? -2 : -0.8, to: type === 'palm' ? 2 : 0.8 },
      duration: 2200 + ((x * 7) % 900), yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }
  return img;
}

// ---------------------------------------------------------------- Coin
class Coin extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'coin-1');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.moves = false;
    this.setSize(14, 14);
    this.baseY = y;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(time) {
    if (!this.active || !this.body || !this.body.enable) return; // skip bob once collect() takes over `y`
    this.y = this.baseY + Math.sin(time / 260 + this.phase) * 3;
    this.body.reset(this.x, this.y);
    const f = Math.floor(time / 110 + this.phase * 10) % 4;
    this.setTexture(`coin-${f + 1}`);
  }

  collect() {
    SFX.coin();
    this.scene.tweens.add({ targets: this, y: this.y - 14, alpha: 0, duration: 220, onComplete: () => this.destroy() });
    this.body.enable = false;
  }
}

// ---------------------------------------------------------------- Fruit
const FRUIT_TYPES = ['apple', 'banana', 'cherry'];

// ---------------------------------------------------------------- Treasure (gems, crowns, pearls, chests)
// Optional high-value pickup: bobs, glints now and then, and pops up its score.
class Treasure extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type) {
    super(scene, x, y, { crown: 'crown-treasure', chest: 'chest-treasure', pearl: 'pearl-treasure', goblet: 'goblet-treasure' }[type] || `gem-${type}`);
    this.scene = scene;
    this.type = type;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.moves = false;
    this.setSize(18, 16);
    this.setDepth(1);
    this.baseY = y;
    this.phase = (x * 0.37) % (Math.PI * 2);
    this.glint = scene.add.image(x + 6, y - 6, 'twinkle').setDepth(2).setAlpha(0);
  }

  update(time) {
    if (!this.active || !this.body || !this.body.enable) return;
    this.y = this.baseY + Math.sin(time / 350 + this.phase) * 3;
    this.body.reset(this.x, this.y);
    // a short glint every ~1.6 s
    const t = (time + this.phase * 300) % 1600;
    this.glint.setPosition(this.x + 6, this.y - 6).setAlpha(t < 220 ? Math.sin((t / 220) * Math.PI) : 0)
      .setScale(t < 220 ? 0.6 + (t / 220) * 0.6 : 0.6);
  }

  collect() {
    const info = TREASURES[this.type];
    SFX.treasure();
    this.body.enable = false;
    this.glint.destroy();
    const label = this.scene.add.text(this.x, this.y - 12, `+${info.score}`, {
      fontFamily: 'monospace', fontSize: '16px', color: '#ffe066', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(1000);
    this.scene.tweens.add({ targets: label, y: label.y - 36, alpha: 0, duration: 900, onComplete: () => label.destroy() });
    this.scene.tweens.add({ targets: this, y: this.y - 18, scale: 1.6, alpha: 0, duration: 320, onComplete: () => this.destroy() });
    return info;
  }
}

class Fruit extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type) {
    super(scene, x, y, `fruit-${type}`);
    this.scene = scene;
    this.type = type;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.moves = false;
    this.setSize(16, 16);
    this.baseY = y;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(time) {
    if (!this.active || !this.body || !this.body.enable) return; // skip bob once collect() takes over `y`
    this.y = this.baseY + Math.sin(time / 300 + this.phase) * 3;
    this.body.reset(this.x, this.y);
  }

  collect() {
    SFX.coin();
    this.scene.tweens.add({ targets: this, y: this.y - 14, alpha: 0, scale: 1.3, duration: 220, onComplete: () => this.destroy() });
    this.body.enable = false;
  }
}

// ---------------------------------------------------------------- Mushroom power-up
class Mushroom extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'mushroom');
    this.scene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.moves = false;
    this.setSize(20, 18);
    this.baseY = y;
  }

  update(time) {
    if (!this.active || !this.body || !this.body.enable) return; // skip bob once collect() takes over `y`
    this.y = this.baseY + Math.sin(time / 400) * 2;
    this.body.reset(this.x, this.y);
  }

  collect() {
    SFX.powerup();
    this.scene.tweens.add({ targets: this, scale: 1.4, alpha: 0, duration: 250, onComplete: () => this.destroy() });
    this.body.enable = false;
  }
}

// ---------------------------------------------------------------- helpers: tree
function spawnTree(scene, x, y, scale) {
  const key = Math.random() < 0.5 ? 'tree-1' : 'tree-2';
  const img = scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale);
  scene.tweens.add({
    targets: img,
    angle: { from: -2.5, to: 2.5 },
    duration: 1800 + Math.random() * 800,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
    delay: Math.random() * 500,
  });
  return img;
}
