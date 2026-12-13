// catch-log.js — proof the day happened: the running log panel, the catch
// card that lands with weight, and the end-of-evening summary.

import { clockLabel, dayTotals } from './state.js';
import { SPECIES, speciesById, drawFish } from './species.js';
import { roundRect } from './reel-fight.js';
import { soundCatch, soundCoin, soundEveningEnd } from './audio-synth.js';

export function landCatch(state) {
  const cast = state.cast;
  const entry = {
    speciesId: cast.species.id,
    kg: cast.kg,
    coins: cast.coins,
    atMin: state.clockMin,
  };
  state.log.push(entry);
  state.coins += cast.coins;
  const prevBest = state.bestKg[cast.species.id] || 0;
  entry.personalBest = cast.kg > prevBest;
  if (entry.personalBest) state.bestKg[cast.species.id] = cast.kg;
  entry.rare = cast.species.weight <= 7;
  state.lastCatch = entry;
  state.phase = 'catch';
  state.rodBend = 0.2;
  soundCatch(entry.rare);
  soundCoin();
  return entry;
}

// Right-hand panel: today's worth, always on screen, readable at a shrink.
export function drawCatchLog(ctx, state) {
  const totals = dayTotals(state);
  const x = 984;
  const y = 96;
  const w = 272;
  const rows = SPECIES.filter((s) => state.log.some((e) => e.speciesId === s.id));
  const h = 118 + Math.max(1, rows.length) * 34;

  ctx.fillStyle = 'rgba(14,18,30,0.66)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,234,210,0.28)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();

  ctx.fillStyle = '#f4ead2';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('CATCH LOG', x + 18, y + 34);
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('Today: ' + totals.fish + ' fish · ' + totals.coins + ' coins', x + 18, y + 68);
  ctx.strokeStyle = 'rgba(244,234,210,0.25)';
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 82);
  ctx.lineTo(x + w - 18, y + 82);
  ctx.stroke();

  if (rows.length === 0) {
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillStyle = '#b9c4d4';
    ctx.fillText('Nothing yet. The lake', x + 18, y + 112);
    ctx.fillText('is keeping its secrets.', x + 18, y + 136);
    return;
  }
  let ry = y + 112;
  for (const species of rows) {
    const mine = state.log.filter((e) => e.speciesId === species.id);
    drawFish(ctx, species, x + 30, ry - 6, 42, 1, state.time * 3, 1);
    ctx.font = '600 16px Georgia, serif';
    ctx.fillStyle = '#eef2f8';
    ctx.fillText(species.name, x + 58, ry);
    ctx.font = '600 15px Georgia, serif';
    ctx.fillStyle = '#ffd98c';
    ctx.textAlign = 'right';
    ctx.fillText('×' + mine.length + ' · ' + (state.bestKg[species.id] || 0).toFixed(1) + 'kg',
      x + w - 14, ry);
    ctx.textAlign = 'left';
    ry += 34;
  }
}

// The card: species portrait, weight, coins, and whether it beat your best.
export function drawCatchCard(ctx, state) {
  const entry = state.lastCatch;
  if (!entry) return;
  const species = speciesById(entry.speciesId);
  const w = 520;
  const h = 330;
  const x = 640 - w / 2;
  const y = 196;

  ctx.fillStyle = 'rgba(10,14,26,0.45)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(22,28,46,0.94)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = entry.rare ? '#ffd98c' : 'rgba(244,234,210,0.4)';
  ctx.lineWidth = entry.rare ? 3.4 : 2;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = entry.rare ? '#ffd98c' : '#b9c4d4';
  ctx.fillText(entry.rare ? '★ A RARE ONE ★' : 'LANDED', 640, y + 44);

  // the fish, big, still dripping
  ctx.fillStyle = 'rgba(90,150,180,0.18)';
  ctx.beginPath();
  ctx.ellipse(640, y + 128, 196, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFish(ctx, species, 640, y + 124, Math.min(330, species.length * 1.7), 1,
    state.time * 6, 1);
  ctx.fillStyle = 'rgba(255,250,235,0.8)';
  for (let i = 0; i < 10; i++) {
    const dx = 640 + Math.sin(i * 2.7 + state.time * 2) * 150;
    const dy = y + 168 + ((state.time * 60 + i * 23) % 34);
    ctx.fillRect(dx, dy, 3, 6);
  }

  ctx.font = '700 40px Georgia, serif';
  ctx.fillStyle = '#f7f2e4';
  ctx.fillText(species.name, 640, y + 228);
  ctx.font = '600 24px Georgia, serif';
  ctx.fillStyle = '#cfd8e4';
  ctx.fillText(entry.kg.toFixed(2) + ' kg   ·   +' + entry.coins + ' coins'
    + (entry.personalBest ? '   ·   personal best!' : ''), 640, y + 266);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#9fb2c8';
  ctx.fillText('Click or press Space to cast again — ' + clockLabel(state) + ' and darkening',
    640, y + 300);
  ctx.textAlign = 'left';
}

export function beginSummary(state) {
  state.phase = 'summary';
  state.cast = null;
  state.rodBend = 0;
  soundEveningEnd();
}

export function drawSummary(ctx, state) {
  const totals = dayTotals(state);
  const w = 620;
  const h = 440;
  const x = 640 - w / 2;
  const y = 150;
  ctx.fillStyle = 'rgba(8,12,24,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(22,28,46,0.95)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd98c';
  ctx.lineWidth = 2.6;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillStyle = '#f7f2e4';
  ctx.fillText('The lanterns go out', 640, y + 62);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#b9c4d4';
  ctx.fillText('One evening on the pier, 18:00 to 23:00', 640, y + 94);

  ctx.font = '700 30px Georgia, serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText(totals.fish + ' fish landed · ' + totals.coins + ' coins earned', 640, y + 146);

  let ry = y + 196;
  const rows = SPECIES.filter((s) => state.log.some((e) => e.speciesId === s.id));
  if (rows.length === 0) {
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillStyle = '#cfd8e4';
    ctx.fillText('An empty bucket, a full sky. Some evenings are like that.', 640, ry + 20);
  }
  for (const species of rows) {
    const mine = state.log.filter((e) => e.speciesId === species.id);
    const coins = mine.reduce((sum, e) => sum + e.coins, 0);
    drawFish(ctx, species, x + 120, ry - 7, 58, 1, state.time * 3, 1);
    ctx.textAlign = 'left';
    ctx.font = '600 20px Georgia, serif';
    ctx.fillStyle = '#eef2f8';
    ctx.fillText(species.name, x + 168, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd98c';
    ctx.fillText('×' + mine.length + ' · best ' + (state.bestKg[species.id] || 0).toFixed(1)
      + 'kg · ' + coins + 'c', x + w - 56, ry);
    ctx.textAlign = 'center';
    ry += 38;
  }

  const verdict = totals.coins >= 700 ? 'The lake will tell stories about you.'
    : totals.coins >= 400 ? 'A proper evening\'s work. Supper and then some.'
    : totals.coins >= 180 ? 'Enough for supper, and a story for the walk home.'
    : 'The fish mostly won. Tomorrow the light is the same.';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = '#cfd8e4';
  ctx.fillText(verdict, 640, y + h - 66);
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('Press R for another evening', 640, y + h - 32);
  ctx.textAlign = 'left';
}
