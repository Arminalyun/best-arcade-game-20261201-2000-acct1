// PULSEGRID boot and the one loop: input is read every frame, the game advances
// in fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between three screens: title,
// play and game over.
//
// ?seed=N fixes the enemy pattern. ?shot=cover|wave|combo|gameover (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, HULLS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput, idleInput } from './input.js';
import { createPlayer, updatePlayer } from './player.js';
import { planWave, updateAmbient, updateDirector, updateEnemies } from './enemies.js';
import { updateCombat } from './combat.js';
import { addText, updateParticles } from './particles.js';
import { checkMedals } from './medals.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

/** A fresh game state: score, hulls, wave, and empty fields. */
function createState(rng) {
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height),
      size: rng.next() < 0.85 ? 1 : 2,
      alpha: rng.range(0.3, 0.9),
      phase: rng.angle(),
      color: rng.next() < 0.8 ? '#cfe8ff' : '#9be8ff',
    });
  }
  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    kills: 0,
    hulls: HULLS,
    wave: 1,
    waveCleared: 0,
    clearBonus: 0,
    clearFlash: 0,
    bannerTimer: 0,
    bannerText: '',
    spawnQueue: [],
    spawnTimer: 0,
    shake: 0,
    flash: 0,
    deathCause: '',
    // Medal progression: earned ids plus the counters their tests read.
    // All of it is plain game state, so medals are deterministic.
    medals: [],
    grazes: 0,
    grazesThisWave: 0,
    splits: 0,
    dashSaves: 0,
    dashSaveThisDash: false,
    damageThisWave: false,
    flawlessWaves: 0,
    shotsFired: 0,
    shotsHit: 0,
    player: createPlayer(),
    bullets: [],
    enemies: [],
    particles: [],
    texts: [],
    stars,
  };
  // A few slow drifters behind the title screen.
  for (let i = 0; i < 5; i += 1) {
    state.enemies.push({
      kind: rng.next() < 0.5 ? 'chaser' : 'weaver',
      x: rng.range(60, FIELD.width - 60),
      y: rng.range(40, FIELD.height - 240),
      vx: 0,
      vy: rng.range(28, 62),
      hp: 1,
      radius: 16,
      speed: 50,
      phase: rng.angle(),
      spin: 0,
      nearMissed: true,
      bornAt: 0,
    });
  }
  return state;
}

/** The game: its state, its step, and starting a run. */
export function createGame(seedValue) {
  const rng = createRandom(seedValue);
  const audio = createAudio();
  let state = createState(rng);

  function startGame() {
    state = createState(rng);
    state.screen = SCREEN_PLAY;
    state.bannerTimer = 2.2;
    state.bannerText = 'WAVE 1 — FIRST CONTACT';
    state.spawnQueue = planWave(1, rng);
    state.spawnTimer = 0.6;
    audio.unlock();
    audio.waveHorn();
  }

  /** One fixed step of the whole game, driven by an input snapshot. */
  function step(input, dt) {
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 34);
    state.flash = Math.max(0, state.flash - dt * 1.4);
    state.clearFlash = Math.max(0, state.clearFlash - dt * 0.7);
    if (state.screen === SCREEN_TITLE) {
      updateAmbient(state, dt);
      updateParticles(state, dt);
      return;
    }
    if (state.screen === SCREEN_OVER) {
      updateParticles(state, dt);
      return;
    }
    updatePlayer(state, input, dt, audio, rng);
    updateEnemies(state, dt);
    if (updateDirector(state, dt, rng, audio)) {
      state.clearFlash = 1.6;
    }
    updateCombat(state, dt, rng, audio);
    // Medals are checked once per step, after every event that can earn one.
    const freshMedals = checkMedals(state);
    for (const medal of freshMedals) {
      addText(state, FIELD.width / 2, 260, `MEDAL — ${medal.name}`, '#ffb020', 26);
      audio.medal();
    }
    updateParticles(state, dt);
    if (state.hulls <= 0) {
      state.screen = SCREEN_OVER;
      audio.gameOver();
    }
  }

  return {
    get state() {
      return state;
    },
    rng,
    audio,
    startGame,
    step,
    reset() {
      state = createState(rng);
    },
  };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);
// Debug hook: the live state, for play-testing from the console.
window.__game = game;

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hull lost.
  function announce(message) {
    status.textContent = message;
  }

  function endGame() {
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(`Game over. Final score ${game.state.score}. Best ${best}. Press R to restart.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const snapshot = input.read();
    const state = game.state;

    if (snapshot.confirmPressed) game.audio.unlock();
    if (state.screen === SCREEN_TITLE && snapshot.confirmPressed) {
      game.startGame();
      announce('Playing. Three hulls. Wave one.');
    } else if (state.screen === SCREEN_OVER && (snapshot.restartPressed || snapshot.confirmPressed)) {
      game.startGame();
      announce('Playing. Three hulls. Wave one.');
    }

    while (accumulator >= STEP) {
      const before = game.state.screen;
      game.step(game.state.screen === SCREEN_TITLE ? idleInput() : snapshot, STEP);
      accumulator -= STEP;
      if (before === SCREEN_PLAY && game.state.screen === SCREEN_OVER) endGame();
      if (game.state.screen !== SCREEN_PLAY && game.state.screen !== SCREEN_TITLE) break;
    }
    renderer.draw(game.state, game.state.screen, best);
  }

  announce('PULSEGRID. Click or press Space to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
