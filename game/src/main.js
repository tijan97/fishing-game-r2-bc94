// main.js — boot, the frame loop, phase routing, and ?shot= staging so
// screenshots are real renders of exact moments in the evening.

import {
  VIEW_W, VIEW_H, newEvening, showBanner,
} from './state.js';
import { drawScene } from './render-scene.js';
import {
  beginCharge, updateCharge, releaseCast, updateWaiting, updateBite,
  strike, drawCast, endCast,
} from './casting.js';
import { beginFight, updateFight, drawFight } from './reel-fight.js';
import { landCatch, drawCatchLog, drawCatchCard, beginSummary, drawSummary } from './catch-log.js';
import { drawShop, toggleShop, shopClick } from './shop.js';
import { drawHud, spotButtons, shopButton } from './hud.js';
import { attachInput } from './input.js';
import { wakeAudio } from './audio-synth.js';
import { speciesById } from './species.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261213);
let state = newEvening(seed);
let held = { down: false };

function resetEvening() {
  state = newEvening(seed + Math.floor(Math.random() * 100000));
  showBanner(state, '18:00. The lake is gold and listening.', 3);
}

function press(x, y) {
  wakeAudio();
  if (state.shopOpen) {
    if (x >= 0) shopClick(state, x, y);
    return;
  }
  if (x >= 0 && hitButton(shopButton, x, y)) { toggleShop(state); return; }
  if (x >= 0) {
    for (const btn of spotButtons) {
      if (hitButton(btn, x, y) && (state.phase === 'idle')) {
        state.spotIndex = btn.index;
        return;
      }
    }
  }
  if (state.phase === 'idle') beginCharge(state);
  else if (state.phase === 'waiting' || state.phase === 'bite') {
    if (strike(state) === 'hooked') beginFight(state);
  } else if (state.phase === 'catch') {
    state.phase = 'idle';
    state.rodBend = 0;
    if (state.clockMin >= 23 * 60) beginSummary(state);
  }
}

function release() {
  if (state.phase === 'charging') releaseCast(state);
}

function key(k) {
  wakeAudio();
  if (k === 'b') { toggleShop(state); return; }
  if (k === 'escape' && state.shopOpen) { toggleShop(state); return; }
  if (k === 'r' && state.phase === 'summary') { resetEvening(); return; }
  if ((k === '1' || k === '2' || k === '3') && state.phase === 'idle' && !state.shopOpen) {
    state.spotIndex = Number(k) - 1;
  }
}

function hitButton(btn, x, y) {
  return x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;
}

held = attachInput(canvas, { press, release, key, move: () => {} });

function update(dt) {
  if (state.frozen) return;
  state.time += dt;
  if (state.shopOpen) return;
  if (state.phase === 'charging') updateCharge(state, dt);
  else if (state.phase === 'waiting') updateWaiting(state, dt);
  else if (state.phase === 'bite') updateBite(state, dt);
  else if (state.phase === 'fight') {
    const result = updateFight(state, dt, held.down);
    if (result === 'landed') landCatch(state);
  }
}

function draw() {
  drawScene(ctx, state);
  if (state.phase === 'waiting' || state.phase === 'bite') drawCast(ctx, state);
  if (state.phase === 'fight') drawFight(ctx, state);
  drawCatchLog(ctx, state);
  drawHud(ctx, state);
  if (state.phase === 'catch') drawCatchCard(ctx, state);
  if (state.phase === 'summary') drawSummary(ctx, state);
  drawShop(ctx, state);
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// --- screenshot staging ----------------------------------------------------
// ?shot=cover|cast|catch|shop pins a believable mid-evening moment: some
// fish already logged, gear partly bought, clock deep into the gold.

function seedLog(entries) {
  for (const [id, kg, coins] of entries) {
    state.log.push({ speciesId: id, kg, coins, atMin: state.clockMin });
    if (kg > (state.bestKg[id] || 0)) state.bestKg[id] = kg;
  }
}

function stageShot(name) {
  state.frozen = true;
  state.time = 42.5;
  if (name === 'cover') {
    state.clockMin = 19 * 60 + 24;
    state.coins = 186;
    state.spotIndex = 1;
    state.baitIndex = 1; state.ownedBaits[1] = true;
    state.rodIndex = 1; state.ownedRods[1] = true;
    seedLog([['perch', 0.9, 41], ['perch', 1.2, 55], ['minnow', 0.18, 6],
      ['carp', 2.4, 139], ['koi', 1.6, 208]]);
    const species = speciesById('carp');
    state.cast = {
      phase: 'fight', species, kg: 3.8, coins: 220,
      landX: 980, landY: 560, progress: 58, tension: 96,
      surge: 0.6, nextSurge: 2, tired: 0.3,
      fishX: 752, fishY: 540, clickAt: 0,
    };
    state.phase = 'fight';
    state.rodBend = 0.72;
  } else if (name === 'cast') {
    state.clockMin = 18 * 60 + 41;
    state.coins = 74;
    state.spotIndex = 0;
    seedLog([['perch', 0.8, 37], ['minnow', 0.15, 5]]);
    state.cast = {
      phase: 'floating', t: 3.4, dur: 0.85, fromX: 428, fromY: 318,
      landX: 902, landY: 566, biteAt: 5.4, nibbles: 1, nextNibble: 2,
      nibbleAt: state.time - 0.14, splashAt: state.time - 3,
      shadows: [
        { x: 828, y: 612, len: 128, dir: 1, speed: 0, phase: 1.2, curious: true },
        { x: 1052, y: 646, len: 84, dir: -1, speed: 0, phase: 3.4, curious: false },
        { x: 700, y: 668, len: 62, dir: 1, speed: 0, phase: 5.1, curious: false },
      ],
      species: null, kg: 0, coins: 0,
    };
    state.phase = 'waiting';
    state.rodBend = 0.12;
  } else if (name === 'catch') {
    state.clockMin = 20 * 60 + 12;
    state.coins = 342;
    state.spotIndex = 1;
    state.baitIndex = 1; state.ownedBaits[1] = true;
    state.lantern = true;
    seedLog([['perch', 1.1, 51], ['carp', 2.9, 168], ['catfish', 4.2, 269],
      ['perch', 0.7, 32]]);
    state.lastCatch = {
      speciesId: 'koi', kg: 2.35, coins: 306,
      atMin: state.clockMin, personalBest: true, rare: true,
    };
    state.log.push({ speciesId: 'koi', kg: 2.35, coins: 306, atMin: state.clockMin });
    state.bestKg.koi = 2.35;
    state.phase = 'catch';
    state.rodBend = 0.2;
  } else if (name === 'shop') {
    state.clockMin = 19 * 60 + 52;
    state.coins = 428;
    state.spotIndex = 2;
    state.baitIndex = 1; state.ownedBaits[1] = true;
    state.rodIndex = 1; state.ownedRods[1] = true;
    seedLog([['perch', 1.0, 46], ['carp', 3.1, 180], ['catfish', 5.4, 346],
      ['minnow', 0.2, 6], ['koi', 1.9, 247]]);
    state.shopOpen = true;
    state.phase = 'idle';
  }
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else showBanner(state, '18:00. The lake is gold and listening.', 3.2);

requestAnimationFrame(frame);
