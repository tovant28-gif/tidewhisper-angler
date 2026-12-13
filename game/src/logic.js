// logic.js — pure, testable rules of Tidewhisper Angler: cast ballistics,
// which fish bites (spot × weather × bait × depth), the hook-timing window,
// the reel-vs-tension tug of war, coin economy, upgrades and star rating.
// No canvas, no DOM: test-fishing.mjs imports this file directly.
import { SPECIES, RARITY, UPGRADES, WATER_Y } from './config.js';
import { clamp } from './random.js';

// --- cast: hold to charge power 0..1, aim angle in degrees above horizon ---
export const GRAVITY = 900; // px/s^2
export function castVelocity(power, angleDeg) {
  const speed = 260 + clamp(power, 0, 1) * 640;
  const rad = (clamp(angleDeg, 15, 75) * Math.PI) / 180;
  return { vx: Math.cos(rad) * speed, vy: -Math.sin(rad) * speed };
}
export function stepProjectile(p, dt) {
  return { x: p.x + p.vx * dt, y: p.y + p.vy * dt + 0.5 * GRAVITY * dt * dt,
           vx: p.vx, vy: p.vy + GRAVITY * dt };
}
// Where a cast lands on the water surface, and how "deep/far" that is (0..1):
// far casts reach the big, rare fish that cruise the deep right side.
export function castLanding(fromX, fromY, power, angleDeg) {
  let p = { x: fromX, y: fromY, ...castVelocity(power, angleDeg) };
  for (let i = 0; i < 600; i++) {
    const q = stepProjectile(p, 1 / 120);
    if (q.y >= WATER_Y && q.vy > 0) {
      const t = (WATER_Y - p.y) / Math.max(1, q.y - p.y);
      const x = p.x + (q.x - p.x) * clamp(t, 0, 1);
      return { x, depth: clamp((x - 420) / 760, 0, 1) };
    }
    p = q;
  }
  return { x: p.x, depth: 1 };
}

// --- which fish bites -------------------------------------------------------
// Rarity weights bend with cast depth (far = rarer), weather and bait level.
export function rarityWeights({ depth = 0, weather, baitLevel = 1 }) {
  const w = {};
  for (const [r, info] of Object.entries(RARITY)) w[r] = info.weight;
  w.rare *= (0.5 + depth * 1.6) * (weather?.rare ?? 1) * (1 + (baitLevel - 1) * 0.22);
  w.legendary *= (0.25 + depth * 2.2) * (weather?.rare ?? 1) * (1 + (baitLevel - 1) * 0.3);
  w.uncommon *= 0.8 + depth * 0.6;
  return w;
}
export function pickSpecies(rng, spotId, opts = {}) {
  const pool = SPECIES.filter((s) => s.spot === spotId);
  const w = rarityWeights(opts);
  const total = pool.reduce((sum, s) => sum + w[s.rarity], 0);
  let roll = rng() * total;
  for (const s of pool) { roll -= w[s.rarity]; if (roll <= 0) return s; }
  return pool[pool.length - 1];
}
export function rollSize(rng, species) {
  const [lo, hi] = species.cm;
  const cm = Math.round(lo + Math.pow(rng(), 1.4) * (hi - lo)); // big ones are rarer
  const frac = (cm - lo) / Math.max(1, hi - lo);
  const coins = Math.round(species.coins * (0.7 + frac * 0.9));
  return { cm, coins, trophy: frac > 0.85 };
}
// Seconds until a bite: weather + bait speed it up, legends take their time.
export function biteDelay(rng, { weather, baitLevel = 1, rarity = 'common' }) {
  const base = { common: 2.2, uncommon: 3.0, rare: 4.2, legendary: 5.5 }[rarity];
  return (base * rng.range(0.6, 1.5)) / ((weather?.bite ?? 1) * (1 + (baitLevel - 1) * 0.18));
}

// --- hook timing: press inside the window; the centre is PERFECT -----------
export function hookQuality(dtSinceBite, rodLevel = 1) {
  const perfect = 0.16 + (rodLevel - 1) * 0.03;
  const good = 0.55 + (rodLevel - 1) * 0.06;
  if (dtSinceBite <= perfect) return 'perfect';
  if (dtSinceBite <= good) return 'good';
  return 'missed';
}

// --- reel tug-of-war --------------------------------------------------------
// distance 1 = far out, 0 = landed. Holding reels in but builds tension;
// the fish surges in bursts. Tension > cap for a while snaps the line,
// slack (tension near 0 while it runs) lets it shake free.
export function tensionCap(lineLevel = 1) { return 100 + (lineLevel - 1) * 14; }
export function reelStep(state, { holding, dt, rodLevel = 1, lineLevel = 1 }) {
  const s = { ...state };
  const surge = s.surge > 0 ? 1 : 0;
  if (holding) {
    s.distance -= dt * (0.16 + rodLevel * 0.035) * (surge ? 0.35 : 1);
    s.tension += dt * (26 + s.fight * 42 + surge * 55);
  } else {
    s.distance += dt * (0.02 + s.fight * 0.05 + surge * 0.10);
    s.tension -= dt * 46;
  }
  s.tension = clamp(s.tension, 0, tensionCap(lineLevel) + 30);
  s.distance = clamp(s.distance, 0, 1.15);
  s.stamina = clamp(s.stamina - dt * (holding && !surge ? 0.14 : 0.045), 0, 1);
  s.surge = Math.max(0, s.surge - dt);
  s.overTime = s.tension >= tensionCap(lineLevel) ? s.overTime + dt : 0;
  s.slackTime = s.tension <= 2 && surge ? s.slackTime + dt : 0;
  if (s.distance <= 0) s.outcome = 'landed';
  else if (s.overTime > 0.7) s.outcome = 'snapped';
  else if (s.slackTime > 1.6 || s.distance >= 1.15) s.outcome = 'escaped';
  return s;
}
export function newFight(species, quality = 'good') {
  return { distance: 0.85, tension: 30, stamina: 1, surge: 0, overTime: 0,
           slackTime: 0, fight: species.fight * (quality === 'perfect' ? 0.8 : 1),
           outcome: null };
}

// --- economy, upgrades, day result ------------------------------------------
export function upgradeCost(track, level) { // level = current 1..5
  return level >= 5 ? null : UPGRADES[track].costs[level];
}
export function buyUpgrade(coins, levels, track) {
  const cost = upgradeCost(track, levels[track]);
  if (cost === null) return { ok: false, reason: 'max', coins, levels };
  if (coins < cost) return { ok: false, reason: 'coins', coins, levels };
  return { ok: true, coins: coins - cost, levels: { ...levels, [track]: levels[track] + 1 } };
}
export function catchScore({ coins, rarity, quality, trophy }) {
  const mult = { common: 1, uncommon: 1.5, rare: 2.5, legendary: 5 }[rarity];
  return Math.round(coins * mult + (quality === 'perfect' ? 50 : 0) + (trophy ? 75 : 0));
}
// 3 stars: beat the quota, earn well, and land a rare-or-better fish.
export function starRating({ catches, quota, earned, bestRarity }) {
  let stars = 0;
  if (catches >= Math.ceil(quota / 2)) stars = 1;
  if (catches >= quota) stars = 2;
  if (catches >= quota && earned >= quota * 55 &&
      (bestRarity === 'rare' || bestRarity === 'legendary')) stars = 3;
  return stars;
}
export const RARITY_RANK = { common: 0, uncommon: 1, rare: 2, legendary: 3 };
