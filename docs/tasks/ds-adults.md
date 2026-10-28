# Task: adult cast + yard dog (procedural characters)

Repo: /Users/jackiexiao/code/games/shujia (TypeScript, three.js). A small-planet game set in a 1990s Chinese factory housing compound.
The rest of the repo is being rewritten right now and does NOT compile as a whole. Only touch the files listed below.

## Create exactly these files (do not edit any other file)
- src/character/cast/mom.ts      → `export const mom: HumanoidSpec`
- src/character/cast/granny.ts   → `export const granny: HumanoidSpec`
- src/character/cast/nana.ts     → `export const nana: HumanoidSpec`
- src/character/cast/aunt.ts     → `export const aunt: HumanoidSpec`
- src/character/cast/chess.ts    → `export const chessA: HumanoidSpec` and `export const chessB: HumanoidSpec`
- src/character/dog.ts           → `export function buildDog(materials)` + `export class DogAnimator` with the SAME shape/interface as `buildCat`/`CatAnimator` in src/character/cat.ts
- tests/cast-adults.test.ts      → node:test that builds every spec with `buildHumanoid(spec, characterMaterials())` and the dog with `buildDog(characterMaterials())`, checks finite vertex positions, height between 0.9 and 1.5 (dog 0.35–0.7), and steps each animator for 2 s with gestures 'none','talk','work','sit','wave' (dog: moving 0 and 1) without throwing.

`id` values: 'mom', 'granny', 'nana', 'aunt', 'chessA', 'chessB' (already in the `HumanoidId` union in src/character/humanoid.ts).

## How to write a spec
Read these first and follow the same style exactly (helpers, coordinate conventions, bone names):
src/character/humanoid.ts (HumanoidSpec, Ctx, skullShell, torsoRing, torsoSection), src/character/parts.ts (lathe, ellipsoid, box, torus, disc, cylinder, dome...),
src/character/cast/common.ts (both, hangingProp, knitCap, sway), examples src/character/cast/sol.ts (old woman: bun, apron, ladle prop + custom 'work' gesture), src/character/cast/otto.ts, src/character/cast/wick.ts, src/character/cast/ike.ts.
Character local frame: +Y up, +Z is the face, origin at the feet, character left is +X. Adults use `scale` 1.05–1.2 (kids in this game are 0.75–0.95). Cartoon style: big round head, dot eyes, flat colors, no realistic detail. Use `c.attach('head', 'head', [0, head.cy, 0])` and `c.attach('hand', 'handR', [0, -0.05, 0])` like the examples.
Available gestures (contracts.ts `Gesture`): none, wave, cheer, talk, nod, shrug, work, sit, lean, shout, cry, hide, cover, carry, slap, hop, sleep. Override `work` per character via `gestures: { work }` like sol.ts.

## The characters (1990s China, ordinary people; no uniforms, no logos, no red scarves, no text)
1. mom (妈妈): early 40s, permed short curly dark hair (skullShell + a dozen small ellipsoid curls), light-blue short-sleeve blouse with small white dots (discs), dark-grey trousers, brown plastic slippers, a small floral apron. Mostly seen on a balcony leaning on the parapet (stance 'sill') and shouting. scale ≈ 1.12.
2. granny (外婆): ~70, white/grey hair in a low bun, black-rimmed reading glasses (thin ink rods/torus around the eyes), dark-navy traditional Chinese top with diagonal front opening (a curved line of small cloth buttons from the collar to the right armpit), loose black trousers, black cloth shoes. Holds a round palm-leaf fan (蒲扇: flat disc ~0.22 radius, pale straw color, a short handle) in the right hand; her `work` gesture = slow fanning herself. Slightly stooped. She lies on a bamboo recliner, so `sit` must look right with `seat` ≈ 0.36. scale ≈ 1.0.
3. nana (小胖的奶奶): ~65, short grey wavy hair, white short-sleeve cotton undershirt, grey loose trousers, black cloth shoes, a little chubby. Appears at a window and does a "shush" (finger to lips) as her `work` gesture. scale ≈ 1.02.
4. aunt (小卖部阿姨): ~45, short perm, red-and-white checked short-sleeve blouse, dark-blue fabric sleeve covers on the forearms (袖套, slightly baggy bands), white apron, plump. `work` gesture = cracking sunflower seeds: right hand to the mouth and back every ~1.5 s. scale ≈ 1.1.
5. chessA (下棋老头): ~70, bald top with grey hair on the sides, white sleeveless vest (白背心 - wide shoulder straps, scooped neck), grey trousers rolled at the ankles, black cloth shoes, palm-leaf fan in the left hand. Sits on a stone stool (`sit`, seat ≈ 0.33). `work` = reaching forward with the right hand to move a chess piece. scale ≈ 1.08.
6. chessB: ~70, grey flat cap (鸭舌帽 with a short brim), round glasses, pale-grey short-sleeve shirt with a breast pocket and a pen, dark trousers, sits the same way; `work` = scratching his head thoughtfully with the right hand. scale ≈ 1.06.
7. dog (大黄): a yellow-tan Chinese village dog (中华田园犬): pointed upright ears, cream muzzle/chest/paws, a tail curled up over the back that wags, slightly longer legs than the cat, tongue out panting while idle. About 0.5 tall. Mirror cat.ts structure (bones, `CatBuild`-like return type named `DogBuild`, animator handling `moving`, gestures 'sit', 'work' (=sniffing ground), 'cheer' (=jumping/wagging hard)).

## Verify
`npx tsx --test tests/cast-adults.test.ts` must pass. Do NOT run or fix `npx tsc` errors in other files; do not touch src/character/cast/index.ts, src/character/index.ts or any other existing file. When done, print a short summary of each file.
