# 暑假最后一天 · The Last Day of Summer

> 小时候，喊一声就有人下楼。

一颗只有一个家属院那么大的小星球。90 年代末的暑假最后一天，好朋友阿远明天就要搬走了。
你在院子、小卖部、学校、锅炉房和河边跑来跑去，站到每个小伙伴的楼下喊一声「下来玩——！」，
在天黑之前把所有人都叫出来，玩最后一次捉迷藏。

- 线上：https://shujia.ynot.games/ （电脑和手机浏览器都能玩）
- 操作：WASD / 方向键走，Shift 跑，空格「喊」，E 互动，F 拍照，J 作业本；手机上摇杆 + 两个按钮。
- 一局大约 15–20 分钟，进度自动保存。

![](docs/media/title.jpg)

## 玩法

- **喊人下楼**：走到小伙伴跟前或楼下按 E。有人马上下来，有人有自己的麻烦：小胖被奶奶逼着睡午觉，
  大强要先跟你拍画片，小博的四驱车冲进了芦苇丛……
- **小尾巴**：叫出来的人沿着你走过的路排成一串跟着你。人多了才能撑皮筋、叠罗汉。每多一个人，背景音乐就多一件乐器。
- **太阳跟着人数走**：叫出来的人越多，太阳越往西。天黑时，各家妈妈一个个喊名字，队伍一个个散掉。
- 结尾会按你今天做过的事写好一篇《我的暑假》作文，贴着大槐树下的合影，可以保存。

## 开发

```sh
npm ci
npm run dev          # http://127.0.0.1:4173
npm test
npm run build
npm run playtest     # 用普通按键从头玩到尾（需要先启动 dev server）
```

- 设计：[docs/DESIGN.md](docs/DESIGN.md)；素材来源：[docs/ASSETS.md](docs/ASSETS.md)。
- 引擎（球面物理、相机、描边渲染、角色骨骼、Web Audio、界面框架）来自作者自己的开源游戏
  [毛线星球 Yarn Planet](https://github.com/makerjackie/yarn-planet)（MIT）。
- 所有模型都由代码生成；声音实时合成，另有两段 CC0 环境录音。人物、地名都是虚构的。
- 旧版本（2026-10 的另一次实现）保存在 git 标签 `legacy/gpt-sol-main`、`legacy/gpt-sol-courtyard`。

## 部署

Cloudflare Worker `shujia`，域名 `shujia.ynot.games`（主）和 `shujia.makerjackie.com`。

```sh
npm run deploy          # 测试 + 构建 + 部署（自动去掉本机代理变量）
npm run verify:online   # 逐个比对线上资源哈希
```

---

**English.** A tiny planet the size of a 1990s Chinese factory housing compound. It is the last day of the summer holiday and
your best friend moves away tomorrow. Run between the yard, the corner shop, the school and the river, shout up at your friends'
windows, help them with their small troubles, and gather everyone before dark for one last game of hide and seek.
Everything is made in code. MIT licensed.
