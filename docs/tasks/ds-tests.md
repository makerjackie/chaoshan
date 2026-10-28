# Task: rewrite the unit tests for the new game

Repo: /Users/jackiexiao/code/games/shujia (TypeScript, three.js, node:test via `npx tsx --test tests/*.test.ts`).
The game was just rebuilt from an older codebase (Yarn Planet). Many files in tests/ still test removed systems
(threads, sockets, connections, revival story, net, 5 languages) and fail. Read docs/DESIGN.md and src/ to learn the new game.

## You may ONLY create/edit/delete files inside tests/ (and tests/world-nav.ts must keep its exported API: scripts/playtest.ts uses it).
Do NOT edit anything in src/, scripts/ or elsewhere. If a test exposes what looks like a real bug in src/, do not "fix" src:
mark that one test with `{ todo: 'reason' }` and list it in your final summary.

## Goals
1. Delete tests for removed systems: tests/thread-*.test.ts (if any remain), tests/net.test.ts, tests/art-revival.test.ts (revival is now always-on),
   tests/story-locales.test.ts, and rewrite or delete tests/chapter.test.ts and tests/copy.test.ts.
2. Update the remaining tests to the new ids/APIs so they pass: physics, sphere, camera, journey, i18n (only 'zh' and 'en' now), art-materials,
   audio (theory/budget/babble still exist; GameSound now has cue/shout/setGang/setDay — no threadStep/connect), character (cast ids:
   player, ayuan, xiaopang, daqiang, xiaobo, amin, niuniu, mom, granny, nana, aunt, chessA, chessB + 'dog'; gestures now include
   shout, cry, hide, cover, carry, slap, hop, sleep), character-residents (createResidents/updateResidents, Resident.mode/drive/walkTo/place/vanish),
   fx-environment, world (createWorld(): anchors.spots for every SpotId in src/chapter/data.ts, anchors.npcs for every NPC, spawn on walkable
   ground, colliders, stats, world.event/setTime/setHomeLight do not throw; draw/triangle budget: staticTriangles < 200000).
3. Add new tests:
   - tests/story-copy.test.ts: STORY_ZH and STORY_EN (src/chapter/script.ts) have identical keys; every `{placeholder}` in zh also appears in en;
     UI_COPY (src/ui-copy.ts) has zh+en for every key with matching placeholders; storyText fills {nick}/{full} (src/chapter/text.ts setPlayerNames).
   - tests/progress.test.ts: StoryProgress (src/chapter/progress.ts) with an in-memory StorageLike: recruit/find/flag/score/setNames/restart persist and
     parse back; parseStorySave rejects garbage and unknown friend ids; restart keeps names.
   - tests/gang.test.ts: Gang (src/gang/index.ts) with fake Resident objects (implement just the fields Gang uses: position, normal, forward, mode,
     present, group.visible, drive()). Record a straight walk of the "player" along a great circle and check that after update() followers stand
     behind the player at roughly LEAD_GAP + i*GAP along the trail (within 0.3), never ahead of the player, and that leave()/join() keep order.
   - tests/director.test.ts: StoryDirector (src/chapter/director.ts) with the real createWorld() + createResidents(world), a Gang, an in-memory
     StoryProgress and a fake StoryHost (record calls; dialogue() should immediately call onDone; fade() should call middle(); minigame(game) can
     store the game). Check: phase starts 'intro'; after begin() + director.update(dt) for ~7 s of simulated time the intro dialogue fires and ayuan
     is recruited; actions() near world.anchors.npcs.daqiang offers an action whose action text is the shout prompt; dayTarget grows with
     recruits; essay() returns non-empty strings; objective() never throws in any phase (drive phases by calling progress.recruit/find/flag directly).
4. `npx tsx --test tests/*.test.ts` must pass at the end (todo-marked tests allowed). Keep each test file focused and fast (< 20 s total if possible;
   createWorld() takes a few seconds — build it once per file).

When done, print a short summary: files deleted, files rewritten, files added, any todo-marked tests with the suspected bug.
