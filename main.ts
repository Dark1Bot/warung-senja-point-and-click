// Warung Senja — hand-in program for the make.fun best point-and-click game bounty.
// Written fresh for this entry (Node 22, standard library only). It takes the static
// game in ./game and the renders in ./screenshots, checks them against the scorer's
// own limits first, then copies both into the output directory and writes
// ./dossier.json with the vendored make.fun library, so the judge can read it.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's limits for a game entry, in plain numbers.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG_MAGIC = [0xff, 0xd8, 0xff];

function looksLikeImage(bytes: Buffer): boolean {
  const isPng = PNG_MAGIC.every((b, i) => bytes[i] === b);
  const isJpg = JPG_MAGIC.every((b, i) => bytes[i] === b);
  return isPng || isJpg;
}

// My own preflight: refuse early, with my own words, before anything is copied.
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing — the game has no entry point');
  }
  if (!existsSync(gameDir)) {
    problems.push('game/ folder is missing entirely');
    return problems;
  }
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ folder is missing — the judge needs renders of the game');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((f) => !f.startsWith('.'));
  if (shots.length < 3) problems.push(`only ${shots.length} screenshot(s) — at least 3 are required`);
  if (shots.length > limits.screenshots.max) problems.push(`${shots.length} screenshots — at most ${limits.screenshots.max} are allowed`);
  for (const name of shots) {
    const path = join(shotsDir, name);
    const bytes = readFileSync(path);
    if (!looksLikeImage(bytes)) problems.push(`${name} is not a PNG or JPEG`);
    if (bytes.length > limits.screenshots.max_bytes) {
      problems.push(`${name} is ${bytes.length} bytes — over the ${limits.screenshots.max_bytes} byte cap`);
    }
  }
  // Walk game/ once: count files, add up bytes, watch path lengths.
  let files = 0;
  let total = 0;
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else {
        files++;
        total += statSync(p).size;
        if (Buffer.byteLength(p) > limits.game_path_max_bytes) {
          problems.push(`path too long under game/: ${p}`);
        }
      }
    }
  };
  walk(gameDir);
  if (files > limits.game_max_files) problems.push(`game/ holds ${files} files — over the ${limits.game_max_files} cap`);
  if (total > limits.game_max_bytes) problems.push(`game/ is ${total} bytes — over the ${limits.game_max_bytes} cap`);
  return problems;
}

const found = preflight();
if (found.length > 0) {
  for (const p of found) console.error(`warung-senja hand-in refused: ${p}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, limits));
  console.log(`Warung Senja handed in: dossier written to ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`warung-senja hand-in refused by the dossier builder: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
