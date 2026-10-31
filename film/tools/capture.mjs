#!/usr/bin/env node
/**
 * Frame-exact footage of the game for the promo film.
 *
 *   node film/tools/capture.mjs --only hook,planet      (from the repo root, a FROZEN dev server on :4175)
 *   node film/tools/capture.mjs --all [--scale 1]        (--scale 1 = 1920×1080 drafts; default 2 = 3840×2160)
 *   node film/tools/capture.mjs --set pure --only dive   (the music-only cut's shots: shots-pure.mjs → footage-pure/)
 *
 * Time is virtual (after the method of ../../../makerjackie/livelings/film/tools/capture.mjs): the
 * game boots and runs each shot's setup in real time, then Playwright's clock is paused and every
 * frame advances it by two 1/60 s steps (so physics and animation run as in a 60 Hz game), CSS
 * animations and transitions are seeked to the same time, and the frame is grabbed with CDP.
 * Shots come from film/tools/shots.mjs. Output: film/footage/<id>.mp4 (+ .jpg contact sheet).
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { SHOTS as PROMO } from './shots.mjs'
import { SHOTS as PURE } from './shots-pure.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const film = resolve(here, '..')
const argv = process.argv.slice(2)
const flag = (n) => argv.includes(`--${n}`)
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d }
const fps = 30
const scale = Number(opt('scale', 2))
const W = 1920, H = 1080
const base = opt('url', 'http://127.0.0.1:4175/')
const only = opt('only')
const pure = opt('set') === 'pure'
const SHOTS = pure ? PURE : PROMO
const list = only ? only.split(',').map((id) => SHOTS.find((s) => s.id === id) ?? fail(`unknown shot ${id}`)) : flag('all') ? SHOTS : fail('pass --only a,b or --all')
function fail(m) { console.error(m); process.exit(1) }
const outDir = resolve(film, (pure ? 'footage-pure' : 'footage') + (scale === 2 ? '' : '-draft'))
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({
  headless: !flag('headed'),
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars', '--force-color-profile=srgb',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required'],
})

/** Seek CSS animations/transitions to virtual time (they run on the compositor's own clock otherwise). */
const SYNC = (now) => {
  const seen = (window.__anims ??= new WeakMap())
  const prev = window.__prevNow ?? now
  window.__prevNow = now
  document.body.getBoundingClientRect()
  for (const a of document.getAnimations()) {
    let start = seen.get(a)
    if (start === undefined) { start = prev; seen.set(a, start) }
    const end = a.effect?.getComputedTiming().endTime ?? Infinity
    const t = (now - start) * (a.playbackRate || 1)
    if (Number.isFinite(end) && t >= end) { a.finish(); continue }
    if (a.playState !== 'paused') a.pause()
    a.currentTime = t
  }
}

const HIDE = {
  // the whole interface off: pure scenery
  clean: '.hud, .dialogue-overlay, .bubbles, .interaction-prompt, .keyboard-hint, .notice-paper, .joystick, .new-badge-toast, .badge-toast { display: none !important; }',
  // gameplay with speech bubbles and prompts, without the objective card, the button row and the key help
  play: '.objective-card, .utility-controls, .keyboard-hint, .clock-tag, .gang-strip, .joystick { visibility: hidden !important; }',
  // the full interface (book, dialogue) minus the key help
  ui: '.keyboard-hint, .joystick { visibility: hidden !important; }',
}

function encoder(out, OW, OH) {
  const p = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
    '-vf', `scale=${OW}:${OH}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '14',
    '-g', String(fps), '-movflags', '+faststart', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((ok, no) => p.on('close', (c) => (c === 0 ? ok() : no(new Error(`ffmpeg ${c}`)))))
  return { write: (b) => new Promise((ok) => (p.stdin.write(b) ? ok() : p.stdin.once('drain', ok))), end: async () => { p.stdin.end(); await done } }
}

async function act(page, a) {
  if (a.eval) await page.evaluate(a.eval)
  if (a.down) for (const k of a.down.split('+')) await page.keyboard.down(k)
  if (a.up) for (const k of a.up.split('+').reverse()) await page.keyboard.up(k)
  if (a.tap) await page.keyboard.press(a.tap)
  if (a.click) await page.locator(a.click).first().click({ force: true })
  if (a.mouse) await page.mouse.move(...a.mouse)
  if (a.mousedown) await page.mouse.down()
  if (a.mouseup) await page.mouse.up()
}

async function record(s) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: scale, locale: 'zh-CN' })
  const save = s.save ? readFileSync(resolve(film, 'saves', `${s.save}.json`), 'utf8') : ''
  await ctx.addInitScript(([save]) => {
    if (sessionStorage.getItem('__filmInit')) return
    localStorage.clear()
    localStorage.setItem('chaoshan:language:v1', 'zh')
    if (save) localStorage.setItem('chaoshan:story:v1', save)
    sessionStorage.setItem('__filmInit', '1')
  }, [save])
  await ctx.clock.install()
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text()) && errors.push(m.text()))
  await page.goto(`${base}?dpr=${scale}`, { waitUntil: 'domcontentloaded' })
  const begin = page.locator('.begin-button').first()
  await begin.waitFor({ state: 'visible', timeout: 120_000 })
  await page.waitForFunction(() => !document.querySelector('.begin-button')?.disabled, null, { timeout: 120_000 })
  if (!s.title) {
    await begin.click()
    await page.waitForTimeout(4500)
  }
  for (const st of s.setup ?? []) {
    await act(page, st)
    if (st.wait) await page.waitForTimeout(st.wait)
  }
  await page.addStyleTag({ content: (HIDE[s.hide ?? 'play'] ?? '') + (s.css ?? '') })
  // freeze time at the current moment and step it ourselves from here
  const now = await page.evaluate(() => Date.now())
  await page.clock.pauseAt(now + 600)
  const OW = W * scale, OH = H * scale
  const out = resolve(outDir, `${s.id}.mp4`)
  const enc = encoder(out, OW, OH)
  const total = Math.round(s.dur * fps)
  const actions = [...(s.actions ?? [])].sort((a, b) => a.at - b.at)
  let next = 0, sim = 0
  const t0 = Date.now()
  for (let i = 0; i < total; i++) {
    const t = i / fps
    while (next < actions.length && actions[next].at <= t + 1e-6) await act(page, actions[next++])
    if (s.cam) await page.evaluate(`(${s.cam})(${t}, ${s.dur})`)
    // two 60 Hz game steps per 30 fps frame
    for (const half of [1, 2]) {
      const target = Math.round(((i * 2 + half) * 1000) / (fps * 2))
      await page.clock.runFor(target - sim)
      sim = target
    }
    if (s.cam) await page.evaluate(`(${s.cam})(${t + 1 / fps}, ${s.dur})`)
    await page.evaluate(SYNC, await page.evaluate(() => performance.now()))
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true })
    await enc.write(Buffer.from(data, 'base64'))
    if (i % 30 === 0) process.stdout.write(`  ${s.id} ${i}/${total}\r`)
  }
  await enc.end()
  await ctx.close()
  const every = Math.max(1, Math.floor(total / 12))
  spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, '-vf', `select='not(mod(n\\,${every}))',scale=480:-2,tile=4x3:padding=4`, '-frames:v', '1', '-q:v', '4', resolve(outDir, `${s.id}.jpg`)])
  const meta = { id: s.id, frames: total, fps, seconds: s.dur, scale, took: (Date.now() - t0) / 1000, errors }
  writeFileSync(resolve(outDir, `${s.id}.json`), JSON.stringify(meta, null, 2))
  console.log(`[done] ${s.id} ${total} frames in ${meta.took.toFixed(0)}s${errors.length ? `, errors: ${errors.slice(0, 3).join(' | ')}` : ''}`)
}

for (const s of list) await record(s)
await browser.close()
