// The pulse-ship: thrust movement with drag, mouse aim, hold-to-fire, and a dash
// that bursts forward with brief invulnerability. All of it answers in the same
// frame the input arrives.
import { BULLET, FIELD, PLAYER } from './config.js';
import { spawnTrail } from './particles.js';

/** A fresh ship in the middle of the arena, facing up. */
export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invuln: 0,
    dashing: false,
    trailTimer: 0,
  };
}

function clampToArena(player) {
  const m = PLAYER.radius + 6;
  if (player.x < m) {
    player.x = m;
    player.vx = 0;
  }
  if (player.x > FIELD.width - m) {
    player.x = FIELD.width - m;
    player.vx = 0;
  }
  if (player.y < m) {
    player.y = m;
    player.vy = 0;
  }
  if (player.y > FIELD.height - m) {
    player.y = FIELD.height - m;
    player.vy = 0;
  }
}

/**
 * One fixed step of the ship. Firing spawns bullets into `state.bullets`; the dash
 * leaves the ship invulnerable while it lasts. `state` is the whole game state.
 * `rng` is the seeded random source, so the same seed always plays the same game.
 */
export function updatePlayer(state, input, dt, audio, rng) {
  const player = state.player;
  if (!player) return;

  player.invuln = Math.max(0, player.invuln - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.fireTimer = Math.max(0, player.fireTimer - dt);
  player.angle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);

  // Dash: a short burst in the direction of travel (or the aim, when standing
  // still), invulnerable while it lasts, then a cooldown.
  if (input.dashPressed && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    const moving = Math.hypot(input.moveX, input.moveY) > 0;
    const dx = moving ? input.moveX : Math.cos(player.angle);
    const dy = moving ? input.moveY : Math.sin(player.angle);
    player.vx = dx * PLAYER.dashSpeed;
    player.vy = dy * PLAYER.dashSpeed;
    player.dashTimer = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    player.invuln = Math.max(player.invuln, PLAYER.dashTime + 0.08);
    player.dashing = true;
    audio.dash();
  }

  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    if (player.dashTimer <= 0) {
      player.dashing = false;
      state.dashSaveThisDash = false;
    }
  } else {
    player.vx += input.moveX * PLAYER.accel * dt;
    player.vy += input.moveY * PLAYER.accel * dt;
    const drag = Math.max(0, 1 - PLAYER.drag * dt);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToArena(player);

  // Engine trail, denser while dashing.
  player.trailTimer -= dt;
  if (player.trailTimer <= 0) {
    player.trailTimer = player.dashing ? 0.008 : 0.03;
    spawnTrail(state, player.x - Math.cos(player.angle) * 16, player.y - Math.sin(player.angle) * 16, rng);
  }

  // Hold the trigger to fire: one pulse bolt per interval, straight at the aim.
  if (input.mouseDown && player.fireTimer <= 0) {
    player.fireTimer = PLAYER.fireInterval;
    state.shotsFired += 1;
    const spread = (rng.next() - 0.5) * 0.05;
    const a = player.angle + spread;
    state.bullets.push({
      x: player.x + Math.cos(player.angle) * 20,
      y: player.y + Math.sin(player.angle) * 20,
      vx: Math.cos(a) * PLAYER.bulletSpeed,
      vy: Math.sin(a) * PLAYER.bulletSpeed,
      life: BULLET.life,
    });
    audio.shoot();
  }
}
