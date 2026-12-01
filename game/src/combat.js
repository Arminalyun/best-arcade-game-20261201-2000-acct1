// Combat: bullets fly, hits land, and the score is paid. A kill pays 1000 times
// the chain multiplier and raises the chain; a hit on the ship costs a hull and
// resets the chain; an enemy that slips past within the near-miss radius pays 500
// and feeds the chain too. Every death has a visible cause: shake, red flash,
// a floating reason, and a "why you died" line on the game-over screen.
import { ENEMY, FIELD, NEAR_MISS_RADIUS, PLAYER, SCORING } from './config.js';
import { splitOnDeath } from './enemies.js';
import { addText, spawnExplosion } from './particles.js';

/** The chain multiplier from the current chain: one kill's worth per step, capped. */
export function comboMultiplier(state) {
  return Math.max(1, Math.min(state.combo, SCORING.maxMultiplier));
}

/** A giant centre callout when the chain crosses a milestone — the moment the
 *  screenshot wants to catch. */
function maybeChainCallout(state) {
  if (state.combo === 8 || state.combo === 12) {
    addText(state, FIELD.width / 2, 200, `CHAIN x${comboMultiplier(state)}!`, '#ffb020', 44);
  }
}

function awardKill(state, enemy, rng, audio) {
  const mult = comboMultiplier(state);
  const points = ENEMY[enemy.kind].score * mult;
  state.score += points;
  state.combo += 1;
  state.kills += 1;
  state.bestCombo = Math.max(state.bestCombo, comboMultiplier(state));
  addText(state, enemy.x, enemy.y - 18, `+${points}`, ENEMY[enemy.kind].color, 20);
  spawnExplosion(state, enemy.x, enemy.y, ENEMY[enemy.kind].color, enemy.kind === 'splitter' ? 26 : 16, rng);
  audio.explode();
  maybeChainCallout(state);
  if (enemy.kind === 'splitter') splitOnDeath(state, enemy, rng);
}

/** One fixed step: move bullets, then resolve every collision. */
export function updateCombat(state, dt, rng, audio) {
  const player = state.player;

  // Bullets fly straight and die at the arena edge.
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -8 || b.x > FIELD.width + 8 || b.y < -8 || b.y > FIELD.height + 8) {
      state.bullets.splice(i, 1);
    }
  }

  // Bullets against enemies: a hit costs one hp; at zero the enemy dies and pays.
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    let spent = false;
    for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
      const e = state.enemies[j];
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      const r = e.radius + 4;
      if (dx * dx + dy * dy <= r * r) {
        e.hp -= 1;
        state.shotsHit += 1;
        spent = true;
        spawnExplosion(state, b.x, b.y, '#ffe9a8', 4, rng);
        if (e.hp <= 0) {
          state.enemies.splice(j, 1);
          awardKill(state, e, rng, audio);
        }
        break;
      }
    }
    if (spent) state.bullets.splice(i, 1);
  }

  // Near misses: an enemy inside the radius that has not hit the ship pays 500
  // and feeds the chain, once per enemy. Dashing through a crowd is how the
  // chain climbs fastest.
  for (const e of state.enemies) {
    if (e.nearMissed) continue;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < NEAR_MISS_RADIUS + e.radius && d > e.radius + PLAYER.radius) {
      e.nearMissed = true;
      state.score += SCORING.nearMiss;
      state.combo += 1;
      state.grazes += 1;
      state.grazesThisWave += 1;
      state.bestCombo = Math.max(state.bestCombo, comboMultiplier(state));
      addText(state, player.x, player.y - 30, `NEAR MISS +${SCORING.nearMiss}`, '#ffb020', 18);
      audio.nearMiss();
      maybeChainCallout(state);
    }
  }

  // Dash save: an enemy overlapping the ship while it dashes through is
  // survived by the dash itself — that counts, once per dash.
  if (player.dashing && !state.dashSaveThisDash) {
    for (const e of state.enemies) {
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const r = e.radius + PLAYER.radius;
      if (dx * dx + dy * dy <= r * r) {
        state.dashSaves += 1;
        state.dashSaveThisDash = true;
        addText(state, player.x, player.y - 34, 'DASH SAVE!', '#ffb020', 20);
        break;
      }
    }
  }

  // Enemies against the ship: a hit costs a hull, shakes the screen, flashes red
  // and resets the chain. Invulnerability (after a hit, or while dashing) blocks it.
  if (player.invuln <= 0) {
    for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
      const e = state.enemies[j];
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const r = e.radius + PLAYER.radius - 2;
      if (dx * dx + dy * dy <= r * r) {
        state.enemies.splice(j, 1);
        spawnExplosion(state, e.x, e.y, ENEMY[e.kind].color, 14, rng);
        state.hulls -= 1;
        state.combo = 0;
        state.damageThisWave = true;
        state.shake = 14;
        state.flash = 0.55;
        player.invuln = PLAYER.invulnAfterHit;
        player.vx = (dx / (Math.hypot(dx, dy) || 1)) * -320;
        player.vy = (dy / (Math.hypot(dx, dy) || 1)) * -320;
        audio.hit();
        if (state.hulls <= 0) {
          state.deathCause = `RAMMED BY A ${e.kind.toUpperCase()}`;
        } else {
          addText(state, player.x, player.y - 34, `HULL BREACH — ${state.hulls} LEFT`, '#ff5340', 22);
        }
        break;
      }
    }
  }
}
