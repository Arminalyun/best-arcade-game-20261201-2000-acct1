// Everything the eye sees: the starfield arena, the neon ships and enemies, the
// particles, and the HUD — score big at the top centre, hulls as icons in the
// top-left corner, the wave number top-right, the combo under the score — plus
// the title screen, the wave banner and the game-over screen.
import { FIELD, HULLS, PALETTE } from './config.js';
import { comboMultiplier } from './combat.js';
import { earnedMedals, MEDALS } from './medals.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function drawShip(ctx, x, y, angle, scale, color, core) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, TAU);
  ctx.fillStyle = core;
  ctx.fill();
  ctx.restore();
}

function drawPolygon(ctx, x, y, radius, sides, rotation, color, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * TAU;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarfield(ctx, state) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of state.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + star.phase));
    ctx.globalAlpha = star.alpha * twinkle;
    ctx.fillStyle = star.color;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 64; x < FIELD.width; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
  }
  for (let y = 64; y < FIELD.height; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();
  ctx.strokeStyle = PALETTE.arenaEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, FIELD.width - 8, FIELD.height - 8);
}

function drawBullets(ctx, state) {
  ctx.save();
  ctx.shadowColor = '#ffcf5c';
  ctx.shadowBlur = 8;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, TAU);
    ctx.fillStyle = PALETTE.bullet;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x, b.y, 1.8, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemies(ctx, state) {
  for (const e of state.enemies) {
    ctx.save();
    ctx.shadowBlur = 12;
    if (e.kind === 'chaser') {
      ctx.shadowColor = '#ff5340';
      const angle = Math.atan2(e.vy, e.vx);
      drawPolygon(ctx, e.x, e.y, e.radius + 3, 3, angle, '#ff5340', false);
      drawPolygon(ctx, e.x, e.y, e.radius - 6, 3, angle, '#ff5340', true);
    } else if (e.kind === 'weaver') {
      ctx.shadowColor = '#ffb020';
      drawPolygon(ctx, e.x, e.y, e.radius + 3, 4, e.phase, '#ffb020', false);
      drawPolygon(ctx, e.x, e.y, e.radius - 7, 4, e.phase, '#ffd166', true);
    } else if (e.kind === 'splitter') {
      ctx.shadowColor = '#b7a6ff';
      drawPolygon(ctx, e.x, e.y, e.radius + 3, 6, e.phase * 0.4, '#b7a6ff', false);
      drawPolygon(ctx, e.x, e.y, e.radius - 9, 6, e.phase * 0.4, '#8f7bff', true);
      ctx.fillStyle = '#efe9ff';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2', e.x, e.y + 0.5);
    } else {
      ctx.shadowColor = '#ff7a59';
      const angle = Math.atan2(e.vy, e.vx);
      drawPolygon(ctx, e.x, e.y, e.radius + 2, 3, angle, '#ff7a59', true);
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, state) {
  const player = state.player;
  if (!player) return;
  // Invulnerability blinks the ship so the player can see it.
  if (player.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) return;
  ctx.save();
  ctx.shadowColor = '#ffb020';
  ctx.shadowBlur = 18;
  // coverShipScale is set only by the cover-shot staging; the live game never
  // sets it, so this stays exactly 1 in real play.
  drawShip(ctx, player.x, player.y, player.angle, state.coverShipScale || 1, PALETTE.player, PALETTE.playerCore);
  ctx.restore();
  // Dash cooldown ring under the ship.
  if (player.dashCooldown > 0) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#ffb020';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - player.dashCooldown / 1.6));
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  ctx.save();
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of state.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.6)));
    ctx.font = `700 ${t.size}px system-ui, sans-serif`;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

function drawHullIcons(ctx, state) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('HULLS', 28, 30);
  for (let i = 0; i < HULLS; i += 1) {
    const x = 34 + i * 34;
    const y = 56;
    if (i < state.hulls) {
      ctx.shadowColor = '#ffb020';
      ctx.shadowBlur = 8;
      drawShip(ctx, x, y, -Math.PI / 2, 0.85, PALETTE.player, PALETTE.playerCore);
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = '#3a4a5c';
      ctx.lineWidth = 2;
      drawShip(ctx, x, y, -Math.PI / 2, 0.85, '#1c2836', '#1c2836');
    }
  }
  ctx.restore();
}

function drawMedals(ctx, state) {
  const total = MEDALS.length;
  const earned = state.medals.length;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`MEDALS ${earned}/${total}`, FIELD.width - 28, FIELD.height - 48);
  // A row of small pips in medal order: gold when earned, a dim outline when not.
  const gap = 16;
  const y = FIELD.height - 24;
  const startX = FIELD.width - 28 - (total - 1) * gap;
  for (let i = 0; i < total; i += 1) {
    const x = startX + i * gap;
    if (state.medals.includes(MEDALS[i].id)) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#3a4a5c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  // Score, big and centred at the top.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', FIELD.width / 2, 26);
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = '#ffb020';
  ctx.shadowBlur = 14;
  ctx.fillText(String(state.score), FIELD.width / 2, 60);
  ctx.restore();

  // The chain multiplier under the score, gold and growing as it pays.
  if (state.combo >= 2) {
    const big = state.combo >= 12 ? 44 : state.combo >= 8 ? 34 : 26;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${big}px system-ui, sans-serif`;
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = '#ff8c1a';
    ctx.shadowBlur = 14;
    ctx.fillText(`CHAIN x${comboMultiplier(state)}`, FIELD.width / 2, 104);
    ctx.restore();
  }

  drawHullIcons(ctx, state);
  drawMedals(ctx, state);

  // Wave number, top-right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WAVE', FIELD.width - 28, 30);
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = '#a78bfa';
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.wave), FIELD.width - 28, 60);
  ctx.restore();

  // Dash hint, bottom-left, small.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = state.player && state.player.dashCooldown > 0 ? '#3a4a5c' : PALETTE.muted;
  ctx.fillText('SPACE — DASH', 28, FIELD.height - 24);
  ctx.restore();
}

function drawBanner(ctx, state) {
  if (state.bannerTimer <= 0) return;
  const alpha = Math.min(1, state.bannerTimer * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.banner;
  ctx.shadowColor = '#ffb020';
  ctx.shadowBlur = 26;
  ctx.fillText(state.bannerText, FIELD.width / 2, FIELD.height / 2 - 30);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.shadowBlur = 0;
  ctx.fillText(state.wave === 1 ? 'CLEAR THE FIELD — GOOD LUCK, PILOT' : 'HOSTILES INBOUND', FIELD.width / 2, FIELD.height / 2 + 24);
  ctx.restore();
}

function drawClearBonus(ctx, state) {
  if (state.clearFlash <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.clearFlash * 1.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.shadowColor = '#ff8c1a';
  ctx.shadowBlur = 14;
  ctx.fillText(`WAVE ${state.waveCleared} CLEARED  +${state.clearBonus}`, FIELD.width / 2, 150);
  ctx.restore();
}

function drawTitle(ctx, state, best) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 96px system-ui, sans-serif';
  ctx.fillStyle = '#ffb020';
  ctx.shadowColor = '#ffb020';
  ctx.shadowBlur = 34;
  ctx.fillText('PULSEGRID', FIELD.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('A NEON ARENA WAVE SHOOTER', FIELD.width / 2, 258);
  ctx.font = '400 19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Blast the drifters. Chain kills into a combo. Dash through danger for near-miss bonuses.', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS — MOVE      MOUSE — AIM      HOLD CLICK — FIRE', FIELD.width / 2, 372);
  ctx.fillText('SPACE — DASH (BRIEF INVULNERABILITY)      R — RESTART', FIELD.width / 2, 406);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('CLICK TO START', FIELD.width / 2, 486);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 540);
  }
  ctx.restore();
}

function drawGameOver(ctx, state, best) {
  const accuracy = state.shotsFired > 0 ? Math.round((100 * state.shotsHit) / state.shotsFired) : 0;
  ctx.save();
  ctx.fillStyle = 'rgba(13, 10, 36, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 72px system-ui, sans-serif';
  ctx.fillStyle = '#ff5340';
  ctx.shadowColor = '#ff5340';
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', FIELD.width / 2, 158);
  ctx.shadowBlur = 0;
  if (state.deathCause) {
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = '#ff8a7a';
    ctx.fillText(`WHY YOU DIED: ${state.deathCause}`, FIELD.width / 2, 214);
  }
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 258);
  ctx.font = '800 76px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = '#ffb020';
  ctx.shadowBlur = 18;
  ctx.fillText(String(state.score), FIELD.width / 2, 322);
  ctx.shadowBlur = 0;
  let y = 404;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`WAVES CLEARED  ${Math.max(0, state.wave - 1)}      BEST CHAIN  x${state.bestCombo}      KILLS  ${state.kills}      ACCURACY  ${accuracy}%`, FIELD.width / 2, y);
  // Medals earned this run, five names to a line.
  const earned = earnedMedals(state);
  y += 36;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`MEDALS EARNED  ${earned.length}/${MEDALS.length}`, FIELD.width / 2, y);
  y += 26;
  ctx.font = '400 16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  if (earned.length === 0) {
    ctx.fillText('No medals this run — graze, chain and clear waves to earn them.', FIELD.width / 2, y);
    y += 24;
  } else {
    for (let i = 0; i < earned.length; i += 5) {
      const line = earned.slice(i, i + 5).map((m) => m.name).join('   ·   ');
      ctx.fillText(line, FIELD.width / 2, y);
      y += 24;
    }
  }
  if (state.score >= best && state.score > 0) {
    y += 10;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('NEW BEST SCORE!', FIELD.width / 2, y);
    y += 30;
  } else {
    y += 12;
  }
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('PRESS R — INSTANT RESTART', FIELD.width / 2, y);
  ctx.globalAlpha = 1;
  y += 34;
  ctx.font = '400 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('or click to play again', FIELD.width / 2, y);
  ctx.restore();
}

/** Paint one frame of `screen` over `state`. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      ctx.save();
      if (state.shake > 0.3) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      }
      drawStarfield(ctx, state);
      if (screen === SCREEN_TITLE) {
        drawEnemies(ctx, state);
        drawParticles(ctx, state);
        drawTitle(ctx, state, best);
      } else {
        drawBullets(ctx, state);
        drawEnemies(ctx, state);
        if (screen === SCREEN_PLAY) drawPlayer(ctx, state);
        drawParticles(ctx, state);
        drawHud(ctx, state);
        if (screen === SCREEN_PLAY) {
          drawBanner(ctx, state);
          drawClearBonus(ctx, state);
        }
        if (screen === SCREEN_OVER) drawGameOver(ctx, state, best);
      }
      ctx.restore();
      // Red flash on a hull hit, over everything.
      if (state.flash > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.45, state.flash);
        ctx.fillStyle = '#ff3b30';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.restore();
      }
    },
  };
}
