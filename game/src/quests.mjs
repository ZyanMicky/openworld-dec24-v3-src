// The 18-task atlas chain as a pure engine: progress, completion and rewards, no DOM.
import { QUESTS, LANDMARKS, NPCS } from './world-data.mjs';

export function newQuestState() {
  return { index: 0, collected: 0, done: [], coinsEarned: 0, finished: false };
}

export function currentQuest(state) {
  return state.finished ? null : QUESTS[state.index];
}

export function questTarget(state) {
  const q = currentQuest(state);
  if (!q) return null;
  const lm = LANDMARKS[q.target];
  return { x: lm.x, y: lm.y, name: lm.name, quest: q };
}

// Events: {type:'talk', npc} {type:'reach', landmark} {type:'collect', item}
// Returns {advanced, reward, finished} so the shell can toast and pay out.
export function questEvent(state, ev) {
  const q = currentQuest(state);
  if (!q) return { advanced: false, reward: 0, finished: true };
  let hit = false;
  if (q.kind === 'talk' && ev.type === 'talk' && ev.npc === q.npc) hit = true;
  if (q.kind === 'reach' && ev.type === 'reach' && ev.landmark === q.target) hit = true;
  if (q.kind === 'collect' && ev.type === 'collect' && ev.item === q.item) {
    state.collected++;
    if (state.collected >= q.need) hit = true;
  }
  if (!hit) return { advanced: false, reward: 0, finished: false, progress: state.collected };
  state.done.push(q.title);
  state.coinsEarned += q.reward;
  state.index++;
  state.collected = 0;
  if (state.index >= QUESTS.length) state.finished = true;
  return { advanced: true, reward: q.reward, finished: state.finished, title: q.title };
}

export function questLadderLines() {
  return QUESTS.map((q, i) => {
    const who = q.kind === 'talk' ? NPCS[q.npc].name : LANDMARKS[q.target].name;
    return `${String(i + 1).padStart(2, '0')}. ${q.title} — ${q.kind} @ ${who} (+${q.reward} coins)`;
  });
}
