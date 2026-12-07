# EMBER CUP — 5-a-side Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/mertazyzik/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/mertazyzik/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**EMBER CUP** is an original 2D soccer game built for the
[make.fun bounty](https://make.fun/bounty/best-soccer-game-20261207-1600):
the **Ember Foxes** take on the **Azure Herons** in a 90-second 5-a-side
match — pitch, two goals, two teams, a ball with real physics, a scoreboard
and a clock, and a match that ends with a winner.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No build step, no network requests, no libraries.

| Input | Action |
|---|---|
| W A S D / Arrows | Move your player (the gold ring follows the Fox nearest the ball) |
| SHIFT (hold) | Sprint — drains stamina |
| SPACE (tap / hold) | Shoot — hold to charge power |
| X or right-click | Pass to the most open teammate |
| Mouse click | Shoot toward the pointer |
| ENTER | Start / restart the match |
| P | Pause |
| M | Mute |

## The game

- **5v5 with keepers** — each side has a goalkeeper, two defenders, a
  midfielder and a forward, playing a formation that leans toward the ball.
- **Real match flow** — kickoff, goals with a celebration and confetti,
  throw-ins and goal kicks, and a full-time whistle with a result screen.
- **Team AI** — teammates spread out to offer passing lanes, the nearest
  defender presses the ball carrier, keepers hold their line and rush out
  to parry hard shots.
- **Feel** — charged shots, sprint stamina, a ball that spins and pings off
  the posts, a crowd that jumps when a goal goes in, and synthesised
  WebAudio sounds (whistle, boot thump, goal roar) with no audio files.
- **Staging** — `?shot=title|play|goal|fulltime` poses the real game for
  screenshots.

## Layout

- `game/` — the static game: `index.html` plus one-job modules in `src/`
  (`config`, `random`, `audio`, `input`, `physics`, `players`, `ai`,
  `particles`, `render`, `game`, `shots`, `main`).
- `main.ts` — the make.fun entrypoint (Node 22, stdlib only): copies
  `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
