// The grader runs this as an unprivileged user with the output directory
// mounted root-owned (mode 0777): files may be written inside it, but the
// directory itself may not be removed, renamed or chmodded. So we only ever
// clear the entries INSIDE the output directory, never the directory itself.
import { chmodSync, cpSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The grader copies the repo read-only, so cpSync preserves read-only
// modes (555 dirs, 444 files) into the output dir. A later run must still
// be able to clear those entries, so make each entry writable first.
function makeWritable(entry: string) {
  const info = lstatSync(entry);
  if (info.isSymbolicLink()) return;
  if (info.isDirectory()) {
    for (const child of readdirSync(entry)) {
      makeWritable(join(entry, child));
    }
    chmodSync(entry, 0o755);
  } else {
    chmodSync(entry, 0o644);
  }
}

function copyEntry() {
  mkdirSync(outputDir, { recursive: true });
  for (const entry of readdirSync(outputDir)) {
    const target = join(outputDir, entry);
    makeWritable(target);
    rmSync(target, { recursive: true, force: true });
  }
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

function writeDossier() {
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

try {
  copyEntry();
  writeDossier();
} catch (error) {
  if (error instanceof DossierError) {
    console.error('dossier refused: ' + error.message + (error.limit ? ' (limit: ' + error.limit + ')' : ''));
    process.exit(1);
  }
  throw error;
}
