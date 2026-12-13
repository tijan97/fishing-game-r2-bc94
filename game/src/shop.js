// shop.js — the tackle shop: bait, rods and a second lantern, bought with
// the day's coins. Gear is depth you can see: each piece changes the cast.

import { BAITS, RODS, LANTERN_PRICE, showBanner } from './state.js';
import { roundRect } from './reel-fight.js';
import { soundBuy, soundDenied } from './audio-synth.js';

// Click targets are rebuilt every draw so mouse and keys share one truth.
export const shopButtons = [];

export function toggleShop(state) {
  state.shopOpen = !state.shopOpen;
}

function buyBait(state, index) {
  const bait = BAITS[index];
  if (state.ownedBaits[index]) {
    state.baitIndex = index;
    showBanner(state, 'Bait: ' + bait.name, 1.6);
    return;
  }
  if (state.coins < bait.price) { soundDenied(); showBanner(state, 'Not enough coins for ' + bait.name + '.', 2); return; }
  state.coins -= bait.price;
  state.ownedBaits[index] = true;
  state.baitIndex = index;
  soundBuy();
  showBanner(state, 'Bought ' + bait.name + '. The water notices.', 2.2);
}

function buyRod(state, index) {
  const rod = RODS[index];
  if (state.ownedRods[index]) {
    state.rodIndex = index;
    showBanner(state, 'Rod: ' + rod.name, 1.6);
    return;
  }
  if (state.coins < rod.price) { soundDenied(); showBanner(state, 'Not enough coins for ' + rod.name + '.', 2); return; }
  state.coins -= rod.price;
  state.ownedRods[index] = true;
  state.rodIndex = index;
  soundBuy();
  showBanner(state, 'Bought ' + rod.name + '. Feel that balance.', 2.2);
}

function buyLantern(state) {
  if (state.lantern) { showBanner(state, 'The second lantern already burns.', 1.8); return; }
  if (state.coins < LANTERN_PRICE) { soundDenied(); showBanner(state, 'Not enough coins for the lantern.', 2); return; }
  state.coins -= LANTERN_PRICE;
  state.lantern = true;
  soundBuy();
  showBanner(state, 'A second lantern. Night bites come quicker now.', 2.4);
}

export function shopClick(state, mx, my) {
  for (const btn of shopButtons) {
    if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
      btn.action(state);
      return true;
    }
  }
  return false;
}

export function drawShop(ctx, state) {
  shopButtons.length = 0;
  if (!state.shopOpen) return;
  const w = 760;
  const h = 560;
  const x = 640 - w / 2;
  const y = 104;

  ctx.fillStyle = 'rgba(8,12,24,0.5)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(24,30,48,0.96)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,140,0.65)';
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillStyle = '#f7f2e4';
  ctx.fillText('TACKLE SHOP', 640, y + 52);
  ctx.font = '600 20px Georgia, serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('You carry ' + state.coins + ' coins · click to buy or equip · B to close', 640, y + 84);
  ctx.textAlign = 'left';

  let ry = y + 112;
  ry = drawShelf(ctx, state, x, ry, w, 'BAIT — bites sooner, rarer fish', BAITS.map((bait, i) => ({
    name: bait.name, blurb: bait.blurb, price: bait.price,
    owned: state.ownedBaits[i], equipped: state.baitIndex === i,
    action: (s) => buyBait(s, i),
  })));
  ry = drawShelf(ctx, state, x, ry + 8, w, 'RODS — tension forgiven, reels quicker', RODS.map((rod, i) => ({
    name: rod.name, blurb: rod.blurb, price: rod.price,
    owned: state.ownedRods[i], equipped: state.rodIndex === i,
    action: (s) => buyRod(s, i),
  })));
  drawShelf(ctx, state, x, ry + 8, w, 'THE PIER', [{
    name: 'Second Lantern', blurb: 'Light on the water. Night fish bite like it is dusk.',
    price: LANTERN_PRICE, owned: state.lantern, equipped: state.lantern,
    action: buyLantern,
  }]);
}

function drawShelf(ctx, state, x, y, w, title, items) {
  ctx.font = '700 18px Georgia, serif';
  ctx.fillStyle = '#9fb2c8';
  ctx.fillText(title, x + 36, y + 20);
  let ry = y + 32;
  const colW = (w - 72 - (items.length - 1) * 16) / items.length;
  items.forEach((item, i) => {
    const bx = x + 36 + i * (colW + 16);
    const affordable = item.owned || state.coins >= item.price;
    ctx.fillStyle = item.equipped ? 'rgba(87,176,106,0.28)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, bx, ry, colW, 104, 12);
    ctx.fill();
    ctx.strokeStyle = item.equipped ? '#7ed492' : 'rgba(244,234,210,0.3)';
    ctx.lineWidth = item.equipped ? 2.6 : 1.6;
    roundRect(ctx, bx, ry, colW, 104, 12);
    ctx.stroke();

    ctx.font = '700 19px Georgia, serif';
    ctx.fillStyle = affordable ? '#f7f2e4' : '#8b96a8';
    ctx.fillText(item.name, bx + 14, ry + 30);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#b9c4d4';
    wrapText(ctx, item.blurb, bx + 14, ry + 54, colW - 28, 19);
    ctx.font = '700 18px Georgia, serif';
    ctx.fillStyle = item.equipped ? '#7ed492' : item.owned ? '#cfd8e4'
      : affordable ? '#ffd98c' : '#d98a7a';
    ctx.fillText(item.equipped ? 'EQUIPPED' : item.owned ? 'EQUIP' : item.price + ' coins',
      bx + 14, ry + 92);
    shopButtons.push({ x: bx, y: ry, w: colW, h: 104, action: item.action });
  });
  return ry + 104;
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, ly);
      ly += lineH;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, ly);
}
