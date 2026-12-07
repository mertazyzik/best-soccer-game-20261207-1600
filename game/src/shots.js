// Staging for screenshots: ?shot=title|play|goal|fulltime&seed=1 sets the
// match up in a fixed, readable pose and renders it from the real game code.
// Nothing here is a mock — every shot is the game running in that state.
import { PITCH, MATCH_SECONDS } from './config.js';
import { mulberry32 } from './random.js';

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  game.stagedShot = true; // staged shots keep prompts visible (no blink-off)
  const seed = Number(params.get('seed') || '1');
  const rng = mulberry32(seed * 7919 + 13);
  game.sound.muted = true; // staged shots stay silent

  if (shot === 'title') {
    game.phase = 'title';
    game.demo = true;
    // Mid-demo pose: both teams spread out, ball near the centre spot.
    game.resetPositions('home');
    game.ball.x = PITCH.x + PITCH.w / 2 + 60;
    game.ball.y = PITCH.y + PITCH.h / 2 - 40;
    return true;
  }

  if (shot === 'play') {
    game.startMatch();
    game.phase = 'play';
    game.demo = false;
    game.score = { home: 1, away: 0 };
    game.clock = 67.4;
    // A live attack: the Foxes forward dribbles toward the Herons' goal
    // with a defender closing in and the keeper set.
    game.resetPositions('home');
    const fw = game.players.find((p) => p.team === 'home' && p.role === 'FW');
    fw.x = PITCH.x + PITCH.w * 0.72; fw.y = PITCH.y + PITCH.h * 0.46;
    fw.hasBall = true;
    game.ball.x = fw.x + 18; game.ball.y = fw.y + 4;
    game.ball.lastTouch = 'home';
    const df = game.players.find((p) => p.team === 'away' && p.role === 'DF');
    df.x = fw.x + 60; df.y = fw.y + 30;
    const gk = game.players.find((p) => p.team === 'away' && p.role === 'GK');
    gk.x = PITCH.x + PITCH.w - 26; gk.y = PITCH.y + PITCH.h * 0.42;
    game.controlled = fw;
    return true;
  }

  if (shot === 'goal') {
    game.startMatch();
    game.phase = 'goal';
    game.demo = false;
    game.score = { home: 2, away: 0 };
    game.clock = 41.2;
    game.lastScorerName = 'No. 9';
    game.lastScorerTeam = 'EMBER FOXES';
    game.goalTimer = 2000;
    game.resetPositions('home');
    game.ball.x = PITCH.x + PITCH.w - 6;
    game.ball.y = PITCH.y + PITCH.h / 2 + 10;
    for (const p of game.players) if (p.team === 'home') p.celebrating = 90;
    const scorer = game.players.find((p) => p.team === 'home' && p.role === 'FW');
    scorer.x = PITCH.x + PITCH.w - 160; scorer.y = PITCH.y + PITCH.h / 2;
    game.particles.confetti(PITCH.x + PITCH.w, PITCH.y + PITCH.h / 2);
    game.particles.exciteCrowd();
    return true;
  }

  if (shot === 'fulltime') {
    game.startMatch();
    game.phase = 'fulltime';
    game.demo = false;
    game.score = { home: 3, away: 1 };
    game.clock = 0;
    game.resetPositions('home');
    return true;
  }
  return false;
}
