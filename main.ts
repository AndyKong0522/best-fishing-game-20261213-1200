import { cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, closeSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const submissionCaps = {
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
} satisfies DossierCaps;

function exportEntry(destination: string) {
  mkdirSync(destination, { recursive: true });
  const source = fileURLToPath(new URL('.', import.meta.url));
  const screenshots = join(destination, 'screenshots');
  cpSync(join(source, 'game'), join(destination, 'game'), { recursive: true, verbatimSymlinks: true });
  mkdirSync(screenshots, { recursive: true });
  if (existsSync(join(source, 'screenshots'))) {
    cpSync(join(source, 'screenshots'), screenshots, { recursive: true, verbatimSymlinks: true });
  }
  const dossier = buildDossier(destination, submissionCaps);
  writeFileSync(join(destination, 'dossier.json'), dossier);
}

function listRefusals(destination: string) {
  const issues: string[] = [];
  const game = join(destination, 'game');
  const index = join(game, 'index.html');
  const pending = [''];
  let entries = 0;
  let bytes = 0;
  while (pending.length) {
    const parent = pending.pop()!;
    for (const name of readdirSync(join(game, parent))) {
      const relative = parent ? parent + '/' + name : name;
      const item = lstatSync(join(game, relative));
      entries++;
      if (Buffer.byteLength(relative) > submissionCaps.game_path_max_bytes) {
        issues.push(`game/${relative} exceeds the 1,000-byte path limit.`);
      }
      if (item.isDirectory()) pending.push(relative);
      else if (item.isFile()) bytes += item.size;
      else issues.push(`game/${relative} must be a plain file or directory.`);
    }
  }
  if (entries > submissionCaps.game_max_files) issues.push(`game/ has ${entries} entries (limit 993).`);
  if (bytes > submissionCaps.game_max_bytes) issues.push(`game/ uses ${bytes} bytes (limit 48 MiB).`);
  if (!existsSync(index) || !lstatSync(index).isFile()) issues.push('game/index.html must be a regular file.');
  else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) issues.push('game/index.html exceeds 1 MiB.');

  const folder = join(destination, 'screenshots');
  const images = readdirSync(folder, { withFileTypes: true }).filter(item => item.isFile() && !item.name.startsWith('.'));
  if (images.length === 0 || images.length > submissionCaps.screenshots.max) {
    issues.push(`screenshots/ contains ${images.length} images. Supply 3 or 4 renders.`);
  }
  for (const { name } of images) {
    const path = join(folder, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) issues.push(`Invalid image name in screenshots/: ${name}.`);
    const size = lstatSync(path).size;
    if (size > submissionCaps.screenshots.max_bytes) issues.push(`screenshots/${name} uses ${size} bytes (limit 256 KiB).`);
    const signature = Buffer.alloc(8);
    const file = openSync(path, 'r');
    try { readSync(file, signature); }
    finally { closeSync(file); }
    if (signature.toString('hex') !== '89504e470d0a1a0a' && signature.subarray(0, 3).toString('hex') !== 'ffd8ff') {
      issues.push(`screenshots/${name} lacks a PNG or JPEG signature.`);
    }
  }
  return issues;
}

const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
try {
  exportEntry(destination);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error('Glasswater Ledger dossier refused:', error.message);
  try {
    for (const issue of listRefusals(destination)) console.error(issue);
  } catch (inspectionError) {
    console.error('Could not inspect every output:', (inspectionError as Error).message);
  }
  process.exitCode = 1;
}
