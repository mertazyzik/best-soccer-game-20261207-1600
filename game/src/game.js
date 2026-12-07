// EMBER CUP — the match itself: phases, kickoff, goals, restarts, the clock,
// switching control to the Fox nearest the ball, and the human's shoot/pass.
import { PITCH, GOAL, TEAMS, TUNING, MATCH_SECONDS, GOAL_CELEBRATION_MS, KICKOFF_FREEZE_MS, FORMATION } from './config.js';
import { Ball } from './physics.js';
import { Player } from './players.js';
import { TeamAI, bestPassTarget } from './ai.js';
import { Particles } from './particles.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { clamp, dist, angleTo } from './random.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new Renderer(this.ctx);
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.particles = new Particles();
    this.ai = new TeamAI();
    this.ball = new Ball();
    this.players = [];
    this.score = { home: 0, away: 0 };
    this.clock = MATCH_SECONDS;   // seconds left
    this.phase = 'title';         // title | kickoff | play | goal | fulltime | paused
    this.phaseBeforePause = 'play';
    this.timeMs = 0;
    this.shotCharge = 0;
    this.goalTimer = 0;
    this.kickoffTimer = 0;
    this.kickoffLabel = '';
    this.lastScorerName = '';
    this.lastScorerTeam = '';
    this.lastGoalAt = 0;
    this.controlled = null;
    this.restartTeam = 'home';
    this.demo = true; // attract mode: AI drives both teams on the title screen
    this.demoTimer = 0;
    this.buildTeams();
    this.resetPositions('home');
    this.ball.reset();
  }

  buildTeams() {
    const numbers = { GK: 1, DF: 2, MF: 8, FW: 9 };
    let n = 0;
    for (const teamKey of ['home', 'away']) {
      FORMATION.forEach((f, i) => {
        const num = f.role === 'DF' ? (i === 1 ? 4 : 5) : f.role === 'MF' ? 8 : f.role === 'FW' ? 9 : 1;
        this.players.push(new Player(teamKey, f.role, f, num));
        n++;
      });
    }
  }

  phaseLabel() {
    return { title: 'title', kickoff: 'kick-off', play: 'LIVE', goal: 'goal!', fulltime: 'full time', paused: 'paused' }[this.phase] || '';
  }

  resetPositions(kickoffTeam) {
    for (const p of this.players) p.homePosition();
    // Kickoff: the kicking team's forward stands over the ball, everyone else
    // in their own half.
    const fw = this.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    fw.x = PITCH.x + PITCH.w / 2 - (kickoffTeam === 'home' ? 24 : -24);
    fw.y = PITCH.y + PITCH.h / 2;
    this.ball.reset();
    this.ball.lastTouch = kickoffTeam;
    for (const p of this.players) { p.hasBall = false; p.celebrating = 0; p.knocked = 0; }
    this.controlled = this.players.find((p) => p.team === 'home' && p.role === 'FW');
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.clock = MATCH_SECONDS;
    this.restartTeam = 'home';
    this.demo = false; // leave attract mode for a real match
    this.beginKickoff('EMBER FOXES to kick off');
    this.sound.select();
  }

  beginKickoff(label) {
    this.kickoffLabel = label;
    this.resetPositions(this.restartTeam);
    this.phase = 'kickoff';
    this.kickoffTimer = KICKOFF_FREEZE_MS;
    this.sound.whistle(false);
  }

  startPlay() {
    this.phase = 'play';
    this.demo = false;
    this.input.clearVirtual();
  }

  // The Fox nearest the ball is the one the human drives.
  updateControl() {
    if (this.phase !== 'play' && this.phase !== 'kickoff') return;
    const foxes = this.players.filter((p) => p.team === 'home' && p.role !== 'GK');
    let best = foxes[0], bestD = Infinity;
    for (const p of foxes) {
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    this.controlled = best;
  }

  onGoal(scoringTeam) {
    if (this.demo) {
      // Attract mode: a demo goal just resets the kickoff, the title card stays up.
      this.resetPositions('home');
      return;
    }
    this.score[scoringTeam]++;
    const scorer = this.players.find((p) => p.team === scoringTeam && p.role === 'FW')
      || this.players.find((p) => p.team === scoringTeam);
    this.lastScorerName = `No. ${scorer.number}`;
    this.lastScorerTeam = TEAMS[scoringTeam].name;
    this.phase = 'goal';
    this.goalTimer = GOAL_CELEBRATION_MS;
    this.lastGoalAt = this.timeMs;
    for (const p of this.players) if (p.team === scoringTeam) p.celebrating = 90;
    const gx = scoringTeam === 'home' ? PITCH.x + PITCH.w : PITCH.x;
    this.particles.confetti(gx, PITCH.y + PITCH.h / 2);
    this.particles.burst(gx, PITCH.y + PITCH.h / 2, '#ffd23f', 40, 6);
    this.particles.exciteCrowd();
    this.sound.goal();
    // The team that conceded kicks off next.
    this.restartTeam = scoringTeam === 'home' ? 'away' : 'home';
  }

  restartAfterOutOfBounds(kind) {
    // Simplified restarts: throw-ins and goal kicks go to the team that did
    // NOT touch the ball last, taken from where the ball left the pitch.
    const other = this.ball.lastTouch === 'home' ? 'away' : 'home';
    const taker = this.players
      .filter((p) => p.team === other && p.role !== 'GK')
      .reduce((best, p) => (dist(p.x, p.y, this.ball.x, this.ball.y) < dist(best.x, best.y, this.ball.x, this.ball.y) ? p : best));
    this.ball.x = clamp(this.ball.x, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    this.ball.y = clamp(this.ball.y, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    if (kind === 'goalKick') {
      const gk = this.players.find((p) => p.team === other && p.role === 'GK');
      this.ball.x = gk.x + (other === 'home' ? 30 : -30);
      this.ball.y = gk.y;
      this.ball.vx = 0; this.ball.vy = 0;
      this.ball.lastTouch = other;
      taker.x = this.ball.x; taker.y = this.ball.y;
    }
    this.ball.vx = 0; this.ball.vy = 0;
    this.ball.lastTouch = other;
    taker.hasBall = true;
    this.phase = 'kickoff';
    this.kickoffLabel = kind === 'throw' ? 'Throw-in' : 'Goal kick';
    this.kickoffTimer = 600;
  }

  step(dtMs) {
    this.timeMs += dtMs;
    const dt = dtMs / 1000;
    this.particles.step();

    if (this.phase === 'title') {
      // Attract mode: the two teams play each other behind the title card.
      this.demoTimer += dtMs;
      if (this.demoTimer > 400) { this.demoTimer = 0; this.ai.decide(this); }
      this.stepPlay(dt, true);
      return;
    }
    if (this.phase === 'paused') return;
    if (this.phase === 'kickoff') {
      this.kickoffTimer -= dtMs;
      if (this.kickoffTimer <= 0) {
        if (this.demo) { this.phase = 'title'; } // demo restarts stay on the title screen
        else this.startPlay();
      }
      return;
    }
    if (this.phase === 'goal') {
      this.goalTimer -= dtMs;
      for (const p of this.players) p.tick();
      if (this.goalTimer <= 0) {
        if (this.demo) { // a demo goal just resets the attract match
          this.resetPositions('home');
          this.phase = 'title';
        } else this.beginKickoff(this.restartTeam === 'home' ? 'FOXES to kick off' : 'HERONS to kick off');
      }
      return;
    }
    if (this.phase === 'fulltime') return;
    if (this.phase === 'play') this.stepPlay(dt, false);
  }

  stepPlay(dt, isDemo) {
    // Clock runs only in real play, not in the title-screen demo.
    if (!isDemo) {
      this.clock -= dt;
      if (this.clock <= 0) {
        this.clock = 0;
        this.phase = 'fulltime';
        this.sound.whistle(true);
        return;
      }
    }
    this.ai.decisionTimer -= 1;
    if (this.ai.decisionTimer <= 0) this.ai.decide(this);
    this.updateControl();

    // --- Human input (Foxes) ---
    if (!isDemo && this.controlled) {
      const mv = this.input.moveVector();
      this.controlled.moveVector(mv.x, mv.y, this.input.sprint);
      if (this.controlled.sprinting && Math.random() < 0.25) this.particles.dust(this.controlled.x, this.controlled.y + 10);
      // Charge a shot while Space is held; release fires it.
      if (this.input.shootHeld && this.controlled.nearBall(this.ball, TUNING.controlRadius)) {
        this.shotCharge = Math.min(TUNING.shotChargeMax, this.shotCharge + 1);
      } else if (this.shotCharge > 0) {
        this.humanShoot();
      }
      // Mouse click: shoot toward the pointer.
      const aim = this.input.shootAt;
      if (aim && this.controlled.nearBall(this.ball, TUNING.tackleRadius)) {
        this.controlled.kick(this.ball, angleTo(this.controlled.x, this.controlled.y, aim.x, aim.y), TUNING.shootPower, this.sound);
      }
      // Pass: X or right-click sends the ball to the most open teammate.
      if (this.input.passPressed && this.controlled.nearBall(this.ball, TUNING.controlRadius)) {
        const mate = bestPassTarget(this, this.controlled);
        if (mate) this.controlled.kick(this.ball, angleTo(this.controlled.x, this.controlled.y, mate.x, mate.y), TUNING.passPower, this.sound);
      }
    }

    // --- AI for everyone else (and everyone, in demo mode) ---
    for (const p of this.players) {
      if (!isDemo && p === this.controlled) continue;
      this.ai.drive(this, p, dt);
    }

    // --- Ball: who has it, dribbling, tackles, goals ---
    const carrier = this.players.find((p) => p.hasBall);
    if (carrier) carrier.dribble(this.ball);
    else {
      // The nearest player within control radius picks the ball up.
      let best = null, bestD = TUNING.controlRadius;
      for (const p of this.players) {
        if (p.knocked > 0) continue;
        const d = dist(p.x, p.y, this.ball.x, this.ball.y);
        if (d < bestD && this.ball.speed < 6) { bestD = d; best = p; }
      }
      if (best) {
        best.hasBall = true;
        this.ball.lastTouch = best.team;
      }
    }
    // A hard shot knocks a defender down instead of being trapped.
    for (const p of this.players) {
      if (!p.hasBall && p.nearBall(this.ball, TUNING.tackleRadius) && this.ball.speed > 11) {
        p.knocked = 30;
        this.ball.vx *= 0.55; this.ball.vy *= 0.55;
      }
    }
    const result = this.ball.step(this.sound);
    if (result === 'goal') {
      this.onGoal(this.ball.inGoal);
      return;
    }
    if (result === 'out') {
      // Which line the ball crossed decides the restart.
      const r = TUNING.ballRadius;
      const kind = (this.ball.y <= PITCH.y + r || this.ball.y >= PITCH.y + PITCH.h - r) ? 'throw' : 'goalKick';
      this.restartAfterOutOfBounds(kind);
      return;
    }

    for (const p of this.players) p.tick();
  }

  humanShoot() {
    const p = this.controlled;
    const charge = clamp(this.shotCharge / TUNING.shotChargeMax, 0, 1);
    this.shotCharge = 0;
    if (!p.nearBall(this.ball, TUNING.tackleRadius)) return;
    const goalX = PITCH.x + PITCH.w;
    const goalY = PITCH.y + PITCH.h / 2;
    // Aim at the far corner from the player's height, with a little spread.
    const aimY = goalY + (p.y < goalY ? -38 : 38) + (Math.random() - 0.5) * 20;
    const power = TUNING.shootPower * (0.55 + charge * 0.6);
    p.kick(this.ball, angleTo(p.x, p.y, goalX, aimY), power, this.sound);
  }

  handleKey(code) {
    if (code === 'KeyM') { this.sound.toggleMute(); return; }
    if (code === 'Enter') {
      this.sound.unlock();
      if (this.phase === 'title' || this.phase === 'fulltime') this.startMatch();
      return;
    }
    if (code === 'KeyP') {
      if (this.phase === 'play') { this.phaseBeforePause = 'play'; this.phase = 'paused'; }
      else if (this.phase === 'paused') this.phase = this.phaseBeforePause;
      return;
    }
  }

  // Test hooks for the headless playtest and the screenshot staging.
  get state() {
    return {
      phase: this.phase,
      clock: +this.clock.toFixed(1),
      score: { ...this.score },
      ball: { x: +this.ball.x.toFixed(1), y: +this.ball.y.toFixed(1), speed: +this.ball.speed.toFixed(2) },
      controlled: this.controlled ? { id: this.controlled.id, team: this.controlled.team, role: this.controlled.role, x: +this.controlled.x.toFixed(0), y: +this.controlled.y.toFixed(0), stamina: +this.controlled.stamina.toFixed(0) } : null,
      players: this.players.length,
      allPlayers: this.players.map((p) => ({ id: p.id, team: p.team, role: p.role, x: +p.x.toFixed(0), y: +p.y.toFixed(0), stamina: +p.stamina.toFixed(0), hasBall: p.hasBall })),
    };
  }
}
