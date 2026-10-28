# 暑假最后一天 · The Last Day of Summer — project instructions

Small-planet game about one 1990s Chinese factory-compound afternoon: run around a tiny planet,
call your friends down from their windows, gather everyone before dark for one last game of hide
and seek. Read `docs/DESIGN.md` first. Canonical ids, coordinates and copy live in `src/chapter/`.

The engine (sphere physics, camera, ink renderer, character rig, audio, UI shell) comes from the
author's own MIT game Yarn Planet (`../unspool`, read-only). The previous GPT-built version is kept
only in git tags `legacy/gpt-sol-*`; do not restore its code, HY3D models or QA tooling.

## Ground rules
- Original content only. Build geometry in code (or the repo's own Blender scripts) from primitives and synthesize audio. The only
  recordings allowed are the files listed in `docs/ASSETS.md` (CC0, or the author's own Shape of the World library with
  its commercial rights profile). The player is a Tripo3D generation the user paid for (`art/tripo/`, `art/blender/hero.py`);
  generate further heroes only when the user asks (they cost credits). Never add assets, code or data from other games. Third-party code needs an MIT-compatible license and an entry in `THIRD_PARTY_NOTICES.md`.
- Content red lines (DESIGN §3): no flags, slogans, red scarves, uniforms, real brands, real places,
  real events, real songs/cartoons.
- Use `createToonMaterial` (src/art/toon.ts) for every lit surface. The world is always colored
  (no paper/revival mechanic).
- Planet center stays at (0,0,0); radial gravity depends on it. Land radius 14.
- Characters: local +Y feet-to-head, +Z face, origin at the feet. Use `sphereOrientation(normal, forward)`.
  Bodies, garments and kids' hair are modelled in Blender by `art/blender/people.py` (headless:
  `blender -b --factory-startup -P art/blender/people.py`, writes `public/models/people.bin.gz`); `modelBody.ts` refits them to each
  spec and `body.ts` stays as the fallback. After adding an outfit piece run `npx tsx scripts/people-parts.ts > art/blender/parts.json`
  and rebuild. Clothes are data in `outfit.ts`; decorations are authored in design units and mapped by `bone.design`.
  Keep each person ≲ 6.5k triangles (a hero ≲ 8.5k). Heroes (`spec.hero`): `blender -b --factory-startup -P art/blender/hero.py -- --hero <name>`
  reads `art/tripo/<name>/hero.json` (joints placed on its `--look` grid render, color zones, face anchors) and writes
  `public/models/hero-<name>.bin.gz` with its own rig; the outfit only recolors it, the game draws its eyes and mouth.
- Physics/camera rules: keep real 3D capsule collision against the full collider set,
  parallel-transport headings, keep render pose separate from physics pose. The ground is faceted: the capsule sticks
  down creases (`stickToGround`), and animation "airborne" needs a real drop (player.ts), never one lost-contact tick.
- Followers (the gang) walk the player's own footprint trail, so they never need their own pathfinding.

## Verify
- `npm test`, `npm run build` (tsc + vite) must pass.
- `npm run dev` (http://127.0.0.1:4173) then `node scripts/shot.mjs --start --out <dir> --steps "..."`
  for screenshots and the DEV `data-game-state` JSON (see header of scripts/shot.mjs).
  Debug helpers (`teleport`, `recruit`) are for visual checks only, never gameplay evidence;
  `npx tsx scripts/playtest.ts --url <url> --out <dir> [--mobile]` plays the whole story with ordinary keys.
- `character-preview.html` + `node scripts/cast.mjs <url>/character-preview.html out.png id,id` for character lineups
  (`scripts/cast-close.mjs` for close front/side/gait/cycle sheets);
  `node scripts/essay-shot.mjs <url> out.png [zh|en]` for the ending card; `npx tsx tests/tools/triangles.ts` per zone.
- Performance budget: < 250 draw calls, < 500k triangles in gameplay views on desktop (full frame: main + shadow +
  water depth); check `renderStats` in state. Static world < 240k triangles (tests enforce).
- Planet overview (M/Tab/globe button): `src/overview/` (globe camera, arrivals, gating) + `src/ui/overview.ts`. Arrivals are
  picked per district with the real capsule (`npx tsx tests/tools/arrivals.ts` prints them); `__debug.arrive(id)` is visual-only.
- World ambient sounds go through `b.signal(name, point)` (`boom`, `bell`, `arcade`); `GLOW.stove` has one driver (fields.ts).
- Sounds that live at a place use `b.emitter(kind, at, opts)`: 'tune' (radio, loudspeaker…), 'cry' (a street call, scheduled by
  `src/chapter/soundscape.ts` with a bubble), or an ambient happening. Era content (tunes, calls, kids' names) is one swappable
  `SoundPack` in `src/audio/era.ts`; melodies must be original. `node scripts/sound-check.mjs --url <dev>` renders everything
  offline and fails on NaN, clipping or silence; it cannot tell you whether it sounds good — listen to `release/sound/*.wav`.

## Production
- Cloudflare Worker `shujia`; `shujia.ynot.games` primary, `shujia.makerjackie.com` kept.
- Deploy behind the local proxy: `npm run deploy` (unsets proxy env), then `npm run verify:online`.
- Static-assets Worker keeps `html_handling: auto-trailing-slash`; missing assets must 404.
