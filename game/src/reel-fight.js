// reel-fight.js — the argument with the fish. Hold to reel: the fish comes
// closer and the line tightens. When it surges, easing off is the skill;
// reeling through a surge is how lines snap.

import { WATER_Y, rodOf, spendMinutes, showBanner } from './state.js';
import { drawFish } from './species.js';
import { rodTipAt } from './render-scene.js';
import { drawLine, endCast } from './casting.js';
import { soundReelClick, soundSurge, soundSnap, soundSplash } from './audio-synth.js';

export function beginFight(state) {
  const cast = state.cast;
  cast.phase = 'fight';
  cast.progress = 0;              // 0 far out .. 100 at the pier
  cast.tension = 26;
  cast.surge = 0;                 // seconds of surge remaining
  cast.nextSurge = 1.6 + state.rng() * 1.8;
  cast.tired = 0;                 // grows as the fight wears on
  cast.fishX = cast.landX;
  cast.fishY = cast.landY + 30;
  cast.clickAt = 0;
  state.phase = 'fight';
}

export function updateFight(state, dt, reeling) {
  const cast = state.cast;
  const rod = rodOf(state);
  const strength = cast.species.fight;
  cast.tired = Math.min(1, cast.tired + dt * 0.045);
  const vigour = strength * (1 - cast.tired * 0.45);

  // surges arrive on a rhythm you learn to read from the cue
  cast.nextSurge -= dt;
  if (cast.surge > 0) {
    cast.surge -= dt;
  } else if (cast.nextSurge <= 0) {
    cast.surge = 0.9 + state.rng() * 0.7;
    cast.nextSurge = 1.7 + state.rng() * 2.0;
    soundSurge();
    soundSplash(false);
  }
  const surging = cast.surge > 0;

  if (reeling) {
    const gain = (surging ? 2.2 : 10.5) * rod.reelSpeed / (0.55 + vigour * 0.6);
    cast.progress += gain * dt;
    cast.tension += (surging ? 46 : 17) * vigour * dt * (100 / rod.tensionCap);
    if (state.time - cast.clickAt > 0.09) {
      cast.clickAt = state.time;
      soundReelClick();
    }
  } else {
    cast.progress -= (surging ? 5.5 : 1.6) * vigour * dt;
    cast.tension -= 34 * dt;
  }
  cast.progress = Math.max(0, Math.min(100, cast.progress));
  cast.tension = Math.max(4, cast.tension);

  // the fish works the water between the bobber spot and the pier
  const homeX = 560;
  cast.fishX = cast.landX + (homeX - cast.landX) * (cast.progress / 100)
    + Math.sin(state.time * 1.7) * 26 * (surging ? 1.8 : 1);
  cast.fishY = WATER_Y + 92 + Math.sin(state.time * 2.6) * 16
    - (cast.progress > 82 ? (cast.progress - 82) * 1.5 : 0);
  state.rodBend = Math.min(1, cast.tension / rod.tensionCap) * 0.95;

  if (cast.tension >= rod.tensionCap) {
    soundSnap();
    soundSplash(true);
    showBanner(state, 'The line sang, then snapped. ' + cast.species.name + ' keeps the lure.', 2.8);
    spendMinutes(state, 6);
    endCast(state);
    return 'snapped';
  }
  if (cast.progress >= 100) {
    spendMinutes(state, 7);
    return 'landed';
  }
  return 'fighting';
}

export function drawFight(ctx, state) {
  const cast = state.cast;
  const tip = rodTipAt(state);
  const rod = rodOf(state);
  const strain = cast.tension / rod.tensionCap;
  const lineColor = strain > 0.78 ? '#ff5a3c' : strain > 0.55 ? '#ffc46b' : '#f4ead2';
  const mouth = { x: cast.fishX + cast.species.length * 0.42, y: cast.fishY - 6 };
  drawLine(ctx, tip, mouth, 0.015, lineColor);

  // thrash rings where the fish breaks the surface
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 3; i++) {
    const age = ((state.time * 0.9 + i / 3) % 1);
    ctx.strokeStyle = 'rgba(255,250,235,' + (0.55 * (1 - age)) + ')';
    ctx.beginPath();
    ctx.ellipse(cast.fishX, WATER_Y + 74, 26 + age * 88, 7 + age * 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // spray flecks
  ctx.fillStyle = 'rgba(255,250,235,0.85)';
  for (let i = 0; i < 14; i++) {
    const a = state.time * 3.1 + i * 2.4;
    const r = 30 + (i % 5) * 13;
    ctx.fillRect(cast.fishX + Math.cos(a) * r, WATER_Y + 66 - Math.abs(Math.sin(a * 1.3)) * 34, 3, 3);
  }

  const len = cast.species.length * (0.82 + cast.progress / 100 * 0.3);
  const tilt = Math.sin(state.time * 4.2) * 0.14 - 0.08;
  ctx.save();
  ctx.translate(cast.fishX, cast.fishY);
  ctx.rotate(tilt);
  ctx.translate(-cast.fishX, -cast.fishY);
  drawFish(ctx, cast.species, cast.fishX, cast.fishY, len, -1, state.time * 11, 1);
  ctx.restore();

  drawTensionMeter(ctx, state);
}

// The meter is the whole lesson: green is work, amber is warning, red is loss.
export function drawTensionMeter(ctx, state) {
  const cast = state.cast;
  const rod = rodOf(state);
  const w = 430;
  const x = 640 - w / 2;
  const y = 668;
  const frac = Math.min(1, cast.tension / rod.tensionCap);

  ctx.fillStyle = 'rgba(14,18,30,0.72)';
  roundRect(ctx, x - 18, y - 46, w + 36, 96, 14);
  ctx.fill();

  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center';
  const surging = cast.surge > 0;
  ctx.fillStyle = surging ? '#ffb02e' : '#f4ead2';
  ctx.fillText(surging ? 'IT SURGES — EASE OFF!' : 'HOLD TO REEL', 640, y - 16);

  // track with green/amber/red zones
  const zones = [[0, 0.52, '#57b06a'], [0.52, 0.78, '#e8b04b'], [0.78, 1, '#d94f30']];
  for (const [a, b, col] of zones) {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.34;
    ctx.fillRect(x + a * w, y, (b - a) * w, 17);
    ctx.globalAlpha = 1;
  }
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ed492');
  grad.addColorStop(0.55, '#ffc46b');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, frac * w, 17);
  ctx.strokeStyle = 'rgba(244,234,210,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 17);
  // needle
  ctx.fillStyle = '#fffaf0';
  const nx = x + frac * w;
  ctx.beginPath();
  ctx.moveTo(nx, y - 7);
  ctx.lineTo(nx - 7, y - 18);
  ctx.lineTo(nx + 7, y - 18);
  ctx.closePath();
  ctx.fill();

  // progress: how much lake is left between you and dinner
  ctx.fillStyle = 'rgba(244,234,210,0.25)';
  ctx.fillRect(x, y + 27, w, 8);
  ctx.fillStyle = '#8fd0e8';
  ctx.fillRect(x, y + 27, (cast.progress / 100) * w, 8);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#cfd8e4';
  ctx.fillText('LINE TENSION', x + 52, y + 52);
  ctx.fillText('FISH TO PIER ' + Math.round(cast.progress) + '%', x + w - 76, y + 52);
  ctx.textAlign = 'left';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
