// render-scene.js — the lake at dusk: sky, sun sinking to moon, hills,
// layered water, the pier, the angler, lanterns and reeds. Pure drawing;
// the cast/fight modules draw their own line, bobber and fish on top.

import { VIEW_W, VIEW_H, WATER_Y, PIER_Y, duskAmount } from './state.js';

export const ANGLER_X = 300;
export const ROD_TIP = { x: 428, y: 318 }; // where the line leaves the rod at rest

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return [Math.round(lerp(c1[0], c2[0], t)), Math.round(lerp(c1[1], c2[1], t)), Math.round(lerp(c1[2], c2[2], t))];
}
function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')'; }

// Sky palette slides gold -> ember -> indigo as the evening burns down.
export function skyColors(dusk) {
  const top = mix(mix([86, 128, 196], [64, 74, 140], Math.min(1, dusk * 1.6)), [16, 22, 52], Math.max(0, dusk - 0.45) * 1.8);
  const mid = mix(mix([238, 166, 96], [214, 110, 88], Math.min(1, dusk * 1.4)), [52, 54, 104], Math.max(0, dusk - 0.4) * 1.7);
  const low = mix(mix([255, 214, 140], [244, 150, 96], Math.min(1, dusk * 1.3)), [96, 74, 110], Math.max(0, dusk - 0.35) * 1.55);
  return { top, mid, low };
}

export function drawScene(ctx, state) {
  const dusk = duskAmount(state);
  drawSky(ctx, state, dusk);
  drawHills(ctx, dusk);
  drawWater(ctx, state, dusk);
  drawReeds(ctx, state, dusk);
  drawPier(ctx, state, dusk);
  drawAngler(ctx, state, dusk);
}

function drawSky(ctx, state, dusk) {
  const { top, mid, low } = skyColors(dusk);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, rgb(top));
  grad.addColorStop(0.55, rgb(mid));
  grad.addColorStop(1, rgb(low));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y);

  // stars fade in as the gold leaves
  if (dusk > 0.35) {
    ctx.fillStyle = 'rgba(255,250,230,' + Math.min(0.9, (dusk - 0.35) * 1.6) + ')';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173.3) % VIEW_W;
      const sy = (i * 97.7) % (WATER_Y * 0.62);
      const tw = 0.6 + 0.4 * Math.sin(state.time * 1.7 + i * 2.3);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // sun: a fat gold disc sinking to the hills, gone by full dark
  const sunX = 905;
  const sunY = lerp(150, WATER_Y + 46, Math.min(1, dusk * 1.25));
  if (sunY < WATER_Y + 30) {
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,196,110,0.55)');
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffd98c';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0c0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // moon climbs the other side once the sun is spent
  if (dusk > 0.3) {
    const moonX = 1085;
    const moonY = lerp(WATER_Y - 30, 118, Math.min(1, (dusk - 0.3) * 1.5));
    const glow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 110);
    glow.addColorStop(0, 'rgba(220,230,255,0.4)');
    glow.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moonX - 120, moonY - 120, 240, 240);
    ctx.fillStyle = '#f2ecd8';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,185,160,0.5)';
    for (const [cx, cy, cr] of [[-9, -6, 6], [8, 9, 4.5], [12, -12, 3.6]]) {
      ctx.beginPath();
      ctx.arc(moonX + cx, moonY + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawClouds(ctx, state, dusk);
  drawGulls(ctx, state, dusk);
}

function drawClouds(ctx, state, dusk) {
  const tint = mix([255, 205, 160], [70, 66, 110], dusk);
  ctx.fillStyle = rgb(tint, 0.5);
  const bands = [[180, 96, 1.15], [560, 64, 0.8], [980, 150, 1.3], [760, 210, 0.65]];
  for (let i = 0; i < bands.length; i++) {
    const [bx, by, s] = bands[i];
    const drift = ((state.time * (3 + i) + bx) % (VIEW_W + 420)) - 210;
    ctx.beginPath();
    ctx.ellipse(drift, by, 120 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 70 * s, by + 7 * s, 86 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift - 78 * s, by + 9 * s, 74 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGulls(ctx, state, dusk) {
  if (dusk > 0.75) return; // gulls go home before dark
  ctx.strokeStyle = 'rgba(40,44,66,' + (0.75 - dusk * 0.6) + ')';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = ((state.time * (14 + i * 3) + i * 290) % (VIEW_W + 160)) - 80;
    const gy = 120 + i * 34 + Math.sin(state.time * 0.9 + i * 1.7) * 9;
    const flap = Math.sin(state.time * 6 + i * 2.1) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, dusk) {
  const far = mix([104, 96, 128], [26, 30, 58], dusk);
  const near = mix([70, 78, 102], [18, 24, 46], dusk);
  ctx.fillStyle = rgb(far);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(240, WATER_Y - 118, 520, WATER_Y - 66);
  ctx.quadraticCurveTo(800, WATER_Y - 132, 1080, WATER_Y - 58);
  ctx.quadraticCurveTo(1200, WATER_Y - 30, VIEW_W, WATER_Y - 44);
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgb(near);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(180, WATER_Y - 62, 430, WATER_Y - 30);
  ctx.quadraticCurveTo(760, WATER_Y - 78, 1030, WATER_Y - 24);
  ctx.quadraticCurveTo(1170, WATER_Y - 6, VIEW_W, WATER_Y - 18);
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // pine silhouettes on the near ridge
  ctx.fillStyle = rgb(mix([44, 58, 66], [12, 18, 34], dusk));
  for (let i = 0; i < 26; i++) {
    const px = 40 + i * 49 + (i % 3) * 9;
    const py = WATER_Y - 26 - Math.sin(i * 1.35) * 16 - (i % 4) * 4;
    const ph = 26 + (i % 5) * 6;
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - 8, py);
    ctx.lineTo(px + 8, py);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, dusk) {
  const top = mix(mix([240, 168, 104], [196, 116, 96], Math.min(1, dusk * 1.4)), [44, 52, 96], Math.max(0, dusk - 0.4) * 1.7);
  const deep = mix(mix([52, 96, 122], [44, 66, 104], Math.min(1, dusk * 1.3)), [10, 20, 44], Math.max(0, dusk - 0.35) * 1.6);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, rgb(top));
  grad.addColorStop(0.16, rgb(mix(top, deep, 0.55)));
  grad.addColorStop(1, rgb(deep));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // sun glitter path / moon glitter path
  const glitterX = dusk < 0.55 ? 905 : 1085;
  const glitterCol = dusk < 0.55 ? '255,214,140' : '205,220,255';
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 8 + i * 7.4;
    const spread = 26 + i * 3.4;
    const gx = glitterX + Math.sin(i * 12.9898) * spread + Math.sin(state.time * 1.4 + i * 1.9) * 7;
    const len = 14 + (i % 5) * 9 + Math.sin(state.time * 2.2 + i * 3.1) * 6;
    ctx.fillStyle = 'rgba(' + glitterCol + ',' + (0.5 - i * 0.008) + ')';
    ctx.fillRect(gx - len / 2, gy, len, 2.6);
  }

  // drifting ripple strokes across the whole lake
  ctx.lineWidth = 2;
  for (let i = 0; i < 64; i++) {
    const rx = ((i * 211.7 + state.time * (6 + (i % 4) * 3)) % (VIEW_W + 120)) - 60;
    const ry = WATER_Y + 22 + ((i * 53.3) % (VIEW_H - WATER_Y - 60));
    const rl = 22 + (i % 6) * 11;
    const fade = 0.16 + 0.1 * Math.sin(state.time * 1.8 + i * 2.7);
    ctx.strokeStyle = 'rgba(255,240,220,' + fade + ')';
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + rl / 2, ry - 2.5, rx + rl, ry);
    ctx.stroke();
  }
}

function drawReeds(ctx, state, dusk) {
  const stalk = mix([62, 92, 70], [16, 30, 34], dusk);
  const head = mix([110, 78, 52], [34, 30, 34], dusk);
  const clumps = [1180, 1226, 1252, 66, 96];
  for (const baseX of clumps) {
    for (let i = 0; i < 9; i++) {
      const rx = baseX + (i - 4) * 7;
      const rh = 120 + ((i * 37) % 70);
      const sway = Math.sin(state.time * 1.1 + i * 0.8 + baseX) * 6;
      ctx.strokeStyle = rgb(stalk);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(rx, VIEW_H - 40);
      ctx.quadraticCurveTo(rx + sway * 0.4, VIEW_H - 40 - rh * 0.6, rx + sway, VIEW_H - 40 - rh);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = rgb(head);
        ctx.beginPath();
        ctx.ellipse(rx + sway, VIEW_H - 52 - rh, 4.6, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawPier(ctx, state, dusk) {
  const wood = mix([122, 88, 60], [40, 34, 44], dusk);
  const woodDark = mix([92, 64, 42], [28, 24, 34], dusk);
  // posts into the water
  ctx.fillStyle = rgb(woodDark);
  for (const px of [120, 250, 380, 505]) {
    ctx.fillRect(px, PIER_Y + 8, 17, 190);
    ctx.fillStyle = 'rgba(255,235,200,0.13)';
    ctx.fillRect(px - 7, PIER_Y + 120 + Math.sin(state.time * 1.6 + px) * 3, 31, 3);
    ctx.fillStyle = rgb(woodDark);
  }
  // deck planks
  ctx.fillStyle = rgb(wood);
  ctx.fillRect(70, PIER_Y, 500, 15);
  ctx.fillStyle = rgb(woodDark);
  ctx.fillRect(70, PIER_Y + 15, 500, 7);
  ctx.strokeStyle = 'rgba(30,20,14,0.45)';
  ctx.lineWidth = 2;
  for (let px = 104; px < 570; px += 34) {
    ctx.beginPath();
    ctx.moveTo(px, PIER_Y + 1);
    ctx.lineTo(px, PIER_Y + 14);
    ctx.stroke();
  }
  drawLanternPost(ctx, state, dusk, 128);
  if (state.lantern) drawLanternPost(ctx, state, dusk, 528);
  // tackle box + bucket beside the angler
  ctx.fillStyle = rgb(mix([176, 74, 54], [80, 40, 40], dusk));
  ctx.fillRect(196, PIER_Y - 26, 52, 26);
  ctx.fillStyle = rgb(mix([140, 56, 42], [60, 30, 32], dusk));
  ctx.fillRect(196, PIER_Y - 32, 52, 8);
  ctx.strokeStyle = 'rgba(240,230,210,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(222, PIER_Y - 32, 13, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = rgb(mix([150, 158, 166], [60, 66, 80], dusk));
  ctx.beginPath();
  ctx.moveTo(398, PIER_Y - 30);
  ctx.lineTo(436, PIER_Y - 30);
  ctx.lineTo(431, PIER_Y);
  ctx.lineTo(403, PIER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawLanternPost(ctx, state, dusk, x) {
  const post = mix([84, 60, 42], [30, 26, 36], dusk);
  ctx.fillStyle = rgb(post);
  ctx.fillRect(x, PIER_Y - 128, 9, 128);
  ctx.fillRect(x - 4, PIER_Y - 136, 34, 8);
  const flicker = 0.86 + 0.14 * Math.sin(state.time * 9 + x) * Math.sin(state.time * 3.7);
  const lit = 0.25 + dusk * 0.75;
  const glow = ctx.createRadialGradient(x + 22, PIER_Y - 112, 4, x + 22, PIER_Y - 112, 120);
  glow.addColorStop(0, 'rgba(255,196,110,' + (0.5 * lit * flicker) + ')');
  glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 100, PIER_Y - 240, 260, 260);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(x + 12, PIER_Y - 128, 20, 30);
  ctx.fillStyle = 'rgba(255,214,140,' + (0.55 + 0.45 * lit * flicker) + ')';
  ctx.fillRect(x + 15, PIER_Y - 124, 14, 22);
  // lantern light spilling on the water
  ctx.fillStyle = 'rgba(255,196,110,' + (0.16 * lit * flicker) + ')';
  ctx.beginPath();
  ctx.ellipse(x + 30, PIER_Y + 66, 56, 13, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The angler: hat, coat, seated on a crate, rod angled over the water.
// Rod bend is driven by the fight module through state.rodBend (0..1).
export function rodTipAt(state) {
  const bend = state.rodBend || 0;
  return { x: ROD_TIP.x + bend * 26, y: ROD_TIP.y + bend * 44 };
}

function drawAngler(ctx, state, dusk) {
  const x = ANGLER_X;
  const seatY = PIER_Y;
  const coat = rgb(mix([58, 92, 96], [26, 40, 52], dusk));
  const coatDark = rgb(mix([42, 70, 74], [18, 30, 40], dusk));
  const skin = rgb(mix([226, 178, 140], [150, 112, 92], dusk));
  const hat = rgb(mix([196, 158, 92], [92, 72, 52], dusk));

  // crate
  ctx.fillStyle = rgb(mix([128, 96, 62], [48, 40, 44], dusk));
  ctx.fillRect(x - 30, seatY - 34, 58, 34);
  ctx.strokeStyle = 'rgba(30,20,14,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 30, seatY - 34, 58, 34);
  ctx.beginPath();
  ctx.moveTo(x - 30, seatY - 17);
  ctx.lineTo(x + 28, seatY - 17);
  ctx.stroke();

  // legs: thigh forward, shin down, boot on the boards
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, seatY - 40);
  ctx.lineTo(x + 34, seatY - 38);
  ctx.lineTo(x + 36, seatY - 6);
  ctx.stroke();
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(x + 28, seatY - 9, 26, 9);

  // torso leaning a touch toward the water
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 24, seatY - 36);
  ctx.quadraticCurveTo(x - 30, seatY - 104, x - 6, seatY - 122);
  ctx.quadraticCurveTo(x + 22, seatY - 126, x + 26, seatY - 96);
  ctx.quadraticCurveTo(x + 28, seatY - 60, x + 18, seatY - 36);
  ctx.closePath();
  ctx.fill();

  // head + hat
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x + 4, seatY - 140, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(x + 5, seatY - 150, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 3, seatY - 151, 17, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,60,40,0.85)';
  ctx.fillRect(x - 14, seatY - 154, 34, 5);

  // arms reaching to the rod grip
  const grip = { x: x + 52, y: seatY - 92 };
  ctx.strokeStyle = coat;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x + 14, seatY - 112);
  ctx.quadraticCurveTo(x + 40, seatY - 104, grip.x, grip.y);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(grip.x, grip.y, 8, 0, Math.PI * 2);
  ctx.fill();

  // rod: grip to tip, bowed by rodBend
  const tip = rodTipAt(state);
  const bend = state.rodBend || 0;
  ctx.strokeStyle = rgb(mix([96, 66, 44], [44, 36, 40], dusk));
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo(
    lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 26 + bend * 30,
    tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.arc(grip.x + 8, grip.y + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c8ccd4';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(grip.x + 8, grip.y + 13, 5.5, 0, Math.PI * 2);
  ctx.stroke();
}
