// ============================================================================
// GameOverScene.js — shown on death or on reaching the exit door; restarts level.
// ============================================================================

class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOverScene'); }

  init(data) {
    this.won = !!data.win;
    this.score = data.score || 0;
    this.startScore = data.startScore || 0;
    this.newHighScore = !!data.newHighScore;
    this.levelNumber = data.levelNumber || '';
    this.levelIndex = data.levelIndex || 0;
    this.hasNext = !!data.hasNext;
    this.nextLevelIndex = data.nextLevelIndex;
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(this.won ? '#1c3d1c' : '#3d1c1c');
    const allComplete = this.won && !this.hasNext;

    const title = this.won ? `LEVEL ${this.levelNumber} COMPLETE!` : 'GAME OVER';
    this.add.text(width / 2, height / 2 - 60, title, {
      fontFamily: 'monospace', fontSize: '40px', color: this.won ? '#8fff8f' : '#ff8f8f',
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2, `Score: ${this.score}${allComplete ? '  —  You beat the game!' : ''}`, {
      fontFamily: 'monospace', fontSize: '22px', color: '#ffffff',
    }).setOrigin(0.5);
    const hi = this.add.text(width / 2, height / 2 - 112, this.newHighScore ? 'NEW HIGH SCORE!' : `HIGH SCORE: ${HighScore.best}`, {
      fontFamily: 'monospace', fontSize: this.newHighScore ? '26px' : '18px', color: '#ffe066', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5);
    if (this.newHighScore) this.tweens.add({ targets: hi, scaleX: 1.12, scaleY: 1.12, duration: 420, yoyo: true, repeat: -1 });

    // reveal the cheat code of the level the player just unlocked
    const nextNumber = this.won && this.hasNext ? LEVEL_NUMBERS[this.nextLevelIndex] : null;
    const nextCode = nextNumber && LEVEL_CHEAT_CODES[nextNumber];
    if (nextCode) {
      this.add.text(width / 2, height / 2 + 44, `CODE FOR LEVEL ${nextNumber}: ${nextCode}`, {
        fontFamily: 'monospace', fontSize: '22px', color: '#ffe066', stroke: '#000000', strokeThickness: 4,
      }).setOrigin(0.5);
    }

    const btnLabel = this.won && this.hasNext
      ? '[ Press SPACE / Tap for Next Level ]'
      : allComplete
        ? '[ Press SPACE / Tap for Main Menu ]'
        : '[ Press SPACE / Tap to Retry ]';
    const btn = this.add.text(width / 2, height / 2 + (nextCode ? 96 : 60), btnLabel, {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffe066',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.tweens.add({ targets: btn, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });

    // Esc (or tapping MAIN MENU) leaves to the start screen
    const menuBtn = allComplete ? null : this.add.text(width / 2, btn.y + 40, '[ ESC / Tap here for Main Menu ]', {
      fontFamily: 'monospace', fontSize: '16px', color: '#ffffff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const targetLevelIndex = this.won && this.hasNext ? this.nextLevelIndex : this.levelIndex;
    let leaving = false;
    const go = (toMenu) => {
      if (leaving) return;
      leaving = true;
      if (toMenu || allComplete) this.scene.start('StartScene');
      // next level: keep the score; retry: back to the score this level started with
      else this.scene.start('MainScene', { levelIndex: targetLevelIndex, score: this.won ? this.score : this.startScore });
    };
    this.input.keyboard.once('keydown-SPACE', () => go(false));
    this.input.keyboard.once('keydown-ESC', () => go(true));
    this.input.once('pointerdown', (pointer, over) => go(!!menuBtn && over.includes(menuBtn)));
  }
}
