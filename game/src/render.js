// All drawing: the stadium, the striped pitch with its markings, the goals
// and nets, the players and the ball, the scoreboard, and every screen
// (title, kickoff countdown, goal banner, full time, pause).
import { PITCH, GOAL, TEAMS, VIEW, CONTROLS } from './config.js';
import { clamp } from './random.js';

export class Renderer {
  constructor(ctx) { this.ctx = ctx; }

  draw(game) {
    const ctx = this.ctx;
    this.drawStadium(game);
    this.drawPitch(game);
    this.drawGoals(ctx);
    for (const p of game.players) this.drawPlayer(game, p);
    this.drawBall(game);
    game.particles.draw(ctx);
    this.drawHud(game);
    this.drawOverlays(game);
  }

  drawStadium(game) {
    const ctx = this.ctx;
    // Night sky above the stands, floodlit.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    sky.addColorStop(0, '#0b1e3a');
    sky.addColorStop(0.12, '#12294d');
    sky.addColorStop(0.14, '#1c3a2a');
    sky.addColorStop(1, '#0e2418');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // Floodlight glow at the corners.
    for (const [x, y] of [[40, 26], [VIEW.w - 40, 26]]) {
      const g = ctx.createRadialGradient(x, y, 4, x, y, 130);
      g.addColorStop(0, 'rgba(255,244,200,0.5)');
      g.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 130, 0, Math.PI * 2); ctx.fill();
    }
    // Stands: dark banks above and below the pitch, full of fans.
    ctx.fillStyle = '#1a2f45';
    ctx.fillRect(40, 14, VIEW.w - 80, 76);
    ctx.fillRect(40, PITCH.y + PITCH.h + 8, VIEW.w - 80, 62);
    ctx.fillStyle = '#243b57';
    ctx.fillRect(40, 86, VIEW.w - 80, 4);
    ctx.fillRect(40, PITCH.y + PITCH.h + 8, VIEW.w - 80, 4);
    game.particles.drawCrowd(ctx, game.timeMs);
    // Advertising boards between the stands and the pitch.
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ads = [
      ['EMBER CUP', '#ff7a1a', 200], ['make.fun', '#ffd23f', 480],
      ['FOXES vs HERONS', '#4fc3f7', 760], ['PLAY SOCCER', '#a5d6a7', 1040],
    ];
    for (const [text, color, x] of ads) {
      ctx.fillStyle = 'rgba(8,20,32,0.85)';
      ctx.fillRect(x - 95, PITCH.y - 20, 190, 16);
      ctx.fillStyle = color;
      ctx.fillText(text, x, PITCH.y - 11);
    }
  }

  drawPitch(game) {
    const ctx = this.ctx;
    const { x, y, w, h } = PITCH;
    // Mown stripes.
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8c3d';
      ctx.fillRect(x + (w / 10) * i, y, w / 10 + 1, h);
    }
    // Surround.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    // Halfway line and centre circle + spot.
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
    // Penalty boxes, six-yard boxes and penalty spots, both ends.
    for (const side of [0, 1]) {
      const gx = side === 0 ? x : x + w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(side === 0 ? x : x + w - 150, y + (h - 300) / 2, 150, 300);
      ctx.strokeRect(side === 0 ? x : x + w - 62, y + (h - 190) / 2, 62, 190);
      ctx.beginPath(); ctx.arc(gx + dir * 106, y + h / 2, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx + dir * 150, y + h / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3); ctx.stroke();
      // Corner arcs (quarter circles inside the pitch).
      const corners = [
        [x, y, 0, Math.PI / 2],
        [x + w, y, Math.PI / 2, Math.PI],
        [x + w, y + h, Math.PI, (Math.PI * 3) / 2],
        [x, y + h, (Math.PI * 3) / 2, Math.PI * 2],
      ];
      for (const [cx, cy, a0, a1] of corners) {
        ctx.beginPath(); ctx.arc(cx, cy, 14, a0, a1); ctx.stroke();
      }
    }
  }

  drawGoals(ctx) {
    const { x, y, w, h } = PITCH;
    const gTop = y + (h - GOAL.mouth) / 2;
    const gBot = y + (h + GOAL.mouth) / 2;
    for (const side of [0, 1]) {
      const gx = side === 0 ? x : x + w;
      const out = side === 0 ? -GOAL.depth : GOAL.depth;
      // Net: pale mesh behind the line.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(gx, gx + out), gTop, Math.abs(out), GOAL.mouth);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(gx + (out * i) / 4, gTop); ctx.lineTo(gx + (out * i) / 4, gBot); ctx.stroke();
      }
      for (let i = 1; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo(Math.min(gx, gx + out), gTop + (GOAL.mouth * i) / 6); ctx.lineTo(Math.max(gx, gx + out), gTop + (GOAL.mouth * i) / 6); ctx.stroke();
      }
      // Frame: white posts and crossbar.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx + out, gTop); ctx.lineTo(gx, gTop); ctx.lineTo(gx, gBot); ctx.lineTo(gx + out, gBot);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }

  drawPlayer(game, p) {
    const ctx = this.ctx;
    const t = p.teamDef;
    const bob = p.sprinting ? Math.sin(game.timeMs / 70 + p.id) * 2 : 0;
    const hop = p.celebrating > 0 ? Math.abs(Math.sin(p.celebrating / 6)) * 10 : 0;
    const shadowY = p.y + 13;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(p.x, shadowY, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    const cy = p.y - bob - hop;
    // Control ring under the human's player, plus a small arrow.
    if (p === game.controlled && game.phase === 'play') {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30); ctx.lineTo(p.x - 6, p.y - 21); ctx.lineTo(p.x + 6, p.y - 21);
      ctx.closePath(); ctx.fill();
    }
    // Legs (two small dark strides).
    ctx.fillStyle = t.shorts;
    const stride = p.sprinting ? 5 : 3;
    ctx.fillRect(p.x - 7, cy + 2, 5, 9 + stride);
    ctx.fillRect(p.x + 2, cy + 2, 5, 9 + stride);
    // Body: kit shirt with trim.
    ctx.fillStyle = t.kit;
    ctx.beginPath(); ctx.arc(p.x, cy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = t.kitTrim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, cy, 12, 0, Math.PI * 2); ctx.stroke();
    // Head.
    ctx.fillStyle = t.skin;
    ctx.beginPath(); ctx.arc(p.x, cy - 13, 7.5, 0, Math.PI * 2); ctx.fill();
    // Hair cap in the kit colour so teams read at a glance.
    ctx.fillStyle = t.kit;
    ctx.beginPath(); ctx.arc(p.x, cy - 15, 7.5, Math.PI, 0); ctx.fill();
    // Shirt number.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, cy + 0.5);
    // Stamina bar under the controlled player.
    if (p === game.controlled && game.phase === 'play') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - 16, p.y + 20, 32, 5);
      ctx.fillStyle = p.stamina > 25 ? '#7ee787' : '#ffb020';
      ctx.fillRect(p.x - 15, p.y + 21, 30 * clamp(p.stamina / 100, 0, 1), 3);
    }
    // "You" tag.
    if (p === game.controlled && game.phase === 'play') {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText('YOU', p.x, p.y - 42);
    }
  }

  drawBall(game) {
    const ctx = this.ctx;
    const b = game.ball;
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 7, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    // Classic panelled ball: white with black patches that rotate with spin.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath(); ctx.arc(b.x, b.y, 2.6, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = b.spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 5.5, b.y + Math.sin(a) * 5.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHud(game) {
    const ctx = this.ctx;
    // Scoreboard bar.
    ctx.fillStyle = 'rgba(6,18,30,0.92)';
    ctx.fillRect(0, 0, VIEW.w, 76);
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(0, 76, VIEW.w, 3);
    // Team names + score.
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = TEAMS.home.kit;
    ctx.fillText('EMBER FOXES', 300, 30);
    ctx.fillStyle = TEAMS.away.kit;
    ctx.fillText('AZURE HERONS', 980, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(`${game.score.home}  —  ${game.score.away}`, 640, 32);
    // Clock: match minutes run 1:1 with real seconds, shown as MM:SS.
    const left = Math.max(0, game.clock);
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(Math.floor(left % 60)).padStart(2, '0');
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = left <= 10 ? '#ff5a5a' : '#ffd23f';
    ctx.fillText(`${mm}:${ss}`, 640, 62);
    ctx.fillStyle = '#9db4c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(game.phase === 'play' ? '2nd half' : game.phaseLabel(), 640, 62);
    // Mute + pause hints, right side.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9db4c8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${game.sound.muted ? 'MUTED (M)' : 'M mute'}   P pause`, VIEW.w - 16, 62);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9db4c8';
    ctx.fillText('EMBER CUP · make.fun', 16, 62);
    // Shot-charge meter while the player holds shoot.
    if (game.shotCharge > 0 && game.phase === 'play') {
      const p = game.controlled;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(p.x - 26, p.y - 56, 52, 7);
      const grad = ctx.createLinearGradient(p.x - 26, 0, p.x + 26, 0);
      grad.addColorStop(0, '#ffd23f'); grad.addColorStop(1, '#ff5a5a');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - 25, p.y - 55, 50 * clamp(game.shotCharge / 45, 0, 1), 5);
    }
  }

  drawOverlays(game) {
    const ctx = this.ctx;
    if (game.phase === 'title') this.drawTitle(game);
    else if (game.phase === 'kickoff') {
      ctx.fillStyle = 'rgba(6,18,30,0.45)';
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
      this.banner('KICK OFF', game.kickoffLabel, '#ffd23f');
    } else if (game.phase === 'goal') {
      this.banner('GOAL!', `${game.lastScorerName} scores for ${game.lastScorerTeam}`, '#ffd23f');
    } else if (game.phase === 'fulltime') {
      ctx.fillStyle = 'rgba(6,18,30,0.72)';
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
      const winner = game.score.home > game.score.away ? TEAMS.home : game.score.away > game.score.home ? TEAMS.away : null;
      const title = winner ? `${winner.name} WIN!` : 'DRAW!';
      const sub = `${game.score.home} — ${game.score.away}  ·  Full time  ·  Press ENTER to play again`;
      this.banner(title, sub, winner ? winner.kit : '#ffffff');
    } else if (game.phase === 'paused') {
      ctx.fillStyle = 'rgba(6,18,30,0.6)';
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
      this.banner('PAUSED', 'Press P to resume', '#ffffff');
    }
  }

  banner(title, sub, color) {
    const ctx = this.ctx;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18;
    ctx.fillText(title, VIEW.w / 2, VIEW.h / 2 - 30);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(sub, VIEW.w / 2, VIEW.h / 2 + 34);
  }

  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(6,18,30,0.62)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd23f';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255,122,26,0.7)'; ctx.shadowBlur = 30;
    ctx.fillText('EMBER CUP', VIEW.w / 2, 150);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Foxes vs Herons — a 5-a-side football match in 90 seconds', VIEW.w / 2, 205);
    // Control card.
    ctx.fillStyle = 'rgba(10,26,42,0.9)';
    ctx.fillRect(VIEW.w / 2 - 330, 245, 660, 210);
    ctx.strokeStyle = 'rgba(255,210,63,0.5)'; ctx.lineWidth = 2;
    ctx.strokeRect(VIEW.w / 2 - 330, 245, 660, 210);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('HOW TO PLAY', VIEW.w / 2, 270);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#dfe9f2';
    CONTROLS.forEach(([key, desc], i) => {
      const y = 296 + i * 20;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(key, VIEW.w / 2 - 12, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#dfe9f2';
      ctx.fillText(desc, VIEW.w / 2 + 12, y);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    const blink = Math.floor(game.timeMs / 450) % 2 === 0;
    if (blink || game.stagedShot) ctx.fillText('PRESS ENTER TO KICK OFF', VIEW.w / 2, 500);
    ctx.fillStyle = '#9db4c8';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('You control the Foxes player ringed in gold — the ring follows the Fox nearest the ball.', VIEW.w / 2, 540);
    ctx.fillText('First to the final whistle wins. Score more than the Herons in 90 seconds.', VIEW.w / 2, 562);
  }
}
