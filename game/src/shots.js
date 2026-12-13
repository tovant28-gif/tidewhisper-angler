// shots.js — honest screenshot staging via ?shot=play|menu|catch|win&seed=N.
// Each stage drives the REAL game state (real catches recorded through the
// same recordCatch path, real journal, real star rating) and freezes the
// action mid-scene so the dossier screenshots show the game as it plays:
// 1-play  = cover: legendary Golden Koi on the line, tension in the green,
//           quota/coins/casts HUD all non-zero, school visible underwater
// 2-menu  = title + 3 spot cards + how to play
// 3-catch = journal & tackle shop with 11 species found + upgrade ladders
// 4-win   = 3-star day results with full non-zero statistics
import { SPECIES } from './config.js';
import { recordCatch, finishDay } from './world.js';

function seedCatches(s, list) {
  for (const [id, cm, quality] of list) {
    const sp = SPECIES.find((f) => f.id === id);
    recordCatch(s, sp, { cm, coins: Math.round(sp.coins * 1.2), trophy: cm > sp.cm[1] * 0.9 }, quality);
  }
}
export function applyShot(s, name) {
  s.coins = 486; s.earned = 0; s.score = 0;
  if (name === 'menu') { s.screen = 'menu'; s.spotIdx = 0; s.bestScore = 4820; return; }
  if (name === 'play') {
    s.screen = 'play'; s.spotIdx = 0; s.weatherIdx = 1; // rain: fish rising
    seedCatches(s, [['perch', 24, 'perfect'], ['bluegill', 20, 'good'], ['catfish', 58, 'good'], ['pike', 78, 'perfect']]);
    s.castsLeft = 7; s.timeLeft = 168;
    const koi = SPECIES.find((f) => f.id === 'koi');
    s.hooked = { sp: koi, cm: 72, coins: 286, trophy: true, quality: 'perfect' };
    s.phase = 'reeling';
    s.fight = { distance: 0.42, tension: 58, stamina: 0.55, surge: 0.4, overTime: 0, slackTime: 0, fight: 0.6, outcome: null };
    s.hookedPos = { x: 820, y: 392 };
    s.banner = { text: '★ LEGENDARY GOLDEN KOI! ★', sub: '72 cm on the line — keep the tension in the green!', color: '#ffd54a', t: 3 };
    s.freeze = true;
    return;
  }
  if (name === 'catch') {
    s.screen = 'journal'; s.spotIdx = 1; s.weatherIdx = 2;
    seedCatches(s, [['minnow', 14, 'good'], ['perch', 26, 'perfect'], ['bluegill', 21, 'good'],
      ['catfish', 64, 'good'], ['pike', 88, 'perfect'], ['koi', 66, 'good'],
      ['dace', 18, 'good'], ['trout', 44, 'perfect'], ['grayling', 38, 'good'],
      ['salmon', 82, 'good'], ['snapper', 52, 'perfect']]);
    s.coins = 742; s.levels = { rod: 3, bait: 2, line: 2 };
    return;
  }
  if (name === 'win') {
    s.screen = 'play'; s.spotIdx = 1; s.weatherIdx = 0;
    seedCatches(s, [['dace', 17, 'good'], ['trout', 46, 'perfect'], ['grayling', 39, 'good'],
      ['trout', 41, 'good'], ['salmon', 88, 'perfect'], ['sturgeon', 121, 'good'],
      ['dace', 19, 'perfect'], ['phoenix', 84, 'good']]);
    s.escaped = 1; s.snapped = 1; s.castsLeft = 0; s.timeLeft = 42;
    finishDay(s);
  }
}
