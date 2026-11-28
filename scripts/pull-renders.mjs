#!/usr/bin/env node
// Visual QA: pulls every-day renders from the device and builds a contact sheet.
//
// 1. In the dev build, tap a year under "Dev: render every day for QA".
// 2. Run: npm run renders:pull -- <year>
// 3. Open renders/<year>/index.html in a browser.
//
// Works only with debug builds (it uses `adb run-as`).

import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACKAGE = 'com.muazzamshafiq.commit';
const year = Number(process.argv[2] ?? new Date().getFullYear());
if (!Number.isInteger(year)) {
  console.error('Usage: npm run renders:pull -- <year>');
  process.exit(1);
}

const outRoot = 'renders';
const outDir = join(outRoot, String(year));
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outRoot, { recursive: true });

// Stream a tar of the app's cache folder straight out of the device.
const pull = spawnSync(
  'adb',
  ['exec-out', 'run-as', PACKAGE, 'tar', '-cf', '-', '-C', 'cache/renders', String(year)],
  { maxBuffer: 512 * 1024 * 1024 },
);
if (pull.status !== 0 || pull.stdout.length === 0) {
  console.error(`Could not pull renders for ${year}. Did you tap "${year}" in the app first?`);
  console.error(pull.stderr?.toString());
  process.exit(1);
}
const tarPath = join(outRoot, `${year}.tar`);
writeFileSync(tarPath, pull.stdout);
const extract = spawnSync('tar', ['-xf', tarPath, '-C', outRoot], { stdio: 'inherit' });
rmSync(tarPath);
if (extract.status !== 0) process.exit(1);

const files = readdirSync(outDir)
  .filter((f) => f.endsWith('.png'))
  .sort();

const monthStarts = new Map();
for (let m = 0; m < 12; m++) {
  const date = new Date(Date.UTC(year, m, 1));
  const day = Math.round((date - Date.UTC(year, 0, 1)) / 86_400_000) + 1;
  monthStarts.set(day, date.toLocaleString('en', { month: 'long', timeZone: 'UTC' }));
}

const tiles = files
  .map((file, i) => {
    const day = i + 1;
    const date = new Date(Date.UTC(year, 0, day));
    const label = date.toLocaleDateString('en', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
    const heading = monthStarts.has(day) ? `<h2>${monthStarts.get(day)}</h2>` : '';
    return `${heading}<a href="${file}" target="_blank"><img src="${file}" loading="lazy" alt="${label}"><span>Day ${day} · ${label}</span></a>`;
  })
  .join('\n');

writeFileSync(
  join(outDir, 'index.html'),
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Commit renders ${year}</title>
<style>
  body { background: #111; color: #ccc; font: 13px system-ui, sans-serif; margin: 24px; }
  h1 { color: #fff; }
  main { display: flex; flex-wrap: wrap; gap: 12px; }
  h2 { flex-basis: 100%; color: #e8453c; margin: 24px 0 0; font-size: 16px; }
  a { display: flex; flex-direction: column; align-items: center; gap: 4px; color: inherit; text-decoration: none; }
  img { width: 108px; border: 1px solid #333; border-radius: 8px; }
</style>
</head>
<body>
<h1>Commit: every day of ${year} (${files.length} renders)</h1>
<main>
${tiles}
</main>
</body>
</html>
`,
);

console.log(`Pulled ${files.length} renders to ${outDir}`);
console.log(`Open ${join(outDir, 'index.html')} to review.`);
