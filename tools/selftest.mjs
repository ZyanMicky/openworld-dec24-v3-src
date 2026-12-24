// Embervale selftest: counts, routing, quest chain, vehicle terrain rules, placement.
// Run: node tools/selftest.mjs   (exits non-zero on any failure)
import {
  WORLD, SPAWN, LANDMARKS, NPCS, VEHICLES, QUESTS, COLLECTIBLE_TYPES, ROADS,
} from '../game/src/world-data.mjs';
import { terrainAt, placeCollectibles, isWater } from '../game/src/terrain.mjs';
import { findRoute, routeLength } from '../game/src/pathfind.mjs';
import { newQuestState, questEvent, questLadderLines } from '../game/src/quests.mjs';

let pass = 0, fail = 0;
function check(name, ok, extra = '') {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
}

// Counts beat the v2 bar on every axis.
check('landmarks >= 24', LANDMARKS.length >= 24, `got ${LANDMARKS.length}`);
check('landmarks == 28', LANDMARKS.length === 28);
check('quest tasks >= 16', QUESTS.length >= 16, `got ${QUESTS.length}`);
check('quest tasks == 18', QUESTS.length === 18);
check('vehicles >= 8', VEHICLES.length >= 8, `got ${VEHICLES.length}`);
check('vehicles == 9', VEHICLES.length === 9);
check('npcs >= 28', NPCS.length >= 28, `got ${NPCS.length}`);
check('npcs == 30', NPCS.length === 30);
const totalCollect = COLLECTIBLE_TYPES.reduce((s, t) => s + t.count, 0);
check('collectibles >= 96', totalCollect >= 96, `got ${totalCollect}`);
check('collectibles == 120', totalCollect === 120);
check('roads >= 36', ROADS.length >= 36, `got ${ROADS.length}`);

// Names unique and spoken lines present.
check('landmark names unique', new Set(LANDMARKS.map((l) => l.name)).size === LANDMARKS.length);
check('npc names unique', new Set(NPCS.map((n) => n.name)).size === NPCS.length);
check('every npc has speech', NPCS.every((n) => n.speech && n.speech.length > 12));
check('every landmark has blurb', LANDMARKS.every((l) => l.blurb.length > 8));
check('landmarks inside world', LANDMARKS.every((l) => l.x > 60 && l.y > 60 && l.x < WORLD.w - 60 && l.y < WORLD.h - 60));
check('spawn on walkable ground', terrainAt(SPAWN.x, SPAWN.y) !== 'mountain' && !isWater(SPAWN.x, SPAWN.y));

// Every landmark is routable from spawn on foot (A* over terrain costs).
for (const lm of LANDMARKS) {
  const route = findRoute(SPAWN.x, SPAWN.y, lm.x, lm.y);
  check(`route spawn -> ${lm.name}`, !!route && route.length >= 2 && routeLength(route) > 0);
}

// Every quest leg is routable from the previous quest target.
let prev = { x: SPAWN.x, y: SPAWN.y };
QUESTS.forEach((q, i) => {
  const t = LANDMARKS[q.target];
  const route = findRoute(prev.x, prev.y, t.x, t.y);
  check(`quest ${i + 1} leg routable (${q.title})`, !!route);
  prev = t;
});

// Quest chain completes end to end through the pure engine.
{
  const st = newQuestState();
  let rewards = 0;
  for (const q of QUESTS) {
    if (q.kind === 'talk') rewards += questEvent(st, { type: 'talk', npc: q.npc }).reward;
    else if (q.kind === 'reach') rewards += questEvent(st, { type: 'reach', landmark: q.target }).reward;
    else for (let k = 0; k < q.need; k++) rewards += questEvent(st, { type: 'collect', item: q.item }).reward;
  }
  check('quest chain finishes', st.finished && st.done.length === QUESTS.length);
  check('quest rewards total 640', rewards === 640 && st.coinsEarned === 640, `got ${rewards}`);
  check('quest ladder prints 18 lines', questLadderLines().length === 18);
  const st2 = newQuestState();
  check('wrong talk does not advance', !questEvent(st2, { type: 'talk', npc: 5 }).advanced && st2.index === 0);
}

// Vehicle terrain rules are real and distinct.
const byName = Object.fromEntries(VEHICLES.map((v) => [v.name, v]));
check('horse fast on road, no water', byName['Ember Horse'].speed.road > 2 && byName['Ember Horse'].speed.water === 0);
check('camel rules the desert', byName['Dune Camel'].speed.desert >= 2.7);
check('sled rules snow, refuses desert', byName['Frost Sled'].speed.snow >= 3 && byName['Frost Sled'].speed.desert === 0);
check('raft is water-only', byName['River Raft'].speed.water > 2 && byName['River Raft'].speed.meadow === 0);
check('canoe rules marsh', byName['Marsh Canoe'].speed.marsh >= 2.6);
check('sailboat fastest on water', VEHICLES.every((v) => v.speed.water <= byName['Coral Sailboat'].speed.water));
check('glider crosses mountains', byName['Sky Glider'].speed.mountain > 0);
check('balloon crosses everything slowly', Object.values(byName['Crystal Balloon'].speed).every((s) => s === 1.5));
check('cart needs roads', byName['Lantern Cart'].speed.road > byName['Lantern Cart'].speed.meadow * 1.8);
check('every vehicle has a home landmark', VEHICLES.every((v) => LANDMARKS[v.home]));

// Collectible placement: seeded, valid ground, deterministic.
{
  const a = placeCollectibles(COLLECTIBLE_TYPES);
  const b = placeCollectibles(COLLECTIBLE_TYPES);
  check('120 collectibles placed', a.length === 120, `got ${a.length}`);
  check('placement deterministic', JSON.stringify(a) === JSON.stringify(b));
  check('no collectible in mountains', a.every((it) => terrainAt(it.x, it.y) !== 'mountain'));
  check('land collectibles not in water', a.filter((it) => it.type !== 'moonPearl').every((it) => !isWater(it.x, it.y)));
  for (const t of COLLECTIBLE_TYPES) {
    check(`${t.id} count 40`, a.filter((it) => it.type === t.id).length === 40);
  }
}

// Biome samples at signature places.
check('frostwatch is snow', terrainAt(700, 270) === 'snow' || terrainAt(760, 300) === 'snow');
check('dune bazaar is desert', terrainAt(2260, 700) === 'desert' || terrainAt(2320, 760) === 'desert');
check('lake center is water', isWater(1880, 1480));
check('eldertree woods are forest', terrainAt(230, 510) === 'forest');
check('marshlight is marsh', terrainAt(450, 1460) === 'marsh' || terrainAt(520, 1520) === 'marsh');
check('route to lighthouse crosses map', routeLength(findRoute(SPAWN.x, SPAWN.y, 2380, 1360)) > 1000);

console.log(`\nSELFTEST ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
