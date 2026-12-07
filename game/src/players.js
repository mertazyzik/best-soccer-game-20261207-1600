// Players: position, movement, stamina, kicking, and the dribble that keeps
// the ball glued to a runner's feet. One class for both teams; the AI in
// ai.js only sets each player's desired movement each frame.
import { PITCH, TUNING, TEAMS } from './config.js';
import { clamp, dist, angleTo } from './random.js';

let NEXT_ID = 1;

export class Player {
  constructor(teamKey, role, anchor, number) {
    this.id = NEXT_ID++;
    this.team = teamKey;
    this.role = role;           // 'GK' | 'DF' | 'MF' | 'FW'
    this.anchor = anchor;       // {x, y} formation fractions
    this.number = number;       // shirt number
    this.x = 0; this.y = 0;
    this.vx = 0; this.vy = 0;
    this.facing = teamKey === 'home' ? 0 : Math.PI; // direction the player looks
    this.stamina = TUNING.staminaMax;
    this.kickCooldown = 0;
    this.hasBall = false;       // currently dribbling
    this.sprinting = false;
    this.celebrating = 0;       // frames left of a goal celebration hop
    this.knocked = 0;           // frames of being knocked down by a hard shot
    this.homePosition();
  }

  get teamDef() { return TEAMS[this.team]; }

  homePosition() {
    const dir = this.team === 'home' ? 1 : -1;
    const fx = this.team === 'home' ? this.anchor.x : 1 - this.anchor.x;
    this.x = PITCH.x + fx * PITCH.w;
    this.y = PITCH.y + this.anchor.y * PITCH.h;
    this.facing = dir > 0 ? 0 : Math.PI;
  }

  // Formation spot, shifted toward the ball so the team shape follows play.
  anchorPosition(ball) {
    const dir = this.team === 'home' ? 1 : -1;
    const fx = this.team === 'home' ? this.anchor.x : 1 - this.anchor.x;
    let ax = PITCH.x + fx * PITCH.w;
    let ay = PITCH.y + this.anchor.y * PITCH.h;
    if (this.role !== 'GK') {
      // The whole shape leans toward the ball: midfielders most, defenders least.
      const lean = this.role === 'MF' ? 0.22 : this.role === 'FW' ? 0.16 : 0.08;
      ax += (ball.x - (PITCH.x + PITCH.w / 2)) * lean;
      ay += (ball.y - (PITCH.y + PITCH.h / 2)) * lean * 0.5;
    } else {
      // The keeper shuffles along his line, tracking the ball's height.
      ax = PITCH.x + (this.team === 'home' ? 26 : PITCH.w - 26);
      ay = clamp(ball.y, PITCH.y + 90, PITCH.y + PITCH.h - 90);
    }
    return { x: clamp(ax, PITCH.x + 16, PITCH.x + PITCH.w - 16), y: clamp(ay, PITCH.y + 16, PITCH.y + PITCH.h - 16) };
  }

  // Move toward a target point at up to `speed`, with stamina for sprinting.
  moveToward(tx, ty, speed, sprint) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) { this.vx = 0; this.vy = 0; return; }
    const wantSprint = sprint && this.stamina > 1 && d > 24;
    const sp = wantSprint ? TUNING.sprintSpeed : speed;
    this.sprinting = wantSprint;
    if (wantSprint) this.stamina = Math.max(0, this.stamina - TUNING.staminaDrain);
    else this.stamina = Math.min(TUNING.staminaMax, this.stamina + TUNING.staminaRegen);
    const step = Math.min(sp, d);
    this.vx = (dx / d) * step;
    this.vy = (dy / d) * step;
    this.x += this.vx; this.y += this.vy;
    this.facing = Math.atan2(this.vy, this.vx);
    this.keepInPitch();
  }

  moveVector(mx, my, sprint) {
    const len = Math.hypot(mx, my);
    if (len < 0.01) { this.vx = 0; this.vy = 0; this.sprinting = false; this.stamina = Math.min(TUNING.staminaMax, this.stamina + TUNING.staminaRegen); return; }
    const wantSprint = sprint && this.stamina > 1;
    this.sprinting = wantSprint;
    const sp = wantSprint ? TUNING.sprintSpeed : TUNING.walkSpeed;
    if (wantSprint) this.stamina = Math.max(0, this.stamina - TUNING.staminaDrain);
    else this.stamina = Math.min(TUNING.staminaMax, this.stamina + TUNING.staminaRegen);
    this.vx = (mx / len) * sp; this.vy = (my / len) * sp;
    this.x += this.vx; this.y += this.vy;
    this.facing = Math.atan2(this.vy, this.vx);
    this.keepInPitch();
  }

  keepInPitch() {
    // Outfield players stay on the pitch; the keeper may step into his box only.
    const m = TUNING.playerRadius;
    this.x = clamp(this.x, PITCH.x - 4 + m, PITCH.x + PITCH.w + 4 - m);
    this.y = clamp(this.y, PITCH.y + m, PITCH.y + PITCH.h - m);
  }

  nearBall(ball, radius) { return dist(this.x, this.y, ball.x, ball.y) < radius; }

  // Kick the ball in a direction. Returns true when the kick connected.
  kick(ball, angle, power, sound) {
    if (this.kickCooldown > 0) return false;
    if (!this.nearBall(ball, TUNING.tackleRadius)) return false;
    ball.kick(angle, power, this.team);
    this.kickCooldown = TUNING.kickCooldownFrames;
    this.hasBall = false;
    if (sound) sound.kick(power);
    return true;
  }

  // Keep the ball at the runner's feet while dribbling.
  dribble(ball) {
    if (!this.hasBall) return;
    const bx = this.x + Math.cos(this.facing) * (TUNING.playerRadius + TUNING.ballRadius - 2);
    const by = this.y + Math.sin(this.facing) * (TUNING.playerRadius + TUNING.ballRadius - 2);
    ball.x += (bx - ball.x) * 0.45;
    ball.y += (by - ball.y) * 0.45;
    ball.vx *= 0.6; ball.vy *= 0.6;
    ball.lastTouch = this.team;
  }

  tick() {
    if (this.kickCooldown > 0) this.kickCooldown--;
    if (this.celebrating > 0) this.celebrating--;
    if (this.knocked > 0) this.knocked--;
  }
}
