// state.js — the whole evening in one object: clock, spots, gear, catch.
// Every other module reads or mutates this; nothing here draws.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WATER_Y = 452;          // where sky hands over to lake
export const PIER_Y = 470;           // deck boards the angler stands on
export const EVENING_START = 18 * 60; // 18:00 in minutes
export const EVENING_END = 23 * 60;   // 23:00, lanterns out

export const SPOTS = [
  { id: 'pier',  name: 'Old Pier',  key: '1', depth: 'shallow', biteWait: [2.6, 5.2], rareBoost: 0.0,
    blurb: 'Perch and minnows under the boards. Quick bites, small fish.' },
  { id: 'reeds', name: 'The Reeds', key: '2', depth: 'mid',     biteWait: [3.6, 7.0], rareBoost: 0.10,
    blurb: 'Carp nose through the stems. Slower, heavier, worth it.' },
  { id: 'deep',  name: 'Deep Hole', key: '3', depth: 'deep',    biteWait: [5.0, 9.5], rareBoost: 0.24,
    blurb: 'Cold black water past the drop-off. Whatever lives there is old.' },
];

export const BAITS = [
  { id: 'crumb',  name: 'Bread Crumb',  price: 0,   biteSpeed: 1.0,  rareBoost: 0.0,
    blurb: 'Free. The minnows approve.' },
  { id: 'worm',   name: 'Garden Worms', price: 60,  biteSpeed: 0.78, rareBoost: 0.06,
    blurb: 'Bites come sooner; carp take notice.' },
  { id: 'glow',   name: 'Glow Lure',    price: 160, biteSpeed: 0.62, rareBoost: 0.16,
    blurb: 'A phosphor grub. Night fish cannot look away.' },
];

export const RODS = [
  { id: 'cane',   name: 'Cane Pole',    price: 0,   tensionCap: 100, reelSpeed: 1.0,
    blurb: 'Your grandfather\'s. It bends; so do you.' },
  { id: 'willow', name: 'Willow Rod',   price: 120, tensionCap: 128, reelSpeed: 1.22,
    blurb: 'Forgives a hard surge, reels a touch faster.' },
  { id: 'carbon', name: 'Carbon Rod',   price: 300, tensionCap: 162, reelSpeed: 1.45,
    blurb: 'Feather-light, stubborn as a fence post.' },
];

export const LANTERN_PRICE = 90;

// mulberry32: tiny seeded rng so ?seed= screenshots stage the same evening.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newEvening(seed) {
  return {
    rng: makeRng(seed),
    phase: 'idle',            // idle | charging | waiting | bite | fight | catch | summary
    clockMin: EVENING_START,  // minutes since midnight
    spotIndex: 0,
    coins: 40,
    baitIndex: 0,
    rodIndex: 0,
    ownedBaits: [true, false, false],
    ownedRods: [true, false, false],
    lantern: false,
    shopOpen: false,
    log: [],                  // {speciesId, kg, coins, atMin}
    bestKg: {},               // speciesId -> heaviest landed
    cast: null,               // live cast/fight details, owned by casting/reel modules
    banner: '',               // transient centre-screen line
    bannerUntil: 0,
    time: 0,                  // seconds since boot, drives animation
    frozen: false,            // screenshot staging pins the clock
  };
}

export function spotOf(state) { return SPOTS[state.spotIndex]; }
export function baitOf(state) { return BAITS[state.baitIndex]; }
export function rodOf(state) { return RODS[state.rodIndex]; }

// 0 at 18:00 (gold), 1 at 23:00 (starlight). Drives every sky/water colour.
export function duskAmount(state) {
  const t = (state.clockMin - EVENING_START) / (EVENING_END - EVENING_START);
  return Math.min(1, Math.max(0, t));
}

export function clockLabel(state) {
  const h = Math.floor(state.clockMin / 60);
  const m = Math.floor(state.clockMin % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function dayTotals(state) {
  let coins = 0;
  for (const entry of state.log) coins += entry.coins;
  return { fish: state.log.length, coins };
}

// The evening burns a few minutes per cast and per fight; night is the deadline.
export function spendMinutes(state, minutes) {
  state.clockMin = Math.min(EVENING_END, state.clockMin + minutes);
  return state.clockMin >= EVENING_END;
}

export function showBanner(state, text, seconds) {
  state.banner = text;
  state.bannerUntil = state.time + seconds;
}
