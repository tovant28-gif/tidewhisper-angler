// config.js — Tidewhisper Angler data: 3 fishing spots (lake, river, sea),
// 18 original species across 4 rarities, 3 weather moods that bend the odds,
// and the rod / bait / line upgrade ladders sold in the tackle shop.
export const W = 1280, H = 720;
export const WATER_Y = 300;          // surface line; sky above, water below
export const DOCK_X = 210;           // angler stands here
export const DAY_CASTS = 12;         // casts per fishing day
export const DAY_SECONDS = 240;

export const RARITY = {
  common:    { label: 'Common',    color: '#9fd8c9', weight: 62 },
  uncommon:  { label: 'Uncommon',  color: '#6ec6ff', weight: 26 },
  rare:      { label: 'Rare',      color: '#c792ff', weight: 9 },
  legendary: { label: 'LEGENDARY', color: '#ffd54a', weight: 3 },
};

// spots: palette + which species live there + the day's quota (catch count)
export const SPOTS = [
  { id: 'lake', name: 'Willowmere Lake', quota: 6, unlock: 0,
    sky: ['#8fd3f4', '#dff6ff'], water: ['#2e9db8', '#0b5e7d'], hill: '#5da86e',
    blurb: 'Calm water, friendly fish.' },
  { id: 'river', name: 'Ember River', quota: 7, unlock: 150,
    sky: ['#ffb26b', '#ffe3b3'], water: ['#2a8fa3', '#0d4a63'], hill: '#7a5a3a',
    blurb: 'Fast current, feisty trout.' },
  { id: 'sea', name: 'Moonlit Sea', quota: 8, unlock: 400,
    sky: ['#1b2a5e', '#4a5aa8'], water: ['#14507e', '#06283f'], hill: '#22335e',
    blurb: 'Night water. Bigger legends.' },
];

// species: spot, rarity, size range (cm), coin value base, fight (0..1), colours
export const SPECIES = [
  { id:'minnow', name:'Silver Minnow', spot:'lake', rarity:'common', cm:[8,16], coins:6, fight:.15, body:'#cfe8e2', fin:'#7fb8a8', stripe:'#8fb8ad' },
  { id:'perch', name:'Sunny Perch', spot:'lake', rarity:'common', cm:[14,28], coins:12, fight:.25, body:'#f2c14e', fin:'#e07b39', stripe:'#b85c1e' },
  { id:'bluegill', name:'Bluegill', spot:'lake', rarity:'common', cm:[12,24], coins:14, fight:.3, body:'#5e9fd6', fin:'#f2a65a', stripe:'#2e5f8a' },
  { id:'catfish', name:'Mud Catfish', spot:'lake', rarity:'uncommon', cm:[35,70], coins:34, fight:.5, body:'#7a7f8a', fin:'#4c5058', stripe:'#5a5e66' },
  { id:'koi', name:'Golden Koi', spot:'lake', rarity:'legendary', cm:[45,80], coins:220, fight:.75, body:'#ffb52e', fin:'#ff7b1c', stripe:'#fff3c4' },
  { id:'pike', name:'Willow Pike', spot:'lake', rarity:'rare', cm:[50,95], coins:85, fight:.7, body:'#4e9a51', fin:'#2e6b33', stripe:'#cdeac0' },
  { id:'dace', name:'Ember Dace', spot:'river', rarity:'common', cm:[10,20], coins:10, fight:.3, body:'#e88a5a', fin:'#c2542e', stripe:'#8a3a1e' },
  { id:'trout', name:'Rainbow Trout', spot:'river', rarity:'uncommon', cm:[25,50], coins:42, fight:.6, body:'#7fc8bc', fin:'#e56b9a', stripe:'#ff8fb3' },
  { id:'grayling', name:'Violet Grayling', spot:'river', rarity:'uncommon', cm:[22,42], coins:48, fight:.55, body:'#9a7fd6', fin:'#6b4fae', stripe:'#d6c2ff' },
  { id:'salmon', name:'Ember Salmon', spot:'river', rarity:'rare', cm:[55,95], coins:110, fight:.8, body:'#f08a6b', fin:'#b84a2e', stripe:'#ffd0b3' },
  { id:'sturgeon', name:'Stone Sturgeon', spot:'river', rarity:'rare', cm:[80,140], coins:150, fight:.85, body:'#8a8f7a', fin:'#5a5e4c', stripe:'#c9cdb3' },
  { id:'phoenix', name:'Phoenix Carp', spot:'river', rarity:'legendary', cm:[60,100], coins:300, fight:.9, body:'#ff5a3c', fin:'#ffb52e', stripe:'#ffe28a' },
  { id:'sardine', name:'Moon Sardine', spot:'sea', rarity:'common', cm:[12,22], coins:16, fight:.35, body:'#a8c8e8', fin:'#5e86b8', stripe:'#e8f2ff' },
  { id:'mackerel', name:'Striped Mackerel', spot:'sea', rarity:'common', cm:[25,45], coins:30, fight:.5, body:'#3e9db8', fin:'#1e6b8a', stripe:'#0d3a4a' },
  { id:'snapper', name:'Coral Snapper', spot:'sea', rarity:'uncommon', cm:[30,60], coins:65, fight:.65, body:'#ff7b8a', fin:'#d63a52', stripe:'#ffd0d6' },
  { id:'tuna', name:'Bluefin Tuna', spot:'sea', rarity:'rare', cm:[90,170], coins:190, fight:.92, body:'#2e5f9e', fin:'#163a63', stripe:'#9fd0ff' },
  { id:'marlin', name:'Spear Marlin', spot:'sea', rarity:'rare', cm:[150,260], coins:260, fight:.95, body:'#4a6fd6', fin:'#ffb52e', stripe:'#d6e2ff' },
  { id:'leviathan', name:'Moon Leviathan', spot:'sea', rarity:'legendary', cm:[200,320], coins:600, fight:1, body:'#7a5fd6', fin:'#ffd54a', stripe:'#e2d6ff' },
];

export const WEATHERS = [
  { id:'sunny', name:'Sunny', icon:'☀', bite:1.0, rare:1.0, note:'steady bites' },
  { id:'rain', name:'Rain', icon:'☂', bite:1.35, rare:1.5, note:'fish rise in the rain!' },
  { id:'dusk', name:'Dusk', icon:'☾', bite:0.9, rare:2.0, note:'legends stir at dusk' },
];

// upgrade ladders: level 1..5, cost to reach next level, effect text
export const UPGRADES = {
  rod:  { name:'Rod',  costs:[0,80,180,340,560], names:['Bamboo Rod','Willow Rod','Carbon Rod','Pro Angler Rod','Tidewhisper Rod'], note:'+reel speed, wider perfect-hook' },
  bait: { name:'Bait', costs:[0,60,140,260,450], names:['Worms','Sweet Corn','Shrimp Bait','Glow Lure','Moon Moth Lure'], note:'+bite speed, +rare chance' },
  line: { name:'Line', costs:[0,70,160,300,500], names:['Cotton Line','Nylon Line','Braided Line','Steel Leader','Dragon Silk Line'], note:'+tension headroom before it snaps' },
};
