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

## 纯音乐版（无旁白，38.5 秒）

只靠配乐和游戏里的真实录音展示星球：没有旁白和字幕，地名用左上角的小红印章，片尾是夜里的星球加题名，网址只在右下角小字（不带 https://）。

- **结构**：从太空俯冲进阿嬷家（开场钩子，题名在星球上）→ 卖草粿阿伯走来，团子手的「豆花～草粿～」整句放完（`sfx/caoguo-call.mp3`，原录音前 4.5 秒）→「老家的声音」：每两拍一个镜头，每个声音都从切点起（炒蚝烙、菜市场喇叭、渔港海鸥、红头船、潮剧、收音机古筝），切点带一点推近 → 中景：榕树下两个老伯冲茶 → 地图上点骑楼街飞过去、捶牛肉丸 → 茶山、塔 → 下午到入夜的延时（1.6 倍速）→ 黄昏骑楼 → 英歌队俯拍一闪（两拍）→ 烟花 → 片尾。
- **镜头**：`tools/shots-pure.mjs`（`node film/tools/capture.mjs --set pure --all` → `footage-pure/`）。走动的镜头都用 `solo` 存档。不用的：阿嬷摇扇（扇子穿模）、狗和英歌队近景（用户觉得建模不好看）。
- **配乐**：MJ Voice 音乐 v5.0（`voice/music-prompt-cool-b.txt`），110 BPM，节拍表 `edits/beats-cool-b.json`；从第 44 拍直接跳到第 120 拍（相似度高的接缝，保留原曲结尾），用 ffmpeg 精确剪成 `public/music/cool-b-short.wav`（38.45 秒）。每个切点都在拍子上。
- **混音**：真实声音是主角，有录音时配乐压到一成多到三成，只在太空、地图、延时和片尾抬起来。核对方法：`--props='{"mix":"music"}'` 和 `'{"mix":"fx"}'` 各渲一条 wav，逐半秒比较。
- **剪辑**：`src/edl-pure.ts`（以拍为单位的时间线）、`src/Pure.tsx`（横版 4K）、`src/PureVertical.tsx`（竖版）。

```bash
cd film && npx remotion render src/index.ts Pure renders/chaoshan-pure-raw.mp4 --crf=14 --concurrency=4
bash tools/finish.sh renders/chaoshan-pure-raw.mp4 renders/chaoshan-pure-4k30.mp4
```

封面：`PureCover` / `PureCover916` / `PureCover34`（俯冲开头的星球画面 +「听，老家的声音」）→ `renders/pure-cover-*.jpg`。
