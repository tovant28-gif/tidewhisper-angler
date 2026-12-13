# Tidewhisper Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/tovant28-gif/tidewhisper-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/tovant28-gif/tidewhisper-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tidewhisper Angler — 3 spots, 18 species, a tension-meter reel fight, a catch journal and a tackle shop. Cast far for legends.**

You fish from a wooden dock over water you can see into: the whole school swims below, small commons in the shallows and big rare shadows in the deep. Aim the arc, hold to charge, and drop the bobber where the fish you want actually are. When the **!** flashes, hook fast — perfect timing tires the fish. Then the tug-of-war: hold to reel, release when the tension meter runs red, ride out the surges, and land it before the line snaps or the slack lets it shake free. Every catch is counted, weighed, priced in coins and written into your journal; coins buy better rods, bait and line, and a good day beats the spot's quota for three stars.

## Features

- **3 spots** — Willowmere Lake, Ember River at sunset, Moonlit Sea at night; each with its own palette, quota and 6 species, unlocked by earnings.
- **18 original species** — Common to LEGENDARY (Golden Koi, Phoenix Carp, Moon Leviathan), all visible swimming underwater, size-rolled in cm with trophy sizes.
- **A cast that means something** — aim arc + landing marker (shallow / mid / DEEP), hold-to-charge power, real projectile physics; deep casts bend the odds toward rare fish.
- **Hook timing** — circling fish, flashing bite window, PERFECT / good / missed, widened by rod level.
- **Tension reel fight** — green-zone meter, surges, stamina, snapping line, slack escapes, a rod that bends under strain.
- **Journal & tackle shop** — all 18 species with counts and best sizes; Rod / Bait / Line ladders, 5 named levels each.
- **A day worth counting** — 12 casts, 4-minute clock, catch quota, weather (rain = faster bites, dusk = legends stir), 3-star results with full statistics.
- **Feel** — synthesised WebAudio (cast, splash, bite, reel clicks, creaks, fanfares, water ambience), splashes, ripples, rain. No image or audio files, no network requests.

## Controls

| Input | Action |
| --- | --- |
| Mouse move / ← → ↑ ↓ | Aim the cast |
| Hold Space / mouse, release | Charge power, cast |
| Space / click on the **!** | Hook |
| Hold / release | Reel / ease the tension |
| J or B | Journal & tackle shop (1/2/3 buy) |
| Enter | Start / another day |
| Esc | Back · M mute |

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand in / build the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node test-fishing.mjs   # cast, odds, hook, tension, economy, stars
node screenshot.mjs     # retake the four screenshots (headless Chrome)
```

## Source map

`game/src/config.js` spots, species, weather, upgrades · `logic.js` pure rules (ballistics, odds, hook window, tug-of-war, economy, stars) · `world.js` day state, school, journal · `render.js` all Canvas art + HUD + screens · `main.js` game loop and phase machine · `shots.js` deterministic screenshot staging · `audio.js` synthesised sound · `input.js` keyboard and mouse · `random.js` seeded RNG.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
