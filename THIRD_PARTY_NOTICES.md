# Third-party notices

潮汕小星球's own code (built on the author's Yarn Planet and 暑假最后一天 engines) is MIT-licensed (see [LICENSE](LICENSE)). It also uses:

| What | Where | License |
|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | npm dependency, bundled into the game | MIT, © three.js authors |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | npm dependency, bundled into the game | MIT, © Garrett Johnson |
| “Hash without Sine” by David Hoskins ([shadertoy.com/view/4djSRW](https://www.shadertoy.com/view/4djSRW)) | GLSL hash functions in `src/art/glsl.ts` and `src/render.ts` | MIT, © 2014 David Hoskins |

`npm run build` writes the full license texts of the bundled dependencies to `dist/licenses.md`, which is
served with the game at `/licenses.md`.

Generated 3D props in `public/models/hy/` were made with [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2)
(Hunyuan3D-2mini weights), run locally. Hunyuan3D-2 is licensed under the Tencent Hunyuan 3D 2.0 Community
License Agreement, which does not apply in the European Union, the United Kingdom and South Korea; Tencent
claims no rights in the outputs. Field recordings and their sources are listed in `docs/ASSETS.md`; they are not
covered by the MIT license. Openly licensed audio: `public/audio/cs/yingge-loop.mp3` is an excerpt of
"北门英歌舞 Yingge Dance in Zhongshan" by 水餃喵 (Wikimedia Commons), CC BY-SA 4.0
(https://creativecommons.org/licenses/by-sa/4.0/), changed (cut, high-passed, looped, re-encoded); the
Freesound CC0 / CC BY clips and Lingua Libre words are credited in `docs/ASSETS.md`. The game synthesizes no sound.

## Hash without Sine

```
Copyright (c) 2014 David Hoskins.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
