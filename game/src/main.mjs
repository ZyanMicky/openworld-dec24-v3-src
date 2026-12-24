// Embervale Atlas — game shell: state, input, movement, quests, day/night and staged shots.
import {
  WORLD, SPAWN, LANDMARKS, NPCS, VEHICLES, QUESTS, COLLECTIBLE_TYPES, mulberry32,
} from './world-data.mjs';
import { terrainAt, placeCollectibles, WALK_COST } from './terrain.mjs';
import { findRoute, routeLength } from './pathfind.mjs';
import { newQuestState, currentQuest, questTarget, questEvent } from './quests.mjs';
import { ValeAudio } from './audio.mjs';
import {
  VIEW, prerenderTerrain, DECOR, drawDecor, drawLandmark, drawLabel,
  drawVehicle, drawPerson, drawSpeechBubble, drawCollectible,
} from './render.mjs';
import {
  drawCompass, drawMinimap, drawTaskCard, drawVitals, drawHintBar,
  drawToast, drawBigMap, drawMenu,
} from './hud.mjs';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const audio = new ValeAudio();

const state = {
  time: 0,
  mode: shot ? 'play' : 'menu',
  mapOpen: false,
  helpOpen: false,
  player: {
    x: SPAWN.x, y: SPAWN.y, heading: -0.6, dir: 1, walk: 0,
    hp: 100, stamina: 100, moving: false,
  },
  camera: { x: SPAWN.x, y: SPAWN.y - 60, zoom: 0.62 },
  questState: newQuestState(),
  quest: null,
  coins: 25,
  inventory: { sunShard: 0, moonPearl: 0, emberSeed: 0, bread: 2, keys: 1 },
  items: placeCollectibles(COLLECTIBLE_TYPES),
  collectedCount: 0,
  vehicles: VEHICLES.map((def) => {
    const home = LANDMARKS[def.home];
    const waterRide = def.speed.water > 0 && def.speed.meadow === 0;
    return { def, x: home.x + 64, y: home.y + (waterRide ? 58 : 34), dir: 1, parked: true };
  }),
  mounted: null,
  npcs: NPCS.map((n, i) => ({ ...n, ax: n.x, ay: n.y, phase: i * 1.37 })),
  discovered: new Set([25]),
  route: null,
  routeTimer: 0,
  waypoint: null,
  targetLandmark: 25,
  targetName: '',
  targetDist: 0,
  nearestLandmark: LANDMARKS[25],
  speech: null,
  toast: null,
  toastUntil: 0,
  hint: null,
  hour: 10.2,
  clockLabel: '☀ 10:12',
  keys: new Set(),
  stepTimer: 0,
  ambientTimer: 6,
};
state.quest = currentQuest(state.questState);

function nightFactor() {
  const h = state.hour;
  if (h > 19.5 || h < 5) return 1;
  if (h > 17.5) return (h - 17.5) / 2;
  if (h < 7) return 1 - (h - 5) / 2;
  return 0;
}

function refreshQuestTarget() {
  state.quest = currentQuest(state.questState);
  const t = questTarget(state.questState);
  if (t) {
    state.targetLandmark = state.quest.target;
    state.targetName = t.name;
  } else {
    state.targetLandmark = -1;
    state.targetName = '';
  }
  state.routeTimer = 0;
}

function recomputeRoute() {
  const dest = state.waypoint || (() => {
    const t = questTarget(state.questState);
    return t ? { x: t.x, y: t.y } : null;
  })();
  state.route = dest ? findRoute(state.player.x, state.player.y, dest.x, dest.y) : null;
  state.routeLength = state.route ? routeLength(state.route) : 0;
}

function toast(msg, secs = 3.4) {
  state.toast = msg;
  state.toastUntil = state.time + secs;
}

function applyQuestEvent(ev) {
  const before = state.quest;
  const res = questEvent(state.questState, ev);
  if (res.advanced) {
    state.coins += res.reward;
    audio.questDone();
    toast(`✓ Task complete: ${res.title}  (+${res.reward} coins)`, 4.2);
    if (res.finished) toast('🏆 Atlas complete! Embervale is yours to roam.', 6);
    refreshQuestTarget();
    recomputeRoute();
  } else if (before && before.kind === 'collect' && ev.type === 'collect') {
    toast(`${before.title}: ${state.questState.collected}/${before.need}`, 2);
  }
  return res;
}

function nearestNpc(maxDist) {
  let best = null, bd = maxDist;
  state.npcs.forEach((n, i) => {
    const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
    if (d < bd) { bd = d; best = { npc: n, index: i, dist: d }; }
  });
  return best;
}

function interact() {
  audio.ensure();
  const near = nearestNpc(86);
  if (near) {
    state.speech = { npc: near.npc, until: state.time + 5 };
    audio.talk();
    applyQuestEvent({ type: 'talk', npc: near.index });
    return;
  }
  toast('Nobody to talk to here — follow the gold route.', 2);
}

function toggleMount() {
  audio.ensure();
  if (state.mounted) {
    const v = state.mounted;
    v.parked = true;
    v.x = state.player.x + 30 * state.player.dir;
    v.y = state.player.y + 16;
    state.mounted = null;
    audio.mount();
    toast(`Dismounted ${v.def.name}.`);
    return;
  }
  let best = null, bd = 96;
  for (const v of state.vehicles) {
    const d = Math.hypot(v.x - state.player.x, v.y - state.player.y);
    if (d < bd) { bd = d; best = v; }
  }
  if (best) {
    state.mounted = best;
    best.parked = false;
    audio.mount();
    toast(`Riding ${best.def.name} — F to dismount.`);
  } else {
    toast('No ride nearby. Rides wait at landmarks (teal marks on the minimap).', 2.6);
  }
}

function update(dt) {
  state.time += dt;
  if (!shot) state.hour = (state.hour + dt / 20) % 24;
  const hh = Math.floor(state.hour);
  const mm = Math.floor((state.hour - hh) * 60);
  state.clockLabel = `${nightFactor() > 0.5 ? '🌙' : '☀'} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  if (state.toast && state.time > state.toastUntil) state.toast = null;
  if (state.speech && state.time > state.speech.until) state.speech = null;

  // NPCs amble around their home landmark.
  for (const n of state.npcs) {
    n.x = n.ax + Math.sin(state.time * 0.22 + n.phase) * 34;
    n.y = n.ay + Math.cos(state.time * 0.17 + n.phase * 1.3) * 20;
  }

  const p = state.player;
  let mx = 0, my = 0;
  if (state.mode === 'play' && !state.mapOpen) {
    if (state.keys.has('a') || state.keys.has('arrowleft')) mx -= 1;
    if (state.keys.has('d') || state.keys.has('arrowright')) mx += 1;
    if (state.keys.has('w') || state.keys.has('arrowup')) my -= 1;
    if (state.keys.has('s') || state.keys.has('arrowdown')) my += 1;
  }
  p.moving = !!(mx || my);
  if (p.moving) {
    const len = Math.hypot(mx, my);
    mx /= len; my /= len;
    p.heading = Math.atan2(my, mx);
    if (mx) p.dir = mx > 0 ? 1 : -1;
    const here = terrainAt(p.x, p.y);
    let speed = 168;
    if (state.mounted) {
      const mult = state.mounted.def.speed[here] ?? 0;
      speed = 168 * Math.max(mult, 0.001);
      if (mult === 0) {
        state.hint = `${state.mounted.def.name} cannot cross ${here} — dismount (F) or turn back.`;
      } else state.hint = null;
    } else {
      speed = 168 / Math.min(2.4, WALK_COST[here] === Infinity ? 9 : WALK_COST[here]);
      const sprint = state.keys.has('shift') && p.stamina > 2;
      if (sprint) { speed *= 1.72; p.stamina = Math.max(0, p.stamina - dt * 17); }
      else p.stamina = Math.min(100, p.stamina + dt * 11);
      if (here === 'water') {
        p.stamina = Math.max(0, p.stamina - dt * 6);
        if (Math.random() < dt * 0.7) audio.splash();
      }
    }
    const nx = p.x + mx * speed * dt;
    const ny = p.y + my * speed * dt;
    const flying = state.mounted && (state.mounted.def.kind === 'glider' || state.mounted.def.kind === 'balloon');
    const blocked = (x, y) => {
      const t = terrainAt(x, y);
      if (flying) return false;
      if (state.mounted) return (state.mounted.def.speed[t] ?? 0) === 0;
      return t === 'mountain';
    };
    if (!blocked(nx, p.y)) p.x = nx;
    if (!blocked(p.x, ny)) p.y = ny;
    p.x = Math.max(30, Math.min(WORLD.w - 30, p.x));
    p.y = Math.max(30, Math.min(WORLD.h - 30, p.y));
    p.walk += dt * (state.mounted ? 5 : 10.5);
    state.stepTimer -= dt;
    if (!state.mounted && state.stepTimer <= 0) { audio.step(); state.stepTimer = 0.34; }
    if (state.mounted) {
      state.mounted.x = p.x;
      state.mounted.y = p.y + 10;
      state.mounted.dir = p.dir;
    }
  } else {
    p.stamina = Math.min(100, p.stamina + dt * 14);
    if (!state.mounted) state.hint = null;
  }
  p.hp = Math.min(100, p.hp + dt * 0.7);

  // Camera follows with a soft lead toward the heading.
  const lead = p.moving ? 70 : 0;
  const tx = p.x + Math.cos(p.heading) * lead;
  const ty = p.y + Math.sin(p.heading) * lead - 40;
  const k = shot ? 0 : Math.min(1, dt * 3.2);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
  // Never show the void beyond the vale's edge.
  const halfW = VIEW.w / state.camera.zoom / 2;
  const halfH = VIEW.h / state.camera.zoom / 2;
  state.camera.x = halfW >= WORLD.w / 2 ? WORLD.w / 2
    : Math.max(halfW, Math.min(WORLD.w - halfW, state.camera.x));
  state.camera.y = halfH >= WORLD.h / 2 ? WORLD.h / 2
    : Math.max(halfH, Math.min(WORLD.h - halfH, state.camera.y));

  // Discovery, reach-quests and pickups.
  let nearest = null, nd = Infinity;
  LANDMARKS.forEach((lm, i) => {
    const d = Math.hypot(lm.x - p.x, lm.y - p.y);
    if (d < nd) { nd = d; nearest = lm; }
    if (d < 150 && !state.discovered.has(i)) {
      state.discovered.add(i);
      toast(`📍 Discovered ${lm.name} — ${lm.blurb}`, 3.6);
      audio.pickup();
    }
    if (d < 128) applyQuestEvent({ type: 'reach', landmark: i });
  });
  state.nearestLandmark = nearest;
  const qt = questTarget(state.questState);
  state.targetDist = qt ? Math.hypot(qt.x - p.x, qt.y - p.y) / 4 : 0;

  for (const item of state.items) {
    if (!item.taken && Math.hypot(item.x - p.x, item.y - p.y) < 44) {
      item.taken = true;
      state.collectedCount++;
      state.inventory[item.type]++;
      const def = COLLECTIBLE_TYPES.find((t) => t.id === item.type);
      toast(`✦ ${def.name} collected (${state.collectedCount}/120)`, 2.2);
      audio.pickup();
      applyQuestEvent({ type: 'collect', item: item.type });
    }
  }

  if (state.waypoint && Math.hypot(state.waypoint.x - p.x, state.waypoint.y - p.y) < 60) {
    state.waypoint = null;
    toast('Waypoint reached — back to the task route.', 2.4);
    recomputeRoute();
  }
  state.routeTimer -= dt;
  if (state.routeTimer <= 0) { recomputeRoute(); state.routeTimer = 2.4; }

  state.ambientTimer -= dt;
  if (state.ambientTimer <= 0 && state.mode === 'play') {
    audio.ambientChord(nightFactor() > 0.5);
    state.ambientTimer = 11;
  }
}

function worldToScreen(x, y) {
  const { camera } = state;
  return [
    (x - camera.x) * camera.zoom + VIEW.w / 2,
    (y - camera.y) * camera.zoom + VIEW.h / 2,
  ];
}

function drawWorld() {
  const { camera } = state;
  const night = nightFactor();
  g.fillStyle = '#2e4a3a';
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  g.save();
  g.translate(VIEW.w / 2, VIEW.h / 2);
  g.scale(camera.zoom, camera.zoom);
  g.translate(-camera.x, -camera.y);
  g.imageSmoothingEnabled = true;
  g.drawImage(prerenderTerrain(), 0, 0, WORLD.w, WORLD.h);

  // Gold route under everything that walks.
  if (state.route && state.route.length > 1 && state.mode === 'play') {
    g.strokeStyle = 'rgba(120,72,0,0.6)';
    g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    state.route.forEach((pt, i) => g[i ? 'lineTo' : 'moveTo'](pt.x, pt.y));
    g.stroke();
    g.strokeStyle = '#ffd94d';
    g.lineWidth = 7.5;
    g.setLineDash([26, 18]);
    g.lineDashOffset = -state.time * 46;
    g.beginPath();
    state.route.forEach((pt, i) => g[i ? 'lineTo' : 'moveTo'](pt.x, pt.y));
    g.stroke();
    g.setLineDash([]);
    const end = state.route[state.route.length - 1];
    const bounce = Math.sin(state.time * 3.4) * 7;
    g.fillStyle = '#ffd94d';
    g.beginPath();
    g.moveTo(end.x, end.y - 66 + bounce);
    g.lineTo(end.x - 15, end.y - 92 + bounce);
    g.lineTo(end.x + 15, end.y - 92 + bounce);
    g.closePath(); g.fill();
    g.strokeStyle = '#8a5a00'; g.lineWidth = 2.4; g.stroke();
  }

  const viewL = camera.x - VIEW.w / camera.zoom / 2 - 220;
  const viewR = camera.x + VIEW.w / camera.zoom / 2 + 220;
  const viewT = camera.y - VIEW.h / camera.zoom / 2 - 260;
  const viewB = camera.y + VIEW.h / camera.zoom / 2 + 220;
  const inView = (x, y) => x > viewL && x < viewR && y > viewT && y < viewB;

  for (const item of state.items) {
    if (!item.taken && inView(item.x, item.y)) drawCollectible(g, item, state.time);
  }

  const entities = [];
  for (const d of DECOR) if (inView(d.x, d.y)) entities.push({ y: d.y, draw: () => drawDecor(g, d, night) });
  LANDMARKS.forEach((lm, i) => {
    if (inView(lm.x, lm.y)) {
      entities.push({ y: lm.y + 10, draw: () => drawLandmark(g, lm, state.time, night, i === state.targetLandmark) });
    }
  });
  for (const v of state.vehicles) {
    if (v !== state.mounted && inView(v.x, v.y)) {
      entities.push({ y: v.y, draw: () => drawVehicle(g, v.def, v.x, v.y, v.dir, state.time, false) });
    }
  }
  for (const n of state.npcs) {
    if (inView(n.x, n.y)) {
      entities.push({
        y: n.y,
        draw: () => drawPerson(g, n.x, n.y, {
          cloak: `hsl(${n.hue} 52% 46%)`, dir: Math.sin(state.time * 0.22 + n.phase) > 0 ? 1 : -1,
          walk: state.time * 5 + n.phase * 4, scale: 1.12,
        }),
      });
    }
  }
  const p = state.player;
  entities.push({
    y: p.y + 6,
    draw: () => {
      if (state.mounted) {
        const fly = state.mounted.def.kind === 'glider' || state.mounted.def.kind === 'balloon';
        drawVehicle(g, state.mounted.def, p.x, p.y + (fly ? 6 : 14), p.dir, state.time, true);
        const seatY = state.mounted.def.kind === 'balloon' ? p.y - 6
          : fly ? p.y + 26 : p.y - 26;
        const seatX = state.mounted.def.kind === 'sailboat' ? p.x - 30 * p.dir : p.x;
        drawPerson(g, seatX, seatY, {
          cloak: '#b23a48', hood: '#7a2432', dir: p.dir, walk: 0, scale: 1.42, staff: true,
        });
      } else {
        drawPerson(g, p.x, p.y, {
          cloak: '#b23a48', hood: '#7a2432', dir: p.dir,
          walk: p.moving ? p.walk : 0, scale: 1.46, staff: true,
        });
      }
    },
  });
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();
  g.restore();

  // Night wash, stars, moon and lamp glow in screen space.
  if (night > 0.02) {
    g.fillStyle = `rgba(12,18,48,${night * 0.56})`;
    g.fillRect(0, 0, VIEW.w, VIEW.h);
    const rand = mulberry32(777);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 130; i++) {
      const sx = rand() * VIEW.w, sy = rand() * VIEW.h * 0.55;
      g.globalAlpha = night * (0.35 + rand() * 0.65);
      g.fillRect(sx, sy, 2, 2);
    }
    g.globalAlpha = 1;
    g.save();
    g.beginPath(); g.arc(VIEW.w - 330, 86, 27, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#f4f0dc'; g.fillRect(VIEW.w - 360, 56, 60, 60);
    g.fillStyle = 'rgba(20,28,64,0.92)';
    g.beginPath(); g.arc(VIEW.w - 314, 76, 24, 0, Math.PI * 2); g.fill();
    g.restore();
    for (const lm of LANDMARKS) {
      const [sx, sy] = worldToScreen(lm.x, lm.y - 30);
      if (sx < -160 || sx > VIEW.w + 160 || sy < -160 || sy > VIEW.h + 160) continue;
      const grad = g.createRadialGradient(sx, sy, 4, sx, sy, 118 * camera.zoom + 40);
      grad.addColorStop(0, `rgba(255,205,92,${0.5 * night})`);
      grad.addColorStop(1, 'rgba(255,205,92,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(sx, sy, 118 * camera.zoom + 40, 0, Math.PI * 2); g.fill();
    }
  }

  // Screen-space labels: readable at any zoom.
  if (state.mode === 'play') {
    LANDMARKS.forEach((lm, i) => {
      const [sx, sy] = worldToScreen(lm.x, lm.y);
      if (sx < -90 || sx > VIEW.w + 90 || sy < 40 || sy > VIEW.h + 40) return;
      const isTarget = i === state.targetLandmark;
      const labelY = sy - (lm.kind === 'eldertree' ? 150 : 118) * camera.zoom - 14;
      // Keep labels out from under the HUD panels.
      if (!isTarget && ((sx < 440 && labelY < 168) || (sx > 990 && labelY < 248)
        || (sx < 440 && labelY > 588) || (sx > 400 && sx < 880 && labelY < 66))) return;
      drawLabel(g, sx, Math.max(66, labelY), lm.name, { size: isTarget ? 17 : 15, gold: isTarget });
    });
    for (const n of state.npcs) {
      const [sx, sy] = worldToScreen(n.x, n.y);
      if (sx < -60 || sx > VIEW.w + 60 || sy < 60 || sy > VIEW.h) continue;
      if (Math.hypot(n.x - p.x, n.y - p.y) > 540) continue;
      if (state.speech && state.speech.npc === n) continue;
      if (sx > 400 && sx < 880 && sy < 150) continue;
      if (sx < 440 && sy < 190) continue;
      g.font = 'bold 13px Georgia, serif';
      const w = g.measureText(n.name).width + 16;
      g.fillStyle = 'rgba(24,32,38,0.78)';
      g.beginPath(); g.roundRect(sx - w / 2, sy - 108 * camera.zoom - 30, w, 21, 10); g.fill();
      g.fillStyle = '#ffffff'; g.textAlign = 'center';
      g.fillText(n.name, sx, sy - 108 * camera.zoom - 15);
    }
    if (state.speech) {
      const [sx, sy] = worldToScreen(state.speech.npc.x, state.speech.npc.y);
      drawSpeechBubble(g, sx, sy, state.speech.npc.name, state.speech.npc.speech);
    }
  }

  // Vignette.
  const vg = g.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.52, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.98);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,16,24,0.34)');
  g.fillStyle = vg;
  g.fillRect(0, 0, VIEW.w, VIEW.h);
}

function draw() {
  drawWorld();
  if (state.mode === 'menu') {
    drawMenu(g, state);
    return;
  }
  const qt = questTarget(state.questState);
  const targetAngle = qt ? Math.atan2(qt.y - state.player.y, qt.x - state.player.x) : null;
  drawCompass(g, state.player.heading, targetAngle);
  drawTaskCard(g, state);
  drawMinimap(g, state);
  drawVitals(g, state);
  drawHintBar(g, state);
  drawToast(g, state.toast);
  if (state.mapOpen) drawBigMap(g, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  draw();
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// ---- staged screenshots: real game state, posed for the camera ----
function stageShot(name) {
  const p = state.player;
  state.mode = 'play';
  if (name === 'cover') {
    state.questState.index = 1;
    state.coins = 35;
    state.hour = 10.4;
    p.x = 1172; p.y = 1184; p.dir = 1; p.heading = -0.5; p.walk = 2.2; p.moving = true;
    state.camera = { x: 1270, y: 965, zoom: 0.66 };
    const mira = state.npcs[0];
    mira.ax = 1042; mira.ay = 1182; mira.x = 1042; mira.y = 1182;
    state.speech = { npc: mira, until: 1e9 };
    const horse = state.vehicles[0];
    horse.x = 1362; horse.y = 1186; horse.dir = -1;
    state.discovered = new Set([25, 0, 18, 11, 12]);
    state.inventory = { sunShard: 3, moonPearl: 1, emberSeed: 2, bread: 2, keys: 1 };
    state.collectedCount = 6;
  } else if (name === 'map') {
    state.questState.index = 7;
    state.questState.done = QUESTS.slice(0, 7).map((q) => q.title);
    state.coins = 185;
    state.hour = 13.1;
    p.x = 850; p.y = 760; p.heading = -1.2;
    state.camera = { x: 850, y: 720, zoom: 0.6 };
    state.discovered = new Set([25, 0, 18, 3, 4, 16, 12, 27, 11, 19, 20]);
    state.collectedCount = 23;
    state.mapOpen = true;
  } else if (name === 'night') {
    state.questState.index = 16;
    state.questState.done = QUESTS.slice(0, 16).map((q) => q.title);
    state.questState.collected = 2;
    state.coins = 512;
    state.hour = 21.6;
    p.x = 1212; p.y = 1308; p.dir = 1; p.heading = 0.2; p.walk = 1.4; p.moving = true;
    state.camera = { x: 1300, y: 1262, zoom: 0.66 };
    const joss = state.npcs[17];
    joss.ax = 1512; joss.ay = 1408; joss.x = 1512; joss.y = 1408;
    state.speech = { npc: joss, until: 1e9 };
    const raft = state.vehicles[4];
    raft.x = 1452; raft.y = 1462;
    state.discovered = new Set(LANDMARKS.map((_, i) => i));
    state.inventory = { sunShard: 9, moonPearl: 2, emberSeed: 7, bread: 3, keys: 2 };
    state.collectedCount = 58;
  } else if (name === 'vehicle') {
    state.questState.index = 15;
    state.questState.done = QUESTS.slice(0, 15).map((q) => q.title);
    state.coins = 463;
    state.hour = 17.2;
    p.x = 1938; p.y = 1468; p.dir = 1; p.heading = -0.18;
    state.camera = { x: 1942, y: 1372, zoom: 0.66 };
    const boat = state.vehicles[6];
    state.mounted = boat;
    boat.parked = false;
    boat.x = p.x; boat.y = p.y + 10; boat.dir = 1;
    state.discovered = new Set(LANDMARKS.map((_, i) => i));
    state.inventory = { sunShard: 8, moonPearl: 6, emberSeed: 5, bread: 2, keys: 2 };
    state.collectedCount = 51;
  }
  refreshQuestTarget();
  recomputeRoute();
  state.time = 12.5;
  update(0.016);
  state.toast = null;
  if (state.speech) {
    state.speech.npc.x = state.speech.npc.ax;
    state.speech.npc.y = state.speech.npc.ay;
  }
  draw();
  window.__shotReady = true;
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'tab') { ev.preventDefault(); if (state.mode === 'play') state.mapOpen = !state.mapOpen; return; }
  if (key === 'escape') { state.mapOpen = false; return; }
  if (state.mode === 'menu' && (key === 'enter' || key === ' ')) {
    state.mode = 'play'; audio.ensure(); return;
  }
  state.keys.add(key);
  if (key === 'e' && state.mode === 'play') interact();
  if (key === 'f' && state.mode === 'play') toggleMount();
  if (key === 'm') toast(audio.toggleMute() ? '🔇 Sound muted' : '🔊 Sound on', 1.6);
  if (key === 'h') {
    state.hint = 'WASD move · Shift sprint · E talk · F mount · Tab atlas · Click gold route · Wheel zoom · M mute';
    setTimeout(() => { state.hint = null; }, 5200);
  }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
});
window.addEventListener('keyup', (ev) => state.keys.delete(ev.key.toLowerCase()));
canvas.addEventListener('click', (ev) => {
  audio.ensure();
  if (state.mode === 'menu') { state.mode = 'play'; return; }
  if (state.mapOpen) return;
  const rect = canvas.getBoundingClientRect();
  const sx = (ev.clientX - rect.left) * (VIEW.w / rect.width);
  const sy = (ev.clientY - rect.top) * (VIEW.h / rect.height);
  const wx = state.camera.x + (sx - VIEW.w / 2) / state.camera.zoom;
  const wy = state.camera.y + (sy - VIEW.h / 2) / state.camera.zoom;
  state.waypoint = { x: Math.max(40, Math.min(WORLD.w - 40, wx)), y: Math.max(40, Math.min(WORLD.h - 40, wy)) };
  recomputeRoute();
  toast('➤ Gold route plotted to your waypoint.', 2);
});
canvas.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  state.camera.zoom = Math.max(0.4, Math.min(1.05, state.camera.zoom * (ev.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });

refreshQuestTarget();
recomputeRoute();
if (shot) stageShot(shot);
window.__vale = state;
requestAnimationFrame(frame);
