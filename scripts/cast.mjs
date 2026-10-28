// Character lineup screenshot: node scripts/cast.mjs <url>/character-preview.html <out.png> id,id,... [poseJSON]
import { chromium } from 'playwright';
const [,, url, out, ids, extra] = process.argv;
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 700 } });
const logs = []; page.on('pageerror', e => logs.push(e.message)); page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.preview?.ready, null, { timeout: 60000 });
await page.evaluate(([ids, extra]) => {
  const list = ids.split(',');
  preview.spawn(list, 1.25);
  list.forEach(id => preview.set(id, JSON.parse(extra || '{}')));
  preview.revive(true);
  preview.advance(1.5);
  const w = list.length * 1.25;
  preview.cam(0, 1.4, w * 0.95 + 2, 0, 0.55, 0, 32);
  preview.render();
}, [ids, extra]);
await page.screenshot({ path: out });
console.log(JSON.stringify(logs));
await browser.close();
