// Terrain truth for Embervale: biomes, water, roads and what each ground costs to cross.
import { WORLD, RIVER, LAKE, PEAKS, LANDMARKS, ROADS, mulberry32 } from './world-data.mjs';

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function riverDistance(x, y) {
  let best = Infinity;
  for (let i = 0; i + 1 < RIVER.length; i++) {
    best = Math.min(best, distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  }
  return best;
}

export function roadDistance(x, y) {
  let best = Infinity;
  for (const [a, b] of ROADS) {
    const A = LANDMARKS[a], B = LANDMARKS[b];
    best = Math.min(best, distToSegment(x, y, A.x, A.y, B.x, B.y));
  }
  return best;
}

export function isWater(x, y) {
  const ex = (x - LAKE.x) / LAKE.rx, ey = (y - LAKE.y) / LAKE.ry;
  if (ex * ex + ey * ey < 1) return true;
  if (riverDistance(x, y) < 27) return true;
  if (x > 2490) return true;
  if (y > 1740 && x > 1550) return true;
  return false;
}

export function isMountain(x, y) {
  return PEAKS.some((p) => Math.hypot(x - p.x, y - p.y) < p.r * 0.72);
}

// Deterministic value-noise so every run paints the same valley.
const noiseGrid = (() => {
  const rand = mulberry32(987654);
  const g = [];
  for (let i = 0; i < 64 * 48; i++) g.push(rand());
  return g;
})();
export function noise2(x, y) {
  const gx = Math.max(0, Math.min(62, Math.floor(x / 42)));
  const gy = Math.max(0, Math.min(46, Math.floor(y / 42)));
  const fx = (x / 42) - gx, fy = (y / 42) - gy;
  const at = (i, j) => noiseGrid[j * 64 + i];
  const top = at(gx, gy) + (at(gx + 1, gy) - at(gx, gy)) * fx;
  const bot = at(gx, gy + 1) + (at(gx + 1, gy + 1) - at(gx, gy + 1)) * fx;
  return top + (bot - top) * fy;
}

export function terrainAt(x, y) {
  if (x < 24 || y < 24 || x > WORLD.w - 24 || y > WORLD.h - 24) return 'mountain';
  if (isMountain(x, y)) return 'mountain';
  if (isWater(x, y)) return 'water';
  if (roadDistance(x, y) < 17) return 'road';
  const n = noise2(x, y);
  if (y < 330 + n * 90) return 'snow';
  if (x > 1960 - n * 120 && y < 1280) return 'desert';
  if (x < 720 && y > 1240) return 'marsh';
  if (x < 660 || Math.hypot(x - 300, y - 600) < 300) return 'forest';
  return 'meadow';
}

export const TERRAIN_COLORS = {
  meadow: ['#79b657', '#6aa84c', '#87c064'],
  forest: ['#3f7d46', '#356b3d', '#4c8a50'],
  snow: ['#eef4f8', '#e2ecf3', '#f7fbfd'],
  desert: ['#ecc27e', '#e3b96e', '#f4d194'],
  marsh: ['#5d8a6a', '#527d60', '#6b9778'],
  water: ['#3d8fc4', '#357fb2', '#4a9fd2'],
  road: ['#d8bd8a', '#cdb07c', '#e2c998'],
  mountain: ['#8d8fa3', '#7c7e92', '#9ea0b2'],
};

// Walking cost per terrain; Infinity means feet cannot pass (swim or fly instead).
export const WALK_COST = {
  road: 0.7, meadow: 1, forest: 1.5, snow: 1.7, desert: 1.6,
  marsh: 2.1, water: 3.2, mountain: Infinity,
};

export function placeCollectibles(types, terrainFn = terrainAt) {
  const rand = mulberry32(WORLD.seed);
  const items = [];
  for (const type of types) {
    let placed = 0, guard = 0;
    while (placed < type.count && guard++ < 4000) {
      const x = 70 + rand() * (WORLD.w - 140);
      const y = 70 + rand() * (WORLD.h - 140);
      const t = terrainFn(x, y);
      if (t === 'mountain') continue;
      if (type.id === 'moonPearl' && t !== 'water' && riverDistance(x, y) > 90) continue;
      if (type.id !== 'moonPearl' && t === 'water') continue;
      if (items.some((it) => Math.hypot(it.x - x, it.y - y) < 46)) continue;
      items.push({ type: type.id, x: Math.round(x), y: Math.round(y), taken: false });
      placed++;
    }
  }
  return items;
}
