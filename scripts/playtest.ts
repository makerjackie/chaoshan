#!/usr/bin/env -S npx tsx
// End-to-end playthrough of the whole parade day with ordinary input.
// An offline nav grid (same physics rules) plans waypoints; the browser is driven
// only with W/A/S/D/E/Enter like a player would. Mini-games are played by reading
// what is on screen (the needle, the dots). No debug teleports.
//   npx tsx scripts/playtest.ts --url http://127.0.0.1:4173/ --out <dir> [--shots] [--mobile]
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Vector3 } from 'three';
import { createWorld } from '../src/world/index.ts';
import { PARADE, type NpcId, type SpotId } from '../src/chapter/data.ts';
import { buildNav, nearestReachable, route } from '../tests/world-nav.ts';

const args = process.argv.slice(2);
const option = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const url = option('url', 'http://127.0.0.1:4173/');
const out = resolve(option('out', 'release/playtest'));
const shots = args.includes('--shots');
const verbose = args.includes('--verbose');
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
  minigame: boolean; action: string | null; gang: string[]; recruited: string[]; stations: number; carrying: string | null; objective: string; fps: number; endingShown: boolean;
}

const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const mobile = args.includes('--mobile');
const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
await context.addInitScript(() => { if (!sessionStorage.getItem('__play')) { localStorage.clear(); localStorage.setItem('chaoshan:language:v1', 'zh'); sessionStorage.setItem('__play', '1'); } });
const page = await context.newPage();
const logs: string[] = [];
page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
page.on('pageerror', e => logs.push(e.message));
await page.goto(url);
const state = async (): Promise<State> => JSON.parse(await page.locator('#world').getAttribute('data-game-state') ?? 'null');
await page.waitForFunction(() => { const b = document.querySelector<HTMLButtonElement>('.begin-button'); return b && !b.disabled; }, null, { timeout: 120_000 });
await page.fill('.nick-input', '阿弟');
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

/** Cut the nav grid around a spot where the capsule jammed (a gap the grid thought was wide enough). */
function block(at: Vector3, keep: Vector3, goal: Vector3, radius = 0.7): () => void {
  const cut = new Set<number>();
  nav.points.forEach((p, i) => { if (p.distanceTo(at) < radius && p.distanceTo(keep) > 0.45 && p.distanceTo(goal) > 1.0) cut.add(i); });
  const saved = new Map<number, number[]>();
  const save = (i: number) => { if (!saved.has(i)) saved.set(i, nav.adjacency[i]); };
  for (const i of cut) {
    for (const j of nav.adjacency[i]) { save(j); nav.adjacency[j] = nav.adjacency[j].filter(k => k !== i); }
    save(i);
    nav.adjacency[i] = [];
    nav.reachable[i] = 0;
  }
  return () => { for (const [i, list] of saved) nav.adjacency[i] = list; for (const i of cut) nav.reachable[i] = 1; };
}

// people standing in walkways (shopkeepers under the arcades) block the capsule; the grid does not know them
for (const anchor of Object.values(world.anchors.npcs)) {
  const p = anchor.position;
  if (p.length() > world.sampleRadius(anchor.normal) + 0.6) continue; // up on a balcony
  block(p, new Vector3(1e3, 0, 0), new Vector3(1e3, 0, 0), 0.45);
}

/** Wedged: try each direction and keep going the way that actually moves. */
async function escape(): Promise<void> {
  for (const key of ['s', 'w', 'a', 'd']) {
    const before = new Vector3(...(await state()).position);
    await hold([key]); await page.waitForTimeout(700); await hold([]);
    const after = new Vector3(...(await state()).position);
    if (after.distanceTo(before) > 0.3) { await hold([key]); await page.waitForTimeout(900); await hold([]); return; }
  }
}

async function walk(to: number, label: string, stopWhen?: string, replans = 0): Promise<{ seconds: number; stuck: number }> {
  const t0 = Date.now();
  let s = await state();
  // start from the nearest grid node that still connects (after a jam the closest ones may be cut off)
  const me = new Vector3(...s.position);
  const starts = nav.points.map((p, i) => ({ i, d: p.distanceTo(me) })).filter(c => nav.reachable[c.i] && c.d < 2).sort((a, b) => a.d - b.d);
  let path: Vector3[] = [];
  for (const c of starts.length ? starts : [{ i: nearestReachable(nav, me).index, d: 0 }]) {
    path = route(nav, c.i, to).map(i => nav.points[i]);
    if (path.length) break;
  }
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
    if (Date.now() - lastProgress > 2500 && position.distanceTo(path[path.length - 1]) < 1.2) break; // close enough: a counter or column is in the way
    if (Date.now() - lastProgress > 2500) {
      stuck++; lastProgress = Date.now(); best = Infinity;
      // back off, then sidestep diagonally like a player would
      await hold(['s']); await page.waitForTimeout(250);
      await hold([stuck % 2 ? 'a' : 'd', 'w']); await page.waitForTimeout(450 + stuck * 60); await hold([]);
      if (stuck > 4 && replans < 4) {
        // the way is narrower than the grid thought: route around it like a player would
        await page.screenshot({ path: resolve(out, `jam-${label}-${replans}.png`) });
        console.log(JSON.stringify({ jam: label, at: s.position.map(n => +n.toFixed(2)) }));
        await escape();
        const undo = block(path[Math.min(index + 1, path.length - 1)], position, path[path.length - 1], 0.8 + replans * 0.5);
        await hold([]);
        try { return await walk(to, label, stopWhen, replans + 1); } catch (error) {
          if (!String(error).includes('no route')) throw error;
          // the cut sealed us in: put the grid back, back out of the lane and try again
          undo();
          await escape();
          return walk(to, label, stopWhen, replans + 2);
        }
      }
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
    if (s.action && s.action.includes(match)) { if (verbose) console.log(JSON.stringify({ press: s.action, story: s.story, at: s.position.map(n => +n.toFixed(2)) })); await page.keyboard.press('e'); await page.waitForTimeout(300); return; }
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
  await step('intro', async () => { await until(s => s.gang.includes('ahong'), 'ahong joins', 30000); });
  await step('ahao', async () => {
    await walk(spot('under_ahao', 1.8), 'under_ahao', '阿豪:喊人'); await press('喊人'); await settle();
    await walk(spot('pole', 1.2), 'pole', '拿起来'); await press('拿起来'); await settle();
    await walk(spot('under_ahao', 1.8), 'under_ahao', '敲敲窗'); await press('敲敲窗'); await settle();
    await until(s => s.gang.includes('ahao'), 'ahao joins');
  });
  await step('ayan', async () => {
    await walk(npc('ayan', 1.8), 'ayan', '阿炎'); await press('阿炎'); await settle(4000);
    await until(s => s.minigame, 'beef pounding starts'); await snap('beef'); await playCards(); await settle();
    await until(s => s.gang.includes('ayan'), 'ayan joins');
  });
  await step('ahai', async () => {
    await walk(npc('ahai', 1.8), 'ahai', '阿海'); await press('阿海'); await settle();
    await walk(spot('goose', 1.3), 'goose', '狮头鹅'); await press('狮头鹅'); await settle();
    await until(s => s.carrying === 'goose', 'carrying the goose'); await snap('goose');
    await walk(npc('ahai', 1.8), 'ahai', '还给他'); await press('还给他'); await settle();
    await until(s => s.gang.includes('ahai'), 'ahai joins');
  });
  await step('ajuan', async () => {
    await walk(npc('ajuan', 1.8), 'ajuan', '阿娟'); await press('阿娟'); await settle();
    await walk(spot('drill', 1.3), 'drill', '练对槌'); await press('练对槌'); await until(s => s.minigame, 'drill start'); await snap('drill'); await playBand(); await settle();
    await until(s => s.gang.includes('ajuan'), 'ajuan joins');
  });
  await step('arui', async () => {
    await walk(npc('arui', 1.8), 'arui', '阿蕊'); await press('阿蕊'); await settle();
    await walk(spot('stack', 1.4), 'stack', '叠罗汉'); await press('叠罗汉'); await settle(20000);
    await until(s => s.gang.includes('arui'), 'arui joins');
  });
  await step('photo', async () => {
    await walk(spot('photo', 1.8), 'photo', '画脸'); await press('画脸'); await settle(30000);
    await until(s => s.story === 'parade', 'parade starts', 40000);
  });
  for (const [index, id] of PARADE.entries()) {
    await step(`station-${id}`, async () => {
      await walk(spot(id, 2.0), id, '打英歌'); await press('打英歌');
      await until(s => s.minigame, `${id} set starts`); await page.waitForTimeout(1500); await snap(`set-${id}`); await playBand(); await settle(20000);
      await until(s => s.stations > index || s.story !== 'parade', `${id} played`);
    });
  }
  await step('farewell', async () => {
    await until(s => s.story === 'farewell', 'farewell starts', 30000);
    await walk(spot('farewell', 2.2), 'farewell', '阿鸿'); await press('阿鸿'); await page.waitForTimeout(1200); await snap('farewell'); await settle();
    await until(s => s.story === 'calls', 'calls start');
    await page.waitForTimeout(9000); await snap('calls-first');
  });
  await step('home', async () => {
    await walk(spot('home_door', 1.4), 'home'); await snap('home-door'); await until(s => (s.action ?? '').includes('回厝'), 'granny calls', 120000); await snap('called-home'); await press('回厝');
    await page.waitForTimeout(4000); await snap('ending-night');
    await until(s => s.endingShown, 'letter shown', 30000); await page.waitForTimeout(1500); await snap('letter');
  });
} catch (error) {
  console.error(error);
  await page.screenshot({ path: resolve(out, 'failure.png') });
}
const final = await state();
const summary = { minutes: (Date.now() - started) / 60000, story: final.story, recruited: final.recruited, stations: final.stations, logs, report };
await writeFile(resolve(out, 'report.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ minutes: summary.minutes.toFixed(1), story: final.story, errors: logs.slice(0, 5) }));
await browser.close();
