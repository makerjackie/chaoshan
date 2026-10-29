# 潮汕小星球 v2 计划（2026-10-28）

用户反馈：人物粗糙；星球可以更大；建筑和地面不够好、不够潮汕；房屋和小镇太少；声音尽量用真实录音；
做一个 /dev 页面展示设计规则、音频来源、3D 模型。

| 工作 | 谁 | 状态 |
|---|---|---|
| 星球半径 14 → 18，地平线剔除（`world/index.ts`），地面植被只在近处画 | Claude | 完成 |
| 村落块生成器（梳式布局，`cunluo.ts`）：下山虎/四点金/竹竿厝/新楼/石厝/菜园/果树/晒网架；红砖埕、石板巷、火巷；村口榕树和伯公；巷里茶桌、鞭炮纸 | Claude | 完成，12 个村落块 |
| 老街（`laojie.ts`）、渔村、田洋拼布（`fields.ts` `tianyang`） | Claude | 完成 |
| 背景房子「简版」部件（`lite`），瓦垄改成棱柱，后墙小窗 | Claude | 完成 |
| 地面：冬天偏灰的草色和土路，祠堂外埕 | Claude | 完成 |
| 人物：混元 3D 生成英歌队员和常见大人，hero.py 绑骨 | 分身（worktree） | 进行中 |
| 真实声音：开放授权录音（freesound、xeno-canto、Commons/Lingua Libre 潮州话词）、B 站补充；`public/dev/audio.json` | 分身（worktree） | 进行中 |
| /dev 页面（`public/dev/`）：地图、设计规则、梳式布局图、声音表（可播放）、模型查看器、工具 | Claude | 完成框架，等声音和人物数据 |
| 预算：静态场景 < 33 万三角形，桌面画面 < 250 次绘制 | Claude | 测试已更新 |

工具：`npx tsx tests/tools/map.ts out.png [px/deg] [lat0,lat1,lon0,lon1]` 画平面地图（`CLEAN=1` 出 /dev 用的版本）；
`npx tsx tests/tools/house-cost.ts` 看每种房子的三角形数。
