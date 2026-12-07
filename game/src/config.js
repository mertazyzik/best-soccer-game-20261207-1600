// EMBER CUP — configuration: pitch, teams, match rules, tuning constants.
// One place for every number the rest of the game reads, so balancing the
// match never means hunting through logic files.
export const VIEW = { w: 1280, h: 720 };

// The pitch sits below the scoreboard bar. Goals open on the left and right.
export const PITCH = { x: 70, y: 110, w: 1140, h: 500 };
export const GOAL = { mouth: 150, depth: 30, post: 6 }; // mouth height, net depth, post radius
export const MATCH_SECONDS = 90; // a full match lasts 90 seconds of play
export const GOAL_CELEBRATION_MS = 2600;
export const KICKOFF_FREEZE_MS = 900;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'EMBER FOXES',
    short: 'FOX',
    kit: '#ff7a1a',      // ember orange shirts
    kitTrim: '#ffd23f',  // amber trim
    shorts: '#3a2a1a',
    socks: '#ff7a1a',
    skin: '#f2c79b',
    attack: +1,          // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'AZURE HERONS',
    short: 'HER',
    kit: '#1e88e5',      // azure blue shirts
    kitTrim: '#bfe6ff',
    shorts: '#10233a',
    socks: '#1e88e5',
    skin: '#e8b98a',
    attack: -1,          // attacks the left-hand goal
  },
};

// Formation anchors, as fractions of the pitch from the team's own goal
// line (0) to the opponent's (1), and across the pitch (0..1 top to bottom).
// Five-a-side: one keeper, two defenders, one midfielder, one forward.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.50, home: true },
  { role: 'DF', x: 0.28, y: 0.26, home: true },
  { role: 'DF', x: 0.28, y: 0.74, home: true },
  { role: 'MF', x: 0.52, y: 0.50, home: true },
  { role: 'FW', x: 0.74, y: 0.50, home: true },
];

export const TUNING = {
  playerRadius: 13,
  ballRadius: 8,
  walkSpeed: 2.7,
  sprintSpeed: 4.1,
  aiSpeed: 2.55,
  gkSpeed: 2.9,
  staminaMax: 100,
  staminaDrain: 0.85,   // per frame while sprinting
  staminaRegen: 0.4,    // per frame otherwise
  ballFriction: 0.985,  // per frame
  ballMaxSpeed: 16,
  shootPower: 12.5,
  passPower: 7.5,
  dribblePower: 3.4,    // nudge the ball gets while a player runs with it
  kickCooldownFrames: 12,
  tackleRadius: 26,     // how close a player must be to touch the ball
  controlRadius: 30,    // ball sticks to a player inside this radius
  shotChargeMax: 45,    // frames of holding shoot to charge a shot
  goalKickPower: 9,
};

// What the on-screen help card shows.
export const CONTROLS = [
  ['W A S D / Arrows', 'Move your player'],
  ['SHIFT (hold)', 'Sprint — drains stamina'],
  ['SPACE (tap / hold)', 'Shoot — hold to charge power'],
  ['X or right-click', 'Pass to a teammate'],
  ['Mouse click', 'Shoot toward the pointer'],
  ['ENTER', 'Start / restart match'],
  ['P', 'Pause'],
  ['M', 'Mute'],
];
