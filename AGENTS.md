# 潮汕小星球 · Chaoshan Little Planet — project instructions

Small-planet game about parade day (营老爷) in a Teochew village: call the six members of the kids' yingge troupe
out (each with a small Chaoshan problem), get your faces painted at the ancestral hall, dance at five parade stations,
find Ahong by the red-headed junk, go home; the ending is a qiaopi-style letter. Read `docs/DESIGN.md` and
`docs/PLAN.md` first; research in `docs/research/`. Canonical ids, coordinates and copy live in `src/chapter/`.

The engine (sphere physics, camera, ink renderer, character rig, audio, UI shell) comes from the author's own games
暑假最后一天 (`../shujia`) and Yarn Planet (`../unspool`), both read-only.

## Ground rules
- Architecture is code: Chaoshan parts in `src/world/cskit.ts` (roofs with mosaic ridges, five-element gables, 下山虎,
  四点金, 骑楼 bays, 牌坊, lanterns, couplets). Sculpted props are local Hunyuan3D generations (`art/hy3d/README.md`)
  placed with `placeModel(ctx, name, kit, { height, collider, fallback })` — always give a procedural fallback.
- Village fabric is generated: `combVillage` in `src/world/cunluo.ts` lays rows of houses in the comb layout from row
  strings (x 下山虎, s 四点金, j 竹竿厝, l new house, k stone house, g garden, t tree, n net racks), skipping plots on roads,
  story anchors or existing buildings; background houses use the `lite` builders. Old street: `laojie.ts`; fields: `tianyang`.
  Every block gets a concrete-and-earth floor (painted below the roads), a front pond and a named archway (`spec.name`);
  doorstep life comes from `village-life.ts`. No lawn on the plain: the terrain shader draws a farmland patchwork
  (`farmland()` in `src/art/toon.ts`, mirrored in `tests/tools/map.ts`) under everything unpainted, and `tudi.ts` fills
  leftover lowland with fish ponds, banana patches, orchards and 3D paddies, plus power poles along the cement roads.
  `npx tsx tests/tools/map.ts out.png` draws a flat map of the planet; `tests/tools/house-cost.ts` prices each builder.
- Every shipped media file is listed in `docs/ASSETS.md` with its source. The field recordings in `public/audio/cs/` come
  from Bilibili videos and Douyin posts without a declared license (the owner asked for them): keep them short, attributed, and removable
  (code must work when a clip is missing). The player and every named person are local Hunyuan3D
  heroes (`art/heroes/<id>/`, concepts drawn with the Codex CLI image tool); the user's old paid Tripo3D player stays in
  `art/tripo/player/` but is no longer shipped. Generate further heroes only when the user asks. Third-party code needs an MIT-compatible license and an entry in `THIRD_PARTY_NOTICES.md`.
- Tone (DESIGN §3): gods' parades and ancestor halls are written with respect and humour, never as superstition;
  the deity in the sedan is never shown or interactive. Village and people are fictional; Chaoshan places may be named.
- Teochew lines in the story open with a chip `〔潮汕话·peng'im〕` (citation tones, from docs/research/language.md).
- Painted detail comes from one atlas (`public/textures/world-atlas.webp`, `scripts/build-atlas.mjs` from `art/textures/`,
  rects in `src/world/atlas-rects.ts`): leaf cards (`src/world/cards.ts`: `CROSS`, `LEAF`, `crownCards`, `cardCrown` in foliage.ts)
  on the foliage layer and wall/floor decals (`decal(layer, name, w, h, x, y, z)`) on any layer. Geometry without `uv`
  samples the white corner, so plain parts cost nothing; the materials alpha-test at 0.5 and leaf shadows are cut out.
  New paintings: add to `art/textures/PROMPT.md`, generate with the Codex CLI, add to `ITEMS` and rerun the script.
- Kits draw in flat tangent frames; `kit.bent()` (narrow buildings in a row: arcade bays, old-street shops) bends the
  geometry onto the sphere so neighbours meet. Long near-level faces sag under the bend, so don't bend wide houses.
  `npx tsx tests/tools/zfight.ts` lists coplanar overlapping faces (flicker) by source line.
- Granny's house (`laocuo-inside.ts`) exists twice from one builder and two `Plan`s: the small house on the planet
  (shell, sky-well, hall seen from outside) and the full-size house built `HOME_SCENE_RADIUS` (420) out along −Y, where
  gravity is straight down over the whole floor. Stepping into the planet doorway (`atDoor`) fades (`homeCut` in
  main.ts) to the full-size entry; its own doorway (`atExit`) fades back to the yard. Indoors the follow camera comes
  down to eye level (`setInterior`), the gang waits in the yard, and saves resume on the doorstep. Furniture is at the
  player's scale in both plans; place it relative to the plan's walls. `__debug.homeAt(x, z, yaw)` / `homeWhere()`.
- Plain walls age with `weather(k, w, h, seed)` / `weatherHouse(g, w, d, h, seed)` (cskit.ts: atlas rain streaks, damp and
  moss, fallen plaster); every village house type uses it on its back and sides.
- The farmland fades into beaten earth inside `b.towns` (village blocks) and district cores, and into grass and red
  earth on hills (`HILLS` in terrain.ts; tudi.ts plants orchards on rises).
- Use `createToonMaterial` (src/art/toon.ts) for every lit surface. The world is always colored
  (no paper/revival mechanic).
- Planet center stays at (0,0,0); radial gravity depends on it. Land radius 22 (`PLANET_RADIUS`; v1 was 14, v2 18) — never hard-code it.
- Characters: local +Y feet-to-head, +Z face, origin at the feet. Use `sphereOrientation(normal, forward)`.
  Bodies, garments and kids' hair are modelled in Blender by `art/blender/people.py` (headless:
  `blender -b --factory-startup -P art/blender/people.py`, writes `public/models/people.bin.gz`); `modelBody.ts` refits them to each
  spec and `body.ts` stays as the fallback. After adding an outfit piece run `npx tsx scripts/people-parts.ts > art/blender/parts.json`
  and rebuild. Clothes are data in `outfit.ts`; decorations are authored in design units and mapped by `bone.design`.
  Keep each person ≲ 6.5k triangles (a hero ≲ 8.5k). Heroes (`spec.hero`): `blender -b --factory-startup -P art/blender/hero.py -- --hero <name>`
  reads `art/heroes/<name>/hero.json` (`--auto <png>` measures joints, skull, eyes and face anchors; color zones are written by hand; the old Tripo player in `art/tripo/` had joints placed on a `--look` grid render) and writes
  `public/models/hero-<name>.bin.gz` with its own rig; the outfit only recolors it, the game draws its eyes and mouth.
  `hero.py` also writes `public/models/hero-<name>-lo.bin.gz` (~2.1k triangles, part `hero:<name>:lo`, same rig, weights and color slots; face kept dense, slots re-read from the full mesh, stripes re-cut):
  a separate file so phones fetch full meshes only for the player and the six kids (`FULL_DETAIL_HEROES`, `loadPeople`'s `'bystanders-low'`). `spec.lod` (`'full'` default for `createCharacter`, `'low'`, `'auto'` = both meshes + `setDetail`)
  picks it; residents are `'low'` on LOW_DETAIL (except the gang, shown full while `follow`ing or talked to) and switch at 7/8.5 units from the player on desktop. Regenerate every hero after changing hero.py.
- Characters are skinned on the GPU (`SkinMesh` in character/skin.ts): rest geometry plus `aSkin`/`aSkinRest`/`aSkinRow`,
  one bone-atlas texture for every rig (`USE_GPUSKIN` twin of the toon material, a skinned shadow depth material; the
  water prepass leaves them out). `skin.posed()` gives CPU positions for tests. Off-screen characters skip their pose
  (`setSkinView` once a frame).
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
  Run it against a FROZEN=1 server (`FROZEN=1 npx vite --host 127.0.0.1 --port 4175`) and restart that server after
  every code change: it does not watch files, so it keeps serving the old modules.
- `character-preview.html` + `node scripts/cast.mjs <url>/character-preview.html out.png id,id` for character lineups
  (`scripts/cast-close.mjs` for close front/side/gait/cycle sheets);
  `node scripts/essay-shot.mjs <url> out.png [zh|en]` for the ending card; `npx tsx tests/tools/triangles.ts` per zone.
- Zone meshes behind the horizon are hidden every frame (`world/index.ts`); ground cover only near the camera.
  `LOW_DETAIL` (performance.ts: touch or ≤ 4 GB devices) shortens resident and cover distances.
  `__debug.sceneStats()` lists visible triangles per mesh kind.
- Performance budget: < 250 draw calls, < 500k triangles in gameplay views on desktop (full frame: main + shadow +
  water depth); check `renderStats` in state (the parade view is over: ~840k with the Hunyuan cast). Static world < 460k triangles and
  the whole world < 530k (tests enforce; they scale with the land area). Roads between places grow village streets
  (`streetFrontage` in cunluo.ts).
- Planet overview (M/Tab/globe button): `src/overview/` (globe camera, arrivals, gating) + `src/ui/overview.ts`. Arrivals are
  picked per district with the real capsule (`npx tsx tests/tools/arrivals.ts` prints them); `__debug.arrive(id)` is visual-only.
- World ambient sounds go through `b.signal(name, point)`; recorded loops are `b.emitter('clip', at, { clip })` (src/audio/clips.ts),
  placed centrally in `src/world/sounds.ts` after every district has set its anchors.
- **No synthesized sound.** The game plays only real recordings (src/audio/clips.ts, docs/ASSETS.md); a sound without a
  recording is silent. Do not add oscillators, noise buffers or babble. Sounds that live at a place use
  `b.emitter(kind, at, opts)`: 'clip' (a recorded loop), 'cry' (a street call, scheduled by `src/chapter/soundscape.ts` with a
  bubble; audible only for calls in `CALL_CLIPS`) or an ambient happening whose kind has takes in `TAKES`. Footstep level is the
  `gain` of `step1…8` in clips.ts (−9 dB from the first mix).

## Dev page
- `public/dev/` is the public behind-the-scenes page (chaoshan.ynot.games/dev/): `index.html`, `audio.json` (every sound
  with source and license — keep it in sync with docs/ASSETS.md), `models.json` (props and people), `map.webp`
  (`CLEAN=1 npx tsx tests/tools/map.ts`), concept images.

## Production
- Cloudflare Worker `chaoshan`; `chaoshan.ynot.games`. GitHub: private `makerjackie/chaoshan`.
- Deploy behind the local proxy: `npm run deploy` (unsets proxy env), then `npm run verify:online`.
- Static-assets Worker keeps `html_handling: auto-trailing-slash`; missing assets must 404.
