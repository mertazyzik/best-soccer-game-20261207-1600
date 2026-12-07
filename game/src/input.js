// Keyboard + mouse input, plus a virtual pad the headless playtest and the
// attract-mode demo drive through the same interface as a real player.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, rightClicked: false, inside: false };
    this.virtual = null; // {dx, dy, sprint, shoot, pass, shootAt:{x,y}} or null
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.justPressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onBlur = () => { this.keys.clear(); this.justPressed.clear(); };
    this._onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.inside = true;
    };
    this._onMouseDown = (e) => {
      if (e.button === 0) this.mouse.clicked = true;
      if (e.button === 2) this.mouse.rightClicked = true;
    };
    this._onContext = (e) => e.preventDefault();
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    canvas.addEventListener('contextmenu', this._onContext);
  }

  // Movement vector from WASD or arrow keys, normalised.
  moveVector() {
    if (this.virtual) return { x: this.virtual.dx || 0, y: this.virtual.dy || 0 };
    let x = 0, y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  get sprint() {
    if (this.virtual) return !!this.virtual.sprint;
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }
  get shootHeld() {
    if (this.virtual) return !!this.virtual.shoot;
    return this.keys.has('Space');
  }
  get shootAt() { // mouse aim point when the player clicked, else null
    if (this.virtual && this.virtual.shootAt) return this.virtual.shootAt;
    if (this.mouse.clicked) return { x: this.mouse.x, y: this.mouse.y };
    return null;
  }
  get passPressed() {
    if (this.virtual) return !!this.virtual.pass;
    return this.justPressed.has('KeyX') || this.mouse.rightClicked;
  }
  get shootPressed() { return this.justPressed.has('Space'); }

  consumeClick() { this.mouse.clicked = false; this.mouse.rightClicked = false; }

  wasPressed(code) { return this.justPressed.has(code); }

  // Called at the end of each frame: justPressed only lives one frame.
  endFrame() { this.justPressed.clear(); this.consumeClick(); }

  setVirtual(v) { this.virtual = v; }
  clearVirtual() { this.virtual = null; }
}
