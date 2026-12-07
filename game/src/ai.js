// Team AI: what every non-controlled player does each frame.
// - The team with the ball attacks: the carrier's teammates spread out to
//   their shifted formation spots and offer passing lanes.
// - The team without it defends: the closest player presses the ball, the
//   rest fall back to goal-side positions between ball and goal.
// - Keepers hold their line and rush out when the ball gets close.
// Decisions re-roll on a short timer so movement looks deliberate, not jittery.
import { PITCH, TUNING } from './config.js';
import { clamp, dist } from './random.js';

export class TeamAI {
  constructor() {
    this.decisionTimer = 0;
    this.pressTarget = null; // player id currently pressing
  }

  // Pick, per team, who presses and who holds. Called every few frames.
  decide(game) {
    const ball = game.ball;
    for (const teamKey of ['home', 'away']) {
      const team = game.players.filter((p) => p.team === teamKey);
      const hasBall = ball.lastTouch === teamKey;
      const opponents = game.players.filter((p) => p.team !== teamKey);
      const carrier = hasBall
        ? team.reduce((best, p) => (dist(p.x, p.y, ball.x, ball.y) < dist(best.x, best.y, ball.x, ball.y) ? p : best), team[0])
        : null;
      // The closest outfield player to the ball presses; the keeper never presses.
      const presser = team
        .filter((p) => p.role !== 'GK')
        .reduce((best, p) => (dist(p.x, p.y, ball.x, ball.y) < dist(best.x, best.y, ball.x, ball.y) ? p : best), team[1]);
      for (const p of team) {
        if (p === game.controlled) continue; // the human drives this one
        if (p.role === 'GK') { p.aiTask = 'keeper'; continue; }
        if (hasBall) {
          if (p === carrier) { p.aiTask = 'carry'; continue; }
          p.aiTask = 'support';
        } else {
          p.aiTask = p === presser ? 'press' : 'defend';
        }
      }
    }
    this.decisionTimer = 12; // re-decide ~5 times a second
  }

  // Move one AI player according to its current task.
  drive(game, p, dt) {
    const ball = game.ball;
    const goalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    const goalY = PITCH.y + PITCH.h / 2;
    switch (p.aiTask) {
      case 'keeper': {
        // Shuffle on the line; rush out when the ball is close and slow.
        const d = dist(p.x, p.y, ball.x, ball.y);
        const anchor = p.anchorPosition(ball);
        if (d < 150 && ball.speed < 4) p.moveToward(ball.x, ball.y, TUNING.gkSpeed, false);
        else p.moveToward(anchor.x, anchor.y, TUNING.gkSpeed, false);
        // Keeper parries a fast ball that reaches him.
        if (p.nearBall(ball, TUNING.tackleRadius) && ball.speed > 5) {
          const away = Math.atan2(ball.y - goalY, ball.x - goalX);
          const side = ball.y < goalY ? -0.9 : 0.9;
          p.kick(ball, away + side, TUNING.goalKickPower, game.sound);
        }
        break;
      }
      case 'carry': {
        // Dribble toward the opponent's goal, steering around the nearest defender.
        const opp = game.players
          .filter((q) => q.team !== p.team && q.role !== 'GK')
          .reduce((best, q) => (dist(q.x, q.y, p.x, p.y) < dist(best.x, best.y, p.x, p.y) ? q : best));
        let tx = p.team === 'home' ? PITCH.x + PITCH.w - 30 : PITCH.x + 30;
        let ty = PITCH.y + PITCH.h / 2;
        if (opp && dist(opp.x, opp.y, p.x, p.y) < 70) {
          // Sidestep: run to the side away from the defender.
          ty = p.y + (p.y < opp.y ? -90 : 90);
        }
        p.moveToward(tx, clamp(ty, PITCH.y + 40, PITCH.y + PITCH.h - 40), TUNING.aiSpeed, false);
        // Shoot when close and roughly in front of goal.
        const goalDist = dist(p.x, p.y, p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x, goalY);
        if (goalDist < 260 && Math.abs(p.y - goalY) < 130) {
          const aim = goalY + (p.y < goalY ? -34 : 34);
          const gx = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
          if (p.kick(ball, Math.atan2(aim - p.y, gx - p.x), TUNING.shootPower * 0.9, game.sound)) break;
        }
        // Or pass when a defender is on top of the carrier.
        if (opp && dist(opp.x, opp.y, p.x, p.y) < 34) {
          const mate = bestPassTarget(game, p);
          if (mate) p.kick(ball, Math.atan2(mate.y - p.y, mate.x - p.x), TUNING.passPower, game.sound);
        }
        break;
      }
      case 'support': {
        const spot = p.anchorPosition(ball);
        p.moveToward(spot.x, spot.y, TUNING.aiSpeed, false);
        break;
      }
      case 'press': {
        p.moveToward(ball.x, ball.y, TUNING.aiSpeed, dist(p.x, p.y, ball.x, ball.y) > 160);
        // Win the ball back with a tackle-kick upfield.
        if (p.nearBall(ball, TUNING.tackleRadius) && ball.lastTouch !== p.team) {
          const gx = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
          p.kick(ball, Math.atan2(goalY - p.y, gx - p.x) + (p.y < goalY ? 0.4 : -0.4), TUNING.passPower, game.sound);
        }
        break;
      }
      case 'defend':
      default: {
        // Goal-side: between the ball and our own goal, on the formation spot.
        const spot = p.anchorPosition(ball);
        const gx = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
        const mix = 0.55;
        const tx = spot.x * (1 - mix) + (gx + (ball.x - gx) * 0.35) * mix;
        const ty = spot.y * (1 - mix) + (goalY + (ball.y - goalY) * 0.45) * mix;
        p.moveToward(tx, ty, TUNING.aiSpeed, false);
        break;
      }
    }
  }
}

// The teammate most open toward the opponent's goal — the pass target.
export function bestPassTarget(game, passer) {
  const mates = game.players.filter((p) => p.team === passer.team && p !== passer);
  const goalX = passer.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const forward = passer.team === 'home' ? m.x - passer.x : passer.x - m.x;
    const d = dist(passer.x, passer.y, m.x, m.y);
    if (d < 30 || d > 520) continue;
    const oppNear = game.players.filter((q) => q.team !== passer.team)
      .reduce((min, q) => Math.min(min, dist(q.x, q.y, m.x, m.y)), Infinity);
    const score = forward * 0.9 + oppNear * 1.4 - d * 0.25 + (m.role === 'FW' ? 40 : 0);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}
