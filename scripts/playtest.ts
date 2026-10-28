#!/usr/bin/env -S npx tsx
// End-to-end playthrough of the whole afternoon with ordinary input.
// An offline nav grid (same physics rules) plans waypoints; the browser is driven
// only with W/A/S/D/E/Enter like a player would. Mini-games are played by reading
// what is on screen (the needle, the dots). No debug teleports.
//   npx tsx scripts/playtest.ts --url http://127.0.0.1:4173/ --out <dir> [--shots] [--mobile]
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Vector3 } from 'three';
import { createWorld } from '../src/world/index.ts';
import { HIDE_SPOT, type FriendId, type NpcId, type SpotId } from '../src/chapter/data.ts';
import { buildNav, nearestReachable, route } from '../tests/world-nav.ts';

const args = process.argv.slice(2);
const option = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const url = option('url', 'http://127.0.0.1:4173/');
const out = resolve(option('out', 'release/playtest'));
const shots = args.includes('--shots');
await mkdir(out, { recursive: true });

console.log('building world + nav grid…');
const world = await createWorld();
const nav = buildNav(world, world.anchors.spawn.position, 70000);
const reach = (position: Vector3, label: string, within = 1.4) => {
  const stand = nearestReachable(nav, position);
  if (stand.distance > within) throw new Error(`no standing spot near ${label} (nearest ${stand.distance.toFixed(2)})`);
  return stand.index;
};
const spot = (id: SpotId, within?: number) => reach(world.anchors.spots[id].position, id, within);
const npc = (id: NpcId, within?: number) => reach(world.anchors.npcs[id].position, id, within);

interface State {
  phase: string; story: string; position: number[]; normal: number[]; forward: number[]; dialogueOpen: boolean; blocked: boolean; busy: boolean;
  minigame: boolean; action: string | null; gang: string[]; recruited: string[]; found: string[]; carrying: string | null; objective: string; fps: number; endingShown: boolean;
}

const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const mobile = args.includes('--mobile');
const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
await context.addInitScript(() => { if (!sessionStorage.getItem('__play')) { localStorage.clear(); localStorage.setItem('shujia:language:v1', 'zh'); sessionStorage.setItem('__play', '1'); } });
const page = await context.newPage();
const logs: string[] = [];
page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
page.on('pageerror', e => logs.push(e.message));
await page.goto(url);
const state = async (): Promise<State> => JSON.parse(await page.locator('#world').getAttribute('data-game-state') ?? 'null');
await page.waitForFunction(() => { const b = document.querySelector<HTMLButtonElement>('.begin-button'); return b && !b.disabled; }, null, { timeout: 120_000 });
await page.fill('.nick-input', '小宝');
await page.click('.begin-button');
const started = Date.now();
const report: Record<string, unknown>[] = [];
let shot = 0;
const snap = async (name: string) => { if (shots) await page.screenshot({ path: resolve(out, `${String(++shot).padStart(2, '0')}-${name}.png`) }); };

const held = new Set<string>();
const hold = async (keys: string[]) => {
  for (const key of [...held]) if (!keys.includes(key)) { await page.keyboard.up(key); held.delete(key); }
  for (const key of keys) if (!held.has(key)) { await page.keyboard.down(key); held.add(key); }
};
async function closeDialogues(limit = 60) {
  for (let i = 0; i < limit; i++) {
    const s = await state();
    if (!s?.dialogueOpen) return;
    await hold([]);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(160);
  }
}
/** Wait out scripted beats: dialogues are advanced, busy cutscenes waited for. */
async function settle(ms = 15000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const s = await state();
    if (s.dialogueOpen) { await closeDialogues(); continue; }
    if (!s.busy && !s.minigame && !s.blocked) return;
    await page.waitForTimeout(150);
  }
}

async function walk(to: number, label: string, stopWhen?: string): Promise<{ seconds: number; stuck: number }> {
  const t0 = Date.now();
  let s = await state();
  const here = nearestReachable(nav, new Vector3(...s.position)).index;
  const path = route(nav, here, to).map(i => nav.points[i]);
  if (!path.length) throw new Error(`no route to ${label}`);
  let index = 0, stuck = 0, lastProgress = Date.now(), best = Infinity;
  while (index < path.length) {
    s = await state();
    if (s.dialogueOpen) { await closeDialogues(); continue; }
    if (stopWhen && s.action?.includes(stopWhen)) break;
    const position = new Vector3(...s.position), normal = new Vector3(...s.normal), forward = new Vector3(...s.forward);
    while (index < path.length - 1 && position.distanceTo(path[index]) < 0.55) index++;
    const goal = path[index];
    const distance = position.distanceTo(goal);
    if (index === path.length - 1 && distance < 0.35) break;
    if (distance < best - 0.05) { best = distance; lastProgress = Date.now(); }
    if (Date.now() - lastProgress > 2500) {
      stuck++; lastProgress = Date.now(); best = Infinity;
      // back off, then sidestep diagonally like a player would
      await hold(['s']); await page.waitForTimeout(250);
      await hold([stuck % 2 ? 'a' : 'd', 'w']); await page.waitForTimeout(450 + stuck * 60); await hold([]);
      if (stuck > 9) {
        await page.screenshot({ path: resolve(out, `stuck-${label}.png`) });
        throw new Error(`stuck walking to ${label} at ${s.position.map(n => n.toFixed(2))}`);
      }
    }
    const desired = goal.clone().sub(position).projectOnPlane(normal).normalize();
    const right = forward.clone().cross(normal).normalize();
    const angle = Math.atan2(desired.dot(right), desired.dot(forward));
    const keys: string[] = [];
    if (Math.cos(angle) > 0.38) keys.push('w');
    if (Math.cos(angle) < -0.38) keys.push('s');
    if (Math.sin(angle) > 0.38) keys.push('d');
    if (Math.sin(angle) < -0.38) keys.push('a');
    if (distance > 3) keys.push('Shift');
    await hold(keys);
    await page.waitForTimeout(60);
  }
  await hold([]);
  return { seconds: (Date.now() - t0) / 1000, stuck };
}

/** Press E once the prompt says what we expect. */
async function press(match: string, timeout = 6000): Promise<void> {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    const s = await state();
    if (s.dialogueOpen) { await closeDialogues(); continue; }
    if (s.action && s.action.includes(match)) { await page.keyboard.press('e'); await page.waitForTimeout(300); return; }
    await page.waitForTimeout(120);
  }
  const s = await state();
  throw new Error(`no prompt "${match}" (action=${s.action}, story=${s.story})`);
}

async function playCards() {
  for (let i = 0; i < 3000; i++) {
    const s = await state();
    if (!s.minigame) return;
    const hit = await page.evaluate(() => {
      const needle = document.querySelector<HTMLElement>('.mg-needle'), zone = document.querySelector<HTMLElement>('.mg-zone');
      if (!needle || !zone) return false;
      const n = parseFloat(needle.style.left), from = parseFloat(zone.style.left), width = parseFloat(zone.style.width);
      return n > from + width * 0.25 && n < from + width * 0.75;
    });
    if (hit) { await page.keyboard.press('e'); await page.waitForTimeout(500); }
    else await page.waitForTimeout(16);
  }
}

async function playBand() {
  for (let i = 0; i < 6000; i++) {
    const s = await state();
    if (!s.minigame) return;
    const ready = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.mg-dot')].some(dot => !dot.classList.contains('hit') && !dot.classList.contains('miss') && Math.abs(parseFloat(dot.style.left) - 50) < 2.2));
    if (ready) { await page.keyboard.press('e'); await page.waitForTimeout(120); }
    else await page.waitForTimeout(10);
  }
}

async function until(test: (s: State) => boolean, label: string, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const s = await state();
    if (s.dialogueOpen) { await closeDialogues(); continue; }
    if (test(s)) return s;
    await page.waitForTimeout(150);
  }
  throw new Error(`timeout waiting for ${label}`);
}

const step = async (name: string, run: () => Promise<void>) => {
  const t0 = Date.now();
  const entry: Record<string, unknown> = { step: name };
  try { await run(); entry.seconds = +((Date.now() - t0) / 1000).toFixed(1); entry.fps = (await state()).fps; }
  catch (error) { entry.error = String(error); report.push(entry); console.log(JSON.stringify(entry)); throw error; }
  report.push(entry); console.log(JSON.stringify(entry));
  await snap(name);
};

try {
  await page.waitForFunction(() => JSON.parse(document.querySelector('#world')!.getAttribute('data-game-state') ?? '{}').phase === 'playing', null, { timeout: 40_000 });
  await step('intro', async () => { await until(s => s.gang.includes('ayuan'), 'ayuan joins', 30000); });
  await step('xiaopang', async () => {
    await walk(spot('under_xiaopang', 1.8), 'under_xiaopang'); await press('喊'); await settle();
    await walk(spot('pole', 1.2), 'pole'); await press('拿'); await settle();
    await walk(spot('under_xiaopang', 1.8), 'under_xiaopang'); await press('敲'); await settle();
    await until(s => s.gang.includes('xiaopang'), 'xiaopang joins');
  });
  await step('daqiang', async () => {
    await walk(npc('daqiang', 1.6), 'daqiang'); await press('大强'); await settle(4000);
    await until(s => s.minigame, 'cards start'); await playCards(); await settle();
    await until(s => s.gang.includes('daqiang'), 'daqiang joins');
  });
  await step('xiaobo', async () => {
    await walk(npc('xiaobo', 1.6), 'xiaobo'); await press('小博'); await settle();
    await walk(spot('car', 1.2), 'car'); await press('四驱车'); await settle();
    await walk(npc('xiaobo', 1.6), 'xiaobo'); await press('还给他'); await settle();
    await until(s => s.gang.includes('xiaobo'), 'xiaobo joins');
  });
  await step('amin', async () => {
    await walk(npc('amin', 1.6), 'amin'); await press('阿敏'); await settle();
    await walk(spot('rope', 1.2), 'rope'); await press('撑皮筋'); await until(s => s.minigame, 'band start'); await playBand(); await settle();
    await until(s => s.gang.includes('amin'), 'amin joins');
  });
  await step('niuniu', async () => {
    await walk(npc('niuniu', 1.6), 'niuniu'); await press('妞妞'); await settle();
    await walk(spot('stack', 1.3), 'stack'); await press('叠罗汉'); await settle(20000);
    await until(s => s.gang.includes('niuniu'), 'niuniu joins');
  });
  await step('photo', async () => {
    await walk(spot('tree', 1.6), 'tree'); await press('拍合影'); await settle(30000);
    await until(s => s.story === 'seek', 'seek starts', 40000);
  });
  for (const id of ['niuniu', 'xiaopang', 'daqiang', 'xiaobo', 'amin'] as Exclude<FriendId, 'ayuan'>[]) {
    await step(`seek-${id}`, async () => {
      await walk(reach(world.anchors.spots[HIDE_SPOT[id]].position, id, 2.0), `hide-${id}`, '找到你了'); await press('找到你了'); await settle();
      await until(s => s.found.includes(id), `found ${id}`);
    });
  }
  await step('den', async () => {
    await walk(spot('den', 2.0), 'den', '阿远'); await press('阿远'); await settle();
    await until(s => s.story === 'calls', 'calls start');
    await page.waitForTimeout(9000); await snap('calls-first');
  });
  await step('home', async () => {
    await walk(spot('home_door', 1.4), 'home'); await snap('home-door'); await until(s => (s.action ?? '').includes('回家'), 'mom calls', 90000); await snap('mom-calls'); await press('回家');
    await page.waitForTimeout(4000); await snap('ending-night');
    await until(s => s.endingShown, 'essay shown', 30000);
  });
} catch (error) {
  console.error(error);
  await page.screenshot({ path: resolve(out, 'failure.png') });
}
const final = await state();
const summary = { minutes: (Date.now() - started) / 60000, story: final.story, recruited: final.recruited, found: final.found, logs, report };
await writeFile(resolve(out, 'report.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ minutes: summary.minutes.toFixed(1), story: final.story, errors: logs.slice(0, 5) }));
await browser.close();
