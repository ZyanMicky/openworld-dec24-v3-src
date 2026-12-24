// Heads-up display: compass, minimap, task card, vitals, big map and menu overlays.
import { WORLD, LANDMARKS, QUESTS } from './world-data.mjs';
import { VIEW, prerenderTerrain, drawLabel } from './render.mjs';

function panel(g, x, y, w, h, alpha = 0.82) {
  g.fillStyle = `rgba(22,30,38,${alpha})`;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,217,77,0.65)'; g.lineWidth = 2; g.stroke();
}

export function drawCompass(g, heading, targetAngle) {
  const cx = VIEW.w / 2, w = 430, h = 40;
  panel(g, cx - w / 2, 12, w, h, 0.72);
  const dirs = [['N', -Math.PI / 2], ['NE', -Math.PI / 4], ['E', 0], ['SE', Math.PI / 4],
    ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4]];
  g.textAlign = 'center';
  for (const [label, ang] of dirs) {
    let d = ang - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > 1.15) continue;
    const x = cx + d * (w / 2.3);
    g.fillStyle = label === 'N' ? '#ff8c42' : '#ffffff';
    g.font = `bold ${label.length === 1 ? 21 : 16}px Georgia, serif`;
    g.fillText(label, x, 39);
  }
  if (targetAngle !== null) {
    let d = targetAngle - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const x = cx + Math.max(-1.1, Math.min(1.1, d)) * (w / 2.3);
    g.fillStyle = '#ffd94d';
    g.beginPath();
    g.moveTo(x, 46); g.lineTo(x - 7, 34); g.lineTo(x + 7, 34);
    g.closePath(); g.fill();
  }
}

export function drawMinimap(g, state) {
  const w = 252, h = 184, x = VIEW.w - w - 16, y = 16;
  panel(g, x - 6, y - 6, w + 12, h + 34, 0.85);
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 9); g.clip();
  g.drawImage(prerenderTerrain(), x, y, w, h);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  if (state.route && state.route.length > 1) {
    g.strokeStyle = '#ffd94d'; g.lineWidth = 2.6; g.setLineDash([5, 4]);
    g.beginPath();
    state.route.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](x + p.x * sx, y + p.y * sy));
    g.stroke(); g.setLineDash([]);
  }
  LANDMARKS.forEach((lm, i) => {
    g.fillStyle = i === state.targetLandmark ? '#ffd94d' : state.discovered.has(i) ? '#ffffff' : 'rgba(255,255,255,0.45)';
    g.beginPath(); g.arc(x + lm.x * sx, y + lm.y * sy, i === state.targetLandmark ? 5 : 3, 0, Math.PI * 2); g.fill();
  });
  for (const v of state.vehicles) {
    g.fillStyle = '#7fe0d4';
    g.fillRect(x + v.x * sx - 2.5, y + v.y * sy - 2.5, 5, 5);
  }
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  g.save(); g.translate(px, py); g.rotate(state.player.heading);
  g.fillStyle = '#ff5a3c';
  g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -5.5); g.lineTo(-6, 5.5); g.closePath(); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.stroke();
  g.restore();
  g.restore();
  g.fillStyle = '#ffe9a3'; g.font = 'bold 15px Georgia, serif'; g.textAlign = 'left';
  const place = state.nearestLandmark ? state.nearestLandmark.name : 'Embervale';
  g.fillText(`🗺 ${place}`, x + 2, y + h + 22);
}

export function drawTaskCard(g, state) {
  const q = state.quest;
  const x = 16, y = 16, w = 392;
  const h = q ? 142 : 92;
  panel(g, x, y, w, h, 0.86);
  g.textAlign = 'left';
  g.fillStyle = '#ffd94d'; g.font = 'bold 17px Georgia, serif';
  g.fillText(q ? `TASK ${state.questState.index + 1} / ${QUESTS.length}` : 'ATLAS COMPLETE', x + 16, y + 28);
  g.fillStyle = '#ffffff'; g.font = 'bold 23px Georgia, serif';
  g.fillText(q ? q.title : 'Free roam of Embervale', x + 16, y + 58);
  g.font = '16px Georgia, serif'; g.fillStyle = '#dfe9f2';
  const text = q ? q.text : 'Every road is open. Collect, ride, explore.';
  wrapText(g, text, x + 16, y + 82, w - 32, 20, 2);
  if (q) {
    const bits = [];
    if (state.targetName) bits.push(`➤ ${state.targetName} · ${Math.round(state.targetDist)}m`);
    if (q.kind === 'collect') bits.push(`got ${state.questState.collected}/${q.need}`);
    bits.push(`reward ${q.reward} coins`);
    g.fillStyle = '#ffe9a3'; g.font = 'bold 16px Georgia, serif';
    g.fillText(bits.join('   '), x + 16, y + h - 12);
  }
}

function wrapText(g, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (g.measureText(line + ' ' + word).width > maxW && line) {
      g.fillText(line, x, y + lines * lh);
      lines++; line = word;
      if (lines >= maxLines) return;
    } else line = line ? line + ' ' + word : word;
  }
  if (line && lines < maxLines) g.fillText(line, x, y + lines * lh);
}

export function drawVitals(g, state) {
  const x = 16, y = VIEW.h - 118, w = 392, h = 102;
  panel(g, x, y, w, h, 0.86);
  g.textAlign = 'left';
  // hearts
  for (let i = 0; i < 5; i++) {
    const hx = x + 24 + i * 30, hy = y + 28;
    g.fillStyle = state.player.hp > i * 20 ? '#ff5a6e' : 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.moveTo(hx, hy + 9);
    g.bezierCurveTo(hx - 13, hy - 4, hx - 6, hy - 14, hx, hy - 5);
    g.bezierCurveTo(hx + 6, hy - 14, hx + 13, hy - 4, hx, hy + 9);
    g.fill();
  }
  g.fillStyle = '#ffffff'; g.font = 'bold 17px Georgia, serif';
  g.fillText(`🪙 ${state.coins}`, x + 190, y + 34);
  const clock = state.clockLabel;
  g.fillText(clock, x + 282, y + 34);
  // stamina bar
  g.fillStyle = 'rgba(255,255,255,0.2)';
  g.beginPath(); g.roundRect(x + 16, y + 48, w - 32, 13, 6); g.fill();
  g.fillStyle = state.player.stamina > 25 ? '#7fe08a' : '#ffb84d';
  g.beginPath(); g.roundRect(x + 16, y + 48, (w - 32) * Math.max(0, state.player.stamina) / 100, 13, 6); g.fill();
  g.fillStyle = '#dfe9f2'; g.font = '15px Georgia, serif';
  const inv = state.inventory;
  g.fillText(`☀ ${inv.sunShard}   🌙 ${inv.moonPearl}   🔥 ${inv.emberSeed}   🍞 ${inv.bread}   🗝 ${inv.keys}`, x + 16, y + 86);
  g.fillStyle = '#ffe9a3'; g.font = 'bold 15px Georgia, serif';
  const ride = state.mounted ? state.mounted.def.name : 'on foot';
  g.fillText(ride, x + w - 16 - g.measureText(ride).width, y + 86);
}

export function drawHintBar(g, state) {
  const text = state.hint || 'WASD move · Shift sprint · E talk · F mount · Tab map · Click route · M mute';
  g.font = 'bold 16px Georgia, serif';
  const w = g.measureText(text).width + 36;
  const cx = VIEW.w / 2 + 118;
  panel(g, cx - w / 2, VIEW.h - 46, w, 34, 0.72);
  g.fillStyle = '#ffffff'; g.textAlign = 'center';
  g.fillText(text, cx, VIEW.h - 24);
}

export function drawToast(g, toast) {
  if (!toast) return;
  g.font = 'bold 24px Georgia, serif';
  const w = g.measureText(toast).width + 48;
  panel(g, (VIEW.w - w) / 2, 118, w, 48, 0.9);
  g.fillStyle = '#ffe9a3'; g.textAlign = 'center';
  g.fillText(toast, VIEW.w / 2, 150);
}

export function drawBigMap(g, state) {
  g.fillStyle = 'rgba(10,16,24,0.88)';
  g.fillRect(0, 0, VIEW.w, VIEW.h);
  const mx = 56, my = 44, mw = 880, mh = 632;
  panel(g, mx - 10, my - 10, mw + 20, mh + 20, 0.95);
  g.save();
  g.beginPath(); g.roundRect(mx, my, mw, mh, 10); g.clip();
  g.drawImage(prerenderTerrain(), mx, my, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  if (state.route && state.route.length > 1) {
    g.strokeStyle = '#ffd94d'; g.lineWidth = 3.4; g.setLineDash([8, 6]);
    g.beginPath();
    state.route.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](mx + p.x * sx, my + p.y * sy));
    g.stroke(); g.setLineDash([]);
  }
  g.restore();
  LANDMARKS.forEach((lm, i) => {
    const px = mx + lm.x * sx, py = my + lm.y * sy;
    g.fillStyle = i === state.targetLandmark ? '#ffd94d' : '#ffffff';
    g.beginPath(); g.arc(px, py, i === state.targetLandmark ? 7 : 4.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(20,30,38,0.9)'; g.lineWidth = 1.6; g.stroke();
    drawLabel(g, px, py - 17, lm.name, { size: 14.5, gold: i === state.targetLandmark });
  });
  const px = mx + state.player.x * sx, py = my + state.player.y * sy;
  g.save(); g.translate(px, py); g.rotate(state.player.heading);
  g.fillStyle = '#ff5a3c';
  g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, -8); g.lineTo(-8, 8); g.closePath(); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke();
  g.restore();
  // side ledger
  const lx = 968, lw = 282;
  panel(g, lx, 34, lw, 652, 0.92);
  g.textAlign = 'left';
  g.fillStyle = '#ffd94d'; g.font = 'bold 24px Georgia, serif';
  g.fillText('EMBERVALE ATLAS', lx + 18, 72);
  g.fillStyle = '#ffffff'; g.font = '16px Georgia, serif';
  const lines = [
    `Landmarks found  ${state.discovered.size} / ${LANDMARKS.length}`,
    `Tasks done       ${state.questState.done.length} / ${QUESTS.length}`,
    `Collectibles     ${state.collectedCount} / 120`,
    `Coins            ${state.coins}`,
    '',
    'THE 18-TASK CHAIN',
  ];
  lines.forEach((l, i) => g.fillText(l, lx + 18, 104 + i * 24));
  g.font = '14.5px Georgia, serif';
  QUESTS.forEach((q, i) => {
    const done = i < state.questState.index;
    const now = i === state.questState.index && !state.questState.finished;
    g.fillStyle = done ? '#7fe08a' : now ? '#ffd94d' : 'rgba(255,255,255,0.62)';
    g.fillText(`${done ? '✓' : now ? '➤' : '·'} ${i + 1}. ${q.title}`, lx + 18, 262 + i * 21);
  });
  g.fillStyle = '#dfe9f2'; g.font = '15px Georgia, serif';
  g.fillText('Tab / Esc closes the atlas', lx + 18, 660);
}

export function drawMenu(g, state) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(16,26,44,0.55)');
  grad.addColorStop(1, 'rgba(16,26,44,0.82)');
  g.fillStyle = grad; g.fillRect(0, 0, VIEW.w, VIEW.h);
  g.textAlign = 'center';
  g.fillStyle = '#ffd94d'; g.font = 'bold 76px Georgia, serif';
  g.fillText('EMBERVALE ATLAS', VIEW.w / 2, 168);
  g.fillStyle = '#ffffff'; g.font = 'italic 25px Georgia, serif';
  g.fillText('An open world of 28 landmarks, 18 tasks, 9 rides and 120 lost treasures', VIEW.w / 2, 212);
  panel(g, VIEW.w / 2 - 330, 248, 660, 252, 0.88);
  g.font = '20px Georgia, serif'; g.fillStyle = '#dfe9f2';
  const rows = [
    'WASD / Arrows — walk the vale        Shift — sprint',
    'E — talk & collect        F — mount / dismount a ride',
    'Tab — atlas map        Click — plot a gold route',
    'Wheel — zoom        M — mute        H — help',
    '',
    'Follow the gold route through all 18 tasks,',
    'from Pilgrim\'s Rest to the Dragonbone Arch and home.',
  ];
  rows.forEach((r, i) => g.fillText(r, VIEW.w / 2, 292 + i * 30));
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  g.fillStyle = `rgba(255,217,77,${pulse})`;
  g.font = 'bold 30px Georgia, serif';
  g.fillText('▶  Press ENTER or click to begin', VIEW.w / 2, 578);
}
