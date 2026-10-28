# Assets

Every model, texture, animation and nearly every sound in 暑假最后一天 is generated in code at runtime.
The only shipped media files are listed here (plus the generated models in `public/models/`, see below).

| File | What | Source | License | SHA-256 |
|---|---|---|---|---|
| `public/audio/cicadas-cc0.mp3` | 12 s cicada bed (looped) | “cicadas-china” by longshot, freesound.org/people/longshot/sounds/104642/ — trimmed (4–16 s), band-passed 1.8–7.2 kHz, loudness-normalized | CC0 1.0 | `4307a5a9301855e7387ba18301f41e6a848de94b84a22b3c929492622a8df55e` |
| `public/audio/bicycle-bell-cc0.mp3` | bicycle bell one-shot | “bell” by AntumDeluge, freesound.org/people/AntumDeluge/sounds/188032/ — trimmed to 1.34 s, filtered, normalized | CC0 1.0 | `61d6dc626165a0520e4149f7af40489948486829569d821c1ed4abe1e57962dd` |
| `public/audio/summer-afternoon.mp3` | background track: fingerpicked guitar, pizzicato, flute (91 s, played once then rests) | “scene-game-acoustic-folk-exploration” from the author's own Shape of the World library (music.shapeof.world), generated with Google Lyria 3 — faded in/out, loudness-normalized to −18 LUFS, 112 kb/s | Shape Audio Permission 1.0 (commercial use, modification and redistribution allowed; no attribution required; https://music.shapeof.world/audio-license.txt) | `3385b9519111dbfe0a0abbb7273f623adcbfd40cda712b430200c26f2fe80c95` |
| `public/favicon.svg` | icon | drawn for this game | MIT (this repo) | — |
| `public/og.jpg` | link preview | in-game screenshot | MIT (this repo) | — |

Both recordings were selected and edited during the earlier version of this project (see git tag `legacy/gpt-sol-courtyard`,
`public/audio/CREDITS.json`, for the full processing record). They are byte-identical to that record.

All era sounds added in the fourth pass are synthesized at runtime and ship no files: the loudspeaker march,
the window-radio ballad, the transistor opera piece, the barber's cassette dance track and the open-air film cue
(`src/audio/era.ts`, `era-music.ts`), the sung street calls and mothers' calls (`singer.ts`, a formant voice), and the
ping-pong, frogs, kitchen, skipping-rope, bicycle-bell and level-crossing happenings (`emitters.ts`). Every melody is an
original composition written in a period style; none quotes a real song, broadcast or opera. The bicycle-bell
happening reuses the CC0 bell above when it has loaded.

Signs (小卖部, 向阳小学…) are drawn at runtime with the system's own fonts into a canvas; no font files are shipped.
All names of people, places and shops are fictional.

The background track replaced the synthesized gang theme (10-26): source master SHA-256
`d2616f0cb0bff9a8e8feb168c2f7cc71dcf9a483f97805530cd5b599ba754eea`, rights profile `lyria-commercial-2026-09`
in the library's `music/rights-profiles.json`. Generated audio carries no third-party clearance guarantee.

## Generated models

`public/models/hero-player.bin.gz` (the player) is made from a Tripo3D generation (paid account; Tripo grants paid users
full commercial rights to their outputs): a concept image (`seedream_v5`, text-to-image) and an image-to-model mesh,
both kept with their prompt and task ids in `art/tripo/player/` (`tripo-log.json`). `art/blender/hero.py` recolors,
rigs and exports it; nothing of Tripo's textures is used.
