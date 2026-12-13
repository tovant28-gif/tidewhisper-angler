// test-fishing.mjs — node tests for Tidewhisper Angler's pure logic:
// cast ballistics, species odds, hook timing, tension tug-of-war,
// upgrade economy, scoring and the 3-star day. Run: node test-fishing.mjs
import { castLanding, castVelocity, stepProjectile, pickSpecies, rollSize,
         biteDelay, hookQuality, newFight, reelStep, tensionCap,
         upgradeCost, buyUpgrade, catchScore, starRating, rarityWeights }
  from './game/src/logic.js';
import { SPECIES, SPOTS, WEATHERS } from './game/src/config.js';
import { makeRng } from './game/src/random.js';
import { newState, recordCatch, finishDay } from './game/src/world.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { cond ? pass++ : (fail++, console.log('FAIL', name)); };

// cast physics: more power lands farther; angle matters; projectile falls
const soft = castLanding(338, 174, 0.25, 46), hard = castLanding(338, 174, 1, 46);
ok(hard.x > soft.x + 250, 'full power casts much farther');
ok(hard.depth > 0.8 && soft.depth < 0.45, 'far cast = deep water, soft cast = shallow');
ok(castLanding(338, 174, 0.8, 30).x !== castLanding(338, 174, 0.8, 65).x, 'angle changes landing');
let p = { x: 338, y: 174, ...castVelocity(0.7, 50) };
for (let i = 0; i < 240 && p.y < 300; i++) p = stepProjectile(p, 1 / 60);
ok(p.y >= 299, 'projectile reaches the water');

// species pool: 18 species, 6 per spot, every spot has a legendary
ok(SPECIES.length === 18, '18 species');
for (const spot of SPOTS) {
  const pool = SPECIES.filter((f) => f.spot === spot.id);
  ok(pool.length === 6, `${spot.id} has 6 species`);
  ok(pool.some((f) => f.rarity === 'legendary'), `${spot.id} has a legendary`);
}
// odds: deep + dusk + top bait makes legends far likelier than shallow sunny
const shallow = rarityWeights({ depth: 0, weather: WEATHERS[0], baitLevel: 1 });
const deep = rarityWeights({ depth: 1, weather: WEATHERS[2], baitLevel: 5 });
ok(deep.legendary > shallow.legendary * 8, 'deep/dusk/bait boosts legendary odds');
const rng = makeRng(42);
let legends = 0, commons = 0;
for (let i = 0; i < 4000; i++) {
  const sp = pickSpecies(rng, 'lake', { depth: 0.2, weather: WEATHERS[0], baitLevel: 1 });
  if (sp.rarity === 'legendary') legends++;
  if (sp.rarity === 'common') commons++;
}
ok(commons > legends * 8, 'commons dominate shallow sunny casts');
ok(legends > 0, 'legendary is possible');
// size roll stays in range, coins positive, trophy only near max
for (const sp of SPECIES) {
  for (let i = 0; i < 60; i++) {
    const r = rollSize(rng, sp);
    ok(r.cm >= sp.cm[0] && r.cm <= sp.cm[1] && r.coins > 0, `${sp.id} size/coins in range`);
    if (r.trophy) ok(r.cm > sp.cm[0] + (sp.cm[1] - sp.cm[0]) * 0.8, `${sp.id} trophy is big`);
  }
}
// bite delay: rain + bait faster than sunny + worms
const slow = biteDelay(makeRng(1), { weather: WEATHERS[0], baitLevel: 1, rarity: 'common' });
const fast = biteDelay(makeRng(1), { weather: WEATHERS[1], baitLevel: 5, rarity: 'common' });
ok(fast < slow, 'rain + better bait = faster bite');

// hook timing windows widen with rod level
ok(hookQuality(0.05, 1) === 'perfect', 'instant press = perfect');
ok(hookQuality(0.4, 1) === 'good', '0.4s = good');
ok(hookQuality(0.9, 1) === 'missed', '0.9s = missed');
ok(hookQuality(0.24, 5) === 'perfect' && hookQuality(0.24, 1) === 'good', 'better rod widens perfect');

// tug-of-war: sensible play lands a common; holding forever snaps;
// never reeling lets it escape; better line raises the cap
function fightSim(sp, strategy, levels = { rod: 2, line: 2 }) {
  let f = newFight(sp, 'good');
  const r = makeRng(9);
  for (let t = 0; t < 90 && !f.outcome; t += 1 / 60) {
    if (r() < (1 / 60) * (0.35 + sp.fight * 0.8) && f.surge <= 0) f.surge = r.range(0.5, 1.1);
    f = reelStep(f, { holding: strategy(f), dt: 1 / 60, rodLevel: levels.rod, lineLevel: levels.line });
  }
  return f.outcome;
}
const perch = SPECIES.find((f) => f.id === 'perch');
const koi = SPECIES.find((f) => f.id === 'koi');
ok(fightSim(perch, (f) => f.tension < 62) === 'landed', 'green-zone play lands a perch');
ok(fightSim(koi, () => true) === 'snapped', 'holding forever snaps on a koi');
ok(fightSim(perch, () => false) === 'escaped', 'never reeling = escape');
ok(tensionCap(5) > tensionCap(1), 'better line = more tension headroom');
ok(fightSim(koi, (f) => f.tension < 66, { rod: 5, line: 5 }) === 'landed', 'top gear can land the legendary');

// economy: costs rise, buying deducts, max + poor are refused
ok(upgradeCost('rod', 1) === 80 && upgradeCost('rod', 5) === null, 'rod costs / max');
let buy = buyUpgrade(500, { rod: 1, bait: 1, line: 1 }, 'bait');
ok(buy.ok && buy.coins === 440 && buy.levels.bait === 2, 'buy bait deducts + levels');
ok(!buyUpgrade(10, { rod: 1, bait: 1, line: 1 }, 'rod').ok, 'cannot buy when poor');
ok(!buyUpgrade(9999, { rod: 5, bait: 1, line: 1 }, 'rod').ok, 'cannot buy past max');

// scoring + stars
ok(catchScore({ coins: 100, rarity: 'legendary', quality: 'perfect', trophy: true }) >
   catchScore({ coins: 100, rarity: 'common', quality: 'good', trophy: false }), 'legendary perfect trophy scores most');
ok(starRating({ catches: 2, quota: 6, earned: 40, bestRarity: 'common' }) === 0, 'weak day = 0 stars');
ok(starRating({ catches: 6, quota: 6, earned: 200, bestRarity: 'common' }) === 2, 'quota = 2 stars');
ok(starRating({ catches: 8, quota: 7, earned: 600, bestRarity: 'legendary' }) === 3, 'quota+coins+legend = 3 stars');

// world: recording catches fills journal, coins, unlocks; finishDay rates
const s = newState(makeRng(3));
recordCatch(s, perch, { cm: 24, coins: 18, trophy: false }, 'perfect');
recordCatch(s, koi, { cm: 72, coins: 286, trophy: true }, 'good');
ok(s.journal.perch.count === 1 && s.journal.koi.best === 72, 'journal records catches');
ok(s.coins === 120 + 18 + 286 && s.earned === 304, 'coins + earned accumulate');
ok(s.unlocked[1] === true, 'river unlocks after earning 150');
s.catches.push(...Array.from({ length: 5 }, () => s.catches[0]));
ok(finishDay(s) >= 2 && s.screen === 'win', 'finishDay rates + shows results');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
