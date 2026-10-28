// Costume lineup: node scripts/cast-costume.mjs <url>/character-preview.html <out.png> id,id,... [on|off] [close|full] [poseJSON]
// Spawns the ids in a row, puts the yingge costume on (default) and screenshots; `close` frames the heads.
import { chromium } from 'playwright';
const [,, url, out, ids, mode = 'on', framing = 'full', pose = '{}'] = process.argv;
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 700 } });
const logs = []; page.on('pageerror', e => logs.push(e.message)); page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.preview?.ready, null, { timeout: 60000 });
await page.evaluate(([ids, mode, framing, pose]) => {
  const list = ids.split(',');
  const spacing = framing === 'close' ? 0.75 : 1.25;
  preview.spawn(list, spacing);
  preview.revive(true);
  preview.costume(mode === 'on');
  list.forEach(id => preview.set(id, JSON.parse(pose)));
  preview.advance(2.5);
  const w = list.length * spacing;
  if (framing === 'close') preview.cam(0, 1.1, w * 0.62 + 0.6, 0, 0.85, 0, 32);
  else preview.cam(0, 1.4, w * 0.95 + 2, 0, 0.55, 0, 32);
  preview.render();
}, [ids, mode, framing, pose]);
await page.screenshot({ path: out });
console.log(JSON.stringify(logs));
await browser.close();
