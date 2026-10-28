// Ending card screenshot from a finished save: node scripts/essay-shot.mjs <url> <out.png> [zh|en]
import { chromium } from 'playwright';
const [,, url, out, lang = 'zh'] = process.argv;
const save = { version: 2, recruited: ['ayuan', 'xiaopang', 'daqiang', 'xiaobo', 'amin', 'niuniu'], found: ['niuniu', 'xiaopang', 'daqiang', 'xiaobo', 'amin'],
  flags: ['intro', 'counted', 'den', 'home', 'met.popcorn', 'met.projectionist', 'met.peddler'], scores: { cards: 21, band: 3, firstFound: 'niuniu' }, nickname: '小明', fullname: '李小明' };
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(new URL('/favicon.svg', url).href);
await page.evaluate(([s, l]) => { localStorage.clear(); localStorage.setItem('shujia:story:v2', JSON.stringify(s)); localStorage.setItem('shujia:language:v1', l); }, [save, lang]);
await page.goto(url);
await page.waitForFunction(() => { const b = document.querySelector('.begin-button'); return b && !b.disabled; }, null, { timeout: 90000 });
await page.click('.begin-button');
await page.waitForTimeout(5000);
await page.screenshot({ path: out });
await browser.close();
