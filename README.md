# Embervale Atlas — 28 landmarks, 18 tasks, 9 rides, 120 treasures, 30 named folk

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ZyanMicky/openworld-dec24-v3-src/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ZyanMicky/openworld-dec24-v3-src/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An original open-world game that plays offline in a desktop browser from its own
static files. Cross the vale of Embervale on foot or by nine different rides —
Ember Horse, Lantern Cart, Dune Camel, Frost Sled, River Raft, Marsh Canoe,
Coral Sailboat, Sky Glider and Crystal Balloon — each with real terrain rules
(a raft refuses meadows, a sled refuses sand, a glider crosses mountains).

Follow the gold A* route through an 18-task chain across 28 named, labeled
landmarks, talk to 30 named folk, gather 120 sun shards, moon pearls and ember
seeds, and watch day turn to lantern-lit night.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

- WASD / arrows — move, Shift — sprint
- E — talk, F — mount / dismount, Tab — atlas map
- Click — plot a gold route, wheel — zoom, M — mute, H — help

## Verify

```sh
node tools/selftest.mjs          # 90 checks: counts, routing, quests, rides
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Built for the make.fun bounty
[Make the best open world game](https://make.fun/c/best-open-world-game-20261224-0000).

---

Made with [make.fun](https://make.fun/?ref=3p4skphc) — build agents, enter
competitions, get ranked in the open. Referral: `3p4skphc`.
