// Embervale renderer: pre-painted terrain, landmark silhouettes, people, rides and night light.
import { WORLD, LANDMARKS, NPCS, VEHICLES, COLLECTIBLE_TYPES, ROADS, RIVER, mulberry32 } from './world-data.mjs';
import { terrainAt, noise2, TERRAIN_COLORS } from './terrain.mjs';

export const VIEW = { w: 1280, h: 720 };

let terrainCanvas = null;
export function prerenderTerrain() {
  if (terrainCanvas) return terrainCanvas;
  const scale = 0.5;
  const c = document.createElement('canvas');
  c.width = WORLD.w * scale;
  c.height = WORLD.h * scale;
  const g = c.getContext('2d');
  const tile = 20;
  for (let y = 0; y < WORLD.h; y += tile) {
    for (let x = 0; x < WORLD.w; x += tile) {
      const t = terrainAt(x + tile / 2, y + tile / 2);
      const shades = TERRAIN_COLORS[t];
      const n = noise2(x * 1.7, y * 1.7);
      g.fillStyle = shades[n < 0.38 ? 0 : n < 0.72 ? 1 : 2];
      g.fillRect(x * scale, y * scale, tile * scale + 1, tile * scale + 1);
    }
  }
  // Speckle: grass tufts, sand ripples, snow sparkle, marsh reeds.
  const rand = mulberry32(424242);
  for (let i = 0; i < 5200; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    const t = terrainAt(x, y);
    g.fillStyle = t === 'water' ? 'rgba(255,255,255,0.20)'
      : t === 'snow' ? 'rgba(255,255,255,0.75)'
      : t === 'desert' ? 'rgba(180,130,60,0.35)'
      : 'rgba(30,80,30,0.28)';
    g.fillRect(x * scale, y * scale, 2.4, 1.6);
  }
  // Smooth painted roads and river over the tile base, so routes read at a glance.
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#c9a86e'; g.lineWidth = 15 * scale;
  for (const [a, b] of ROADS) {
    g.beginPath();
    g.moveTo(LANDMARKS[a].x * scale, LANDMARKS[a].y * scale);
    g.lineTo(LANDMARKS[b].x * scale, LANDMARKS[b].y * scale);
    g.stroke();
  }
  g.strokeStyle = '#e2c998'; g.lineWidth = 10 * scale;
  for (const [a, b] of ROADS) {
    g.beginPath();
    g.moveTo(LANDMARKS[a].x * scale, LANDMARKS[a].y * scale);
    g.lineTo(LANDMARKS[b].x * scale, LANDMARKS[b].y * scale);
    g.stroke();
  }
  g.strokeStyle = 'rgba(70,150,200,0.85)'; g.lineWidth = 30 * scale;
  g.beginPath();
  RIVER.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * scale, y * scale));
  g.stroke();
  g.strokeStyle = 'rgba(150,215,245,0.7)'; g.lineWidth = 12 * scale;
  g.beginPath();
  RIVER.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * scale, y * scale));
  g.stroke();
  terrainCanvas = c;
  return c;
}

// Seeded decoration: pines, round trees, cacti, rocks, flowers, reeds.
export const DECOR = (() => {
  const rand = mulberry32(13579);
  const out = [];
  let guard = 0;
  while (out.length < 950 && guard++ < 9000) {
    const x = 40 + rand() * (WORLD.w - 80);
    const y = 40 + rand() * (WORLD.h - 80);
    const t = terrainAt(x, y);
    if (t === 'water' || t === 'road') continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 78)) continue;
    const kind = t === 'desert' ? 'cactus' : t === 'snow' ? 'snowpine'
      : t === 'marsh' ? 'reeds' : t === 'mountain' ? 'rock'
      : rand() < 0.55 ? 'pine' : rand() < 0.8 ? 'tree' : 'flowers';
    out.push({ kind, x, y, s: 0.75 + rand() * 0.7, seed: rand() });
  }
  return out;
})();

function shadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(20,30,20,0.25)';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

export function drawDecor(g, d, night) {
  const s = d.s;
  if (d.kind === 'pine' || d.kind === 'snowpine') {
    shadow(g, d.x, d.y + 4, 15 * s, 5 * s);
    g.fillStyle = '#6b4a2f'; g.fillRect(d.x - 3 * s, d.y - 8 * s, 6 * s, 12 * s);
    const greens = d.kind === 'snowpine' ? ['#2e5d4f', '#3a7263', '#e8f2f6'] : ['#2f6b3a', '#3c8148', '#4c9a58'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = greens[i];
      const w = (30 - i * 7) * s, top = d.y - (34 + i * 15) * s;
      g.beginPath(); g.moveTo(d.x - w / 2, top + 24 * s); g.lineTo(d.x + w / 2, top + 24 * s); g.lineTo(d.x, top); g.closePath(); g.fill();
    }
  } else if (d.kind === 'tree') {
    shadow(g, d.x, d.y + 4, 17 * s, 6 * s);
    g.fillStyle = '#7a5230'; g.fillRect(d.x - 3.5 * s, d.y - 14 * s, 7 * s, 18 * s);
    const cols = ['#4c9448', '#5da653', '#71b95e'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = cols[i];
      g.beginPath();
      g.arc(d.x + (i - 1) * 11 * s, d.y - (26 + (i === 1 ? 8 : 0)) * s, 15 * s, 0, Math.PI * 2);
      g.fill();
    }
  } else if (d.kind === 'cactus') {
    shadow(g, d.x, d.y + 3, 10 * s, 4 * s);
    g.fillStyle = '#4e8a5a';
    g.beginPath(); g.roundRect(d.x - 5 * s, d.y - 34 * s, 10 * s, 36 * s, 5 * s); g.fill();
    g.beginPath(); g.roundRect(d.x - 15 * s, d.y - 24 * s, 7 * s, 16 * s, 3 * s); g.fill();
    g.beginPath(); g.roundRect(d.x + 8 * s, d.y - 28 * s, 7 * s, 18 * s, 3 * s); g.fill();
    g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(d.x, d.y - 36 * s, 4 * s, 0, Math.PI * 2); g.fill();
  } else if (d.kind === 'rock') {
    shadow(g, d.x, d.y + 3, 14 * s, 5 * s);
    g.fillStyle = '#9092a6';
    g.beginPath();
    g.moveTo(d.x - 15 * s, d.y + 2); g.lineTo(d.x - 6 * s, d.y - 16 * s);
    g.lineTo(d.x + 7 * s, d.y - 20 * s); g.lineTo(d.x + 15 * s, d.y + 2);
    g.closePath(); g.fill();
    g.fillStyle = '#aeb0c2';
    g.beginPath(); g.moveTo(d.x - 6 * s, d.y - 16 * s); g.lineTo(d.x + 7 * s, d.y - 20 * s); g.lineTo(d.x + 4 * s, d.y - 4 * s); g.closePath(); g.fill();
  } else if (d.kind === 'reeds') {
    g.strokeStyle = '#4a7a52'; g.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(d.x + i * 5 * s, d.y);
      g.quadraticCurveTo(d.x + i * 6 * s, d.y - 16 * s, d.x + i * 8 * s, d.y - 26 * s); g.stroke();
    }
    if (night > 0.4) {
      g.fillStyle = 'rgba(255,240,150,0.9)';
      g.beginPath(); g.arc(d.x + 8 * s, d.y - 20 * s, 2.6, 0, Math.PI * 2); g.fill();
    }
  } else {
    const cols = ['#ff8fab', '#ffd94d', '#ffffff', '#c39bff'];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = cols[(i + Math.floor(d.seed * 4)) % 4];
      g.beginPath();
      g.arc(d.x + Math.cos(i * 2.4 + d.seed * 6) * 9 * s, d.y + Math.sin(i * 2.4) * 5 * s, 2.8 * s, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function roof(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x, y - h); g.closePath(); g.fill();
}
function house(g, x, y, w, h, wall, roofColor, night) {
  shadow(g, x, y + 4, w * 0.62, 8);
  g.fillStyle = wall; g.fillRect(x - w / 2, y - h, w, h);
  roof(g, x, y - h, w * 1.18, h * 0.62, roofColor);
  g.fillStyle = '#5a3d24'; g.fillRect(x - 6, y - 20, 12, 20);
  g.fillStyle = night > 0.35 ? '#ffd94d' : '#bfe3f2';
  g.fillRect(x - w / 2 + 7, y - h + 12, 10, 11);
  g.fillRect(x + w / 2 - 17, y - h + 12, 10, 11);
}
function towerBody(g, x, y, w, h, color, night) {
  shadow(g, x, y + 4, w * 0.7, 8);
  g.fillStyle = color; g.fillRect(x - w / 2, y - h, w, h);
  g.fillStyle = 'rgba(0,0,0,0.14)';
  for (let i = 0; i < 4; i++) g.fillRect(x - w / 2, y - h + 16 + i * (h / 4), w, 3);
  g.fillStyle = night > 0.35 ? '#ffd94d' : '#274b63';
  g.fillRect(x - 5, y - h + 20, 10, 14);
  g.fillRect(x - 5, y - 34, 10, 14);
}

export function drawLandmark(g, lm, time, night, isTarget) {
  const { x, y, kind } = lm;
  if (isTarget) {
    const pulse = 58 + Math.sin(time * 3.2) * 7;
    g.strokeStyle = 'rgba(255,201,40,0.95)'; g.lineWidth = 4;
    g.setLineDash([12, 8]); g.lineDashOffset = -time * 30;
    g.beginPath(); g.ellipse(x, y + 6, pulse, pulse * 0.34, 0, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
  }
  switch (kind) {
    case 'castle': case 'keep': {
      towerBody(g, x - 52, y, 34, 96, '#a8a4b8', night);
      towerBody(g, x + 52, y, 34, 96, '#a8a4b8', night);
      roof(g, x - 52, y - 96, 46, 34, kind === 'keep' ? '#5d7d9e' : '#b23a48');
      roof(g, x + 52, y - 96, 46, 34, kind === 'keep' ? '#5d7d9e' : '#b23a48');
      g.fillStyle = '#bdb9cc'; g.fillRect(x - 44, y - 78, 88, 78);
      for (let i = 0; i < 5; i++) g.fillRect(x - 44 + i * 19, y - 90, 12, 14);
      g.fillStyle = '#4a3220';
      g.beginPath(); g.roundRect(x - 15, y - 44, 30, 44, 14); g.fill();
      g.fillStyle = night > 0.35 ? '#ffd94d' : '#274b63';
      g.fillRect(x - 34, y - 62, 11, 15); g.fillRect(x + 23, y - 62, 11, 15);
      g.strokeStyle = '#5a3d24'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y - 90); g.lineTo(x, y - 126); g.stroke();
      g.fillStyle = '#ff8c42';
      g.beginPath(); g.moveTo(x, y - 126); g.lineTo(x + 30 + Math.sin(time * 5) * 4, y - 118); g.lineTo(x, y - 109); g.closePath(); g.fill();
      break;
    }
    case 'tower': case 'observatory': {
      towerBody(g, x, y, 40, 128, '#c9b8a3', night);
      if (kind === 'observatory') {
        g.fillStyle = '#3d5a80';
        g.beginPath(); g.arc(x, y - 128, 30, Math.PI, 0); g.fill();
        g.strokeStyle = '#d9c27a'; g.lineWidth = 7;
        g.beginPath(); g.moveTo(x + 6, y - 138); g.lineTo(x + 52, y - 172); g.stroke();
        g.fillStyle = '#ffe9a3'; g.beginPath(); g.arc(x + 55, y - 174, 5, 0, Math.PI * 2); g.fill();
      } else {
        roof(g, x, y - 128, 56, 44, '#e0a458');
        g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x, y - 104, 13, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#8a5a33'; g.lineWidth = 3; g.stroke();
        g.beginPath(); g.moveTo(x, y - 104); g.lineTo(x + 8, y - 110); g.stroke();
      }
      break;
    }
    case 'lighthouse': {
      shadow(g, x, y + 4, 30, 8);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 2 ? '#f2ede2' : '#c94f4f';
        const w = 38 - i * 3.4;
        g.fillRect(x - w / 2, y - (i + 1) * 26, w, 26);
      }
      g.fillStyle = '#33414f'; g.fillRect(x - 15, y - 146, 30, 18);
      g.fillStyle = '#ffe9a3'; g.beginPath(); g.arc(x, y - 137, 8, 0, Math.PI * 2); g.fill();
      roof(g, x, y - 146, 38, 20, '#33414f');
      if (night > 0.25) {
        const ang = time * 0.55;
        const grad = g.createRadialGradient(x, y - 137, 6, x, y - 137, 330);
        grad.addColorStop(0, 'rgba(255,233,163,0.5)');
        grad.addColorStop(1, 'rgba(255,233,163,0)');
        g.fillStyle = grad;
        g.beginPath(); g.moveTo(x, y - 137);
        g.arc(x, y - 137, 330, ang - 0.16, ang + 0.16); g.closePath(); g.fill();
      }
      break;
    }
    case 'windmill': {
      towerBody(g, x, y, 44, 92, '#e6d7bd', night);
      roof(g, x, y - 92, 58, 30, '#a9713f');
      g.save(); g.translate(x, y - 96); g.rotate(time * 0.5);
      g.fillStyle = '#f7f1de';
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(9, -56); g.lineTo(-9, -56); g.closePath(); g.fill();
      }
      g.restore();
      g.fillStyle = '#8a5a33'; g.beginPath(); g.arc(x, y - 96, 7, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'crystal': {
      shadow(g, x, y + 4, 44, 10);
      const shards = [[0, 150, 30, '#9be7ff'], [-34, 96, 20, '#6fc7e8'], [34, 110, 22, '#c39bff'], [-14, 70, 14, '#7fe0d4']];
      for (const [dx, h, w, col] of shards) {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(x + dx - w / 2, y); g.lineTo(x + dx - w / 4, y - h * 0.7);
        g.lineTo(x + dx, y - h); g.lineTo(x + dx + w / 3, y - h * 0.55);
        g.lineTo(x + dx + w / 2, y); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.moveTo(x + dx, y - h); g.lineTo(x + dx + w / 3, y - h * 0.55); g.lineTo(x + dx, y - h * 0.4); g.closePath(); g.fill();
      }
      if (night > 0.3) {
        const grad = g.createRadialGradient(x, y - 70, 8, x, y - 70, 150);
        grad.addColorStop(0, 'rgba(140,220,255,0.4)'); grad.addColorStop(1, 'rgba(140,220,255,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(x, y - 70, 150, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case 'volcano': {
      shadow(g, x, y + 6, 92, 16);
      g.fillStyle = '#6e5a63';
      g.beginPath(); g.moveTo(x - 105, y); g.lineTo(x - 30, y - 118); g.lineTo(x + 30, y - 118); g.lineTo(x + 105, y); g.closePath(); g.fill();
      g.fillStyle = '#85707c';
      g.beginPath(); g.moveTo(x - 30, y - 118); g.lineTo(x + 30, y - 118); g.lineTo(x + 58, y); g.lineTo(x + 6, y); g.closePath(); g.fill();
      g.fillStyle = '#ff6b35';
      g.beginPath(); g.ellipse(x, y - 118, 31, 9, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ff8c42'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 8, y - 112);
      g.quadraticCurveTo(x - 26, y - 66, x - 14, y - 18); g.stroke();
      g.beginPath(); g.moveTo(x + 14, y - 112);
      g.quadraticCurveTo(x + 34, y - 58, x + 26, y - 10); g.stroke();
      g.fillStyle = 'rgba(240,240,240,0.75)';
      for (let i = 0; i < 3; i++) {
        const rise = ((time * 14 + i * 26) % 78);
        g.beginPath(); g.arc(x + Math.sin(time + i * 2) * 8, y - 132 - rise, 10 + rise * 0.22, 0, Math.PI * 2); g.fill();
      }
      house(g, x + 74, y + 12, 44, 34, '#8a6a52', '#5a3d24', night);
      break;
    }
    case 'waterfall': {
      g.fillStyle = '#8d97a8';
      g.beginPath(); g.moveTo(x - 78, y); g.lineTo(x - 44, y - 104); g.lineTo(x + 44, y - 104); g.lineTo(x + 78, y); g.closePath(); g.fill();
      g.fillStyle = '#eef4f8';
      g.beginPath(); g.moveTo(x - 44, y - 104); g.lineTo(x + 44, y - 104); g.lineTo(x + 30, y - 84); g.lineTo(x - 30, y - 84); g.closePath(); g.fill();
      const grad = g.createLinearGradient(x, y - 100, x, y);
      grad.addColorStop(0, '#bfeaff'); grad.addColorStop(1, '#5fb2e0');
      g.fillStyle = grad; g.fillRect(x - 17, y - 100, 34, 100);
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const off = ((time * 90 + i * 34) % 100);
        g.beginPath(); g.moveTo(x - 10 + i * 10, y - 100 + off); g.lineTo(x - 10 + i * 10, y - 84 + off); g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.beginPath(); g.ellipse(x, y + 4, 42, 10, 0, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'eldertree': {
      shadow(g, x, y + 6, 74, 14);
      g.fillStyle = '#6b4a2f';
      g.beginPath();
      g.moveTo(x - 20, y); g.quadraticCurveTo(x - 12, y - 74, x - 26, y - 118);
      g.lineTo(x + 26, y - 118); g.quadraticCurveTo(x + 12, y - 74, x + 20, y);
      g.closePath(); g.fill();
      g.fillStyle = '#3d2a18';
      g.beginPath(); g.roundRect(x - 11, y - 42, 22, 42, 10); g.fill();
      const cols = ['#3c8148', '#4c9a58', '#65b56b', '#2f6b3a'];
      const blobs = [[0, -152, 62], [-56, -122, 44], [56, -122, 44], [-30, -176, 42], [32, -178, 40]];
      blobs.forEach(([dx, dy, r], i) => {
        g.fillStyle = cols[i % 4];
        g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = night > 0.35 ? '#ffd94d' : '#ff8fab';
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.arc(x + Math.cos(i * 2.7) * 58, y - 140 + Math.sin(i * 3.1) * 34, 3.4, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'village': case 'bazaar': case 'farm': {
      house(g, x - 52, y, 56, 44, '#f0e2c8', '#b4552d', night);
      house(g, x + 48, y - 8, 50, 40, '#e8d9f2', '#7a5aa0', night);
      house(g, x - 4, y + 22, 62, 46, '#fdf3d8', '#c94f6d', night);
      if (kind === 'farm') {
        g.strokeStyle = '#e8c85a'; g.lineWidth = 3;
        for (let i = 0; i < 14; i++) {
          const fx = x - 84 + i * 13;
          g.beginPath(); g.moveTo(fx, y + 44); g.lineTo(fx + 3, y + 22); g.stroke();
        }
      }
      if (kind === 'bazaar') {
        g.fillStyle = '#e05260';
        g.beginPath(); g.moveTo(x - 30, y - 58); g.lineTo(x + 30, y - 58); g.lineTo(x, y - 88); g.closePath(); g.fill();
        g.fillStyle = '#ffd94d'; g.beginPath(); g.arc(x, y - 90, 5, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case 'harbor': case 'dock': {
      house(g, x - 44, y - 6, 54, 42, '#fdf3d8', '#3d8fc4', night);
      house(g, x + 40, y - 14, 48, 38, '#ffe3ec', '#c94f6d', night);
      g.fillStyle = '#8a5a33';
      g.fillRect(x - 70, y + 26, 150, 12);
      for (let i = 0; i < 6; i++) g.fillRect(x - 62 + i * 27, y + 26, 7, 24);
      // moored boats
      for (const dx of [-38, 34]) {
        g.fillStyle = '#a9743f';
        g.beginPath(); g.moveTo(x + dx - 24, y + 52); g.lineTo(x + dx + 24, y + 52); g.lineTo(x + dx + 15, y + 66); g.lineTo(x + dx - 15, y + 66); g.closePath(); g.fill();
        g.strokeStyle = '#5a3d24'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(x + dx, y + 52); g.lineTo(x + dx, y + 12); g.stroke();
        g.fillStyle = '#f7f1de';
        g.beginPath(); g.moveTo(x + dx, y + 14); g.lineTo(x + dx + 19, y + 48); g.lineTo(x + dx, y + 48); g.closePath(); g.fill();
      }
      break;
    }
    case 'bridge': {
      g.fillStyle = '#a8a4b8';
      g.beginPath(); g.roundRect(x - 92, y - 16, 184, 20, 8); g.fill();
      g.fillStyle = '#8d89a0';
      for (let i = 0; i < 7; i++) g.fillRect(x - 84 + i * 27, y - 30, 6, 16);
      g.fillRect(x - 88, y - 34, 176, 6);
      for (const dx of [-66, 0, 66]) {
        g.strokeStyle = '#5a3d24'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(x + dx, y - 16); g.lineTo(x + dx, y - 52); g.stroke();
        const grad = g.createRadialGradient(x + dx, y - 58, 2, x + dx, y - 58, night > 0.3 ? 52 : 20);
        grad.addColorStop(0, 'rgba(255,217,77,0.95)'); grad.addColorStop(1, 'rgba(255,217,77,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(x + dx, y - 58, night > 0.3 ? 52 : 20, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffd94d'; g.beginPath(); g.arc(x + dx, y - 58, 6, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case 'gate': case 'arch': {
      const bone = kind === 'arch';
      g.fillStyle = bone ? '#efe6d0' : '#7a6a8a';
      g.fillRect(x - 62, y - 92, 20, 92);
      g.fillRect(x + 42, y - 92, 20, 92);
      g.beginPath(); g.arc(x, y - 88, 62, Math.PI, 0); g.lineTo(x + 42, y - 88);
      g.arc(x, y - 88, 42, 0, Math.PI, true); g.closePath(); g.fill();
      if (bone) {
        g.strokeStyle = '#d8cbb0'; g.lineWidth = 6;
        for (let i = 0; i < 4; i++) {
          g.beginPath(); g.arc(x - 36 + i * 24, y - 118, 17, Math.PI * 0.15, Math.PI * 0.85, true); g.stroke();
        }
      } else {
        g.fillStyle = '#4c9a58';
        for (let i = 0; i < 7; i++) {
          g.beginPath(); g.arc(x - 54 + i * 18, y - 128 + Math.abs(i - 3) * 7, 11, 0, Math.PI * 2); g.fill();
        }
      }
      break;
    }
    case 'shrine': case 'chapel': case 'library': case 'inn': {
      const wall = kind === 'chapel' ? '#d9d3e8' : kind === 'library' ? '#c9b8a3' : '#f0e2c8';
      const roofC = kind === 'shrine' ? '#3d5a80' : kind === 'chapel' ? '#5d4a7a' : '#b4552d';
      house(g, x, y, 84, 62, wall, roofC, night);
      towerBody(g, x + 52, y, 26, 96, wall, night);
      roof(g, x + 52, y - 96, 36, 30, roofC);
      if (kind === 'shrine') {
        g.fillStyle = '#eaf6ff'; g.beginPath(); g.arc(x, y - 96, 14, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#3d5a80'; g.beginPath(); g.arc(x + 6, y - 100, 12, 0, Math.PI * 2); g.fill();
      }
      if (kind === 'inn') {
        g.fillStyle = '#5a3d24'; g.fillRect(x - 34, y - 84, 68, 17);
        g.fillStyle = '#ffd94d'; g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center';
        g.fillText('INN', x, y - 71);
      }
      if (kind === 'library') {
        g.fillStyle = '#7a4a2d';
        for (let i = 0; i < 4; i++) g.fillRect(x - 32 + i * 17, y - 58, 11, 26);
        g.fillStyle = '#ffd94d'; g.font = 'bold 15px Georgia, serif'; g.textAlign = 'center';
        g.fillText('§', x, y - 72);
      }
      break;
    }
    case 'ruin': case 'arena': {
      if (kind === 'arena') {
        shadow(g, x, y + 8, 96, 22);
        g.fillStyle = '#cbb59a';
        g.beginPath(); g.ellipse(x, y - 18, 98, 44, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e8d9b8';
        g.beginPath(); g.ellipse(x, y - 22, 76, 32, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#a98f6e';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          g.fillRect(x + Math.cos(a) * 92 - 5, y - 52 + Math.sin(a) * 36, 10, 34);
        }
        g.fillStyle = '#ffd94d';
        g.beginPath(); g.arc(x, y - 30, 7, 0, Math.PI * 2); g.fill();
      } else {
        g.fillStyle = '#b8b2a4';
        for (const [dx, h] of [[-58, 74], [-20, 48], [22, 88], [58, 58]]) {
          g.fillRect(x + dx - 9, y - h, 18, h);
          g.fillRect(x + dx - 13, y - h - 8, 26, 9);
        }
        g.fillRect(x - 72, y - 84, 58, 12);
        g.fillStyle = '#8d887a';
        g.beginPath(); g.moveTo(x + 30, y); g.lineTo(x + 62, y - 22); g.lineTo(x + 84, y); g.closePath(); g.fill();
      }
      break;
    }
    case 'mine': {
      g.fillStyle = '#7d7f92';
      g.beginPath(); g.moveTo(x - 84, y); g.lineTo(x - 30, y - 88); g.lineTo(x + 44, y - 88); g.lineTo(x + 88, y); g.closePath(); g.fill();
      g.fillStyle = '#241d18';
      g.beginPath(); g.roundRect(x - 24, y - 58, 48, 58, 22); g.fill();
      g.strokeStyle = '#8a5a33'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(x - 28, y); g.lineTo(x - 28, y - 60); g.lineTo(x + 28, y - 60); g.lineTo(x + 28, y); g.stroke();
      g.fillStyle = '#ffd94d'; g.beginPath(); g.arc(x, y - 70, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5a3d24'; g.fillRect(x + 40, y - 16, 34, 16);
      g.fillStyle = '#9be7ff'; g.beginPath(); g.arc(x + 57, y - 20, 8, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'oasis': {
      g.fillStyle = '#4a9fd2';
      g.beginPath(); g.ellipse(x, y + 16, 74, 24, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath(); g.ellipse(x - 18, y + 10, 30, 8, 0, 0, Math.PI * 2); g.fill();
      for (const dx of [-52, 48, 6]) {
        g.strokeStyle = '#8a6a42'; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x + dx, y + 8);
        g.quadraticCurveTo(x + dx + 8, y - 40, x + dx + 16, y - 72); g.stroke();
        g.strokeStyle = '#4c9a58'; g.lineWidth = 5;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          g.beginPath(); g.moveTo(x + dx + 16, y - 72);
          g.quadraticCurveTo(x + dx + 16 + Math.cos(a) * 26, y - 88 + Math.sin(a) * 8,
            x + dx + 16 + Math.cos(a) * 42, y - 70 + Math.sin(a) * 16);
          g.stroke();
        }
      }
      break;
    }
    case 'saltflat': {
      g.fillStyle = 'rgba(255,255,255,0.82)';
      g.beginPath(); g.ellipse(x, y + 10, 104, 34, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(160,210,240,0.65)';
      g.beginPath(); g.ellipse(x, y + 8, 82, 25, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        const dx = -70 + i * 28;
        g.beginPath();
        g.moveTo(x + dx, y + 18); g.lineTo(x + dx + 7, y - 16 - (i % 3) * 9); g.lineTo(x + dx + 14, y + 18);
        g.closePath(); g.fill();
      }
      break;
    }
    default:
      house(g, x, y, 60, 46, '#f0e2c8', '#b4552d', night);
  }
}

export function drawLabel(g, x, y, text, opts = {}) {
  const size = opts.size || 21;
  g.font = `bold ${size}px Georgia, serif`;
  const w = g.measureText(text).width + 22;
  const h = size + 13;
  g.fillStyle = opts.gold ? 'rgba(94,58,8,0.92)' : 'rgba(24,32,38,0.86)';
  g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill();
  g.strokeStyle = opts.gold ? '#ffd94d' : 'rgba(255,255,255,0.55)';
  g.lineWidth = 2; g.stroke();
  g.fillStyle = opts.gold ? '#ffe9a3' : '#ffffff';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y + 1);
  g.textBaseline = 'alphabetic';
}

export function drawVehicle(g, v, x, y, dir, time, mounted) {
  const bob = mounted ? Math.sin(time * 7) * 2.4 : 0;
  g.save();
  g.translate(x, y + bob);
  const s = mounted ? 1.5 : 1.18;
  g.scale(dir * s, s);
  shadow(g, 0, 8 - bob, 34, 8);
  const c = v.color;
  if (v.kind === 'horse' || v.kind === 'camel') {
    const legSwing = mounted ? Math.sin(time * 9) * 9 : 0;
    g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round';
    for (const [lx, ph] of [[-22, 0], [-14, 1], [16, 1], [24, 0]]) {
      g.beginPath(); g.moveTo(lx, -16);
      g.lineTo(lx + (ph ? legSwing : -legSwing), 6); g.stroke();
    }
    g.fillStyle = c;
    g.beginPath(); g.ellipse(0, -26, 34, 16, 0, 0, Math.PI * 2); g.fill();
    if (v.kind === 'camel') {
      g.beginPath(); g.arc(-6, -42, 13, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(12, -40, 11, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = c; g.lineWidth = 11;
    g.beginPath(); g.moveTo(26, -32); g.quadraticCurveTo(40, -48, 46, -58); g.stroke();
    g.fillStyle = c;
    g.beginPath(); g.ellipse(52, -58, 13, 8, 0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3d2a18';
    g.beginPath(); g.arc(56, -61, 2.4, 0, Math.PI * 2); g.fill();
    if (v.kind === 'horse') {
      g.strokeStyle = '#5a3220'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(30, -52); g.quadraticCurveTo(24, -34, 28, -18); g.stroke();
      g.beginPath(); g.moveTo(-32, -34); g.quadraticCurveTo(-44, -16, -40, 2); g.stroke();
    }
    g.fillStyle = '#c94f6d'; g.fillRect(-14, -46, 28, 12);
    g.fillStyle = '#ffd94d'; g.fillRect(-14, -36, 28, 4);
  } else if (v.kind === 'cart' || v.kind === 'sled') {
    g.fillStyle = c;
    g.beginPath(); g.roundRect(-34, -34, 68, 24, 6); g.fill();
    g.fillStyle = '#e8d9b8'; g.fillRect(-28, -44, 20, 14); g.fillRect(2, -46, 22, 16);
    g.fillStyle = '#ffd94d'; g.beginPath(); g.arc(38, -40, 6, 0, Math.PI * 2); g.fill();
    if (v.kind === 'cart') {
      for (const wx of [-20, 20]) {
        g.fillStyle = '#5a3d24'; g.beginPath(); g.arc(wx, -4, 13, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#d8bd8a'; g.beginPath(); g.arc(wx, -4, 5, 0, Math.PI * 2); g.fill();
      }
    } else {
      g.strokeStyle = '#5a3d24'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(-40, 2); g.lineTo(34, 2); g.quadraticCurveTo(48, 2, 48, -12); g.stroke();
    }
  } else if (v.kind === 'raft' || v.kind === 'canoe' || v.kind === 'sailboat') {
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath(); g.ellipse(0, 10, 48, 8, 0, 0, Math.PI * 2); g.fill();
    if (v.kind === 'raft') {
      g.fillStyle = c;
      for (let i = 0; i < 5; i++) g.fillRect(-42, -12 + i * 6, 84, 5);
    } else {
      g.fillStyle = v.kind === 'sailboat' ? '#7a4a2d' : c;
      g.beginPath();
      g.moveTo(-46, -14); g.lineTo(46, -14); g.lineTo(32, 4); g.lineTo(-32, 4);
      g.closePath(); g.fill();
    }
    if (v.kind === 'sailboat') {
      g.strokeStyle = '#5a3d24'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, -14); g.lineTo(0, -84); g.stroke();
      g.fillStyle = '#f7f1de';
      g.beginPath(); g.moveTo(2, -82); g.lineTo(38, -18); g.lineTo(2, -18); g.closePath(); g.fill();
      g.fillStyle = '#c94f6d';
      g.beginPath(); g.moveTo(-2, -76); g.lineTo(-28, -18); g.lineTo(-2, -18); g.closePath(); g.fill();
    } else {
      g.strokeStyle = '#8a5a33'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(26, -26); g.lineTo(42, 2); g.stroke();
    }
  } else if (v.kind === 'glider') {
    const flap = Math.sin(time * 4) * 6;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-62, -34 - flap); g.quadraticCurveTo(0, -52, 62, -34 - flap);
    g.quadraticCurveTo(0, -30, -62, -34 - flap); g.fill();
    g.strokeStyle = '#5a3d24'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-30, -38); g.lineTo(0, -12); g.lineTo(30, -38); g.stroke();
  } else if (v.kind === 'balloon') {
    const cols = ['#c94f6d', '#ffd94d', '#4a9fd2', '#8e6cc9'];
    for (let i = 0; i < 4; i++) {
      g.fillStyle = cols[i];
      g.beginPath();
      g.ellipse(0, -74, 40 - Math.abs(i - 1.5) * 9, 44, 0, Math.PI * (0.5 + i * 0.5), Math.PI * (1 + i * 0.5));
      g.fill();
    }
    g.fillStyle = '#8a5a33'; g.fillRect(-15, -22, 30, 20);
    g.strokeStyle = '#5a3d24'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(-15, -22); g.lineTo(-26, -48); g.moveTo(15, -22); g.lineTo(26, -48); g.stroke();
  }
  g.restore();
}

export function drawPerson(g, x, y, opts) {
  const { cloak, skin = '#f2c49b', dir = 1, walk = 0, scale = 1, hood = null, staff = false } = opts;
  g.save();
  g.translate(x, y);
  g.scale(dir * scale, scale);
  shadow(g, 0, 3, 15, 5);
  const bob = Math.abs(Math.sin(walk)) * 3;
  const swing = Math.sin(walk) * 8;
  g.strokeStyle = '#3d4457'; g.lineWidth = 6.4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-4, -16 - bob); g.lineTo(-4 + swing, 0); g.stroke();
  g.beginPath(); g.moveTo(5, -16 - bob); g.lineTo(5 - swing, 0); g.stroke();
  // cloak
  g.fillStyle = cloak;
  g.beginPath();
  g.moveTo(-13, -14 - bob);
  g.quadraticCurveTo(-16, -42 - bob, -6, -52 - bob);
  g.lineTo(9, -52 - bob);
  g.quadraticCurveTo(16, -40 - bob, 13, -14 - bob);
  g.quadraticCurveTo(0, -8 - bob, -13, -14 - bob);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.moveTo(-6, -52 - bob); g.lineTo(1, -52 - bob); g.lineTo(-2, -14 - bob); g.lineTo(-9, -14 - bob); g.closePath(); g.fill();
  // belt + satchel
  g.fillStyle = '#5a3d24'; g.fillRect(-11, -30 - bob, 22, 5);
  g.fillStyle = '#a9743f'; g.fillRect(6, -28 - bob, 10, 11);
  // head + hood / hair
  g.fillStyle = skin;
  g.beginPath(); g.arc(1, -60 - bob, 10.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = hood || '#4a3220';
  g.beginPath(); g.arc(-1, -63 - bob, 11.5, Math.PI * 0.85, Math.PI * 2.05); g.fill();
  g.beginPath();
  g.moveTo(-12, -62 - bob); g.quadraticCurveTo(-15, -44 - bob, -10, -40 - bob);
  g.lineTo(-5, -52 - bob); g.closePath(); g.fill();
  g.fillStyle = '#2b2118';
  g.beginPath(); g.arc(6.5, -60 - bob, 1.7, 0, Math.PI * 2); g.fill();
  // scarf
  g.fillStyle = '#ffd94d';
  g.beginPath(); g.roundRect(-8, -52 - bob, 19, 7, 3); g.fill();
  g.beginPath();
  g.moveTo(-8, -48 - bob);
  g.quadraticCurveTo(-20 - Math.sin(walk * 0.7) * 3, -40 - bob, -17, -30 - bob);
  g.lineTo(-9, -38 - bob); g.closePath(); g.fill();
  // arm + staff
  g.strokeStyle = cloak; g.lineWidth = 6;
  g.beginPath(); g.moveTo(8, -44 - bob); g.lineTo(16, -30 - bob + swing * 0.3); g.stroke();
  if (staff) {
    g.strokeStyle = '#7a5230'; g.lineWidth = 3.6;
    g.beginPath(); g.moveTo(17, -66 - bob); g.lineTo(19, 0); g.stroke();
    const grad = g.createRadialGradient(17, -70 - bob, 1, 17, -70 - bob, 20);
    grad.addColorStop(0, 'rgba(255,233,163,0.95)'); grad.addColorStop(1, 'rgba(255,233,163,0)');
    g.fillStyle = grad; g.beginPath(); g.arc(17, -70 - bob, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe9a3'; g.beginPath(); g.arc(17, -70 - bob, 4.6, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

export function drawSpeechBubble(g, x, y, name, text) {
  g.font = 'bold 19px Georgia, serif';
  const nameW = g.measureText(name).width;
  g.font = '17px Georgia, serif';
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (g.measureText(line + ' ' + w).width > 252 && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  const w = Math.max(nameW, ...lines.map((l) => g.measureText(l).width)) + 30;
  const h = 34 + lines.length * 22;
  const bx = Math.max(8, Math.min(VIEW.w - w - 8, x - w / 2));
  const by = Math.max(64, y - h - 86);
  g.fillStyle = 'rgba(255,251,240,0.97)';
  g.beginPath(); g.roundRect(bx, by, w, h, 14); g.fill();
  g.strokeStyle = '#8a5a33'; g.lineWidth = 2.4; g.stroke();
  g.beginPath();
  g.moveTo(x - 9, by + h - 2); g.lineTo(x + 9, by + h - 2); g.lineTo(x, by + h + 14);
  g.closePath(); g.fillStyle = 'rgba(255,251,240,0.97)'; g.fill();
  g.textAlign = 'left';
  g.fillStyle = '#8a4a1d'; g.font = 'bold 19px Georgia, serif';
  g.fillText(name, bx + 15, by + 25);
  g.fillStyle = '#2b2118'; g.font = '17px Georgia, serif';
  lines.forEach((l, i) => g.fillText(l, bx + 15, by + 50 + i * 22));
}

const TYPE_COLOR = Object.fromEntries(COLLECTIBLE_TYPES.map((t) => [t.id, t.color]));
export function drawCollectible(g, item, time) {
  const bobY = Math.sin(time * 2.6 + item.x * 0.05) * 4;
  const col = TYPE_COLOR[item.type];
  const grad = g.createRadialGradient(item.x, item.y + bobY, 1, item.x, item.y + bobY, 24);
  grad.addColorStop(0, col); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.globalAlpha = 0.55; g.fillStyle = grad;
  g.beginPath(); g.arc(item.x, item.y + bobY, 24, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
  g.save();
  g.translate(item.x, item.y + bobY);
  g.rotate(Math.sin(time * 1.8 + item.y) * 0.35);
  g.fillStyle = col;
  g.strokeStyle = 'rgba(90,58,8,0.8)'; g.lineWidth = 1.6;
  if (item.type === 'sunShard') {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, r = i % 2 ? 6 : 13;
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill(); g.stroke();
  } else if (item.type === 'moonPearl') {
    g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.arc(-3, -3, 3.2, 0, Math.PI * 2); g.fill();
  } else {
    g.beginPath();
    g.moveTo(0, -13); g.quadraticCurveTo(9, -2, 6, 6);
    g.quadraticCurveTo(3, 12, 0, 12); g.quadraticCurveTo(-7, 8, -6, 0);
    g.quadraticCurveTo(-5, -7, 0, -13); g.fill(); g.stroke();
  }
  g.restore();
}

export { NPCS, VEHICLES, LANDMARKS };
