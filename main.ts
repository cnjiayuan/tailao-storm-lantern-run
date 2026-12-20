// Tailao Storm Lantern Run — entry program for the make.fun
// flight-game bounty, round of 2026-12-20. Node 22, standard library
// only, no build step and no network.
//
// The game itself lives in game/ as plain static files. This program
// hands it in: it copies game/ and screenshots/ to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes the
// dossier.json the judge reads, built by the kit's vendored library.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally:
//   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the scorer applies. Only the text cap shapes the dossier bytes;
// the rest refuse an entry the scorer would refuse anyway, early and
// with a readable message instead of a silent zero.
const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryFiles(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): void {
  const dossier = buildDossier(outputDir, SCORER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

try {
  copyEntryFiles();
  writeDossier();
  console.log(`Tailao Storm Lantern Run handed in: game/, screenshots/ and dossier.json in ${outputDir}`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`main.ts: dossier refused (${error.limit ?? 'rule'}): ${error.message}`);
    console.error('Fix the entry files and run again locally before submitting.');
    process.exitCode = 1;
  } else {
    throw error;
  }
}
