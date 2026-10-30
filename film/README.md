# 潮汕小星球 宣传片

一支横版 4K30（3840×2160）约 59 秒的片子，画面全部来自真实游戏，逐帧录制。

- **录制**（`tools/capture.mjs`，镜头表 `tools/shots.mjs`）：游戏用 FROZEN 开发服务器（`FROZEN=1 npx vite --port 4175`）加 `?dpr=2` 跑在 1920×1080 视口、2 倍像素；
  开场按钮后由 Playwright 假时钟接管，每帧推进两个 1/60 秒，CSS 动画同步到同一时间，CDP 截图。存档 `saves/promo.json`（六个伙伴都在、尝过 13 样、捡到 9 件）。
  镜头用游戏自带的跟随相机（`swing` 慢慢转），市场、狗和牛肉丸阿叔用固定的电影镜头函数。
- **配乐**：MJ Voice 音乐 v5.0 生成（`voice/music-prompt.txt`），60 秒，92 BPM；节拍表 `edits/beats.json`（librosa，最强起音相位定小节首拍），镜头卡在小节线上。
- **旁白**：MJ Voice Seed TTS 2.0 刘飞（合成音色，不是作者本人），稿子 `voice/script-zh.txt`，逐句放在镜头切点后；字幕由逐字时间戳按标点拆成短语，潮汕词描金。
- **卖草粿阿伯那段**：团子手的原声「豆花～草粿～」四声整段（抖音 https://www.douyin.com/video/7267978478341999884 ，游戏里 douhua-a/b/c 也剪自它），`public/sfx/caoguo-tuanzi.mp3`。
- **音效**：游戏里的真实录音（`public/audio/cs/`，来源见 `docs/ASSETS.md`）：英歌锣鼓、「哈蟹」、烟花、冲茶、捶牛肉丸、「豆花——草粿——」、鹅、狗叫、翻页。
- **剪辑**：Remotion（`src/edl.ts` 时间线，`src/Film.tsx` 画面与混音，`src/Cover.tsx` 封面）。node_modules 链接到 `../../../makerjackie/livelings/film/node_modules`。

```bash
node film/tools/capture.mjs --all            # 从仓库根目录；--scale 1 出 1080p 草稿
cd film && npm run render && npm run finish   # → renders/chaoshan-promo-4k30.mp4，-14 LUFS
npx remotion still src/index.ts Cover renders/cover-16x9.jpg && npx remotion still src/index.ts Cover34 renders/cover-3x4.jpg
```
