// PULSEGRID tuning: every number and colour in one place. The arena is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule here
// depends on the screen size.
//
// Signature look: a deep violet/indigo field with amber and orange accents and
// white tracers — never cyan/magenta on black.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 360,
  drag: 5.5,
  fireInterval: 0.13,
  bulletSpeed: 780,
  dashSpeed: 980,
  dashTime: 0.18,
  dashCooldown: 1.6,
  invulnAfterHit: 2.0,
};

export const HULLS = 3;

export const BULLET = { radius: 4, life: 0.85 };

export const ENEMY = {
  chaser: { radius: 16, hp: 1, speed: 132, speedPerWave: 9, score: 1000, color: '#ff5340' },
  weaver: { radius: 15, hp: 1, speed: 168, speedPerWave: 8, score: 1500, color: '#ffb020' },
  splitter: { radius: 24, hp: 2, speed: 86, speedPerWave: 6, score: 2000, color: '#b7a6ff' },
  mini: { radius: 10, hp: 1, speed: 205, speedPerWave: 8, score: 500, color: '#ff7a59' },
};

/** Wave director: how many enemies a wave holds and how fast they arrive. */
export const WAVE = {
  baseCount: 5,
  perWave: 3,
  spawnInterval: 0.85,
  intervalMin: 0.26,
  clearBonus: 2500,
  bannerSeconds: 2.2,
};

/** The name each wave carries on its banner, so escalation reads at a glance. */
export function waveName(wave) {
  const names = {
    1: 'FIRST CONTACT',
    2: 'WEAVER SWARM',
    3: 'SPLITTER SWARM',
    4: 'CROSSFIRE',
    5: 'SPLITTER SWARM',
    6: 'THE THICKENING',
    7: 'HORNET NEST',
    8: 'VOID SURGE',
  };
  return names[wave] ?? 'THE STORM';
}

/** Scoring: a kill pays 1000 times the chain multiplier; a near miss pays 500 and feeds the chain. */
export const SCORING = {
  killBase: 1000,
  nearMiss: 500,
  maxMultiplier: 12,
};

/** An enemy inside this radius that does not hit the ship is a near miss. */
export const NEAR_MISS_RADIUS = 88;

export const PALETTE = {
  backdrop: '#0d0a24',
  arenaEdge: '#5b3fae',
  grid: '#1c1447',
  player: '#ffc233',
  playerCore: '#fff3d6',
  bullet: '#ffe9a8',
  text: '#f4efff',
  muted: '#9a8fc7',
  gold: '#ffb020',
  danger: '#ff5340',
  banner: '#ffb020',
  panel: 'rgba(13, 10, 36, 0.82)',
};

export const FONT = 'system-ui, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pulsegrid.best';
