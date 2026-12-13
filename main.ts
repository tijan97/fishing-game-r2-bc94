// main.ts — hands the game in: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's buildDossier, byte for
// byte the way the gate rebuilds it. Node 22 stdlib only.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The gate's caps, from the competition rules.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  cpSync(join(repoDir, name), join(outDir, name), { recursive: true });
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(repoDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('dossier.json: ' + dossier.length + ' bytes');
}

main();
