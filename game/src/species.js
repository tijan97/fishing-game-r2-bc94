// species.js — who lives in the lake, and how each one is drawn.
// Fish are vector silhouettes: body, tail, fins, markings, eye. No images.

export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', spots: ['pier', 'reeds'], weight: 46,
    kg: [0.04, 0.22], coinsPerKg: 30, fight: 0.25, length: 54,
    body: '#b9d6dd', belly: '#eef7f4', fin: '#7fa8b4', mark: '#5d8794', pattern: 'plain' },
  { id: 'perch', name: 'Silver Perch', spots: ['pier', 'reeds', 'deep'], weight: 34,
    kg: [0.3, 1.4], coinsPerKg: 46, fight: 0.55, length: 96,
    body: '#8fb4cc', belly: '#eef4ee', fin: '#e07b39', mark: '#3d5a70', pattern: 'stripes' },
  { id: 'carp', name: 'Ember Carp', spots: ['reeds', 'deep'], weight: 22,
    kg: [1.2, 4.6], coinsPerKg: 58, fight: 1.0, length: 150,
    body: '#c97b3f', belly: '#f2c184', fin: '#8f4f24', mark: '#7c3f1c', pattern: 'scales' },
  { id: 'catfish', name: 'Whisker Catfish', spots: ['deep', 'reeds'], weight: 13,
    kg: [2.0, 7.5], coinsPerKg: 64, fight: 1.35, length: 178,
    body: '#5d6470', belly: '#a9b0b8', fin: '#3f454f', mark: '#2e333b', pattern: 'whiskers' },
  { id: 'koi', name: 'Lantern Koi', spots: ['reeds', 'pier'], weight: 7,
    kg: [0.8, 3.2], coinsPerKg: 130, fight: 0.9, length: 138,
    body: '#f3ead8', belly: '#fffaf0', fin: '#e8b04b', mark: '#d94f30', pattern: 'patches' },
  { id: 'eel', name: 'Moon Eel', spots: ['deep'], weight: 5,
    kg: [0.6, 2.4], coinsPerKg: 170, fight: 1.5, length: 210,
    body: '#7fd4c9', belly: '#d8fff4', fin: '#3f9d92', mark: '#b8fff0', pattern: 'glow' },
  { id: 'sturgeon', name: 'Star Sturgeon', spots: ['deep'], weight: 2.4,
    kg: [6.0, 16.0], coinsPerKg: 210, fight: 2.1, length: 248,
    body: '#46536e', belly: '#93a3bd', fin: '#2c364c', mark: '#e8e4c8', pattern: 'stars' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Weighted pick for a spot; rareBoost fattens the tail of the table.
export function rollSpecies(state, spot, rareBoost) {
  const pool = SPECIES.filter((s) => s.spots.includes(spot.id));
  let total = 0;
  const weights = pool.map((s) => {
    const rarity = 1 - s.weight / 50;              // 0 common .. ~1 rare
    const w = s.weight * (1 + rareBoost * 6 * rarity);
    total += w;
    return w;
  });
  let roll = state.rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollCatch(state, species) {
  const [lo, hi] = species.kg;
  const kg = lo + Math.pow(state.rng(), 1.6) * (hi - lo); // big ones are rare
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg));
  return { kg, coins };
}

// Draw one fish centred at (x, y), nose toward +x when dir=1.
// len is nose-to-tail pixels; wiggle bends the tail with time.
export function drawFish(ctx, species, x, y, len, dir, wiggle, alpha) {
  const h = len * (species.id === 'eel' ? 0.16 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  const bend = Math.sin(wiggle) * len * 0.05;

  if (species.pattern === 'glow') {
    ctx.shadowColor = 'rgba(127,212,201,0.9)';
    ctx.shadowBlur = 26;
  }

  // tail fin, swept by the wiggle
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.52, -h * 0.62 + bend, -len * 0.58, -h * 0.78 + bend);
  ctx.quadraticCurveTo(-len * 0.46, bend * 0.4, -len * 0.58, h * 0.78 + bend);
  ctx.quadraticCurveTo(-len * 0.52, h * 0.62 + bend, -len * 0.34, 0);
  ctx.fill();

  // body: plump ellipse tapering to the tail
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.72, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.34, -h * 0.52, -len * 0.05, -h * 0.56, -len * 0.38, -h * 0.1);
  ctx.bezierCurveTo(-len * 0.42, 0, -len * 0.42, 0, -len * 0.38, h * 0.1);
  ctx.bezierCurveTo(-len * 0.05, h * 0.56, len * 0.34, h * 0.52, len * 0.5, 0);
  ctx.fill();
  ctx.shadowBlur = 0;

  drawPattern(ctx, species, len, h);

  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.78, -len * 0.24, -h * 0.34);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.3, len * 0.08, -h * 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.18);
  ctx.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.1, h * 0.6);
  ctx.quadraticCurveTo(len * 0.02, h * 0.28, len * 0.16, h * 0.18);
  ctx.fill();

  // gill curve + eye + mouth
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.4, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#16202a';
  ctx.beginPath();
  ctx.arc(len * 0.38, -h * 0.12, Math.max(2, len * 0.028), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(len * 0.39, -h * 0.15, Math.max(0.8, len * 0.01), 0, Math.PI * 2);
  ctx.fill();

  if (species.pattern === 'whiskers') drawWhiskers(ctx, len, h);
  ctx.restore();
}

function drawPattern(ctx, species, len, h) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.34, -h * 0.52, -len * 0.05, -h * 0.56, -len * 0.38, -h * 0.1);
  ctx.bezierCurveTo(-len * 0.42, 0, -len * 0.42, 0, -len * 0.38, h * 0.1);
  ctx.bezierCurveTo(-len * 0.05, h * 0.56, len * 0.34, h * 0.52, len * 0.5, 0);
  ctx.clip();
  ctx.fillStyle = species.mark;
  if (species.pattern === 'stripes') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.22 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(bx, -h * 0.55);
      ctx.quadraticCurveTo(bx - len * 0.05, 0, bx, h * 0.55);
      ctx.lineTo(bx - len * 0.045, h * 0.55);
      ctx.quadraticCurveTo(bx - len * 0.095, 0, bx - len * 0.045, -h * 0.55);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = species.mark;
    ctx.lineWidth = 1.6;
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 7; col++) {
        const sx = len * (0.3 - col * 0.1) + (row % 2) * len * 0.05;
        ctx.beginPath();
        ctx.arc(sx, row * h * 0.19, len * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'patches') {
    ctx.globalAlpha = 0.9;
    const blobs = [[0.24, -0.14, 0.13], [-0.02, 0.12, 0.16], [-0.24, -0.1, 0.11], [0.4, 0.1, 0.07]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * bx, h * by, len * br, h * br * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stars' || species.pattern === 'glow') {
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 14; i++) {
      const sx = len * (0.36 - (i % 7) * 0.11);
      const sy = h * ((Math.floor(i / 7) - 0.5) * 0.42 + (i % 3 - 1) * 0.08);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.4, len * 0.014), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWhiskers(ctx, len, h) {
  ctx.strokeStyle = '#cfd6dd';
  ctx.lineWidth = Math.max(1.4, len * 0.01);
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.48, h * 0.08 * s);
    ctx.quadraticCurveTo(len * 0.66, h * 0.3 * s, len * 0.6, h * 0.62 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.46, h * 0.16 * s);
    ctx.quadraticCurveTo(len * 0.58, h * 0.44 * s, len * 0.46, h * 0.7 * s);
    ctx.stroke();
  }
}

// A dark shape under the surface: the promise of a fish, before the bite.
export function drawFishShadow(ctx, x, y, len, dir, wiggle, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#0d2436';
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const bend = Math.sin(wiggle) * len * 0.06;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.2, -len * 0.17, -len * 0.2, -len * 0.15, -len * 0.4, bend * 0.4);
  ctx.lineTo(-len * 0.56, -len * 0.2 + bend);
  ctx.lineTo(-len * 0.5, bend);
  ctx.lineTo(-len * 0.56, len * 0.2 + bend);
  ctx.lineTo(-len * 0.4, bend * 0.4);
  ctx.bezierCurveTo(-len * 0.2, len * 0.15, len * 0.2, len * 0.17, len * 0.5, 0);
  ctx.fill();
  ctx.restore();
}
