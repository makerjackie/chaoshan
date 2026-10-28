import { defineConfig } from 'vite';

// Ship the bundled dependencies' licenses (three.js, three-mesh-bvh) next to the game as /licenses.md.
// FROZEN=1 serves a snapshot for long playtests: no hot reload, no file watching.
const frozen = !!process.env.FROZEN;
export default defineConfig({
  build: { license: { fileName: 'licenses.md' } },
  server: frozen ? { hmr: false, watch: { ignored: ['**/*'] } } : undefined,
});
