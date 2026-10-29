// The end card with a postscript written: node scripts/letter-shot.mjs <url> <out-prefix> [zh|en] [mobile]
// Starts from a finished save (like essay-shot.mjs), taps a suggested line, then types one.
import { chromium } from 'playwright';
const [,, url, out, lang = 'zh', mobile] = process.argv;
const stations = ['st_temple', 'st_paifang', 'st_qilou', 'st_bridge', 'st_citang'].map(id => `station.${id}`);
const save = { version: 2, recruited: ['ahong', 'ahao', 'ayan', 'ahai', 'ajuan', 'arui'], found: [],
  flags: ['intro', 'photo', ...stations, 'farewell', 'home', 'ate.beefball', 'ate.goose', 'met.fanke'], scores: { cards: 21, band: 3 } };
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
await page.goto(new URL('/favicon.svg', url).href);
await page.evaluate(([s, l]) => { localStorage.clear(); localStorage.setItem('chaoshan:story:v1', JSON.stringify(s)); localStorage.setItem('chaoshan:language:v1', l); }, [save, lang]);
await page.goto(url);
await page.waitForFunction(() => { const b = document.querySelector('.begin-button'); return b && !b.disabled; }, null, { timeout: 90000 });
await page.click('.begin-button');
await page.waitForSelector('.essay-ps-idea', { state: 'visible', timeout: 60000 });
await page.screenshot({ path: `${out}-0.png` });
await page.locator('.essay-ps-chip').nth(2).click();
await page.locator('.essay-ps-idea').first().click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}-1.png` });
await page.fill('.essay-ps-input', lang === 'zh' ? '阿嬷，正月我转来同你食茶。' : 'Grandma, I will be home for tea.');
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}-2.png` });
await browser.close();
