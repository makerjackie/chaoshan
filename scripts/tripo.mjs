// Tripo3D API helper for the character pilot (keys from ~/code/.env, never printed).
//   node scripts/tripo.mjs balance
//   node scripts/tripo.mjs image  <outDir> <promptFile>            text-to-image (seedream_v5, 5 credits)
//   node scripts/tripo.mjs model  <outDir> <imageTaskId> [faces]   image-to-model, bare geometry (20 credits)
//   node scripts/tripo.mjs wait   <outDir> <taskId>                poll an existing task and download it
// Pass --account 2 to use TRIPO_API_KEY_2. Every request and result is logged to <outDir>/tripo-log.json
// (provenance: prompt, task ids, credits).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const args = process.argv.slice(2);
const accountAt = args.indexOf('--account');
const account = accountAt >= 0 ? args.splice(accountAt, 2)[1] : '1';
const env = Object.fromEntries(readFileSync(join(homedir(), 'code/.env'), 'utf8').split('\n')
  .map(l => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2].trim()]));
const key = env[account === '2' ? 'TRIPO_API_KEY_2' : 'TRIPO_API_KEY'];
if (!key) throw new Error('no Tripo key in ~/code/.env');
const BASE = 'https://openapi.tripo3d.ai/v3';
const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };

async function call(method, path, body) {
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.code !== 0) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(json).slice(0, 400)}`);
  return json.data;
}

function log(dir, entry) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'tripo-log.json');
  const all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
  all.push({ at: new Date().toISOString(), account, ...entry });
  writeFileSync(file, JSON.stringify(all, null, 2));
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

async function wait(dir, taskId) {
  for (;;) {
    const t = await call('GET', `/tasks/${taskId}`);
    process.stdout.write(`\r${t.type} ${t.status} ${t.progress ?? ''}%   `);
    if (t.status === 'success') {
      console.log();
      log(dir, { taskId, type: t.type, status: t.status, credits: t.credits_consumed, output: Object.keys(t.output ?? {}) });
      const saved = [];
      for (const [name, url] of Object.entries(t.output ?? {})) {
        if (typeof url !== 'string' || !url.startsWith('http')) continue;
        const ext = (new URL(url).pathname.match(/\.[a-z0-9]+$/i) ?? ['.bin'])[0];
        saved.push(await download(url, join(dir, `${taskId}-${name}${ext}`)));
      }
      console.log(saved.join('\n'));
      return t;
    }
    if (['failed', 'cancelled', 'banned', 'expired'].includes(t.status)) {
      log(dir, { taskId, status: t.status, error: t.error ?? null });
      throw new Error(`task ${taskId} ${t.status}`);
    }
    await new Promise(r => setTimeout(r, 4000));
  }
}

const [cmd, dir, a, b] = args;
if (cmd === 'balance') {
  const res = await fetch('https://api.tripo3d.ai/v2/openapi/user/balance', { headers });
  console.log(`account ${account}:`, JSON.stringify((await res.json()).data));
} else if (cmd === 'image') {
  const prompt = readFileSync(a, 'utf8').trim();
  const body = { model: 'seedream_v5', prompt, size: '2K', output_format: 'png', watermark: false };
  const { task_id } = await call('POST', '/generation/text-to-image', body);
  log(dir, { request: 'text-to-image', taskId: task_id, body });
  console.log('task', task_id);
  await wait(dir, task_id);
} else if (cmd === 'model') {
  const body = { input: a, model: 'v3.1-20260211', texture: false, pbr: false, face_limit: Number(b ?? 30000) };
  const { task_id } = await call('POST', '/generation/image-to-model', body);
  log(dir, { request: 'image-to-model', taskId: task_id, body });
  console.log('task', task_id);
  await wait(dir, task_id);
} else if (cmd === 'wait') {
  await wait(dir, a);
} else {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 8).join('\n'));
}
