// Embervale Atlas — the whole named world as data: landmarks, roads, quests, people, rides.
export const WORLD = { w: 2600, h: 1900, seed: 20261224 };
export const SPAWN = { x: 1240, y: 1010 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// kind drives the silhouette the renderer draws for each landmark.
export const LANDMARKS = [
  { name: 'Emberkeep Castle', kind: 'castle', x: 1300, y: 940, blurb: 'Seat of the Ember Court' },
  { name: 'Sunspire Tower', kind: 'tower', x: 1520, y: 600, blurb: 'Its bell rings at dawn' },
  { name: 'Port Lumen', kind: 'harbor', x: 2130, y: 1520, blurb: 'Lanterns for every tide' },
  { name: 'Windmill Downs', kind: 'windmill', x: 850, y: 700, blurb: 'Four sails, one miller' },
  { name: 'Thornwood Gate', kind: 'gate', x: 430, y: 900, blurb: 'The old forest road' },
  { name: 'Crystal Spire', kind: 'crystal', x: 1860, y: 430, blurb: 'It hums when storms come' },
  { name: 'Frostwatch Keep', kind: 'keep', x: 700, y: 270, blurb: 'Wardens of the white pass' },
  { name: 'Aurorafall', kind: 'waterfall', x: 1060, y: 320, blurb: 'Falls that glow at night' },
  { name: 'Dune Bazaar', kind: 'bazaar', x: 2260, y: 700, blurb: 'Spice, silk and tall tales' },
  { name: 'Oasis of Sighs', kind: 'oasis', x: 2040, y: 960, blurb: 'Palm shade and cold water' },
  { name: 'Emberforge Volcano', kind: 'volcano', x: 1660, y: 300, blurb: 'Smiths borrow its fire' },
  { name: 'Moonshrine', kind: 'shrine', x: 1140, y: 1260, blurb: 'Leave a pearl, take a wish' },
  { name: 'Willowmere Village', kind: 'village', x: 750, y: 1150, blurb: 'Chimneys and cider' },
  { name: 'Marshlight Dock', kind: 'dock', x: 450, y: 1460, blurb: 'Fireflies guide the boats' },
  { name: 'Coral Harbor', kind: 'harbor', x: 1740, y: 1610, blurb: 'Pink roofs, salt air' },
  { name: 'Skyhook Observatory', kind: 'observatory', x: 1440, y: 180, blurb: 'Charts the wandering stars' },
  { name: 'Eldertree Hollow', kind: 'eldertree', x: 300, y: 600, blurb: 'Older than the kingdom' },
  { name: 'Ruins of Vess', kind: 'ruin', x: 950, y: 1560, blurb: 'A city the river took' },
  { name: 'Golden Wheat Farm', kind: 'farm', x: 1040, y: 840, blurb: 'Bread for three valleys' },
  { name: 'Lantern Bridge', kind: 'bridge', x: 1360, y: 1340, blurb: 'Crossing of the Ember River' },
  { name: 'Deepmine Entrance', kind: 'mine', x: 560, y: 430, blurb: 'Lanterns down, ore up' },
  { name: 'Starfall Arena', kind: 'arena', x: 1910, y: 1160, blurb: 'Duels under falling stars' },
  { name: 'Tidecaller Lighthouse', kind: 'lighthouse', x: 2380, y: 1360, blurb: 'Its beam turns the fog' },
  { name: 'Whispering Library', kind: 'library', x: 1610, y: 850, blurb: 'Books that shelve themselves' },
  { name: 'Dragonbone Arch', kind: 'arch', x: 2260, y: 360, blurb: 'Ribs of an ancient wyrm' },
  { name: "Pilgrim's Rest Inn", kind: 'inn', x: 1190, y: 1060, blurb: 'Soup, beds and rumors' },
  { name: 'Saltflat Mirror', kind: 'saltflat', x: 2390, y: 1040, blurb: 'The sky lies on the ground' },
  { name: 'Gloamwood Chapel', kind: 'chapel', x: 260, y: 1160, blurb: 'Candles for lost travelers' },
];

export const ROADS = [
  [25, 0], [0, 1], [1, 23], [23, 2], [0, 18], [18, 3], [3, 4], [4, 16],
  [4, 27], [27, 13], [12, 27], [12, 11], [11, 19], [19, 2], [19, 14],
  [14, 2], [2, 22], [22, 26], [26, 8], [8, 9], [9, 21], [21, 23],
  [1, 15], [15, 10], [10, 5], [5, 24], [24, 8], [3, 20], [20, 6],
  [6, 7], [7, 15], [18, 25], [25, 0], [11, 17], [17, 13], [12, 18],
  [0, 19], [9, 26], [6, 20], [16, 20],
];

export const RIVER = [
  [1060, 320], [1130, 560], [1240, 820], [1330, 1080], [1360, 1340],
  [1420, 1580], [1520, 1900],
];
export const LAKE = { x: 1880, y: 1480, rx: 330, ry: 185 };
export const PEAKS = [
  { x: 600, y: 170, r: 125 }, { x: 900, y: 140, r: 105 }, { x: 1760, y: 170, r: 135 },
  { x: 2060, y: 240, r: 115 }, { x: 350, y: 340, r: 95 }, { x: 1560, y: 440, r: 85 },
  { x: 240, y: 820, r: 80 }, { x: 2450, y: 560, r: 95 },
];

// speed: multiplier per terrain; 0 means the ride refuses that ground.
export const VEHICLES = [
  { name: 'Ember Horse', kind: 'horse', home: 25, color: '#b4552d',
    speed: { road: 2.6, meadow: 2.2, forest: 1.5, snow: 1.1, desert: 1.0, marsh: 0.7, water: 0, mountain: 0 } },
  { name: 'Lantern Cart', kind: 'cart', home: 0, color: '#8a5a33',
    speed: { road: 2.4, meadow: 1.2, forest: 0.8, snow: 0.6, desert: 0.7, marsh: 0, water: 0, mountain: 0 } },
  { name: 'Dune Camel', kind: 'camel', home: 8, color: '#d9a55b',
    speed: { road: 1.9, meadow: 1.6, forest: 1.0, snow: 0.5, desert: 2.7, marsh: 0.6, water: 0, mountain: 0 } },
  { name: 'Frost Sled', kind: 'sled', home: 6, color: '#7fb6d9',
    speed: { road: 1.4, meadow: 0.9, forest: 0.8, snow: 3.0, desert: 0, marsh: 0.5, water: 0, mountain: 0 } },
  { name: 'River Raft', kind: 'raft', home: 19, color: '#a9743f',
    speed: { road: 0, meadow: 0, forest: 0, snow: 0, desert: 0, marsh: 1.6, water: 2.5, mountain: 0 } },
  { name: 'Marsh Canoe', kind: 'canoe', home: 13, color: '#5d7d4f',
    speed: { road: 0, meadow: 0, forest: 0, snow: 0, desert: 0, marsh: 2.6, water: 2.0, mountain: 0 } },
  { name: 'Coral Sailboat', kind: 'sailboat', home: 14, color: '#e8e3d5',
    speed: { road: 0, meadow: 0, forest: 0, snow: 0, desert: 0, marsh: 0.8, water: 3.1, mountain: 0 } },
  { name: 'Sky Glider', kind: 'glider', home: 15, color: '#c94f6d',
    speed: { road: 2.0, meadow: 2.0, forest: 2.0, snow: 2.0, desert: 2.0, marsh: 2.0, water: 2.0, mountain: 2.0 } },
  { name: 'Crystal Balloon', kind: 'balloon', home: 5, color: '#8e6cc9',
    speed: { road: 1.5, meadow: 1.5, forest: 1.5, snow: 1.5, desert: 1.5, marsh: 1.5, water: 1.5, mountain: 1.5 } },
];

const NPC_ROWS = [
  ['Mira the Innkeep', 25, 'Soup first, heroics after. That is the house rule.'],
  ['Captain Bram', 0, 'The Ember Court pays well for swift feet.'],
  ['Sister Lume', 11, 'The moon listens best from the shrine steps.'],
  ['Old Fenwick', 3, 'Four sails turning means rain by supper.'],
  ['Pippa Quickfoot', 12, 'I know every shortcut through Willowmere!'],
  ['Harbormaster Sel', 2, 'Mind the lanterns, they mark the deep water.'],
  ['Warden Ivo', 6, 'Snow hides the pass. Sleds do not lie.'],
  ['Zafira of the Dunes', 8, 'A camel, a compass, and no complaints.'],
  ['Brother Anselm', 27, 'Light a candle for whoever is lost tonight.'],
  ['Tamsin Reed', 13, 'Fireflies first, then the dock. Follow both.'],
  ['Forge-Mother Runa', 10, 'Volcano fire makes honest steel.'],
  ['Astronomer Vey', 15, 'A star fell near the arena. Again.'],
  ['Granny Moss', 16, 'The Eldertree remembers your grandmother.'],
  ['Duelist Corin', 21, 'Win three bouts and the crowd learns your name.'],
  ['Lighthouse Keeper Odal', 22, 'Fog respects a turning beam.'],
  ['Librarian Sef', 23, 'Shh. The atlases are dreaming of coastlines.'],
  ['Miner Dalla', 20, 'Deepmine ore sings when you tap it.'],
  ['Ferryman Joss', 19, 'Bridge toll is a story. Yours will do.'],
  ['Farmer Wren', 18, 'Wheat high as a horse this year!'],
  ['Crystal Tuner Ilia', 5, 'The spire hums in B-flat before a storm.'],
  ['Gatewatch Noll', 4, 'Thornwood lets the polite pass.'],
  ['Ruins Scholar Pev', 17, 'Vess sank, but its bells still ring underwater.'],
  ['Oasis Keeper Samira', 9, 'Drink deep. The dunes forgive the hydrated.'],
  ['Arch Warden Kett', 24, 'Dragon ribs. Mind your head, mind your manners.'],
  ['Salt Walker Una', 26, 'Walk the mirror at dawn. You will see two skies.'],
  ['Village Baker Tomas', 12, 'Cider buns! Warm from the Willowmere oven!'],
  ['Night Fisher Alba', 14, 'Coral Harbor glows where the fish gather.'],
  ['Bellringer Cato', 1, 'Sunspire bell at dawn, dusk, and whenever I feel like it.'],
  ['Chapel Mouse', 27, 'Squeak. (It guards the candle stubs.)'],
  ['Wandering Bard Lir', 25, 'A song for every landmark, a verse for every road!'],
];
export const NPCS = NPC_ROWS.map(([name, home, speech], i) => ({
  name, home, speech,
  x: LANDMARKS[home].x + ((i * 53) % 90) - 45,
  y: LANDMARKS[home].y + 46 + ((i * 37) % 50),
  hue: (i * 47) % 360,
}));

// One long chain: talk, carry, collect, ride and reach across the whole map.
export const QUESTS = [
  { title: 'Soup and Rumors', kind: 'talk', npc: 0, target: 25, reward: 10, text: 'Ask Mira at Pilgrim\'s Rest what the roads are saying.' },
  { title: 'The Court Summons', kind: 'talk', npc: 1, target: 0, reward: 15, text: 'Report to Captain Bram at Emberkeep Castle.' },
  { title: 'Bread for the Court', kind: 'reach', target: 18, reward: 15, text: 'Ride to Golden Wheat Farm and fetch the court loaves.' },
  { title: 'Millers and Weather', kind: 'talk', npc: 3, target: 3, reward: 20, text: 'Ask Old Fenwick at Windmill Downs about the coming rain.' },
  { title: 'Through Thornwood Gate', kind: 'reach', target: 4, reward: 20, text: 'Cross Thornwood Gate into the deep forest.' },
  { title: 'The Eldertree Remembers', kind: 'talk', npc: 12, target: 16, reward: 25, text: 'Hear Granny Moss beneath the Eldertree.' },
  { title: 'Ore for the Forge', kind: 'collect', item: 'emberSeed', need: 3, target: 20, reward: 30, text: 'Gather 3 ember seeds near Deepmine Entrance.' },
  { title: 'Frostwatch Warning', kind: 'talk', npc: 6, target: 6, reward: 30, text: 'Carry the warning to Warden Ivo at Frostwatch Keep.' },
  { title: 'Falls of Aurora', kind: 'reach', target: 7, reward: 35, text: 'Stand in the spray of Aurorafall.' },
  { title: 'Stars Over the Forge', kind: 'talk', npc: 11, target: 15, reward: 35, text: 'Bring Vey\'s star chart down from Skyhook Observatory.' },
  { title: 'Volcano Steel', kind: 'talk', npc: 10, target: 10, reward: 40, text: 'Forge-Mother Runa will temper the court blade.' },
  { title: 'The Humming Spire', kind: 'collect', item: 'sunShard', need: 4, target: 5, reward: 40, text: 'Collect 4 sun shards around the Crystal Spire.' },
  { title: 'Bones of the Wyrm', kind: 'reach', target: 24, reward: 45, text: 'Pass beneath the Dragonbone Arch.' },
  { title: 'Spice Road', kind: 'talk', npc: 7, target: 8, reward: 45, text: 'Zafira at Dune Bazaar has spice for the court.' },
  { title: 'Two Skies', kind: 'reach', target: 26, reward: 50, text: 'Cross the Saltflat Mirror at any hour.' },
  { title: 'The Turning Beam', kind: 'talk', npc: 14, target: 22, reward: 50, text: 'Keeper Odal needs oil at Tidecaller Lighthouse.' },
  { title: 'Pearls for the Moon', kind: 'collect', item: 'moonPearl', need: 4, target: 11, reward: 55, text: 'Gather 4 moon pearls and bring them to the Moonshrine.' },
  { title: 'Home by Lantern Light', kind: 'talk', npc: 0, target: 25, reward: 80, text: 'Return to Mira. The atlas is yours now, traveler.' },
];

export const COLLECTIBLE_TYPES = [
  { id: 'sunShard', name: 'Sun Shard', color: '#ffd94d', count: 40 },
  { id: 'moonPearl', name: 'Moon Pearl', color: '#cfe8ff', count: 40 },
  { id: 'emberSeed', name: 'Ember Seed', color: '#ff7a3c', count: 40 },
];
