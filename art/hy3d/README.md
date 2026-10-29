# Hunyuan3D props

Sculpted props (the lion-head goose, stone lions, the red-headed junk, censer, sedan chair…) are generated locally:

1. **Concept** — `art/concepts/<name>.webp`, drawn with the Codex CLI image tool: one object, 3/4 view, white
   background, low-poly toon look (prompt in docs/PLAN.md history / commit log).
2. **Shape** — Hunyuan3D-2mini (`tencent/Hunyuan3D-2mini`, subfolder `hunyuan3d-dit-v2-mini`, fp16) on MPS,
   30 steps, octree 256: about 35 s of diffusion and ~4 min of volume decoding on an M1 Pro. Setup used:
   `~/code/ai3d/Hunyuan3D-2` with a Python 3.11 venv; `transformers==4.48.3`, `diffusers==0.32.2`
   (newer transformers rename the DINOv2 weights); unset `ALL_PROXY` (SOCKS) when downloading.
   Runner: `~/code/ai3d/work/gen.py <image> <raw.glb> 30 256`. The texture model needs CUDA and is not used.
3. **Game prop** — `python -I art/hy3d/process.py <raw.glb> <concept> public/models/hy/<name>.glb --faces 4000 --colors 8 --face <deg> --preview <png>`
   (run with the Hunyuan venv python): keeps the main pieces, decimates, fits the concept's view by silhouette,
   projects the concept colors, snaps them to a small palette, writes linear vertex colors, feet at y = 0, 1 unit
   tall, front toward +Z (`--face` turns it; check the 5-view preview).

Facing used: goose 135, redboat 50, stonelion 0, censer 0, sedan 35, drum 0, fishboat 230, tricycle 45.
Faces shipped (v3, for phones): stonelion 2400, censer 1800, drum 1800, fishboat 2200, goose 2400, redboat 3000,
sedan 2600, tricycle 2000 — rerun process.py from the raw meshes in ~/code/ai3d/work/<name>_raw.glb. Not shipped: ridgedragon (reads as blobs), luoose (grew a backdrop sheet), lantern (unused).

In the game: `placeModel(ctx, name, kit, { height, collider, fallback })` (src/world/models.ts).
