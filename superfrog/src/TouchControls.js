// ============================================================================
// TouchControls.js — on-screen d-pad (◀ ▶ ▲ ▼) + jump button, touch devices only.
//
// Multi-touch: Phaser tracks only one touch pointer by default, so we enable
// extra pointers and, every frame, read the controls from ALL fingers currently
// down (instead of per-button pointerdown/up events). Holding ◀ and tapping ⤒
// jumps left; ▲ / ▼ climb ladders.
//
// Zones, not small circles: on a phone the 960×540 canvas is scaled down a lot,
// so the drawn buttons are tiny. Any finger in the lower-left part of the screen
// steers by its direction from the d-pad centre (a thumb can slide around freely
// and diagonals work on ladders), and any finger in the lower-right part jumps.
// ============================================================================

const TOUCH_POINTERS = 5;   // fingers tracked at once (the mouse pointer counts as one more)

class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.state = { left: false, right: false, up: false, down: false, jump: false };
    this.active = !!(scene.sys.game.device.input.touch);
    this.arrows = [];
    if (!this.active) return;

    // pointers live on the game's InputManager, so only add the missing ones (scenes restart often)
    const missing = TOUCH_POINTERS + 1 - scene.input.manager.pointersTotal;
    if (missing > 0) scene.input.addPointer(missing);

    const { width, height } = scene.scale;
    const fix = (o, d) => o.setScrollFactor(0).setDepth(d);
    const label = (x, y, txt, size) => fix(scene.add.text(x, y, txt, {
      fontFamily: 'monospace', fontSize: size, color: '#ffffff',
    }).setOrigin(0.5), 1001);

    // ---- d-pad (left thumb) ----
    const pad = this.pad = { x: 122, y: height - 112, dead: 18 };
    this.zoneTop = height * 0.3;                 // fingers above this line are ignored (HUD, ⏸)
    this.padMaxX = width * 0.42;                 // left zone: x < padMaxX
    this.jumpMinX = width * 0.58;                // right zone: x > jumpMinX
    fix(scene.add.circle(pad.x, pad.y, 92, 0xffffff, 0.1), 1000);
    const off = 58, r = 30;
    for (const [dx, dy, txt, key] of [[-off, 0, '◀', 'left'], [off, 0, '▶', 'right'], [0, -off, '▲', 'up'], [0, off, '▼', 'down']]) {
      const circle = fix(scene.add.circle(pad.x + dx, pad.y + dy, r, 0xffffff, 0.25), 1000);
      label(pad.x + dx, pad.y + dy, txt, '22px');
      this.arrows.push({ key, circle });
    }

    // ---- jump (right thumb) ----
    const jx = width - 84, jy = height - 96;
    this.jumpCircle = fix(scene.add.circle(jx, jy, 46, 0xffffff, 0.25), 1000);
    label(jx, jy, '⤒', '30px');
  }

  /** Current control state from every finger that is down (no allocations). */
  getState() {
    const st = this.state;
    if (!this.active) return st;
    st.left = false; st.right = false; st.up = false; st.down = false; st.jump = false;
    const manager = this.scene.input.manager;
    const pointers = manager.pointers;
    const pad = this.pad;
    for (let i = 0; i < pointers.length; i++) {
      const p = pointers[i];
      // skip the mouse pointer: a stray emulated mouse press could otherwise stick a control "on"
      if (!p.isDown || p === manager.mousePointer || p.y < this.zoneTop) continue;
      if (p.x < this.padMaxX) {
        const dx = p.x - pad.x, dy = p.y - pad.y;
        const ax = Math.abs(dx), ay = Math.abs(dy);
        // ~50° wedges around each axis, so a slightly-off thumb still walks
        // straight, while a clear diagonal (e.g. up+left on a ladder) gives both
        if (ax > pad.dead && ax >= ay * 0.85) { if (dx < 0) st.left = true; else st.right = true; }
        if (ay > pad.dead && ay >= ax * 0.85) { if (dy < 0) st.up = true; else st.down = true; }
      } else if (p.x > this.jumpMinX) {
        st.jump = true;
      }
    }
    for (let a = 0; a < this.arrows.length; a++) {
      const arrow = this.arrows[a];
      arrow.circle.setFillStyle(0xffffff, st[arrow.key] ? 0.5 : 0.25);
    }
    this.jumpCircle.setFillStyle(0xffffff, st.jump ? 0.5 : 0.25);
    return st;
  }

  /** Forget everything held (e.g. after the pause menu). */
  reset() {
    const st = this.state;
    st.left = false; st.right = false; st.up = false; st.down = false; st.jump = false;
  }
}
