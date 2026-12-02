// main.ts — hands the Sunset Ridge GP entry in: copies game/ and screenshots/
// from beside this file into the output directory and writes dossier.json
// with buildDossier from vendor/makefun-game.ts. Deterministic: both grader
// runs write identical bytes (no timestamps, no randomness in the output).
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyEntry() {
  rmSync(outputDir, { recursive: true, force: true });
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

function writeDossier() {
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

try {
  copyEntry();
  writeDossier();
} catch (error) {
  if (error instanceof DossierError) {
    const limit = error.limit;
    console.error('dossier refused: ' + error.message + (limit ? ' (limit: ' + limit + ')' : ''));
    process.exit(1);
  }
  throw error;
}
