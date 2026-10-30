# 潮汕小星球 · Chaoshan Little Planet

> 胶己人，来食茶！

一颗潮汕小星球。正月里你跟着阿爸阿母回到潮汕老家，今天村里营老爷，少年英歌队却还差人——
你在阿嬷家的下山虎、祠堂、骑楼街、老爷宫、牌坊街、韩江浮桥和渔港之间跑来跑去，
把六个英歌队员一个个喊出来，天黑后画上脸谱，跟着神轿打英歌。

- 线上：https://chaoshan.ynot.games/ （电脑和手机浏览器都能玩）
- 操作：WASD / 方向键走，Shift 跑，空格「喊」，E 互动，F 拍照，J 潮汕手帖，M 星球全览；手机上摇杆 + 两个按钮。
- 一局大约 20 分钟，进度自动保存。

## 玩法

- **喊人**：阿豪被阿嬷关在骑楼二楼写寒假作业，阿炎要帮阿爸捶完牛肉丸，阿海的狮头鹅跑进了蕉林，
  阿娟要人陪她练对槌，阿蕊的红绒球挂在了大榕树上……
- **长蛇阵**：喊来的人沿着你的脚印排成一串，这就是英歌队。
- **营老爷**：祠堂门口阿公给大家画脸，神轿和标旗出发，五个落鼓点各打一段英歌，鞭炮齐响。
- **潮汕手帖**：一路上能尝到 16 样潮汕吃食（牛肉丸、草粿、卤鹅、蚝烙、单丛茶……），说话时学到的潮汕话词（汉字 + 潮州话拼音）都收在手帖里。
- 结尾是一封侨批样式的信，写给明天就要出门打工的表哥阿鸿。

## 怎么做的

- 引擎来自作者的《暑假最后一天》和开源的[毛线星球](https://github.com/makerjackie/yarn-planet)（MIT）。
- 房子、街道、桥、船由代码建模（`src/world/cskit.ts`：灰瓦嵌瓷屋脊、五行厝角头、下山虎、四点金、骑楼、牌坊）；
  人物由 Blender 脚本建模。
- 狮头鹅、石狮、红头船、香炉、神轿、大鼓等由 **Codex 画概念图 → 本机开源混元 3D（Hunyuan3D-2mini）生成 → 自写脚本投影上色减面**，
  见 [art/hy3d/README.md](art/hy3d/README.md)。
- 叫卖、英歌锣鼓、潮州大锣鼓、潮剧、潮州筝、鞭炮是网友分享的现场录音片段（出处逐条见 [docs/ASSETS.md](docs/ASSETS.md)），游戏里没有合成的声音：没有录音的声音就不发声。
- 调研（文化、潮汕话、声音来源、英歌舞与营老爷）用 DeepSeek（dsh）联网完成：[docs/research/](docs/research/)。
- 计划与设计：[docs/PLAN.md](docs/PLAN.md)、[docs/DESIGN.md](docs/DESIGN.md)。

## 开发

```sh
npm ci
npm run dev          # http://127.0.0.1:4173
npm test
npm run build
npm run playtest     # 用普通按键从头玩到尾（需要先启动 dev server）
```

## 部署

Cloudflare Worker `chaoshan`，域名 `chaoshan.ynot.games`。

```sh
npm run deploy          # 测试 + 构建 + 部署（自动去掉本机代理变量）
npm run verify:online   # 逐个比对线上资源哈希
```

---

**English.** A tiny Chaoshan planet. It's parade day (营老爷) in a Teochew village and the kids' yingge troupe is short of
dancers. Run between granny's courtyard house, the ancestral hall, the arcade street, the temple, the archway street,
the pontoon bridge on the Han river and the harbor; call the six dancers out, help with their small troubles, get your
faces painted and dance in the gods' parade. Taste beef balls and grass jelly, and pick up words of Teochew on the way.
