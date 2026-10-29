# Assets · 素材来源

Houses, streets, bridges, boats, trees and signs in 潮汕小星球 are modelled in code (`src/world/`); people are built by the
repo's own Blender script (`art/blender/people.py`). Everything below is a shipped media file or a generated model, with
where it came from.

## 1. Field recordings (public/audio/cs/) — 现场录音

These are short excerpts (3–40 s) cut from videos people shared on Bilibili. **None of them declares an open license.**
They are used, at the project owner's request, so the planet sounds like Chaoshan; each excerpt is high-passed,
loudness-normalized and played as a spatial sound at one place. Before the game is promoted widely, ask the uploaders
for permission or replace the files (every clip falls back to silence or to the formant singer when its file is missing:
delete it and the game still works). Source WAVs stay out of git (`art/sound-src/`, ignored).

| File | What | Source (Bilibili) | Uploader | Cut |
|---|---|---|---|---|
| `caoguo-a.mp3`, `caoguo-b.mp3` | 「豆花——草粿——」 street call | [BV1aa411p7BW](https://www.bilibili.com/video/BV1aa411p7BW) 潮汕人最怀念的声音，“豆花，草粿~” | 伙猴一城一味 | 0.35–5.55 s, 5.6–10.2 s |
| `dingding.mp3` | ding-ding candy: iron plate and call | [BV1Ee4y1Z7L4](https://www.bilibili.com/video/BV1Ee4y1Z7L4) 叮叮糖（录制前征得摊主同意） | 城子生活 | 0–10.5 s |
| `maiya.mp3` | malt-candy seller | [BV1Ae4y1b7eq](https://www.bilibili.com/video/BV1Ae4y1b7eq) 越来越难听到的卖麦芽糖声音 | 树妖饮浮生丷 | 0–11.5 s |
| `yingge-loop.mp3` | yingge troupe drums and cymbals | [BV1MC4y1F7eZ](https://www.bilibili.com/video/BV1MC4y1F7eZ) 普宁水供塘英歌锣鼓组鼓点演示 | 普宁水供塘英歌 | 20–36 s |
| `daluogu-loop.mp3` | Chaozhou big gongs and drums 《喜乐登楼》 | [BV1zw411o7YL](https://www.bilibili.com/video/BV1zw411o7YL) 星海音乐厅 潮州大锣鼓 | 陈优秀记录潮汕 | 30–55 s |
| `firecracker-loop.mp3`, `firecracker-burst.mp3` | firecrackers at a 营老爷 | [BV1pr421s7UR](https://www.bilibili.com/video/BV1pr421s7UR) 潮汕营老爷放鞭炮 | JJ_YY__ | 20–32 s, 41–44.5 s |
| `opera-loop.mp3` | Teochew opera 《齐王求将》, 1965 Lisheng record (潮安正天香潮剧团) | [BV16m421g7Ri](https://www.bilibili.com/video/BV16m421g7Ri) 老黑胶唱片 | 银锭观山景 | p01 160–200 s |
| `zheng-loop.mp3` | Chaozhou zheng 《晓扬州》, Guo Ying, 1956 Central Radio recording | [BV1iT421Q7qq](https://www.bilibili.com/video/BV1iT421Q7qq) 郭鹰 录音10首 | 崧竹斋 | p01 40–80 s |
| `xianshi-loop.mp3` | Chaozhou string ensemble 《寒鸦戏水》 | [BV1qe411A7sr](https://www.bilibili.com/video/BV1qe411A7sr) 潮州弦诗乐 | 崧竹斋 | 57–87 s |

The two archival records (1956, 1965) are over 50 years old; under Chinese copyright law the related rights of sound
recordings last 50 years from first publication, so those performances are likely in the public domain in China (the
uploader's digitization is not a new work). This is a note, not legal advice.

Research behind the choices: `docs/research/sounds.md` (dsh/DeepSeek search, 2026-10-28).

## 2. Music — 背景音乐

| File | What | Source | License |
|---|---|---|---|
| `public/audio/guzheng-roaming.mp3` | background track 漫游 · 古筝 (guzheng, xiao, wooden percussion; 119 s, played once then rests) | `lib-guzheng-travel` from the author's own Shape of the World library (music.shapeof.world), generated with Google Lyria 3; loudness-normalized to −18 LUFS, fades, 112 kb/s. Master SHA-256 `dbf830a028dfc7150cf8b240f3ecef299150b5822ce5b4bd39801e44f6cb79e5` | Shape Audio Permission 1.0, rights profile `lyria-commercial-2026-09` (commercial use, modification and redistribution allowed; https://music.shapeof.world/audio-license.txt) |
| `public/audio/bicycle-bell-cc0.mp3` | bicycle bell one-shot | “bell” by AntumDeluge, freesound.org/people/AntumDeluge/sounds/188032/ | CC0 1.0 |

Everything else you hear is synthesized live in Web Audio: the street calls sung in Teochew syllables by a formant voice
(`src/audio/era.ts`, `singer.ts`), the yingge stick clacks and drum, firecrackers when no recording is loaded, the goose,
beef pounding, tea pouring, kitchens and frogs (`src/audio/emitters.ts`, `summer.ts`).

## 3. Generated 3D props (public/models/hy/) — 混元 3D 生成的物件

Pipeline (`art/hy3d/README.md`): a concept image drawn with the Codex CLI's image tool (`art/concepts/<name>.webp`) →
local **Hunyuan3D-2mini** shape generation on the author's laptop (Apple M1 Pro, MPS) → `art/hy3d/process.py`
(silhouette fit to the concept view, projected colors, flat palette, quadric decimation to ~4k triangles, normalized
GLB). No Hunyuan texture model was used.

Models: goose (狮头鹅), stonelion, redboat (红头船), censer, sedan (神轿), ridgedragon, fishboat, drum, tricycle,
luoose (hanging braised geese), lantern — whichever exist in `public/models/hy/`; missing ones fall back to the
procedural versions in code.

Hunyuan3D-2 is released under the Tencent Hunyuan 3D 2.0 Community License (not applicable in the EU, UK and South
Korea); outputs may be used, see `THIRD_PARTY_NOTICES.md`.

## 4. Images — 图片

| Files | What | Source |
|---|---|---|
| `public/cards/*.webp` | 16 food cards in the handbook | drawn with the Codex CLI image tool (OpenAI gpt-image) from prompts written for this game, 2026-10-28; originals in `art/cards/` |
| `art/concepts/*.webp` | concept art for the 3D props | same tool |
| `public/og.jpg` | link preview | in-game screenshot |
| `public/favicon.svg` | icon | drawn for this game |

Signs, couplets (traditional couplet lines), plaques and the letter card are drawn at runtime with the system's fonts.

## 5. People — 人物模型

`public/models/hero-player.bin.gz` comes from the author's earlier game 暑假最后一天 (a Tripo3D generation on a paid
account; `art/tripo/player/`), recolored by outfit data.

The six yingge kids (ahong, ahao, ayan, ahai, ajuan, arui) and seven grown-ups (granny, grandpa, mom, caoguo, beefman,
uncleA, uncleB) are local generations, 2026-10-28:

| Files | What | Source |
|---|---|---|
| `art/heroes/<id>/concept.webp` | front A-pose character sheet | Codex CLI image tool (OpenAI gpt-image), prompts written for this game |
| `art/heroes/<id>/shape.glb` | the shape, decimated to 40k faces for git (`art/blender/shrink.py`) | Hunyuan3D-2mini on the author's laptop (MPS), from the concept; raw output stays out of git |
| `art/heroes/<id>/hero.json` | joints, skull, eyes (measured by `hero.py --auto`) and the color rules | this repo |
| `public/models/hero-<id>.bin.gz` | ~7.4–8.5k triangles, rigged, colored by slot | `blender -b --factory-startup -P art/blender/hero.py -- --hero <id>` |

Everyone else still uses the modelled Blender bodies (`public/models/people.bin.gz`). Hunyuan3D-2 license: see
`THIRD_PARTY_NOTICES.md`. The concepts are also shown on the dev page (`public/dev/people/<id>.webp`).
