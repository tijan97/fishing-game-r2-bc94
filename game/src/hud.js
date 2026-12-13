// hud.js — the frame around the lake: title, clock, coins, spot tabs,
// the cast power bar, prompts and banners. Big type, readable shrunk.

import { VIEW_W, SPOTS, clockLabel, spotOf, baitOf, rodOf, dayTotals } from './state.js';
import { roundRect } from './reel-fight.js';

export const spotButtons = [];
export const shopButton = { x: 24, y: 716, w: 196, h: 56 };

export function drawHud(ctx, state) {
  drawTitleBar(ctx, state);
  drawSpotTabs(ctx, state);
  drawShopButton(ctx, state);
  if (state.phase === 'charging') drawPowerBar(ctx, state);
  drawPrompt(ctx, state);
  drawBanner(ctx, state);
}

function drawTitleBar(ctx, state) {
  ctx.fillStyle = 'rgba(14,18,30,0.62)';
  roundRect(ctx, 24, 22, 560, 66, 14);
  ctx.fill();
  ctx.font = '700 34px Georgia, serif';
  ctx.fillStyle = '#f7f2e4';
  ctx.fillText('DUSKLINE', 46, 66);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('one evening on the pier', 232, 66);

  // clock + coins, top centre-right where the eye lands after the title
  ctx.fillStyle = 'rgba(14,18,30,0.62)';
  roundRect(ctx, 606, 22, 372, 66, 14);
  ctx.fill();
  ctx.font = '700 30px Georgia, serif';
  ctx.fillStyle = '#f7f2e4';
  ctx.fillText('🕖 ' + clockLabel(state), 630, 66);
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('● ' + state.coins + ' coins', 786, 66);
}

function drawSpotTabs(ctx, state) {
  spotButtons.length = 0;
  const w = 196;
  const h = 62;
  const y = 104;
  SPOTS.forEach((spot, i) => {
    const x = 24 + i * (w + 12);
    const active = state.spotIndex === i;
    ctx.fillStyle = active ? 'rgba(255,176,46,0.88)' : 'rgba(14,18,30,0.62)';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 2.4;
      roundRect(ctx, x, y, w, h, 12);
      ctx.stroke();
    }
    ctx.font = '700 21px Georgia, serif';
    ctx.fillStyle = active ? '#3a2408' : '#eef2f8';
    ctx.fillText(spot.key + ' · ' + spot.name, x + 16, y + 28);
    ctx.font = '600 15px Georgia, serif';
    ctx.fillStyle = active ? '#6b4510' : '#9fb2c8';
    ctx.fillText(spot.depth + ' water', x + 16, y + 50);
    spotButtons.push({ x, y, w, h, index: i });
  });

  // gear line under the tabs: what you are fishing with, at a glance
  ctx.fillStyle = 'rgba(14,18,30,0.55)';
  roundRect(ctx, 24, y + h + 10, 612, 40, 10);
  ctx.fill();
  ctx.font = '600 18px Georgia, serif';
  ctx.fillStyle = '#cfd8e4';
  ctx.fillText('Bait: ' + baitOf(state).name + '   ·   Rod: ' + rodOf(state).name
    + (state.lantern ? '   ·   Lantern lit' : ''), 42, y + h + 37);
}

function drawShopButton(ctx, state) {
  const b = shopButton;
  ctx.fillStyle = state.shopOpen ? 'rgba(255,176,46,0.9)' : 'rgba(14,18,30,0.68)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.font = '700 21px Georgia, serif';
  ctx.fillStyle = state.shopOpen ? '#3a2408' : '#f4ead2';
  ctx.fillText('🛒 Tackle (B)', b.x + 18, b.y + 36);
}

function drawPowerBar(ctx, state) {
  const w = 430;
  const x = 640 - w / 2;
  const y = 668;
  ctx.fillStyle = 'rgba(14,18,30,0.72)';
  roundRect(ctx, x - 18, y - 46, w + 36, 96, 14);
  ctx.fill();
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('RELEASE TO CAST', 640, y - 16);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ed492');
  grad.addColorStop(0.6, '#ffc46b');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = 'rgba(244,234,210,0.22)';
  ctx.fillRect(x, y, w, 20);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, state.cast.power * w, 20);
  ctx.strokeStyle = 'rgba(244,234,210,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 20);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#cfd8e4';
  ctx.fillText('NEAR', x + 30, y + 44);
  ctx.fillText('FAR — DEEP WATER, RARER FISH', x + w - 118, y + 44);
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText(spotOf(state).name.toUpperCase(), 640, y + 44);
  ctx.textAlign = 'left';
}

function drawPrompt(ctx, state) {
  if (state.shopOpen || state.phase === 'catch' || state.phase === 'summary') return;
  const spot = spotOf(state);
  let text = '';
  if (state.phase === 'idle') {
    text = spot.name + ': ' + spot.blurb + '  Hold mouse / Space to charge a cast.';
  } else if (state.phase === 'waiting') {
    text = state.cast && state.cast.phase === 'flying'
      ? 'Away it goes…'
      : 'Watch the bobber. Nibbles tease — the plunge is the bite.';
  } else if (state.phase === 'bite') {
    text = 'NOW! Click or Space to set the hook!';
  } else if (state.phase === 'fight') {
    text = 'Hold to reel. Ease off when it surges — red tension snaps the line.';
  }
  if (!text) return;
  ctx.font = '600 20px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  const x = 640 - w / 2;
  ctx.fillStyle = 'rgba(14,18,30,0.66)';
  roundRect(ctx, x, 742, w, 42, 12);
  ctx.fill();
  ctx.fillStyle = state.phase === 'bite' ? '#ffb02e' : '#eef2f8';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 770);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, state) {
  if (!state.banner || state.time > state.bannerUntil) return;
  const remain = state.bannerUntil - state.time;
  ctx.globalAlpha = Math.min(1, remain / 0.5);
  ctx.font = '700 30px Georgia, serif';
  const w = ctx.measureText(state.banner).width + 56;
  const x = 640 - w / 2;
  ctx.fillStyle = 'rgba(14,18,30,0.78)';
  roundRect(ctx, x, 196, w, 56, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd98c';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner, 640, 234);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

// Day total strip for screenshots that crop the log panel out of frame.
export function dayStripText(state) {
  const totals = dayTotals(state);
  return 'Today: ' + totals.fish + ' fish · ' + totals.coins + ' coins';
}
