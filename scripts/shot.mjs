#!/usr/bin/env node
// Playtest helper: open the dev server, optionally start the game, run a
// small input script, take screenshots and print the DEV game state.
//   node scripts/shot.mjs --out /tmp/shots --start --steps "wait:1500;shot:arrive;key:w:1500;shot:walk"
// Steps: wait:<ms> | key:<keys+joined>:<ms> | hold:<keys> | release:<keys> | tap:<key> | shot:<name> | eval:<js> | teleport:<lat>,<lon>[,<faceLat>,<faceLon>]
//        recruit:<friendId> | day:<0..1> | orbit:<dx>,<dy> | zoom:<delta> | state
//        view:<lat>,<lon>,<bearing>,<dist>,<elev> (frozen survey camera, degrees)
// Options: --save <story-save.json> starts from that save (see scripts/saves/).
//        drag:<dx>,<dy> | clickat:<x>,<y> | tapat:<x>,<y> | wheel:<dy> | click:<text> | touchdrag:<dx>,<dy> | pinch:<factor>
// Debug helpers (teleport/complete) are for visual checks only, never gameplay evidence.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const flag = name => args.includes(`--${name}`);
const url = option('url', 'http://127.0.0.1:4173/');
const out = resolve(option('out', 'release/shots'));
const [width, height] = option('size', flag('mobile') ? '390x844' : '1280x800').split('x').map(Number);
const steps = (option('steps', 'wait:1000;shot:frame')).split(';').filter(Boolean);
const lang = option('lang', 'zh');
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ headless: !flag('headed'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: flag('mobile'), isMobile: flag('mobile') });
// --save <json file>: start from this story save (e.g. at the parade) instead of a fresh game
const saveFile = option('save', '');
const saveJson = saveFile ? (await import('node:fs')).readFileSync(saveFile, 'utf8') : '';
if (!flag('keep-save')) await context.addInitScript(([language, save]) => { if (!sessionStorage.getItem('__shotInit')) { localStorage.clear(); localStorage.setItem('chaoshan:language:v1', language); if (save) localStorage.setItem('chaoshan:story:v1', save); sessionStorage.setItem('__shotInit', '1'); } }, [lang, saveJson]);
const page = await context.newPage();
const logs = [];
page.on('console', message => { if (['error', 'warning'].includes(message.type())) logs.push(`${message.type()}: ${message.text()}`); });
page.on('pageerror', error => logs.push(`pageerror: ${error.message}`));
await page.goto(url, { waitUntil: 'domcontentloaded' });
const state = async () => JSON.parse(await page.locator('#world').getAttribute('data-game-state') ?? 'null');
if (flag('start')) {
  const start = page.locator('.begin-button, [data-action="start"]').first();
  await start.waitFor({ state: 'visible', timeout: 90_000 });
  await page.waitForFunction(() => { const b = document.querySelector('.begin-button, [data-action="start"]'); return b && !b.disabled; }, null, { timeout: 90_000 });
  await start.click();
}
for (const step of steps) {
  const [kind, ...rest] = step.split(':');
  const value = rest.join(':');
  if (kind === 'wait') await page.waitForTimeout(Number(value));
  else if (kind === 'shot') { await page.screenshot({ path: resolve(out, `${value}.png`) }); console.log(`shot ${resolve(out, `${value}.png`)}`); }
  else if (kind === 'key') {
    const [keys, ms] = value.split(':');
    const list = keys.split('+');
    for (const key of list) await page.keyboard.down(key);
    await page.waitForTimeout(Number(ms ?? 500));
    for (const key of list.reverse()) await page.keyboard.up(key);
  } else if (kind === 'hold') { for (const key of value.split('+')) await page.keyboard.down(key); }
  else if (kind === 'release') { for (const key of value.split('+').reverse()) await page.keyboard.up(key); }
  else if (kind === 'tap') await page.keyboard.press(value);
  else if (kind === 'eval') console.log(JSON.stringify(await page.evaluate(value)));
  else if (kind === 'teleport') await page.evaluate(v => window.__debug.teleport(...v.split(',').map(Number)), value);
  else if (kind === 'goto') await page.evaluate(v => window.__debug.goto(...v.split(',')), value);
  else if (kind === 'recruit') await page.evaluate(v => window.__debug.recruit(v), value);
  else if (kind === 'day') await page.evaluate(v => window.__debug.day(Number(v)), value);
  else if (kind === 'orbit') await page.evaluate(v => window.__debug.orbit(...v.split(',').map(Number)), value);
  else if (kind === 'view') await page.evaluate(v => {
    // free survey camera: freeze the follow camera and look at a place from a bearing/distance/elevation (degrees)
    const [lat, lon, bearing, dist, elev] = v.split(',').map(Number), rad = Math.PI / 180;
    const d = window.__debug, cam = d.camera;
    d.release?.();
    d.follow.update = () => {};
    const up = new cam.position.constructor(Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad));
    const north = new cam.position.constructor(0, 1, 0).addScaledVector(up, -up.y).normalize();
    const east = north.clone().cross(up).normalize();
    const fwd = north.clone().multiplyScalar(Math.cos(bearing * rad)).addScaledVector(east, Math.sin(bearing * rad));
    const target = up.clone().multiplyScalar(d.world.radius + 0.6);
    cam.position.copy(target).addScaledVector(up, dist * Math.sin(elev * rad)).addScaledVector(fwd, -dist * Math.cos(elev * rad));
    cam.up.copy(up); cam.lookAt(target); cam.updateMatrixWorld();
  }, value);
  else if (kind === 'zoom') await page.evaluate(v => window.__debug.zoom(Number(v)), value);
  else if (kind === 'state') console.log(JSON.stringify(await state()));
  // ordinary pointer input: drag:<dx>,<dy> from the screen centre, clickat:<x>,<y>, wheel:<dy>, click:<visible text>
  else if (kind === 'drag') {
    const [dx, dy] = value.split(',').map(Number);
    await page.mouse.move(width / 2, height / 2); await page.mouse.down();
    await page.mouse.move(width / 2 + dx, height / 2 + dy, { steps: 12 }); await page.mouse.up();
  } else if (kind === 'clickat') { const [x, y] = value.split(',').map(Number); await page.mouse.click(x, y); }
  else if (kind === 'tapat') { const [x, y] = value.split(',').map(Number); await page.touchscreen.tap(x, y); }
  else if (kind === 'wheel') { await page.mouse.move(width / 2, height / 2); await page.mouse.wheel(0, Number(value)); }
  else if (kind === 'click') await page.locator(`button:visible:text-is("${value}")`).first().click();
  else if (kind === 'tapsel') await page.locator(value).first().tap();
  else if (kind === 'taptext') await page.locator(`button:visible:text-is("${value}")`).first().tap();
  // talk through whatever is on screen with E until the game is free again (at most <n> presses)
  else if (kind === 'talk') {
    for (let i = 0; i < Number(value || 40); i++) {
      const s = await state();
      if (s && !s.dialogueOpen && !s.busy && !s.blocked && i > 0) break;
      if (s?.dialogueOpen) await page.keyboard.press('e');
      await page.waitForTimeout(500);
    }
  }
  else if (kind === 'touchdrag' || kind === 'pinch') {
    // real touch events through CDP: touchdrag:<dx>,<dy> with one finger, pinch:<factor> with two
    const cdp = await page.context().newCDPSession(page);
    const cx = width / 2, cy = height / 2;
    const fingers = t => kind === 'touchdrag'
      ? [{ x: cx + Number(value.split(',')[0]) * t, y: cy + Number(value.split(',')[1]) * t, id: 1 }]
      : [{ x: cx - 60 * (1 + (Number(value) - 1) * t), y: cy, id: 1 }, { x: cx + 60 * (1 + (Number(value) - 1) * t), y: cy, id: 2 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(0) });
    for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(i / 12) }); await page.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
}
const final = await state();
await writeFile(resolve(out, 'state.json'), JSON.stringify({ state: final, logs }, null, 2));
console.log(JSON.stringify({ fps: final?.fps, phase: final?.phase, story: final?.story, objective: final?.objective, action: final?.action, drawCalls: final?.renderStats?.calls, triangles: final?.renderStats?.triangles, logs: logs.slice(0, 20) }, null, 1));
await browser.close();
