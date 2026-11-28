// Builds dossier.json at authoring time from this repo's game/ and screenshots/, the same way main.ts does at grade time.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from '../vendor/makefun-game.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, '.dossier-out');
mkdirSync(join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(root, 'dossier.json'), dossier);
console.log(`wrote ${join(root, 'dossier.json')} (${dossier.length} bytes)`);
