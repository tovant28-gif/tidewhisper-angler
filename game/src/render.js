// render.js — all Canvas 2D art for Tidewhisper Angler, drawn from code:
// gradient sky and water, hills, reeds, a wooden dock, the angler with a
// bending rod, colourful swimming fish of every species, splash particles,
// the HUD (coins, quota, casts, weather), tension meter, menu, catch card,
// journal + tackle shop, and the star-rated day results. No image files.
import { W, H, WATER_Y, DOCK_X, SPOTS, SPECIES, RARITY, WEATHERS, UPGRADES } from './config.js';
import { clamp } from './random.js';
import { tensionCap } from './logic.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function txt(ctx, s, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,30,44,.55)'; ctx.fillText(s, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function panel(ctx, x, y, w, h, fill = 'rgba(7,42,61,.88)') {
  rr(ctx, x, y, w, h, 18); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
}

// One fish, side view, wiggling tail. size = body length px.
export function drawFish(ctx, x, y, size, sp, dir = 1, t = 0, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const wig = Math.sin(t * 7 + x * 0.02) * size * 0.06;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.quadraticCurveTo(-size * 0.72, -size * 0.3 + wig, -size * 0.78, -size * 0.34 + wig);
  ctx.quadraticCurveTo(-size * 0.62, 0, -size * 0.78, size * 0.34 + wig);
  ctx.quadraticCurveTo(-size * 0.72, size * 0.3 + wig, -size * 0.42, 0);
  ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -size * 0.3, 0, size * 0.3);
  g.addColorStop(0, sp.body); g.addColorStop(1, sp.fin);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-size * 0.48, 0);
  ctx.quadraticCurveTo(-size * 0.1, -size * 0.34, size * 0.3, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.55, -size * 0.05, size * 0.55, 0);
  ctx.quadraticCurveTo(size * 0.55, size * 0.05, size * 0.3, size * 0.2);
  ctx.quadraticCurveTo(-size * 0.1, size * 0.34, -size * 0.48, 0);
  ctx.fill();
  // stripes / shine
  ctx.save(); ctx.clip();
  ctx.fillStyle = sp.stripe; ctx.globalAlpha = alpha * 0.55;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(-size * 0.18 + i * size * 0.2, 0, size * 0.055, size * 0.3, 0.25, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(size * 0.05, -size * 0.14, size * 0.32, size * 0.09, -0.1, 0, 7); ctx.fill();
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.moveTo(-size * 0.15, -size * 0.26);
  ctx.quadraticCurveTo(size * 0.05, -size * 0.48, size * 0.22, -size * 0.22);
  ctx.quadraticCurveTo(0, -size * 0.18, -size * 0.15, -size * 0.26); ctx.fill();
  ctx.beginPath(); ctx.ellipse(size * 0.12, size * 0.16, size * 0.13, size * 0.06, 0.7, 0, 7); ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = Math.max(1.5, size * 0.02);
  ctx.beginPath(); ctx.arc(size * 0.28, 0, size * 0.17, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(size * 0.4, -size * 0.07, size * 0.055, 0, 7); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(size * 0.42, -size * 0.07, size * 0.03, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.arc(size * 0.52, size * 0.03, size * 0.045, 0.4, 2.2); ctx.stroke();
  if (sp.rarity === 'legendary') { // golden sparkle crown
    ctx.fillStyle = '#ffd54a';
    for (let i = 0; i < 5; i++) {
      const sx = Math.sin(t * 3 + i * 2.4) * size * 0.5, sy = -size * 0.42 + Math.cos(t * 4 + i) * 6;
      ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawScene(ctx, s, t) {
  const spot = SPOTS[s.spotIdx];
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, spot.sky[0]); sky.addColorStop(1, spot.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, WATER_Y);
  // sun / moon
  const night = spot.id === 'sea';
  ctx.fillStyle = night ? '#f4f0d8' : '#fff3b0';
  ctx.shadowColor = night ? '#cfd8ff' : '#ffd54a'; ctx.shadowBlur = 45;
  ctx.beginPath(); ctx.arc(1080, 86, night ? 40 : 46, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  if (night) { ctx.fillStyle = spot.sky[0]; ctx.beginPath(); ctx.arc(1102, 74, 36, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 70; i++) { const x = (i * 173) % W, y = (i * 97) % 240; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t + i)); ctx.fillRect(x, y, 2.4, 2.4); }
    ctx.globalAlpha = 1; }
  // clouds
  ctx.fillStyle = night ? 'rgba(180,190,230,.35)' : 'rgba(255,255,255,.9)';
  for (const [cx, cy, sc] of [[260, 70, 1], [620, 48, 0.75], [900, 110, 0.6]]) {
    const x = cx + Math.sin(t * 0.05 + cx) * 18;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.arc(x + dx * sc, cy + dy * sc, r * sc, 0, 7); ctx.fill();
    }
  }
  // hills + trees
  ctx.fillStyle = spot.hill;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(300, 150, 640, WATER_Y - 46);
  ctx.quadraticCurveTo(950, 170, W, WATER_Y - 30);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(420, 210, 900, WATER_Y - 20);
  ctx.quadraticCurveTo(1120, 230, W, WATER_Y - 8);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 16; i++) {
    const x = 60 + i * 78 + ((i * 37) % 30), y = WATER_Y - 34 - ((i * 53) % 58);
    if (x < 330) continue;
    ctx.fillStyle = '#5a4030'; ctx.fillRect(x - 3, y, 6, 22);
    ctx.fillStyle = night ? '#1d3a2e' : '#2e7d46';
    ctx.beginPath(); ctx.arc(x, y - 14, 19, 0, 7); ctx.arc(x - 13, y - 2, 13, 0, 7); ctx.arc(x + 13, y - 2, 13, 0, 7); ctx.fill();
  }
  // water
  const wat = ctx.createLinearGradient(0, WATER_Y, 0, H);
  wat.addColorStop(0, spot.water[0]); wat.addColorStop(1, spot.water[1]);
  ctx.fillStyle = wat; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light rays
  ctx.fillStyle = 'rgba(255,255,220,.07)';
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 150 + Math.sin(t * 0.4 + i) * 22;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 46, WATER_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
  }
  // sandy floor, rocks, plants
  ctx.fillStyle = night ? '#274b5e' : '#d9c08a';
  ctx.beginPath(); ctx.moveTo(0, H);
  ctx.quadraticCurveTo(400, H - 44, 800, H - 26);
  ctx.quadraticCurveTo(1100, H - 48, W, H - 30);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 22; i++) {
    const x = 330 + ((i * 211) % 920), base = H - 18 - ((i * 67) % 30);
    ctx.strokeStyle = night ? '#1e7a6e' : '#2e9e6b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath(); ctx.moveTo(x + b * 7, base);
      ctx.quadraticCurveTo(x + b * 12 + Math.sin(t * 1.6 + i + b) * 7, base - 34, x + b * 16 + Math.sin(t * 1.6 + i) * 12, base - 62 - (i % 4) * 9);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(90,100,110,.85)';
  for (const [x, y, r] of [[520, 678, 30], [880, 690, 38], [1140, 672, 26], [700, 696, 22]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, 7); ctx.fill();
  }
  // swimming fish (the visible school)
  for (const f of s.swim) drawFish(ctx, f.x, f.y + Math.sin(t * 2 + f.phase) * 6, f.size, f.sp, f.dir, t + f.phase, 0.96);
  // bubbles
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = 360 + ((i * 149) % 880), y = H - ((t * 26 + i * 83) % 380);
    ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + i) * 4, y, 2.5 + (i % 3), 0, 7); ctx.stroke();
  }
  // surface waves
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.03 + t * 2.6) * 3.4;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // ripples + particles
  for (const r of s.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - r.age / 1.4)})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(r.x, WATER_Y + 4, 12 + r.age * 62, 4 + r.age * 13, 0, 0, 7); ctx.stroke();
  }
  for (const p of s.particles) {
    ctx.fillStyle = p.color; ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawDockAndAngler(ctx, s, t);
  if (WEATHERS[s.weatherIdx].id === 'rain') {
    ctx.strokeStyle = 'rgba(200,230,255,.55)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137 + t * 320) % (W + 60)) - 30, y = (i * 89 + t * 620) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
}

function rodTip(s) {
  const bend = s.phase === 'reeling' ? clamp(s.fight.tension / 130, 0, 1) * 46 : s.charging ? s.power * 16 : 6;
  return { x: DOCK_X + 128, y: 168 + bend, bend };
}
function drawDockAndAngler(ctx, s, t) {
  // dock
  ctx.fillStyle = '#8a5f3a';
  ctx.fillRect(0, WATER_Y - 16, 320, 16);
  ctx.fillStyle = '#a97848';
  for (let x = 6; x < 316; x += 42) ctx.fillRect(x, WATER_Y - 16, 36, 5);
  ctx.fillStyle = '#6e4a2c';
  for (const x of [36, 150, 282]) ctx.fillRect(x, WATER_Y, 16, 120);
  // bucket + tackle box
  ctx.fillStyle = '#3e9db8'; ctx.beginPath();
  ctx.moveTo(52, WATER_Y - 46); ctx.lineTo(96, WATER_Y - 46); ctx.lineTo(90, WATER_Y - 16); ctx.lineTo(58, WATER_Y - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d63a52'; rr(ctx, 108, WATER_Y - 40, 52, 24, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(128, WATER_Y - 40, 10, 24);
  // angler: boots, legs, jacket, head, hat, arm to rod
  const ax = DOCK_X, ay = WATER_Y - 16, bob = Math.sin(t * 2) * 1.6;
  ctx.strokeStyle = '#33506e'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 62 + bob); ctx.lineTo(ax - 12, ay - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 62 + bob); ctx.lineTo(ax + 20, ay - 4); ctx.stroke();
  ctx.fillStyle = '#24313d';
  ctx.fillRect(ax - 26, ay - 10, 26, 10); ctx.fillRect(ax + 8, ay - 10, 28, 10);
  ctx.fillStyle = '#f2a63b'; rr(ctx, ax - 24, ay - 122 + bob, 52, 66, 16); ctx.fill();
  ctx.fillStyle = '#d63a52'; ctx.fillRect(ax - 24, ay - 78 + bob, 52, 9);
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(ax + 2, ay - 142 + bob, 21, 0, 7); ctx.fill();
  ctx.fillStyle = '#2e7d46';
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 158 + bob, 34, 9, 0, 0, 7); ctx.fill();
  rr(ctx, ax - 17, ay - 180 + bob, 38, 24, 9); ctx.fill();
  ctx.fillStyle = '#10222e'; ctx.beginPath(); ctx.arc(ax + 13, ay - 144 + bob, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b85c1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ax + 12, ay - 134 + bob, 7, 0.2, 1.7); ctx.stroke();
  // rod (bends under tension) + line
  const hand = { x: ax + 34, y: ay - 96 + bob };
  const tip = rodTip(s);
  ctx.strokeStyle = '#f2a63b'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax + 16, ay - 108 + bob); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(hand.x, hand.y, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(hand.x - 22, hand.y + 16);
  ctx.quadraticCurveTo(hand.x + 70, hand.y - 66, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(hand.x - 22, hand.y + 16);
  ctx.quadraticCurveTo(hand.x + 70, hand.y - 66, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#33506e'; ctx.beginPath(); ctx.arc(hand.x + 2, hand.y + 14, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#cfd8e2'; ctx.beginPath(); ctx.arc(hand.x + 2, hand.y + 14, 5, 0, 7); ctx.fill();
  // line to bobber / hooked fish / flying lure
  const target = s.phase === 'flying' ? s.proj
    : s.phase === 'reeling' || s.phase === 'caught' ? s.hookedPos
    : s.bobber;
  if (target && s.phase !== 'aim') {
    ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    const sag = s.phase === 'reeling' ? 4 : 46;
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
    ctx.stroke();
  }
  if (s.phase === 'waiting' || s.phase === 'bite') {
    const dip = s.phase === 'bite' ? 12 + Math.sin(t * 26) * 5 : Math.sin(t * 3.2) * 3;
    ctx.fillStyle = '#e33'; ctx.beginPath(); ctx.arc(s.bobber.x, WATER_Y - 4 + dip, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.bobber.x, WATER_Y - 4 + dip, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ffd54a'; ctx.fillRect(s.bobber.x - 2, WATER_Y - 24 + dip, 4, 12);
    if (s.phase === 'bite') {
      txt(ctx, '!', s.bobber.x, WATER_Y - 66 + Math.sin(t * 10) * 5, 58, '#ffd54a');
      ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(s.bobber.x, WATER_Y - 60, 34 + Math.sin(t * 10) * 4, 0, 7); ctx.stroke();
    }
  }
  if ((s.phase === 'reeling' || s.phase === 'caught') && s.hooked) {
    const size = clamp(56 + s.hooked.cm * 0.85, 70, 230);
    drawFish(ctx, s.hookedPos.x, s.hookedPos.y, size, s.hooked.sp, -1, t * 1.6);
  }
  if (s.phase === 'flying' && s.proj) {
    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(s.proj.x, s.proj.y, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#e33'; ctx.beginPath(); ctx.arc(s.proj.x, s.proj.y - 6, 5, 0, 7); ctx.fill();
  }
  if (s.screen === 'play' && (s.phase === 'aim' || s.charging)) { // aim arc preview
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 1; i <= 14; i++) {
      const tt = i * 0.11, p = s.aimPoint(tt);
      if (p.y > WATER_Y) break;
      ctx.globalAlpha = 1 - i / 18;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const land = s.landing();
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(land.x, WATER_Y + 5, 30, 8, 0, 0, 7); ctx.stroke();
    txt(ctx, land.depth > 0.66 ? 'DEEP — big fish!' : land.depth > 0.33 ? 'mid water' : 'shallow', land.x, WATER_Y - 30, 19, '#ffe9a8');
  }
}

function drawHud(ctx, s, t) {
  const spot = SPOTS[s.spotIdx], weather = WEATHERS[s.weatherIdx];
  panel(ctx, 18, 14, 1244, 58, 'rgba(7,42,61,.82)');
  txt(ctx, '🎣 Tidewhisper Angler', 36, 43, 27, '#fff', 'left');
  txt(ctx, `🪙 ${s.coins}`, 430, 43, 27, '#ffd54a', 'left');
  txt(ctx, `🐟 ${s.catches.length}/${spot.quota} quota`, 570, 43, 25, '#9fe8c9', 'left');
  txt(ctx, `casts ${s.castsLeft}`, 810, 43, 25, '#fff', 'left');
  const mm = Math.floor(Math.max(0, s.timeLeft) / 60), ss = String(Math.floor(Math.max(0, s.timeLeft) % 60)).padStart(2, '0');
  txt(ctx, `⏱ ${mm}:${ss}`, 940, 43, 25, s.timeLeft < 30 ? '#ff8a8a' : '#fff', 'left');
  txt(ctx, `${weather.icon} ${weather.name}`, 1060, 43, 25, '#bfe6ff', 'left');
  txt(ctx, spot.name, 640, 96, 24, 'rgba(255,255,255,.95)');
  txt(ctx, `Rod Lv${s.levels.rod} · Bait Lv${s.levels.bait} · Line Lv${s.levels.line}   Score ${s.score.toLocaleString()}`, 640, 122, 19, 'rgba(255,255,255,.85)');
  // prompt bar
  const prompts = {
    aim: 'Move mouse / ←→ angle · HOLD Space or mouse to charge · release to cast!',
    flying: 'Nice cast…', waiting: 'Watch the bobber… fish are circling',
    bite: 'NOW! Press Space / click to hook!',
    reeling: 'HOLD to reel · RELEASE when tension is red · keep it in the green!',
    caught: 'What a catch!', lost: s.message || '',
  };
  if (s.screen === 'play' && prompts[s.phase]) {
    panel(ctx, 290, 652, 700, 48, s.phase === 'bite' ? 'rgba(150,40,20,.92)' : 'rgba(7,42,61,.85)');
    txt(ctx, prompts[s.phase], 640, 676, s.phase === 'bite' ? 30 : 23, s.phase === 'bite' ? '#ffd54a' : '#fff');
  }
  if (s.charging || s.phase === 'aim') { // power meter
    panel(ctx, 36, 560, 250, 74);
    txt(ctx, `POWER ${Math.round(s.power * 100)}%`, 161, 582, 21, '#fff');
    rr(ctx, 56, 600, 210, 18, 9); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
    const g = ctx.createLinearGradient(56, 0, 266, 0);
    g.addColorStop(0, '#4ade80'); g.addColorStop(0.65, '#ffd54a'); g.addColorStop(1, '#ff5a3c');
    rr(ctx, 56, 600, 210 * s.power, 18, 9); ctx.fillStyle = g; ctx.fill();
  }
  if (s.phase === 'reeling') { // tension + distance + stamina
    const cap = tensionCap(s.levels.line);
    panel(ctx, 880, 520, 364, 118);
    txt(ctx, 'LINE TENSION', 1062, 544, 21, '#fff');
    rr(ctx, 906, 562, 312, 22, 11); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
    const frac = clamp(s.fight.tension / cap, 0, 1);
    rr(ctx, 906, 562, 312 * 0.62, 22, 11); ctx.fillStyle = 'rgba(74,222,128,.4)'; ctx.fill();
    const col = frac > 0.85 ? '#ff3b30' : frac > 0.62 ? '#ffd54a' : '#4ade80';
    rr(ctx, 906, 562, Math.max(14, 312 * frac), 22, 11); ctx.fillStyle = col; ctx.fill();
    txt(ctx, frac > 0.85 ? '⚠ EASE OFF!' : frac < 0.18 ? 'too slack…' : 'perfect zone', 1062, 600, 19, col);
    txt(ctx, `fish ${Math.round(s.fight.distance * 40)} m · stamina ${'▓'.repeat(Math.round(s.fight.stamina * 8))}${'░'.repeat(8 - Math.round(s.fight.stamina * 8))}`, 1062, 624, 18, '#bfe6ff');
  }
  if (s.banner && s.banner.t > 0) {
    const a = clamp(s.banner.t, 0, 1);
    ctx.globalAlpha = a;
    panel(ctx, 340, 150, 600, 92, 'rgba(90,52,4,.9)');
    txt(ctx, s.banner.text, 640, 184, 38, s.banner.color || '#ffd54a');
    txt(ctx, s.banner.sub || '', 640, 218, 22, '#fff');
    ctx.globalAlpha = 1;
  }
}

function drawMenu(ctx, s, t) {
  ctx.fillStyle = 'rgba(4,26,40,.42)'; ctx.fillRect(0, 0, W, H);
  txt(ctx, 'TIDEWHISPER', 640, 128, 84, '#fff');
  txt(ctx, 'A N G L E R', 640, 192, 52, '#ffd54a');
  txt(ctx, 'Cast far for legends · hook on the ! · reel in the green zone', 640, 238, 25, '#dff4ff');
  SPOTS.forEach((spot, i) => {
    const x = 150 + i * 345, y = 392, sel = i === s.spotIdx, locked = s.coins + s.earned < spot.unlock && i > 0 && !s.unlocked[i];
    panel(ctx, x, y, 315, 168, sel ? 'rgba(146,92,10,.94)' : 'rgba(7,42,61,.9)');
    if (sel) { ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 4; rr(ctx, x, y, 315, 168, 18); ctx.stroke(); }
    txt(ctx, spot.name, x + 157, y + 34, 28, sel ? '#ffd54a' : '#fff');
    txt(ctx, `quota ${spot.quota} fish · 12 casts`, x + 157, y + 66, 20, '#9fe8c9');
    txt(ctx, spot.blurb, x + 157, y + 98, 15.5, '#dff4ff');
    txt(ctx, locked ? `🔒 unlocks at ${spot.unlock} coins earned` : sel ? '▶ press Enter / click to fish' : 'click to choose', x + 157, y + 136, 19, locked ? '#ffb3b3' : '#ffe9a8');
    const sp = SPECIES.find((f) => f.spot === spot.id && f.rarity === 'legendary');
    drawFish(ctx, x + 70, y - 26, 92, sp, 1, t + i * 2);
  });
  panel(ctx, 390, 586, 500, 92);
  txt(ctx, 'HOW TO PLAY', 640, 610, 22, '#ffd54a');
  txt(ctx, 'Hold & release to cast · Space on the ! to hook', 640, 638, 20, '#fff');
  txt(ctx, 'Hold to reel, release in the red · J journal · B shop · M mute', 640, 662, 20, '#fff');
  txt(ctx, `🪙 ${s.coins} coins · best score ${s.bestScore.toLocaleString()}`, 640, 282, 24, '#ffd54a');
}

function drawCatch(ctx, s, t) {
  if (!s.lastCatch) return;
  const c = s.lastCatch, r = RARITY[c.sp.rarity];
  ctx.fillStyle = 'rgba(4,26,40,.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 390, 120, 500, 470, 'rgba(7,42,61,.95)');
  ctx.strokeStyle = r.color; ctx.lineWidth = 4; rr(ctx, 390, 120, 500, 470, 18); ctx.stroke();
  txt(ctx, c.quality === 'perfect' ? '★ PERFECT HOOK! ★' : 'CAUGHT!', 640, 162, 36, '#ffd54a');
  drawFish(ctx, 640, 268, clamp(90 + c.cm * 1.1, 120, 300), c.sp, 1, t * 1.4);
  txt(ctx, c.sp.name, 640, 372, 42, '#fff');
  txt(ctx, `${r.label}${c.trophy ? ' · 🏆 TROPHY SIZE' : ''}`, 640, 410, 24, r.color);
  txt(ctx, `${c.cm} cm · +${c.coins} coins · +${c.score} score`, 640, 448, 26, '#9fe8c9');
  txt(ctx, `catch #${s.catches.length} of ${SPOTS[s.spotIdx].quota} quota · journal ${Object.keys(s.journal).length}/18 species`, 640, 486, 20, '#dff4ff');
  panel(ctx, 490, 516, 300, 52, 'rgba(146,92,10,.95)');
  txt(ctx, 'Space / click — cast again', 640, 542, 22, '#fff');
}

function drawJournal(ctx, s, t) {
  ctx.fillStyle = 'rgba(4,26,40,.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 90, 56, 1100, 608, 'rgba(7,42,61,.96)');
  txt(ctx, '📖 Catch Journal & Tackle Shop', 640, 96, 38, '#ffd54a');
  txt(ctx, `🪙 ${s.coins} coins · ${Object.keys(s.journal).length}/18 species found · earned ${s.earned} coins`, 640, 132, 22, '#9fe8c9');
  SPECIES.forEach((sp, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 122 + col * 178, y = 162 + row * 104, got = s.journal[sp.id];
    panel(ctx, x, y, 166, 94, got ? 'rgba(20,80,105,.95)' : 'rgba(10,34,48,.9)');
    drawFish(ctx, x + 83, y + 34, 76, sp, 1, t + i, got ? 1 : 0.22);
    txt(ctx, got ? sp.name : '???', x + 83, y + 66, 16.5, got ? '#fff' : '#7a93a5');
    txt(ctx, got ? `×${got.count} · best ${got.best} cm` : RARITY[sp.rarity].label, x + 83, y + 84, 14.5, RARITY[sp.rarity].color);
  });
  Object.entries(UPGRADES).forEach(([track, up], i) => {
    const x = 122 + i * 356, y = 486, lvl = s.levels[track];
    const cost = lvl >= 5 ? null : up.costs[lvl];
    panel(ctx, x, y, 340, 118, 'rgba(90,52,4,.92)');
    txt(ctx, `${up.name} Lv${lvl} — ${up.names[lvl - 1]}`, x + 170, y + 28, 21, '#ffd54a');
    txt(ctx, up.note, x + 170, y + 56, 17, '#fff');
    txt(ctx, cost === null ? 'MAX LEVEL ★' : `press ${i + 1} / click — upgrade ${cost} 🪙`, x + 170, y + 88, 20, cost !== null && s.coins < cost ? '#ffb3b3' : '#9fe8c9');
    s.shopRects[track] = { x, y, w: 340, h: 118 };
  });
  txt(ctx, 'Esc / J — back to fishing', 640, 638, 20, '#dff4ff');
}

function drawWin(ctx, s, t) {
  ctx.fillStyle = 'rgba(4,26,40,.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 84, 600, 552, 'rgba(7,42,61,.96)');
  txt(ctx, '🌅 Day Complete!', 640, 134, 46, '#ffd54a');
  txt(ctx, SPOTS[s.spotIdx].name, 640, 176, 26, '#bfe6ff');
  for (let i = 0; i < 3; i++) {
    txt(ctx, i < s.stars ? '★' : '☆', 560 + i * 80, 232, 72, i < s.stars ? '#ffd54a' : '#5a7a8d');
  }
  const best = s.catches.reduce((a, c) => (!a || c.cm > a.cm ? c : a), null);
  const rows = [
    ['Fish caught', `${s.catches.length} / ${SPOTS[s.spotIdx].quota} quota`],
    ['Coins earned', `+${s.earned} 🪙  (wallet ${s.coins})`],
    ['Score', s.score.toLocaleString()],
    ['Perfect hooks', `${s.perfects}`],
    ['Best catch', best ? `${best.sp.name} · ${best.cm} cm` : '—'],
    ['Species in journal', `${Object.keys(s.journal).length} / 18`],
    ['Escaped / snapped', `${s.escaped} / ${s.snapped}`],
  ];
  rows.forEach(([k, v], i) => {
    txt(ctx, k, 430, 300 + i * 40, 23, '#bfe6ff', 'left', 600);
    txt(ctx, v, 850, 300 + i * 40, 23, '#fff', 'right');
  });
  if (best) drawFish(ctx, 640, 572, 84, best.sp, 1, t);
  panel(ctx, 470, 612 - 6, 340, 0, 'rgba(0,0,0,0)');
  txt(ctx, 'Enter — fish another day · J — journal & shop', 640, 618, 21, '#ffe9a8');
}

export function draw(ctx, s, t) {
  drawScene(ctx, s, t);
  if (s.screen === 'menu') drawMenu(ctx, s, t);
  else if (s.screen === 'journal') drawJournal(ctx, s, t);
  else if (s.screen === 'win') drawWin(ctx, s, t);
  else drawHud(ctx, s, t);
  if (s.screen === 'play' && s.phase === 'caught') drawCatch(ctx, s, t);
  if (s.screen === 'play') drawHudBannerOnly(ctx, s);
}
function drawHudBannerOnly() { /* banner already in HUD */ }
