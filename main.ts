// Aurelia Survey — entrypoint.
//
// Aurelia Survey is a rover surface-exploration game. The player drives a
// rover across the surface of the alien planet Aurelia, visiting six named
// survey sites. At each site the rover drills and collects a sample, then
// carries it back to the lander to bank it. Battery, daylight and hull
// integrity are all limited, so every trip out is a trade-off: push on to
// another site, or head home while there is still charge and light to make
// it. Banking all six samples completes the survey and wins the game.
//
// This file only packages the finished game for the platform. It copies the
// game folder and the screenshots folder into the output directory the
// platform provides, then asks the platform's dossier helper to describe
// everything in that directory as a dossier.json the scorer can read. It
// makes no network requests and uses no randomness, so running it twice
// over the same inputs writes the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The folder this file lives in: the repository root, holding game/ and
// screenshots/.
const sourceDir = dirname(fileURLToPath(import.meta.url));

// The platform hands the output directory over in MAKEFUN_OUTPUT_DIR and
// falls back to /output when it is not set.
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function fail(message: string): never {
  throw new Error(`Aurelia Survey entrypoint: ${message}`);
}

function main(): void {
  const gameDir = join(sourceDir, 'game');
  const shotsDir = join(sourceDir, 'screenshots');
  const indexPage = join(gameDir, 'index.html');

  if (!existsSync(indexPage)) {
    fail('game/index.html is missing: the game page must sit at game/index.html');
  }
  if (!existsSync(shotsDir)) {
    fail('screenshots/ is missing: the entry needs its screenshot renders');
  }
  if (outputDir === sourceDir) {
    fail('the output directory is the repository itself: copying game/ into itself would corrupt the entry');
  }

  mkdirSync(outputDir, { recursive: true });
  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

  // The copy must have landed before the dossier is built: a failed copy
  // should stop here with a plain error, not surface later as a dossier
  // complaint about a missing page.
  if (!existsSync(join(outputDir, 'game', 'index.html'))) {
    fail('game/index.html did not reach the output directory: the copy failed');
  }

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
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
