// The wave director and the three enemy kinds. A wave is a queue of kinds dealt
// out from the arena edges; when the queue and the field are both empty the wave
// is cleared, a bonus is paid, and the next wave begins after a banner.
import { ENEMY, FIELD, WAVE, waveName } from './config.js';

export const KIND_CHASER = 'chaser';
export const KIND_WEAVER = 'weaver';
export const KIND_SPLITTER = 'splitter';
export const KIND_MINI = 'mini';

/** The mix a wave of number `wave` holds: chasers first, weavers from wave 2, splitters from wave 3. */
export function planWave(wave, rng) {
  const count = WAVE.baseCount + wave * WAVE.perWave;
  const kinds = [];
  for (let i = 0; i < count; i += 1) {
    const roll = rng.next();
    if (wave >= 3 && roll < 0.22) kinds.push(KIND_SPLITTER);
    else if (wave >= 2 && roll < 0.55) kinds.push(KIND_WEAVER);
    else kinds.push(KIND_CHASER);
  }
  // Shuffle the queue so the wave never arrives in one predictable clump.
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds;
}

/** An enemy of `kind` just outside a random arena edge, never on top of the ship. */
export function spawnEnemy(state, kind, rng) {
  const def = ENEMY[kind];
  const margin = 30;
  const edge = rng.int(0, 3);
  let x;
  let y;
  if (edge === 0) {
    x = rng.range(margin, FIELD.width - margin);
    y = -margin;
  } else if (edge === 1) {
    x = rng.range(margin, FIELD.width - margin);
    y = FIELD.height + margin;
  } else if (edge === 2) {
    x = -margin;
    y = rng.range(margin, FIELD.height - margin);
  } else {
    x = FIELD.width + margin;
    y = rng.range(margin, FIELD.height - margin);
  }
  const player = state.player;
  if (player && Math.hypot(x - player.x, y - player.y) < 220) {
    x = FIELD.width - x;
    y = FIELD.height - y;
  }
  const speed = def.speed + def.speedPerWave * (state.wave - 1);
  state.enemies.push({
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    radius: def.radius,
    speed,
    phase: rng.angle(),
    spin: rng.range(-1.6, 1.6),
    nearMissed: false,
    bornAt: state.time,
  });
}

/**
 * An enemy of `kind` already inside the arena, below the HUD band and clear of
 * the ship: for staging a dense frame, where an edge spawn would still be
 * walking in when the picture is taken.
 */
export function spawnEnemyInside(state, kind, rng) {
  const def = ENEMY[kind];
  const player = state.player;
  let x;
  let y;
  let tries = 0;
  do {
    x = rng.range(80, FIELD.width - 80);
    y = rng.range(170, FIELD.height - 80);
    tries += 1;
  } while (player && Math.hypot(x - player.x, y - player.y) < 150 && tries < 12);
  const speed = def.speed + def.speedPerWave * (state.wave - 1);
  state.enemies.push({
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    radius: def.radius,
    speed,
    phase: rng.angle(),
    spin: rng.range(-1.6, 1.6),
    nearMissed: false,
    bornAt: state.time,
  });
}

/** A splitter that dies breaks into two minis at its own spot. */
export function splitOnDeath(state, enemy, rng) {
  state.splits += 1;
  for (let i = 0; i < 2; i += 1) {
    const def = ENEMY.mini;
    state.enemies.push({
      kind: KIND_MINI,
      x: enemy.x + rng.range(-14, 14),
      y: enemy.y + rng.range(-14, 14),
      vx: Math.cos(rng.angle()) * def.speed,
      vy: Math.sin(rng.angle()) * def.speed,
      hp: def.hp,
      radius: def.radius,
      speed: def.speed + def.speedPerWave * (state.wave - 1),
      phase: rng.angle(),
      spin: rng.range(-2, 2),
      nearMissed: false,
      bornAt: state.time,
    });
  }
}

/** One fixed step of every enemy's movement. Chasers steer at the ship, weavers
 *  sine-drift across their heading, splitters and minis drift straight at it. */
export function updateEnemies(state, dt) {
  const player = state.player;
  for (const enemy of state.enemies) {
    enemy.phase += dt * 3;
    if (enemy.kind === KIND_WEAVER) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const d = Math.hypot(dx, dy) || 1;
      const px = -dy / d;
      const py = dx / d;
      const sway = Math.sin(enemy.phase * 2.2) * 0.9;
      enemy.vx = (dx / d + px * sway) * enemy.speed;
      enemy.vy = (dy / d + py * sway) * enemy.speed;
    } else if (enemy.kind === KIND_CHASER || enemy.kind === KIND_MINI) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const d = Math.hypot(dx, dy) || 1;
      const steer = enemy.kind === KIND_MINI ? 6 : 3.2;
      enemy.vx += ((dx / d) * enemy.speed - enemy.vx) * Math.min(1, steer * dt);
      enemy.vy += ((dy / d) * enemy.speed - enemy.vy) * Math.min(1, steer * dt);
    } else {
      // Splitter: slow, steady, straight at the ship.
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const d = Math.hypot(dx, dy) || 1;
      enemy.vx = (dx / d) * enemy.speed;
      enemy.vy = (dy / d) * enemy.speed;
    }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
  }
}

/**
 * The director: deals the wave's queue out on a timer, and when the queue and the
 * field are both empty pays the clear bonus, raises the banner and starts the
 * next wave. Returns true when a wave was just cleared.
 */
export function updateDirector(state, dt, rng, audio) {
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0 && state.spawnQueue.length === 0) {
      state.spawnQueue = planWave(state.wave, rng);
      state.spawnTimer = 0.4;
    }
    return false;
  }
  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = Math.max(WAVE.intervalMin, WAVE.spawnInterval - state.wave * 0.05);
      spawnEnemy(state, state.spawnQueue.shift(), rng);
    }
    return false;
  }
  if (state.enemies.length === 0) {
    const bonus = WAVE.clearBonus * state.wave;
    state.score += bonus;
    if (!state.damageThisWave) state.flawlessWaves += 1;
    state.waveCleared = state.wave;
    state.clearBonus = bonus;
    state.wave += 1;
    state.damageThisWave = false;
    state.grazesThisWave = 0;
    state.bannerTimer = WAVE.bannerSeconds;
    state.bannerText = `WAVE ${state.wave} — ${waveName(state.wave)}`;
    audio.waveHorn();
    return true;
  }
  return false;
}

/** A few slow drifters for the title screen backdrop: no collisions, just motion. */
export function updateAmbient(state, dt) {
  for (const enemy of state.enemies) {
    enemy.phase += dt;
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    if (enemy.x < -60 || enemy.x > FIELD.width + 60 || enemy.y < -60 || enemy.y > FIELD.height + 60) {
      enemy.x = Math.random() * FIELD.width;
      enemy.y = -40;
      enemy.vx = 0;
      enemy.vy = enemy.speed * 0.5;
    }
  }
}
