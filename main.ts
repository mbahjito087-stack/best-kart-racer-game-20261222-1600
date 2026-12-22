// Senja Sprint GP — entrypoint (Node 22, standard library only).
//
// The game itself is the static site under game/ (canvas, no build step, no
// network). This program hands it in: it copies game/ and screenshots/ from
// beside this file into the output directory (/output in the grader, or
// MAKEFUN_OUTPUT_DIR when run locally) and writes dossier.json there with the
// vendored make.fun library, exactly the shape the judge reads.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_SHOT_BYTES = 262144; // 256 KiB per screenshot

// Check the screenshots before copying anything: the dossier wants 3–4 PNG or
// JPEG renders, each within the size cap, first by name as the cover.
function checkScreenshots(dir: string): string[] {
  const names = readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  const problems: string[] = [];
  if (names.length < 3 || names.length > 4) {
    problems.push(`screenshots/ holds ${names.length} files, want 3 or 4`);
  }
  for (const name of names) {
    if (!/\.(png|jpe?g)$/i.test(name)) problems.push(`screenshots/${name} is not a PNG or JPEG`);
    const bytes = statSync(join(dir, name)).size;
    if (bytes > MAX_SHOT_BYTES) problems.push(`screenshots/${name} is ${bytes} bytes, over ${MAX_SHOT_BYTES}`);
    if (bytes === 0) problems.push(`screenshots/${name} is empty`);
  }
  return problems;
}

const problems = checkScreenshots(join(here, 'screenshots'));
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: MAX_SHOT_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = readdirSync(join(out, 'screenshots')).sort();
  console.log(`main.ts: game/, screenshots/ (${shots.join(', ')}) and dossier.json written to`, out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
