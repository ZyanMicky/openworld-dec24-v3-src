// Gold-route pathfinding: A* over a coarse terrain-cost grid, then line-of-sight smoothing.
import { WORLD } from './world-data.mjs';
import { terrainAt, WALK_COST } from './terrain.mjs';

export const CELL = 40;
export const COLS = Math.ceil(WORLD.w / CELL);
export const ROWS = Math.ceil(WORLD.h / CELL);

const costGrid = new Float32Array(COLS * ROWS);
for (let j = 0; j < ROWS; j++) {
  for (let i = 0; i < COLS; i++) {
    costGrid[j * COLS + i] = WALK_COST[terrainAt(i * CELL + CELL / 2, j * CELL + CELL / 2)];
  }
}
export function cellCost(i, j) {
  if (i < 0 || j < 0 || i >= COLS || j >= ROWS) return Infinity;
  return costGrid[j * COLS + i];
}

function nearestOpen(i, j) {
  if (cellCost(i, j) < Infinity) return [i, j];
  for (let r = 1; r < 12; r++) {
    for (let dj = -r; dj <= r; dj++) {
      for (let di = -r; di <= r; di++) {
        if (cellCost(i + di, j + dj) < Infinity) return [i + di, j + dj];
      }
    }
  }
  return [i, j];
}

export function findRoute(sx, sy, tx, ty) {
  const [si, sj] = nearestOpen(Math.floor(sx / CELL), Math.floor(sy / CELL));
  const [ti, tj] = nearestOpen(Math.floor(tx / CELL), Math.floor(ty / CELL));
  const start = sj * COLS + si, goal = tj * COLS + ti;
  const gScore = new Float64Array(COLS * ROWS).fill(Infinity);
  const came = new Int32Array(COLS * ROWS).fill(-1);
  const closed = new Uint8Array(COLS * ROWS);
  const heap = [[0, start]];
  gScore[start] = 0;
  const heur = (idx) => {
    const i = idx % COLS, j = Math.floor(idx / COLS);
    return Math.hypot(i - ti, j - tj) * CELL * 0.7;
  };
  while (heap.length) {
    let bi = 0;
    for (let k = 1; k < heap.length; k++) if (heap[k][0] < heap[bi][0]) bi = k;
    const [, cur] = heap.splice(bi, 1)[0];
    if (cur === goal) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const ci = cur % COLS, cj = Math.floor(cur / COLS);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        const c = cellCost(ni, nj);
        if (c === Infinity) continue;
        const step = CELL * Math.hypot(di, dj) * c;
        const idx = nj * COLS + ni;
        if (gScore[cur] + step < gScore[idx]) {
          gScore[idx] = gScore[cur] + step;
          came[idx] = cur;
          heap.push([gScore[idx] + heur(idx), idx]);
        }
      }
    }
  }
  if (came[goal] === -1 && goal !== start) return null;
  const cells = [];
  let cur = goal;
  while (cur !== -1) { cells.push(cur); cur = came[cur]; }
  cells.reverse();
  const pts = [{ x: sx, y: sy }];
  for (const idx of cells) {
    pts.push({ x: (idx % COLS) * CELL + CELL / 2, y: Math.floor(idx / COLS) * CELL + CELL / 2 });
  }
  pts.push({ x: tx, y: ty });
  return smoothRoute(pts);
}

function segmentClear(a, b) {
  const steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 22));
  for (let s = 1; s < steps; s++) {
    const x = a.x + (b.x - a.x) * (s / steps);
    const y = a.y + (b.y - a.y) * (s / steps);
    if (WALK_COST[terrainAt(x, y)] === Infinity) return false;
  }
  return true;
}

export function smoothRoute(pts) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    while (j > i + 1 && !segmentClear(pts[i], pts[j])) j--;
    out.push(pts[j]);
    i = j;
  }
  return out;
}

export function routeLength(pts) {
  let sum = 0;
  for (let i = 1; i < pts.length; i++) sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return sum;
}
