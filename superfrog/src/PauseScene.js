// ============================================================================
// PauseScene.js — overlay launched on top of a paused MainScene.
//   RESUME        (also Esc / P)
//   QUIT TO MENU  -> StartScene
// Keyboard (arrows/W/S, Enter/Space) and mouse/touch both work.
// ============================================================================

class PauseScene extends Phaser.Scene {
  constructor() { super('PauseScene'); }

  init(data) {
    this.levelLabel = data && data.levelLabel ? data.levelLabel : '';
  }

  create() {
    const { width, height } = this.scale;
    // ignore the very key press that opened the pause menu
    this.readyAt = this.time.now + 150;

    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    this.add.text(width / 2, height / 2 - 110, 'PAUSED', {
      fontFamily: 'monospace', fontSize: '48px', color: '#ffe066', stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5);
    if (this.levelLabel) {
      this.add.text(width / 2, height / 2 - 62, this.levelLabel, {
        fontFamily: 'monospace', fontSize: '18px', color: '#ffffff',
      }).setOrigin(0.5);
    }

    this.items = [
      { label: 'RESUME', action: () => this.resumeGame() },
      { label: 'QUIT TO MENU', action: () => this.quitToMenu() },
    ];
    this.selected = 0;
    this.texts = this.items.map((item, i) => {
      const t = this.add.text(width / 2, height / 2 + i * 56, item.label, {
        fontFamily: 'monospace', fontSize: '32px', color: '#ffffff', stroke: '#000000', strokeThickness: 6,
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      t.on('pointerover', () => this.select(i));
      t.on('pointerdown', () => { this.select(i); item.action(); });
      return t;
    });
    this.pointer = this.add.text(0, 0, '▶', {
      fontFamily: 'monospace', fontSize: '28px', color: '#ffe066', stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5);
    this.select(0);

    this.add.text(width / 2, height - 40, 'ESC / P resume · ↑/↓ choose · ENTER select', {
      fontFamily: 'monospace', fontSize: '14px', color: '#ffffffcc',
    }).setOrigin(0.5);

    this.input.keyboard.on('keydown', (e) => {
      if (this.time.now < this.readyAt) return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') this.resumeGame();
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.select((this.selected + 1) % 2);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.select((this.selected + 1) % 2);
      else if (e.key === 'Enter' || e.key === ' ') this.items[this.selected].action();
    });
  }

  select(i) {
    if (i !== this.selected) SFX.blip();
    this.selected = i;
    this.texts.forEach((t, j) => t.setColor(j === i ? '#ffe066' : '#ffffff'));
    const t = this.texts[i];
    this.pointer.setPosition(t.x - t.width / 2 - 30, t.y);
  }

  resumeGame() {
    SFX.blip();
    this.scene.resume('MainScene');
    this.scene.stop();
  }

  quitToMenu() {
    SFX.blip();
    this.scene.stop('MainScene');
    this.scene.start('StartScene');
  }
}
