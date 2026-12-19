// ============================================================================
// TouchControls.js — on-screen left/right/jump buttons, touch devices only.
//
// Multi-touch: Phaser tracks only one touch pointer by default, so holding an
// arrow used to block the jump button. We enable extra pointers and, every
// frame, read the buttons from ALL fingers currently down (instead of per-button
// pointerdown/up events). Holding ◀ and tapping ⤒ jumps left, and a finger can
// slide from ◀ to ▶ without lifting.
// ============================================================================

const TOUCH_POINTERS = 4;   // fingers tracked at once (the mouse pointer counts as one more)

class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.state = { left: false, right: false, jump: false };
    this.active = !!(scene.sys.game.device.input.touch);
    this.buttons = [];
    if (!this.active) return;

    // pointers live on the game's InputManager, so only add the missing ones (scenes restart often)
    const missing = TOUCH_POINTERS + 1 - scene.input.manager.pointersTotal;
    if (missing > 0) scene.input.addPointer(missing);

    const { width, height } = scene.scale;
    const r = 32;
    const mk = (x, y, label, key) => {
      const circle = scene.add.circle(x, y, r, 0xffffff, 0.25).setScrollFactor(0).setDepth(1000);
      scene.add.text(x, y, label, { fontFamily: 'monospace', fontSize: '22px', color: '#ffffff' })
        .setOrigin(0.5).setScrollFactor(0).setDepth(1001);
      // a slightly bigger hit circle than the drawn one, so near-misses still count
      this.buttons.push({ x, y, hitR2: (r * 1.35) * (r * 1.35), key, circle });
    };

    mk(50, height - 60, '◀', 'left');
    mk(130, height - 60, '▶', 'right');
    mk(width - 60, height - 60, '⤒', 'jump');
  }

  /** Current button state from every finger that is down (no allocations). */
  getState() {
    if (!this.active) return this.state;
    const st = this.state;
    st.left = false; st.right = false; st.jump = false;
    const pointers = this.scene.input.manager.pointers;
    for (let i = 0; i < pointers.length; i++) {
      const p = pointers[i];
      if (!p.isDown) continue;
      for (let b = 0; b < this.buttons.length; b++) {
        const btn = this.buttons[b];
        const dx = p.x - btn.x, dy = p.y - btn.y;
        if (dx * dx + dy * dy <= btn.hitR2) st[btn.key] = true;
      }
    }
    for (let b = 0; b < this.buttons.length; b++) {
      const btn = this.buttons[b];
      btn.circle.setFillStyle(0xffffff, st[btn.key] ? 0.45 : 0.25);
    }
    return st;
  }
}
