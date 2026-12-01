// The deterministic screenshot scenes behind ?shot=cover|wave|combo|gameover.
// Each one plays the real rules forward from a fresh game for a fixed number of
// steps, steered by a simple autopilot (chase the nearest enemy, keep a little
// distance, fire always, dash when one gets close), so the frame is what a real
// game looks like and the same seed always gives the same frame.
//
// NOTE: startGame() swaps in a fresh state object, so every scene reads
// game.state AFTER starting the game — never a state captured before it.
import { FIELD, PLAYER, STEP } from './config.js';
import { planWave, spawnEnemy, spawnEnemyInside } from './enemies.js';
import { addText, spawnExplosion } from './particles.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const COVER_SECONDS = 24;
const WAVE_SECONDS = 1.2;
const COMBO_SECONDS = 1.5;
const BRAVE_SECONDS = 32;
const DOOMED_LIMIT_SECONDS = 90;

/** Aim at the nearest enemy; return null when the field is empty. */
function nearestEnemy(state) {
  let best = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return { enemy: best, distance: bestD };
}

/**
 * The autopilot's input for one step. `brave` plays properly; a cowardly pilot
 * stands still and never dashes, which is how the game-over scene dies.
 */
function autopilotInput(state, brave) {
  const player = state.player;
  const { enemy, distance } = nearestEnemy(state);
  const input = {
    moveX: 0,
    moveY: 0,
    mouseX: enemy ? enemy.x : FIELD.width / 2,
    mouseY: enemy ? enemy.y : FIELD.height / 2,
    mouseDown: true,
    dashPressed: false,
    restartPressed: false,
    confirmPressed: false,
  };
  if (!brave || !enemy) return input;
  // Keep about 170px from the nearest enemy, strafing sideways around it.
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  const want = distance < 150 ? 1 : distance > 220 ? -1 : 0;
  const strafe = 0.7;
  input.moveX = (dx / d) * want + (-dy / d) * strafe;
  input.moveY = (dy / d) * want + (dx / d) * strafe;
  const len = Math.hypot(input.moveX, input.moveY) || 1;
  input.moveX /= len;
  input.moveY /= len;
  if (distance < 75 && player.dashCooldown <= 0) input.dashPressed = true;
  return input;
}

function runSteps(game, seconds, brave) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (game.state.screen !== 'play') break;
    game.step(autopilotInput(game.state, brave), STEP);
  }
}

/** Fill the field until at least `count` enemies are on screen, placed inside
 *  the arena below the HUD band, then let them step in for a second. */
function topUpEnemies(game, count) {
  const { rng } = game;
  const kinds = ['chaser', 'weaver', 'splitter', 'mini'];
  while (game.state.enemies.length < count) {
    spawnEnemyInside(game.state, kinds[game.state.enemies.length % kinds.length], rng);
  }
  for (let i = 0; i < 25; i += 1) {
    if (game.state.screen !== 'play') break;
    game.step(autopilotInput(game.state, true), STEP);
  }
}

/** A volley of bolts already in flight from the ship toward the nearest hostiles. */
function seedBullets(state, rng) {
  const player = state.player;
  const targets = [...state.enemies].sort(
    (a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y),
  ).slice(0, 12); // a fuller volley already in flight
  for (const t of targets) {
    const a = Math.atan2(t.y - player.y, t.x - player.x);
    const dist = 60 + rng.next() * 160;
    state.bullets.push({
      x: player.x + Math.cos(a) * dist,
      y: player.y + Math.sin(a) * dist,
      vx: Math.cos(a) * PLAYER.bulletSpeed,
      vy: Math.sin(a) * PLAYER.bulletSpeed,
      life: 0.8,
    });
  }
}

/**
 * Set `game` to the named scene and return the screen to draw over it and the
 * best score to show. Any other name stages the cover.
 */
export function stageShot(name, game) {
  const { rng } = game;
  if (name === 'wave') {
    game.startGame();
    const state = game.state;
    state.wave = 5;
    state.score = 125000;
    state.bannerTimer = 2.2;
    state.bannerText = 'WAVE 5 — SPLITTER SWARM';
    state.spawnQueue = planWave(5, rng);
    for (let i = 0; i < 16; i += 1) spawnEnemy(state, state.spawnQueue.shift(), rng);
    runSteps(game, WAVE_SECONDS, true);
    // Fill the frame behind the banner: hostiles already inside the arena.
    topUpEnemies(game, 24);
    spawnExplosion(game.state, FIELD.width / 2 + 260, FIELD.height / 2 + 120, '#ffb020', 16, rng);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'combo') {
    game.startGame();
    const state = game.state;
    state.wave = 3;
    state.score = 187000;
    state.combo = 13;
    state.bestCombo = 12;
    state.bannerTimer = 0;
    // A dense ring of hostiles closing in, one splitter mid-split, one
    // explosion already blooming, and the graze chain paying out loud.
    for (let i = 0; i < 20; i += 1) {
      const kinds = ['chaser', 'weaver', 'splitter'];
      spawnEnemyInside(state, kinds[i % kinds.length], rng);
    }
    spawnExplosion(state, FIELD.width / 2 + 180, FIELD.height / 2 - 60, '#ff5340', 22, rng);
    spawnExplosion(state, FIELD.width / 2 - 320, FIELD.height / 2 + 110, '#ffb020', 18, rng);
    seedBullets(state, rng);
    runSteps(game, COMBO_SECONDS, true);
    // Fresh callouts, added after the steps so they are still on screen.
    addText(game.state, FIELD.width / 2, 200, 'CHAIN x13  +24,000', '#ffb020', 40);
    addText(game.state, game.state.player.x, game.state.player.y - 40, 'NEAR MISS +500', '#ffb020', 18);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'gameover') {
    game.startGame();
    const state = game.state;
    state.wave = 3;
    state.spawnQueue = planWave(3, rng);
    // A real run first: the brave pilot banks a score, then goes doomed —
    // stands still, stops firing, never dashes — and is caught out for real.
    runSteps(game, BRAVE_SECONDS, true);
    const doomed = {
      moveX: 0,
      moveY: 0,
      mouseX: FIELD.width / 2,
      mouseY: FIELD.height / 2,
      mouseDown: false,
      dashPressed: false,
      restartPressed: false,
      confirmPressed: false,
    };
    const limit = Math.floor(DOOMED_LIMIT_SECONDS / STEP);
    for (let i = 0; i < limit; i += 1) {
      if (game.state.screen !== 'play') break;
      game.step(doomed, STEP);
    }
    // Let the explosion particles settle over the game-over screen.
    for (let i = 0; i < 30; i += 1) {
      game.step({ ...doomed }, STEP);
    }
    return { screen: SCREEN_OVER, best: game.state.score };
  }
  // Cover: wave 7 at its busiest — a full field, bolts in flight, blooming
  // explosions, and the chain paying at x13. Never a title screen.
  // Shot-only staging: the live game still starts at wave 1 with 3 hulls.
  game.startGame();
  const state = game.state;
  state.wave = 7;
  state.bannerTimer = 0;
  state.spawnQueue = planWave(7, rng);
  for (let i = 0; i < 10; i += 1) spawnEnemy(state, state.spawnQueue.shift(), rng);
  // Extra hulls for the staged run so the autopilot survives the wave-7 pace
  // long enough for the frame to fill; reset to 3 below for the picture.
  state.hulls = 9;
  runSteps(game, COVER_SECONDS, true);
  // Centre the ship, then ring it with hostiles so the frame fills.
  game.state.player.x = FIELD.width / 2;
  game.state.player.y = 400;
  game.state.player.vx = 0;
  game.state.player.vy = 0;
  game.state.bannerTimer = 0;
  game.state.clearFlash = 0;
  game.state.hulls = 3;
  // The staged ship reads bigger at thumbnail size; the renderer only applies
  // this scale when the flag is set, so the live game is untouched.
  game.state.coverShipScale = 1.45;
  topUpEnemies(game, 34);
  // The nearest threats read bigger too — radii are visual here, the picture
  // is taken right after staging with no more steps.
  const byDistance = [...game.state.enemies].sort(
    (a, b) => Math.hypot(a.x - game.state.player.x, a.y - game.state.player.y)
      - Math.hypot(b.x - game.state.player.x, b.y - game.state.player.y),
  );
  for (const e of byDistance.slice(0, 6)) e.radius *= 1.4;
  game.state.texts.length = 0;
  seedBullets(game.state, rng);
  game.state.combo = Math.max(game.state.combo, 13);
  game.state.bestCombo = Math.max(game.state.bestCombo, 12);
  const { enemy } = nearestEnemy(game.state);
  if (enemy) spawnExplosion(game.state, enemy.x, enemy.y, '#ff5340', 18, rng);
  // A second bloom low on the right, clear of the CHAIN x13! callout.
  const far = [...game.state.enemies].sort(
    (a, b) => Math.hypot(a.x - FIELD.width * 0.82, a.y - FIELD.height * 0.72)
      - Math.hypot(b.x - FIELD.width * 0.82, b.y - FIELD.height * 0.72),
  )[0];
  if (far && far !== enemy) spawnExplosion(game.state, far.x, far.y, '#ffb020', 16, rng);
  addText(game.state, FIELD.width / 2, 200, 'CHAIN x13!', '#ffb020', 44);
  return { screen: SCREEN_PLAY, best: 0 };
}
