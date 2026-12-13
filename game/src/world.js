// world.js — the living state of a fishing day: coins, upgrades, journal,
// the visible school of fish, particles, and recording a catch / finishing
// the day (quota, stars, unlocks). Simulation steps live in main.js;
// the pure rules live in logic.js.
import { SPECIES, SPOTS, DAY_CASTS, DAY_SECONDS, WATER_Y } from './config.js';
import { catchScore, starRating, RARITY_RANK } from './logic.js';

export function newState(rng) {
  const s = {
    screen: 'menu', spotIdx: 0, weatherIdx: 0, phase: 'aim',
    coins: 120, earned: 0, totalEarned: 0, score: 0, bestScore: 0,
    levels: { rod: 1, bait: 1, line: 1 },
    unlocked: [true, false, false],
    castsLeft: DAY_CASTS, timeLeft: DAY_SECONDS,
    catches: [], journal: {}, perfects: 0, escaped: 0, snapped: 0, stars: 0,
    angle: 46, power: 0.55, charging: false, chargeDir: 1,
    proj: null, bobber: { x: 760, y: WATER_Y }, depth: 0.5,
    hooked: null, hookedPos: { x: 760, y: 420 }, fight: null,
    biteTimer: 0, biteAge: 0, phaseT: 0, message: '', banner: null,
    swim: [], particles: [], ripples: [], shopRects: {}, freeze: false,
    lastCatch: null, rng,
  };
  s.aimPoint = (tt) => aimPoint(s, tt);
  s.landing = () => landing(s);
  spawnSchool(s);
  return s;
}
import { castVelocity, castLanding } from './logic.js';
export function aimPoint(s, tt) {
  const v = castVelocity(s.power, s.angle);
  return { x: 338 + v.vx * tt, y: 174 + v.vy * tt + 450 * tt * tt };
}
export function landing(s) { return castLanding(338, 174, s.power, s.angle); }

// The school you can see: species of this spot, big rare ones deep/right.
export function spawnSchool(s) {
  const pool = SPECIES.filter((f) => f.spot === SPOTS[s.spotIdx].id);
  s.swim = [];
  for (let i = 0; i < 13; i++) {
    const sp = pool[i % pool.length];
    const big = sp.rarity === 'rare' || sp.rarity === 'legendary';
    s.swim.push({
      sp, x: s.rng.range(420, 1220), y: s.rng.range(370, 640),
      size: big ? s.rng.range(95, 150) : s.rng.range(42, 82),
      dir: s.rng() < 0.5 ? 1 : -1, speed: s.rng.range(14, 42),
      phase: s.rng.range(0, 9),
    });
  }
}
export function updateSchool(s, dt, t) {
  for (const f of s.swim) {
    // during waiting, one curious fish drifts toward the bobber
    if (s.phase === 'waiting' && f === s.swim[0]) {
      f.x += (s.bobber.x - f.x) * dt * 0.55;
      f.y += (WATER_Y + 74 - f.y) * dt * 0.55;
      f.dir = s.bobber.x >= f.x ? 1 : -1;
      continue;
    }
    f.x += f.dir * f.speed * dt;
    if (f.x > 1260) { f.x = 1260; f.dir = -1; }
    if (f.x < 360) { f.x = 360; f.dir = 1; }
  }
  for (const p of s.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  s.particles = s.particles.filter((p) => p.age < p.life);
  for (const r of s.ripples) r.age += dt;
  s.ripples = s.ripples.filter((r) => r.age < 1.4);
  if (s.banner) s.banner.t -= dt * 0.55;
}
export function splash(s, x, n = 26, color = '#dff4ff') {
  for (let i = 0; i < n; i++) {
    s.particles.push({ x, y: WATER_Y, vx: s.rng.range(-130, 130), vy: s.rng.range(-330, -90),
      r: s.rng.range(2, 5.5), age: 0, life: s.rng.range(0.45, 0.9), color });
  }
  s.ripples.push({ x, age: 0 });
}
export function recordCatch(s, sp, rolled, quality) {
  const score = catchScore({ coins: rolled.coins, rarity: sp.rarity, quality, trophy: rolled.trophy });
  const entry = { sp, cm: rolled.cm, coins: rolled.coins, trophy: rolled.trophy, quality, score };
  s.catches.push(entry);
  s.coins += rolled.coins; s.earned += rolled.coins; s.totalEarned += rolled.coins; s.score += score;
  if (quality === 'perfect') s.perfects++;
  const j = s.journal[sp.id] || { count: 0, best: 0 };
  j.count++; j.best = Math.max(j.best, rolled.cm);
  s.journal[sp.id] = j;
  s.lastCatch = entry;
  SPOTS.forEach((spot, i) => { if (s.totalEarned >= spot.unlock) s.unlocked[i] = true; });
  return entry;
}
export function finishDay(s) {
  const bestRarity = s.catches.reduce((a, c) =>
    RARITY_RANK[c.sp.rarity] > RARITY_RANK[a] ? c.sp.rarity : a, 'common');
  s.stars = starRating({ catches: s.catches.length, quota: SPOTS[s.spotIdx].quota,
    earned: s.earned, bestRarity });
  s.bestScore = Math.max(s.bestScore, s.score);
  s.screen = 'win';
  return s.stars;
}
export function startDay(s) {
  s.castsLeft = DAY_CASTS; s.timeLeft = DAY_SECONDS;
  s.catches = []; s.earned = 0; s.score = 0; s.perfects = 0;
  s.escaped = 0; s.snapped = 0; s.phase = 'aim'; s.hooked = null;
  s.weatherIdx = s.rng.int(0, 2);
  spawnSchool(s);
  s.screen = 'play';
}
