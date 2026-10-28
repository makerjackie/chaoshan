// Close character sheet: node scripts/cast-close.mjs <url>/character-preview.html <out.png> id,id,... [mode]
// mode: front (default) | side | turn (each id from four sides) | gait (each id shown idle / walk / jog / sprint frames from the side) | cycle (first id: 8 frames per speed)
import { chromium } from 'playwright';
const [,, url, out, ids, mode = 'front', pose = '{}'] = process.argv;
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 800 } });
const logs = []; page.on('pageerror', e => logs.push(e.message)); page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.preview?.ready, null, { timeout: 60000 });
await page.evaluate(([ids, mode, pose]) => {
  const list = ids.split(',');
  const spacing = 0.62;
  if (mode.startsWith('cycle')) {
    // one id, 8 frames through a cycle at walk / jog / sprint (rows by speed via z offset); cycle=<speed> for one row
    const speeds = mode.includes('=') ? [Number(mode.split('=')[1])] : [0.3, 1.0, 1.3];
    const frames = [];
    for (const m of speeds) for (let k = 0; k < 8; k++) frames.push(`${list[0]}#${m}#${k}`);
    preview.spawn(frames, 0.5, Math.PI / 2);
    frames.forEach((f, i) => {
      const [, m, k] = f.split('#');
      const row = speeds.indexOf(Number(m));
      preview.set(f, { moving: Number(m), x: (Number(k) - 3.5) * 0.5, z: speeds.length > 1 ? (row - 1) * -1.4 : 0 });
      const period = Number(m) < 0.5 ? 0.95 : Number(m) < 1.1 ? 0.52 : 0.47;
      preview.advanceOne(f, 1.0 + Number(k) * period / 8);
    });
    if (speeds.length === 1) preview.cam(0, 0.6, 5.0, 0, 0.5, 0, 34); else preview.cam(0, 1.2, 5.2, 0, 0.35, 0, 38);
  } else if (mode === 'turn') {
    // each id at yaw 0 / 45 / 90 / 180 degrees
    const frames = list.flatMap(id => [0, 1, 2, 3].map(k => `${id}#${k}`));
    preview.spawn(frames, spacing, 0);
    frames.forEach(f => { const k = Number(f.split('#')[1]); preview.set(f, { ...JSON.parse(pose), yaw: [0, Math.PI / 4, Math.PI / 2, Math.PI][k] }); });
    preview.advance(1.2);
    const w = frames.length * spacing;
    preview.cam(0, 0.75, w * 0.95 + 1.2, 0, 0.55, 0, 32);
  } else if (mode === 'heads') {
    // close portraits: each id front and three-quarter back
    const frames = list.flatMap(id => [0, 1].map(k => `${id}#${k}`));
    preview.spawn(frames, 0.42, 0);
    frames.forEach(f => { const k = Number(f.split('#')[1]); preview.set(f, { ...JSON.parse(pose), yaw: [0.35, 2.6][k] }); });
    preview.advance(1.2);
    const w = frames.length * 0.42;
    preview.cam(0, 0.95, w * 0.62 + 0.4, 0, 0.82, 0, 30);
  } else if (mode === 'gait') {
    const frames = [];
    for (const id of list) for (const m of [0, 0.3, 1.0, 1.3]) for (const k of [0, 1]) frames.push(`${id}#${m}#${k}`);
    preview.spawn(frames, spacing, Math.PI / 2);
    frames.forEach((f, i) => { const [, m, k] = f.split('#'); preview.set(f, { moving: Number(m) }); preview.advanceOne(f, 1.0 + Number(k) * (Number(m) > 0.5 ? 0.13 : 0.22) + i * 0); });
    const w = frames.length * spacing;
    preview.cam(0, 0.55, w * 0.62 + 1, 0, 0.5, 0, 32);
  } else {
    preview.spawn(list, spacing, mode === 'side' ? Math.PI / 2 : 0);
    list.forEach(id => preview.set(id, JSON.parse(pose)));
    preview.advance(1.2);
    const w = list.length * spacing;
    preview.cam(0, 0.75, w * 0.95 + 1.2, 0, 0.55, 0, 32);
  }
  preview.revive(true);
  preview.render();
}, [ids, mode, pose]);
await page.screenshot({ path: out });
console.log(JSON.stringify(logs));
await browser.close();
