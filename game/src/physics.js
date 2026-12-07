// The ball: position, velocity, friction, bounces off the pitch walls and
// posts, and goal detection. The pitch boundary is the only thing the ball
// collides with here; players kick it through players.js.
import { PITCH, GOAL, TUNING } from './config.js';
import { clamp } from './random.js';

export class Ball {
  constructor() {
    this.reset();
  }

  reset(x, y) {
    this.x = x ?? (PITCH.x + PITCH.w / 2);
    this.y = y ?? (PITCH.y + PITCH.h / 2);
    this.vx = 0; this.vy = 0;
    this.spin = 0;      // visual roll angle
    this.lastTouch = null; // 'home' | 'away' | null
    this.inGoal = null;    // set to the scoring team key when a goal happens
  }

  get speed() { return Math.hypot(this.vx, this.vy); }

  kick(angle, power, team) {
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.lastTouch = team;
  }

  step(sound) {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= TUNING.ballFriction;
    this.vy *= TUNING.ballFriction;
    if (Math.abs(this.vx) < 0.05) this.vx = 0;
    if (Math.abs(this.vy) < 0.05) this.vy = 0;
    this.spin += this.speed * 0.03;

    const r = TUNING.ballRadius;
    const top = PITCH.y + r, bottom = PITCH.y + PITCH.h - r;
    const left = PITCH.x + r, right = PITCH.x + PITCH.w - r;
    const goalTop = PITCH.y + (PITCH.h - GOAL.mouth) / 2;
    const goalBottom = PITCH.y + (PITCH.h + GOAL.mouth) / 2;

    // Goal posts: small circles at the mouth corners that the ball pings off.
    for (const [px, py] of [
      [PITCH.x, goalTop], [PITCH.x, goalBottom],
      [PITCH.x + PITCH.w, goalTop], [PITCH.x + PITCH.w, goalBottom],
    ]) {
      const dx = this.x - px, dy = this.y - py;
      const d = Math.hypot(dx, dy);
      const min = r + GOAL.post;
      if (d > 0 && d < min) {
        const nx = dx / d, ny = dy / d;
        this.x = px + nx * min; this.y = py + ny * min;
        const dot = this.vx * nx + this.vy * ny;
        if (dot < 0) {
          this.vx -= 2 * dot * nx; this.vy -= 2 * dot * ny;
          this.vx *= 0.8; this.vy *= 0.8;
          if (sound) sound.post();
        }
      }
    }

    // Side lines (top and bottom of the pitch): the ball leaves the pitch
    // and the game restarts with a throw-in.
    if (this.y < top || this.y > bottom) return 'out';
    // End lines: a goal when the ball crosses inside a goal mouth, else the
    // ball leaves the pitch and the game restarts with a goal kick.
    const inMouth = this.y > goalTop && this.y < goalBottom;
    if (this.x < left) {
      if (inMouth) { this.inGoal = 'away'; return 'goal'; } // away scores in the left goal
      return 'out';
    }
    if (this.x > right) {
      if (inMouth) { this.inGoal = 'home'; return 'goal'; } // home scores in the right goal
      return 'out';
    }
    return null;
  }

  // Where the ball left the pitch, for restarts: 'throw' | 'goalKick' | null.
  // Only called when the ball is out of the pitch and not a goal.
  outOfBounds() {
    const r = TUNING.ballRadius;
    if (this.y <= PITCH.y + r || this.y >= PITCH.y + PITCH.h - r) return 'throw';
    if (this.x <= PITCH.x + r || this.x >= PITCH.x + PITCH.w - r) return 'goalKick';
    return null;
  }

  clampToPitch() {
    this.x = clamp(this.x, PITCH.x + TUNING.ballRadius, PITCH.x + PITCH.w - TUNING.ballRadius);
    this.y = clamp(this.y, PITCH.y + TUNING.ballRadius, PITCH.y + PITCH.h - TUNING.ballRadius);
  }
}
