# Task: three more grown-ups for the compound (procedural characters)

Repo: /Users/jackiexiao/code/games/shujia (TypeScript, three.js). Small-planet game set in a 1990s Chinese factory housing compound.
You already wrote src/character/cast/{mom,granny,nana,aunt,chess}.ts and src/character/dog.ts in an earlier task — follow the same style.

## Files you may touch
- CREATE src/character/cast/neighbors.ts exporting `repairman`, `gatekeeper`, `knitter` (each a `HumanoidSpec`).
- EDIT src/character/humanoid.ts: only add `'repairman' | 'gatekeeper' | 'knitter'` to the `HumanoidId` union.
- EDIT src/character/cast/index.ts: import the three and add them to `SPECS`.
- CREATE tests/cast-neighbors.test.ts (same checks as tests/cast-adults.test.ts, for these three).
Do not touch any other file. Another agent is editing tests/ (other files) at the same time — only create your one test file.

## Characters (no uniforms, logos, text or red scarves)
1. repairman (修车师傅): ~50, tanned, grey flat cap, faded blue work jacket with sleeves rolled up (forearm skin), dark trousers,
   black rubber shoes, a few dark oil-stain patches (discs) on the jacket, a small wrench (box + cylinder) as a prop in the right hand.
   Custom `work` gesture: bent over, pumping a bicycle tyre pump with both hands (rhythmic up/down of both arms + torso nod).
   scale ≈ 1.12. He stands/crouches at a repair stall.
2. gatekeeper (传达室大爷): ~70, thin, bald with white side hair, big round glasses pushed up on the forehead, white short-sleeve shirt,
   grey trousers, black cloth shoes, a folded newspaper (flat box with a few ink line boxes) on his lap/hand. He sits in a chair:
   `sit` must look right with `seat` ≈ 0.4. Custom `work` = reading (newspaper raised in both hands in front of the face).
   His idle will mostly be the existing 'sleep' gesture while sitting. scale ≈ 1.06.
3. knitter (织毛衣的王阿姨): ~40, permed shoulder-length hair, light-green short-sleeve blouse, black trousers, plastic sandals,
   two knitting needles (thin cylinders) in her hands and a red yarn ball (ellipsoid) with a strand. She sits on a low stool
   (`sit`, seat ≈ 0.28). Custom `work` = knitting: both forearms make small alternating circles, needles crossing. scale ≈ 1.1.

Read src/character/humanoid.ts, parts.ts, cast/common.ts and your earlier files for helpers and conventions (+Y up, +Z face, origin at feet).

## Verify
`npx tsx --test tests/cast-neighbors.test.ts tests/cast-adults.test.ts` must pass. Do not run or fix repo-wide tsc. Print a short summary.
