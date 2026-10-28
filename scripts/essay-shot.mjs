// Ending card screenshot from a finished save: node scripts/essay-shot.mjs <url> <out.png> [zh|en]
import { chromium } from 'playwright';
const [,, url, out, lang = 'zh'] = process.argv;
const stations = ['st_temple', 'st_paifang', 'st_qilou', 'st_bridge', 'st_citang'].map(id => `station.${id}`);
const ate = ['beefball', 'caoguo', 'goose', 'oyster', 'tea', 'olive', 'tangcong'].map(id => `ate.${id}`);
const save = { version: 2, recruited: ['ahong', 'ahao', 'ayan', 'ahai', 'ajuan', 'arui'], found: [],
  flags: ['intro', 'photo', ...stations, 'farewell', 'home', ...ate, 'met.caoguo', 'met.fanke', 'met.captain'], scores: { cards: 21, band: 3 }, nickname: '阿弟', fullname: '林小弟' };
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(new URL('/favicon.svg', url).href);
await page.evaluate(([s, l]) => { localStorage.clear(); localStorage.setItem('chaoshan:story:v1', JSON.stringify(s)); localStorage.setItem('chaoshan:language:v1', l); }, [save, lang]);
await page.goto(url);
await page.waitForFunction(() => { const b = document.querySelector('.begin-button'); return b && !b.disabled; }, null, { timeout: 90000 });
await page.click('.begin-button');
await page.waitForTimeout(5000);
await page.screenshot({ path: out });
await browser.close();
