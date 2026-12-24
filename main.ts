// Embervale Atlas hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR locally, /output in the grader) and writes dossier.json
// with the kit's vendored buildDossier, byte for byte as the gate rebuilds it.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// The 18-task atlas chain, printed as this entry's authored ladder so a human
// running the hand-in sees exactly what the game asks of its traveler.
const QUEST_LADDER: string[] = [
  '01. Soup and Rumors — talk @ Mira the Innkeep (+10 coins)',
  '02. The Court Summons — talk @ Captain Bram (+15 coins)',
  '03. Bread for the Court — reach @ Golden Wheat Farm (+15 coins)',
  '04. Millers and Weather — talk @ Old Fenwick (+20 coins)',
  '05. Through Thornwood Gate — reach @ Thornwood Gate (+20 coins)',
  '06. The Eldertree Remembers — talk @ Granny Moss (+25 coins)',
  '07. Ore for the Forge — collect @ Deepmine Entrance (+30 coins)',
  '08. Frostwatch Warning — talk @ Warden Ivo (+30 coins)',
  '09. Falls of Aurora — reach @ Aurorafall (+35 coins)',
  '10. Stars Over the Forge — talk @ Astronomer Vey (+35 coins)',
  '11. Volcano Steel — talk @ Forge-Mother Runa (+40 coins)',
  '12. The Humming Spire — collect @ Crystal Spire (+40 coins)',
  '13. Bones of the Wyrm — reach @ Dragonbone Arch (+45 coins)',
  '14. Spice Road — talk @ Zafira of the Dunes (+45 coins)',
  '15. Two Skies — reach @ Saltflat Mirror (+50 coins)',
  '16. The Turning Beam — talk @ Lighthouse Keeper Odal (+50 coins)',
  '17. Pearls for the Moon — collect @ Moonshrine (+55 coins)',
  '18. Home by Lantern Light — talk @ Mira the Innkeep (+80 coins)',
];
const WORLD_COUNTS = '28 landmarks · 18 tasks · 9 rides · 120 collectibles · 30 named folk';

function printQuestLadder(): void {
  console.log(`Embervale Atlas — ${WORLD_COUNTS}`);
  for (const rung of QUEST_LADDER) console.log(`  ${rung}`);
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

printQuestLadder();
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`dossier.json written to ${join(out, 'dossier.json')}`);
