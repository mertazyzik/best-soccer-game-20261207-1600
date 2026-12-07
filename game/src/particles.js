// Particles and the crowd: goal bursts, confetti, dust puffs at a sprint,
// and the stands full of tiny fans who jump when a goal goes in.
import { PITCH, VIEW } from './config.js';
import { mulberry32 } from './random.js';

export class Particles {
  constructor() {
    this.list = [];
    this.crowd = [];
    const rng = mulberry32(20261207);
    // Two stands of fans above and below the pitch.
    for (let i = 0; i < 260; i++) {
      const top = i < 130;
      this.crowd.push({
        x: 90 + rng() * (VIEW.w - 180),
        y: top ? 34 + rng() * 44 : PITCH.y + PITCH.h + 26 + rng() * 40,
        c: ['#ff5a5a', '#ffd23f', '#4fc3f7', '#a5d6a7', '#f8bbd0', '#fff176'][Math.floor(rng() * 6)],
        phase: rng() * Math.PI * 2,
        jump: 0,
      });
    }
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.4 + Math.random() * 0.6) * speed;
      this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, life: 50 + Math.random() * 30, max: 80, color, size: 2 + Math.random() * 3, grav: 0.12 });
    }
  }

  confetti(x, y) {
    const colors = ['#ff7a1a', '#ffd23f', '#1e88e5', '#ffffff', '#ff5a5a'];
    for (let i = 0; i < 90; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const s = 3 + Math.random() * 6;
      this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 90 + Math.random() * 60, max: 150, color: colors[i % colors.length], size: 3 + Math.random() * 3, grav: 0.08, spin: Math.random() * 0.2 });
    }
  }

  dust(x, y) {
    this.list.push({ x, y, vx: (Math.random() - 0.5) * 0.6, vy: -0.4 - Math.random() * 0.5, life: 18, max: 18, color: 'rgba(255,255,255,0.5)', size: 2.5, grav: -0.01 });
  }

  exciteCrowd() { for (const f of this.crowd) f.jump = 40 + Math.random() * 40; }

  step() {
    for (const p of this.list) {
      p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= 0.99; p.life--;
      if (p.spin) p.x += Math.sin(p.life * p.spin) * 0.6;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const f of this.crowd) if (f.jump > 0) f.jump--;
  }

  drawCrowd(ctx, time) {
    for (const f of this.crowd) {
      const bounce = f.jump > 0 ? Math.abs(Math.sin((f.jump / 40) * Math.PI * 2)) * 7 : Math.sin(time / 500 + f.phase) * 0.8;
      ctx.fillStyle = f.c;
      ctx.beginPath();
      ctx.arc(f.x, f.y - bounce, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}
