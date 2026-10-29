#!/usr/bin/env node
// Render every era sound offline in a headless browser and check levels.
//   node scripts/sound-check.mjs [--url http://127.0.0.1:4173/] [--out release/sound] [--only tune.,call.knife]
// Writes <id>.wav and <id>.png (spectrogram, log frequency 50 Hz–12 kHz, time left to right)
// plus report.json; exits non-zero on NaN, clipping or silence. Listen to the WAVs: the
// numbers only prove the sounds are sane, not that they are good.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const url = new URL('sound-check.html', option('url', 'http://127.0.0.1:4173/')).href;
const out = resolve(option('out', 'release/sound'));
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto(url);
await page.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
const reports = await page.evaluate(only => window.soundCheck(only), option('only', ''));
await browser.close();

let failed = errors.length > 0;
const rows = [];
for (const report of reports) {
  const { wav, spectrogram, ...numbers } = report;
  await writeFile(resolve(out, `${report.id}.wav`), Buffer.from(wav, 'base64'));
  await writeFile(resolve(out, `${report.id}.png`), Buffer.from(spectrogram.split(',')[1], 'base64'));
  const problems = [];
  if (numbers.nan) problems.push(`${numbers.nan} NaN`);
  if (numbers.clipped > 0) problems.push(`${numbers.clipped} clipped`);
  if (numbers.windowMaxDb < -40 && numbers.peak < 0.05) problems.push('too quiet');
  if (numbers.windowMaxDb > -6) problems.push('too loud');
  if (Math.abs(numbers.dc) > 0.01) problems.push('DC offset');
  if (numbers.seam !== undefined && numbers.seam > 18) problems.push(`loop seam ${numbers.seam.toFixed(0)} dB`);
  if (problems.length) failed = true;
  rows.push({ ...numbers, problems });
  console.log(`${report.id.padEnd(16)} peak ${numbers.peak.toFixed(2)}  rms ${numbers.rmsDb.toFixed(1)} dB  1s max ${numbers.windowMaxDb.toFixed(1)} / min ${numbers.windowMinDb.toFixed(1)}  active ${(numbers.active * 100).toFixed(0)}%  centroid ${numbers.centroid.toFixed(0)} Hz  <150Hz ${(numbers.low * 100).toFixed(0)}%  >5k ${(numbers.high * 100).toFixed(0)}%  ${problems.join(', ')}`);
}
await writeFile(resolve(out, 'report.json'), JSON.stringify({ rows, errors }, null, 2));
if (errors.length) console.log('errors:', errors);
console.log(`wrote ${reports.length} renders to ${out}`);
process.exit(failed ? 1 : 0);
