// Particles and floating text: explosions, engine trails, and the score popups
// that tell the player what just paid. All of it is drawn, never loaded.
import { FIELD } from './config.js';

/** A burst of `count` glowing shards flying out of (x, y). */
export function spawnExplosion(state, x, y, color, count, rng) {
  for (let i = 0; i < count; i += 1) {
    const a = rng.angle();
    const speed = 60 + rng.next() * 320;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.35 + rng.next() * 0.5,
      maxLife: 0.85,
      size: 2 + rng.next() * 3.5,
      color,
      drag: 2.2,
    });
  }
}

/** One small engine-trail mote behind the ship. */
export function spawnTrail(state, x, y, rng) {
  state.particles.push({
    x: x + (rng.next() - 0.5) * 6,
    y: y + (rng.next() - 0.5) * 6,
    vx: (rng.next() - 0.5) * 40,
    vy: (rng.next() - 0.5) * 40,
    life: 0.35,
    maxLife: 0.35,
    size: 2 + rng.next() * 2,
    color: '#ffc233',
    drag: 1,
  });
}

/** A score popup that rises and fades over about a second. Popups stay below
 *  the top HUD band and above the bottom HUD row, so they never cover the
 *  score, the chain, the hulls, the wave number or the medals. */
export function addText(state, x, y, text, color, size) {
  state.texts.push({
    x: Math.max(120, Math.min(FIELD.width - 120, x)),
    y: Math.max(150, Math.min(660, y)),
    text,
    color,
    size,
    life: 1.1,
    maxLife: 1.1,
  });
}

/** One fixed step: drift, drag and fade every particle and popup. */
export function updateParticles(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    const drag = Math.max(0, 1 - p.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let i = state.texts.length - 1; i >= 0; i -= 1) {
    const t = state.texts[i];
    t.life -= dt;
    t.y -= 34 * dt;
    if (t.life <= 0) state.texts.splice(i, 1);
  }
}
