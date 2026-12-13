// casting.js — charge the cast, watch the bobber, read the bite.
// Owns state.cast from the throw until the hook sets (or the fish leaves).

import { WATER_Y, spotOf, baitOf, duskAmount, spendMinutes, showBanner } from './state.js';
import { rollSpecies, rollCatch, drawFishShadow } from './species.js';
import { rodTipAt } from './render-scene.js';
import { soundCast, soundSplash, soundBite, soundHook } from './audio-synth.js';

export const CAST_MIN_X = 620;
export const CAST_MAX_X = 1160;

// Hold to charge: power sweeps up and eases back, so timing picks the spot.
export function beginCharge(state) {
  state.phase = 'charging';
  state.cast = { power: 0, dir: 1 };
}

export function updateCharge(state, dt) {
  const cast = state.cast;
  cast.power += cast.dir * dt * 0.85;
  if (cast.power >= 1) { cast.power = 1; cast.dir = -1; }
  if (cast.power <= 0.08 && cast.dir < 0) { cast.power = 0.08; cast.dir = 1; }
  state.rodBend = cast.power * 0.35;
}

// Release: the lure flies a parabola to a landing x set by power + rod.
export function releaseCast(state) {
  const spot = spotOf(state);
  const bait = baitOf(state);
  const reach = CAST_MIN_X + state.cast.power * (CAST_MAX_X - CAST_MIN_X);
  const landX = Math.min(CAST_MAX_X, reach + (state.rng() - 0.5) * 30);
  const tip = rodTipAt(state);
  const nightSlow = state.lantern ? 1 : 1 + duskAmount(state) * 0.55;
  const wait = (spot.biteWait[0] + state.rng() * (spot.biteWait[1] - spot.biteWait[0]))
    * bait.biteSpeed * nightSlow;
  state.cast = {
    phase: 'flying', t: 0, dur: 0.85,
    fromX: tip.x, fromY: tip.y, landX, landY: WATER_Y + 66 + state.cast.power * 90,
    biteAt: wait, nibbles: 0, nextNibble: 1.2 + state.rng() * 2,
    shadows: spawnShadows(state, landX),
    species: null, kg: 0, coins: 0,
  };
  state.phase = 'waiting';
  state.rodBend = 0.12;
  soundCast();
  spendMinutes(state, 4);
}

function spawnShadows(state, landX) {
  const shadows = [];
  const count = 2 + Math.floor(state.rng() * 3);
  for (let i = 0; i < count; i++) {
    shadows.push({
      x: landX + (state.rng() - 0.5) * 460,
      y: WATER_Y + 96 + state.rng() * 150,
      len: 56 + state.rng() * 92,
      dir: state.rng() < 0.5 ? 1 : -1,
      speed: 14 + state.rng() * 26,
      phase: state.rng() * Math.PI * 2,
      curious: i === 0, // one shadow is the fish that will bite
    });
  }
  return shadows;
}

export function updateWaiting(state, dt) {
  const cast = state.cast;
  if (!cast) return;
  cast.t += dt;

  if (cast.phase === 'flying' && cast.t >= cast.dur) {
    cast.phase = 'floating';
    cast.t = 0;
    soundSplash(false);
    cast.splashAt = state.time;
  }
  if (cast.phase !== 'floating') return;

  // shadows drift; the curious one circles in toward the bobber
  for (const sh of cast.shadows) {
    if (sh.curious) {
      const closeness = Math.min(1, cast.t / Math.max(0.1, cast.biteAt));
      const orbit = 150 - closeness * 118;
      sh.x = cast.landX + Math.cos(state.time * 0.55 + sh.phase) * orbit;
      sh.y = cast.landY + 34 + Math.sin(state.time * 0.55 + sh.phase) * 20;
      sh.dir = Math.sin(state.time * 0.55 + sh.phase) > 0 ? -1 : 1;
    } else {
      sh.x += sh.dir * sh.speed * dt;
      if (sh.x < 560) sh.dir = 1;
      if (sh.x > 1230) sh.dir = -1;
      sh.y += Math.sin(state.time * 0.8 + sh.phase) * 6 * dt;
    }
  }

  // nibbles telegraph the real bite; striking at one scares the fish off
  cast.nextNibble -= dt;
  if (cast.nextNibble <= 0 && cast.t < cast.biteAt - 0.7) {
    cast.nibbles++;
    cast.nibbleAt = state.time;
    cast.nextNibble = 0.9 + state.rng() * 1.8;
  }

  if (cast.t >= cast.biteAt) {
    cast.phase = 'bite';
    cast.biteWindow = 0.95;
    state.phase = 'bite';
    soundBite();
    soundSplash(true);
  }
}

export function updateBite(state, dt) {
  const cast = state.cast;
  cast.biteWindow -= dt;
  if (cast.biteWindow <= 0) {
    showBanner(state, 'Too slow — it spat the hook and left.', 2.2);
    endCast(state);
  }
}

// The strike: right moment hooks the fish, wrong moment ends the cast.
export function strike(state) {
  const cast = state.cast;
  if (state.phase === 'bite') {
    const spot = spotOf(state);
    const rareBoost = spot.rareBoost + baitOf(state).rareBoost;
    cast.species = rollSpecies(state, spot, rareBoost);
    const rolled = rollCatch(state, cast.species);
    cast.kg = rolled.kg;
    cast.coins = rolled.coins;
    soundHook();
    return 'hooked';
  }
  if (state.phase === 'waiting' && cast && cast.phase === 'floating') {
    showBanner(state, cast.nibbles > 0
      ? 'That was only a nibble. The real bite pulls the bobber under.'
      : 'You struck at empty water. Wait for the plunge.', 2.4);
    endCast(state);
    return 'scared';
  }
  return 'nothing';
}

export function endCast(state) {
  state.cast = null;
  state.phase = 'idle';
  state.rodBend = 0;
}

// --- drawing ---------------------------------------------------------------

export function drawCast(ctx, state) {
  const cast = state.cast;
  if (!cast) return;
  const tip = rodTipAt(state);

  if (cast.phase === 'flying') {
    const t = Math.min(1, cast.t / cast.dur);
    const x = cast.fromX + (cast.landX - cast.fromX) * t;
    const y = cast.fromY + (cast.landY - cast.fromY) * t - Math.sin(t * Math.PI) * 190;
    drawLine(ctx, tip, { x, y }, 0.25, '#f4ead2');
    ctx.fillStyle = '#e8b04b';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // shadows first, under the surface glare
  for (const sh of cast.shadows) {
    drawFishShadow(ctx, sh.x, sh.y, sh.len, sh.dir,
      state.time * 5 + sh.phase, sh.curious ? 0.34 : 0.22);
  }

  const bob = bobberPos(state);
  drawLine(ctx, tip, bob, state.phase === 'bite' ? 0.02 : 0.16, '#f4ead2');
  drawRipples(ctx, state, bob);
  drawBobber(ctx, state, bob);
}

export function bobberPos(state) {
  const cast = state.cast;
  let y = cast.landY + Math.sin(state.time * 2.1) * 3;
  if (cast.nibbleAt && state.time - cast.nibbleAt < 0.32) {
    y += Math.sin((state.time - cast.nibbleAt) / 0.32 * Math.PI) * 7;
  }
  if (state.phase === 'bite') y += 16; // plunged under
  return { x: cast.landX, y };
}

function drawRipples(ctx, state, bob) {
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const age = ((state.time * 0.55 + i / 3) % 1);
    ctx.strokeStyle = 'rgba(255,244,220,' + (0.4 * (1 - age)) + ')';
    ctx.beginPath();
    ctx.ellipse(bob.x, bob.y + 4, 12 + age * 52, 4 + age * 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.cast.splashAt && state.time - state.cast.splashAt < 0.7) {
    const age = (state.time - state.cast.splashAt) / 0.7;
    ctx.strokeStyle = 'rgba(255,250,235,' + (0.75 * (1 - age)) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(bob.x, bob.y + 4, 10 + age * 74, 4 + age * 19, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBobber(ctx, state, bob) {
  if (state.phase === 'bite') {
    // the shout: a fat amber ! over the plunge rings
    ctx.fillStyle = 'rgba(255,250,235,0.9)';
    ctx.beginPath();
    ctx.ellipse(bob.x, bob.y - 6, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '900 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(70,36,10,0.9)';
    ctx.strokeText('!', bob.x, bob.y - 44);
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('!', bob.x, bob.y - 44);
    ctx.textAlign = 'left';
    return;
  }
  ctx.fillStyle = '#d94f30';
  ctx.beginPath();
  ctx.arc(bob.x, bob.y, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f7f2e4';
  ctx.beginPath();
  ctx.arc(bob.x, bob.y, 9, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,40,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(bob.x, bob.y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#f7f2e4';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(bob.x, bob.y - 8);
  ctx.lineTo(bob.x, bob.y - 20);
  ctx.stroke();
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.arc(bob.x, bob.y - 22, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

// A line with a believable sag; sag 0 = bar-taut.
export function drawLine(ctx, from, to, sag, color) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 + sag * Math.hypot(to.x - from.x, to.y - from.y) * 0.22;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(mx, my, to.x, to.y);
  ctx.stroke();
}
